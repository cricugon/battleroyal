import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {normalizeGear,tractors} from '../shared/navaShop.js'
import {annotate} from './wallet.js'

const changed='El anuncio o tu equipo han cambiado. Revisa el tablón de Jules.'
const occupied='El tractor está trabajando. Espera a que termine la labor.'
const pending='Hay una compra de tractor en curso. Revisa el tablón en unos instantes.'
const validPrice=n=>Number.isSafeInteger(n)&&n>0
const validListing=id=>typeof id==='string'&&id.length===36
const validModel=item=>typeof item==='string'&&Object.hasOwn(tractors,item)
const projection={name:1,coins:1,navaGear:1,tractorOrder:1,tractorReceipt:1}

function removeModel(gear,item){
 gear.tractors=gear.tractors.filter(model=>model!==item)
 if(gear.selected===item)gear.selected=gear.tractors[0]??null
}

export async function setupTractorMarket(users,match,clock){
 await users.createIndex({'tractorListings.id':1},{unique:true,sparse:true})
 // Un vendedor solo admite una reserva a la vez. Su último justificante
 // de cobro se conserva al menos hasta que el comprador reciba el tractor.
 await users.createIndex({'tractorOrder.seller':1},{unique:true,sparse:true})
 let retry=false
 function working(id,until){
  return until>clock()||!!match.players?.get(id)?.farmWork
 }
 async function listings(id){
  const rows=users.find({'tractorListings.id':{$exists:true}},
   {projection:{name:1,tractorListings:1,'navaGear.tractors':1}})
  const offers=[]
  for await(const row of rows)for(const ad of row.tractorListings){
   if(validModel(ad.item)&&row.navaGear?.tractors?.includes(ad.item)){
    offers.push({id:ad.id,item:ad.item,price:ad.price,seller:row.name,mine:row._id.equals(id)})
   }
  }
  return offers.sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id))
 }

 // Estas operaciones cambian una sola cuenta. Se confirman junto con
 // navaGear.rev, el saldo y el recibo de la tienda de Jules.
 function order(row,gear,{action,item,listing,price},filter,update){
  if(!validModel(item)||!gear.tractors.includes(item))return {error:'Elige un tractor de tu propiedad.'}
  const current=row.tractorListings??[],ad=current.find(a=>a.item===item)
  const next=current.filter(a=>a.item!==item)
  let amount=0
  const {name}=tractors[item]
  if(action==='sell'){
   if(working(String(row._id),row.navaWorkUntil))return {error:occupied}
   filter.navaWorkUntil=row.navaWorkUntil??null
   amount=Math.floor(tractors[item].price/2)
   removeModel(gear,item)
  }else{
   if(listing!==ad?.id||action==='unlist'&&!ad)return {error:changed}
   if(action==='list'){
    if(!validPrice(price))return {error:'Indica un precio en monedas enteras, como mínimo una.'}
    next.push({id:randomUUID(),item,price})
   }
  }
  if(next.length)update.$set.tractorListings=next
  else update.$unset={tractorListings:1}
  gear.rev++
  return {gear,amount,label:action==='sell'?'Venta de '+name:name}
 }

 // El cargo se reserva en la cuenta del comprador. El pago al vendedor
 // retira el anuncio y la máquina en la misma escritura. Si ya no coinciden
 // modelo, precio, revisión o labor, se devuelve el importe reservado.
 async function pay({seller,listing,price,item,token,sellerRev,workUntil,buyerName}){
  const _id=new ObjectId(seller)
  const owner=await users.findOne({_id},{projection:{tractorPaid:1,navaGear:1,tractorListings:1}})
  if(owner?.tractorPaid===token)return true
  const gear=normalizeGear(owner?.navaGear)
  if(gear.rev!==sellerRev||!gear.tractors.includes(item))return false
  if(working(seller,workUntil))return false
  removeModel(gear,item)
  gear.rev++
  const update={$set:{navaGear:gear,tractorPaid:token},$inc:{coins:price}}
  const next=owner.tractorListings?.filter(a=>a.id!==listing)
  if(next?.length)update.$set.tractorListings=next
  else update.$unset={tractorListings:1}
  annotate(update,'Tablón de Jules · Venta de '+tractors[item].name+' a '+buyerName,price,clock())
  const payment=await users.updateOne({_id,'navaGear.rev':sellerRev,navaWorkUntil:workUntil,
   tractorListings:{$elemMatch:{id:listing,item,price}},coins:{$lte:Number.MAX_SAFE_INTEGER-price}},update)
  if(payment.matchedCount)return true
  return !!await users.findOne({_id,tractorPaid:token},{projection:{_id:1}})
 }

 async function settle(_id,reservation){
  const {item,price,token}=reservation
  const filter={_id,'tractorOrder.token':token}
  const update={$unset:{tractorOrder:1},$set:{tractorReceipt:{token}}}
  const paid=await pay(reservation)
  const name=tractors[item].name
  if(paid){
   update.$addToSet={'navaGear.tractors':item}
   update.$inc={'navaGear.rev':1}
   update.$set['navaGear.selected']=item
  }else{
   update.$set.tractorReceipt.error=changed
   update.$inc={coins:price}
   annotate(update,'Tablón de Jules · Reembolso de '+name,price,clock())
  }
  await users.updateOne(filter,update)
 }

 function notify({seller,item,price}){
  const player=match.players?.get(seller)
  if(player)match.notice?.(player,'Has vendido el '+tractors[item].name+' por '+price+(price===1?' moneda':' monedas'))
 }

 async function balances(buyer,seller){
  const [row,owner]=await Promise.all([users.findOne({_id:buyer},{projection}),
   users.findOne({_id:new ObjectId(seller)},{projection:{coins:1}})])
  return {row,coins:{[String(buyer)]:row.coins,[seller]:owner?.coins}}
 }

 async function buy(identity,q,valid){
  const {item,price,listing,rev}=q
  const buyer=identity._id,id=String(buyer)
  const ad=validModel(item)&&validPrice(price)&&validListing(listing)&&
   {tractorListings:{$elemMatch:{id:listing,item,price}}}
  const posted=ad&&await users.findOne(ad,{projection:{_id:1}})
  const seller=posted&&String(posted._id)
  const token=randomUUID()
  function receipt(row,detail={}){
   return {coins:row.coins??0,gear:normalizeGear(row.navaGear),now:clock(),...detail}
  }
  const result=await match.publicCoins.board(seller&&seller!==id?[id,seller]:[id],async()=>{
   const row=await users.findOne(identity,{projection})
   if(!row)return {receipt:{error:changed}}
   const reject=error=>({receipt:receipt(row,{error})})
   const gear=normalizeGear(row.navaGear)
   let reservation=row.tractorOrder
   if(!seller||seller===id)return reject(changed)
   if(row.tractorReceipt?.token!==token&&!reservation){
    if(gear.rev!==rev)return reject(changed)
    if(gear.tractors.includes(item))return reject('Ya tienes ese modelo de tractor.')
    if((row.coins??0)<price)return reject('No tienes monedas suficientes para comprar este tractor.')
    const owner=await users.findOne({_id:posted._id,...ad,'navaGear.tractors':item,'missions.nava.runs':{$gt:0}},
     {projection:{name:1,coins:1,'navaGear.rev':1,navaWorkUntil:1}})
    if(!owner||!valid())return reject(changed)
    if(working(seller,owner.navaWorkUntil))return reject(occupied)
    if(!Number.isSafeInteger(owner.coins+price))return reject('No se puede ingresar ese importe al vendedor.')
    reservation={seller,listing,price,item,token,buyerName:row.name,sellerRev:owner.navaGear.rev,workUntil:owner.navaWorkUntil??null}
    try{
     const charge=await users.updateOne({...identity,tractorOrder:{$exists:false},'navaGear.rev':row.navaGear?.rev??null,
      'navaGear.tractors':{$ne:item},coins:{$gte:price}},
      annotate({$set:{tractorOrder:reservation},$inc:{coins:-price}},
       'Tablón de Jules · Compra de '+tractors[item].name+' a '+owner.name,-price,clock()))
     if(!charge.matchedCount)return reject(changed)
    }catch(error){
     if(error.code===11000)return reject(pending)
     throw error
    }
   }
   if(reservation){
    if(reservation.token!==token)return reject(pending)
    await settle(buyer,reservation)
   }
   const fresh=await balances(buyer,seller)
   const confirmed=fresh.row.tractorReceipt
   const error=confirmed?.token===token?confirmed.error:changed
   return {coins:fresh.coins,receipt:receipt(fresh.row,error?{error}:{amount:-price,label:tractors[item].name})}
  }).catch(error=>{retry=true;throw error})
  if(result.receipt.amount<0)notify({seller,item,price})
  return result.receipt
 }

 async function recover(){
  retry=false
  try{
   const rows=users.find({'tractorOrder.seller':{$exists:true}},{projection:{tractorOrder:1}})
   for await(const {_id,tractorOrder} of rows){
    const {seller,token}=tractorOrder
    const {row}=await match.publicCoins.board([String(_id),seller],async()=>{
     if(await users.findOne({_id,'tractorOrder.token':token},{projection:{_id:1}}))await settle(_id,tractorOrder)
     return balances(_id,seller)
    })
    if(row.tractorReceipt?.token===token&&!row.tractorReceipt.error)notify(tractorOrder)
   }
  }catch(error){retry=true;throw error}
 }
 await recover()
 return {listings,order,buy,retrySales:async()=>{if(retry)await recover()}}
}
