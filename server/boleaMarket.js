import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {boleaPlots} from '../shared/boleaPlots.js'
import {annotate,ledger} from './wallet.js'

const parcels=new Map(boleaPlots.map(p=>[p.id,p]))
const projection={name:1,coins:1,boleaLots:1,boleaOrder:1}
const changed='La oferta del solar ha cambiado. Revisa el tablón antes de comprar.'
const full='Solo puedes tener un solar de la Bolea. Vende el tuyo antes de comprar otro.'
const funds='Te faltan monedas para comprar este solar.'
const validPrice=price=>Number.isSafeInteger(price)&&price>0
const validListing=id=>typeof id==='string'&&id.length===36

export async function setupBoleaMarket(users,onChange,onTransfer){
 // La reserva ocupa la única plaza del comprador. Su índice protege el
 // solar entre la baja del vendedor y el alta del nuevo titular, también
 // frente a compradores municipales y procesos que coincidan al reiniciar.
 await users.createIndex({'boleaLots.plot':1},{unique:true,sparse:true})
 await users.createIndex({'boleaOrder.plot':1},{unique:true,sparse:true})
 const owners={},listings={},homes={}
 let retry=false
 async function refresh(notify=true){
  const rows=users.find({'boleaLots.plot':{$in:[...parcels.keys()]}},
   {projection:{_id:0,name:1,'boleaLots.plot':1,'boleaLots.home':1,boleaSales:1}})
  for await(const {name,boleaLots,boleaSales} of rows){
   for(const {plot,home} of boleaLots){
    if(home&&(!homes[plot]||home.rev>homes[plot].rev))homes[plot]=home
    const ad=boleaSales?.[plot]
    if(!parcels.has(plot)||owners[plot]===name&&listings[plot]?.id===ad?.id)continue
    owners[plot]=name
    if(ad)listings[plot]=ad
    else delete listings[plot]
    if(notify)onChange?.({plot,owner:name,...(ad&&{price:ad.price})})
   }
  }
 }

 async function catalogue(id){
  const user=await users.findOne({_id:new ObjectId(id)},{projection})
  await refresh()
  const owned=(user.boleaLots??[]).map(lot=>lot.plot)
  const buildings=Object.fromEntries(Object.entries(homes).map(([id,h])=>[id,{level:h.level,count:h.items.length}]))
  return {owners:{...owners},listings:{...listings},owned,coins:user.coins??0,
   ...(Object.keys(buildings).length&&{buildings})}
 }
 async function listSale(id,{plot,price,listing}){
  if(!parcels.has(plot)||listing!==undefined&&!validListing(listing)||
     (price===null?!listing:!validPrice(price)))return {error:'Revisa el solar y el precio en monedas enteras.'}
  const sale='boleaSales.'+plot
  const filter={_id:new ObjectId(id),'boleaLots.plot':plot,[sale+'.id']:listing??null}
  const update=price===null?{$unset:{[sale]:1}}:{$set:{[sale]:{price,id:randomUUID()}}}
  const result=await users.updateOne(filter,update)
  const data=await catalogue(id)
  if(!result.matchedCount)data.error='Solo el dueño puede cambiar un anuncio vigente. Revisa el tablón.'
  return data
 }

 async function release({seller,plot,listing,price,token}){
  const _id=new ObjectId(seller),sale='boleaSales.'+plot,paid='boleaSold.'+plot
  // El recibo, la retirada del anuncio y el ingreso se escriben juntos.
  // Se conservan los demás títulos de cuentas anteriores al límite.
  const sold=await users.updateOne({_id,'boleaLots.plot':plot,[sale+'.id']:listing,
   [sale+'.price']:price,coins:{$lte:Number.MAX_SAFE_INTEGER-price}},[{$set:{
    [paid]:token,[sale]:'$$REMOVE',coins:{$add:['$coins',price]},
    ...ledger('Bolea · Venta de solar '+plot,price,Date.now()),
    boleaLots:{$cond:[{$gt:[{$size:'$boleaLots'},1]},
     {$filter:{input:'$boleaLots',cond:{$ne:['$$this.plot',plot]}}},'$$REMOVE']}
   }}])
  if(sold.matchedCount)return true
  return !!await users.findOne({_id,[paid]:token},{projection:{_id:1}})
 }

 async function settle(_id,order){
  const {plot,price,token,at,seller}=order
  const pending={_id,'boleaOrder.token':token}
  const clear={$unset:{boleaOrder:1}}
  if(seller&&!await release(order)){
   // Si se retiró o editó el anuncio, devolver solo la reserva pendiente.
   await users.updateOne(pending,annotate({...clear,$inc:{coins:price}},'Bolea · Reembolso de solar '+plot,price))
   return changed
  }
  const deed={plot,area:parcels.get(plot).area,price,at,token,...(order.home&&{home:order.home})}
  const update={...clear,$push:{boleaLots:deed}}
  if(!seller){
   // La compra municipal se cobra solo si se puede inscribir la escritura.
   update.$inc={coins:-price}
   annotate(update,'Ayuntamiento · Compra de solar '+plot+' en la Bolea',-price,at)
  }
  try{
   const result=await users.updateOne(seller?pending:{...pending,coins:{$gte:price}},update)
   if(result.matchedCount){
    if(seller)onTransfer?.({buyer:String(_id),seller,plot,price})
    return
   }
  }catch(e){
   if(seller||e.code!==11000)throw e
   await users.updateOne(pending,clear)
   return 'Este solar ya tiene dueño.'
  }
  if(await users.findOne({_id,'boleaLots.token':token},{projection:{_id:1}}))return
  if(!seller)await users.updateOne(pending,clear)
  return seller?changed:funds
 }

 async function buy(id,{plot,price,listing},token=randomUUID()){
  const parcel=parcels.get(plot)
  if(!parcel||!validPrice(price)||(listing===undefined?price!==parcel.price:!validListing(listing))){
   return {error:'Revisa el solar y su precio en el tablón.'}
  }
  const _id=new ObjectId(id)
  const reject=async error=>({...await catalogue(id),error})
  try{
   const me=await users.findOne({_id},{projection})
   if(me.boleaLots?.some(lot=>lot.token===token&&lot.plot===plot))return catalogue(id)
   if(me.boleaLots?.length)return reject(full)
   let order=me.boleaOrder
   if(order&&order.token!==token)return reject('Ya tienes una compra de solar en curso.')
   if(!order){
    order={plot,price,token,at:Date.now()}
    const reserve={$set:{boleaOrder:order}}
    if(listing){
     const sale='boleaSales.'+plot
     // La casa queda congelada mientras se anuncia. La reserva guarda
     // una copia para poder completar la transmisión tras un reinicio.
     const owner=await users.findOne({'boleaLots.plot':plot,[sale+'.id']:listing,[sale+'.price']:price},{projection:{boleaLots:1}})
     if(!owner||owner._id.equals(_id))return reject(changed)
     const home=owner.boleaLots.find(l=>l.plot===plot)?.home
     if(home)order.home=home
     order.seller=String(owner._id)
     order.listing=listing
     reserve.$inc={coins:-price}
     annotate(reserve,'Bolea · Compra de solar '+plot,-price,order.at)
    }
    let result
    try{
     result=await users.updateOne({_id,coins:{$gte:price},'boleaLots.0':{$exists:false},
      boleaOrder:{$exists:false}},reserve)
    }catch(e){
     if(e.code===11000)return reject('Otro vecino está comprando este solar.')
     throw e
    }
    if(!result.matchedCount){
     const state=await catalogue(id)
     return {...state,error:state.owned.length?full:state.coins<price?funds:'Ya tienes una compra de solar en curso.'}
    }
   }
   const error=await settle(_id,order)
   return error?reject(error):catalogue(id)
  }catch(e){
   retry=true
   throw e
  }
 }

 async function recover(notify=true){
  retry=false
  try{
   const pending=users.find({'boleaOrder.plot':{$exists:true}},{projection:{boleaOrder:1}})
   for await(const row of pending)await settle(row._id,row.boleaOrder)
   await refresh(notify)
  }catch(e){retry=true;throw e}
 }
 await recover(false)
 return {owners,listings,homes,catalogue,listSale,buy,retrySales:async()=>{if(retry)await recover()}}
}
