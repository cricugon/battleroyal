import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {navaPlots,navaLimit} from '../shared/nava.js'
import {annotate,ledger} from './wallet.js'

const parcels=new Map(navaPlots.map(p=>[p.id,p]))
const full='Ya tienes el máximo de '+navaLimit+' parcelas de secano. Vende una antes de comprar otra.'
const funds='Te faltan monedas para comprar esta parcela.'
const changed='Ha cambiado la oferta o el cultivo. Revisa el tablón antes de comprar.'
const busy='Ya tienes una compra de secano en curso.'
const validPrice=price=>Number.isSafeInteger(price)&&price>0
const validListing=id=>typeof id==='string'&&id.length===36

export async function setupNavaMarket(users,onChange,onTransfer){
 // El índice de reservas cubre también el intervalo en que el vendedor
 // ya cobró y el título todavía no figura en la cuenta del comprador.
 await users.createIndex({navaOwned:1},{unique:true,partialFilterExpression:{'navaOwned.0':{$exists:true}}})
 await users.createIndex({'navaOrder.plot':1},{unique:true,sparse:true})
 let retry=false
 async function catalogue(id){
  const owners={},listings={}
  const rows=users.find({$or:[{_id:new ObjectId(id)},{'navaOwned.0':{$exists:true}}]},
   {projection:{name:1,navaOwned:1,navaSales:1,coins:1}})
  let owned=[],coins=0
  for await(const row of rows){
   if(row._id.equals(id)){owned=row.navaOwned??[];coins=row.coins??0}
   for(const plot of row.navaOwned??[]){
    if(!parcels.has(plot))continue
    owners[plot]=row.name
    if(row.navaSales?.[plot])listings[plot]=row.navaSales[plot]
   }
  }
  return {owners,listings,owned,coins}
 }
 async function listSale(id,{plot,price,listing}){
  if(!parcels.has(plot)||listing!==undefined&&!validListing(listing)||
     (price===null?!listing:!validPrice(price)))return {error:'Revisa la parcela y el precio en monedas enteras.'}
  const sale='navaSales.'+plot
  const filter={_id:new ObjectId(id),navaOwned:plot,[sale+'.id']:listing??null,['rentOffers.'+plot]:null}
  const update=price===null?{$unset:{[sale]:1}}:{$set:{[sale]:{price,id:randomUUID()}}}
  const result=await users.updateOne(filter,update)
  if(result.matchedCount)onChange?.({plot})
  const data=await catalogue(id)
  if(!result.matchedCount)data.error='Solo el dueño puede cambiar un anuncio vigente. Revisa el tablón.'
  return data
 }

 async function release({seller,plot,listing,field,price,token}){
  const _id=new ObjectId(seller),sale='navaSales.'+plot,crop='navaFields.'+plot,paid='navaSold.'+plot
  // Una labor confirmada después de la reserva invalida la copia del
  // cultivo. El vendedor conserva en ese caso el terreno y la última labor.
  const sold=await users.updateOne({_id,navaOwned:plot,[sale+'.id']:listing,[sale+'.price']:price,['rentOffers.'+plot]:null,
   [crop+'.rev']:field.rev,coins:{$lte:Number.MAX_SAFE_INTEGER-price}},[{$set:{
    [paid]:token,[sale]:'$$REMOVE',[crop]:'$$REMOVE',['navaBought.'+plot]:'$$REMOVE',
    navaOwned:{$filter:{input:'$navaOwned',cond:{$ne:['$$this',plot]}}},
    coins:{$add:['$coins',price]},...ledger('La Nava · Venta de parcela '+plot,price)
   }}])
  if(sold.matchedCount)return true
  return !!await users.findOne({_id,[paid]:token},{projection:{_id:1}})
 }

 async function settle(_id,order){
  const {plot,price,token,at,seller,field}=order
  const pending={_id,'navaOrder.token':token}
  const clear={$unset:{navaOrder:1}}
  if(seller&&!await release(order)){
   await users.updateOne(pending,annotate({...clear,$inc:{coins:price}},'La Nava · Reembolso de parcela '+plot,price))
   return changed
  }
  const update={...clear,$push:{navaOwned:plot},$set:{['navaFields.'+plot]:field,['navaBought.'+plot]:token}}
  if(!seller){
   // La venta municipal se cobra al inscribir, solo si aún no tiene dueño.
   pending.coins={$gte:price}
   update.$inc={coins:-price}
   annotate(update,'Ayuntamiento · Compra de parcela '+plot+' en La Nava',-price,at)
  }
  let buyer
  try{
   buyer=await users.findOneAndUpdate(pending,update,{projection:{name:1},returnDocument:'after',includeResultMetadata:false})
  }catch(e){
   if(seller||e.code!==11000)throw e
   await users.updateOne(pending,clear)
   return 'Esta parcela ya tiene dueño.'
  }
  if(buyer){
   onTransfer?.({buyer:String(_id),seller,plot,price,owner:buyer.name,field})
   onChange?.({plot,owner:buyer.name})
   return
  }
  if(await users.findOne({_id,['navaBought.'+plot]:token},{projection:{_id:1}}))return
  if(!seller)await users.updateOne(pending,clear)
  return seller?changed:funds
 }

 async function buy(id,{plot,price,listing},token=randomUUID()){
  const parcel=parcels.get(plot)
  if(!parcel||!validPrice(price)||(listing===undefined?price!==parcel.price:!validListing(listing))){
   return {error:'Revisa la parcela y su precio en el tablón.'}
  }
  const _id=new ObjectId(id)
  const reject=async error=>({...await catalogue(id),error})
  try{
   const me=await users.findOne({_id},{projection:{navaOwned:1,navaOrder:1,navaBought:1}})
   if(me.navaBought?.[plot]===token)return catalogue(id)
   if(me.navaOwned?.length>=navaLimit)return reject(full)
   if(me.navaOwned?.includes(plot))return reject('Esta parcela ya es tuya.')
   let order=me.navaOrder
   if(order&&order.token!==token)return reject(busy)
   if(!order){
    order={plot,price,token,at:Date.now(),field:{rev:0}}
    const reserve={$set:{navaOrder:order}}
    if(listing){
     const sale='navaSales.'+plot
     const owner=await users.findOne({navaOwned:plot,[sale+'.id']:listing,[sale+'.price']:price},
      {projection:{['navaFields.'+plot]:1}})
     const field=owner?.navaFields?.[plot]
     if(!field||owner._id.equals(_id))return reject(changed)
     Object.assign(order,{seller:String(owner._id),listing,field})
     reserve.$inc={coins:-price}
     annotate(reserve,'La Nava · Compra de parcela '+plot,-price,order.at)
    }
    // Un pedido por comprador. El límite se comprueba en la propia reserva
    // incluso si se solicitan dos parcelas distintas a la vez en dos procesos.
    let result
    try{
     result=await users.updateOne({_id,coins:{$gte:price},navaOwned:{$ne:plot},
      ['navaOwned.'+(navaLimit-1)]:{$exists:false},navaOrder:{$exists:false}},reserve)
    }catch(e){
     if(e.code===11000)return reject('Otro vecino está comprando esta parcela.')
     throw e
    }
    if(!result.matchedCount){
     const data=await catalogue(id)
     return {...data,error:data.owned.length>=navaLimit?full:data.coins<price?funds:busy}
    }
   }
   const error=await settle(_id,order)
   return error?reject(error):catalogue(id)
  }catch(e){
   retry=true
   throw e
  }
 }

 async function recover(){
  retry=false
  try{
   const pending=users.find({'navaOrder.plot':{$exists:true}},{projection:{navaOrder:1}})
   for await(const row of pending)await settle(row._id,row.navaOrder)
  }catch(e){retry=true;throw e}
 }
 await recover()
 return {catalogue,listSale,buy,retrySales:async()=>{if(retry)await recover()}}
}
