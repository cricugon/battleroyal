import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {plots,plotLimit} from '../shared/vega.js'
import {advanceFarm} from '../shared/farming.js'
import {annotate,ledger} from './wallet.js'

const changed='La oferta ha cambiado. Revisa el tablón antes de comprar.'
const furnished='Vacía y recoge los muebles de la huerta antes de anunciarla.'
const full='Ya tienes el máximo de '+plotLimit+' huertas. Para comprar otra, primero tienes que vender una.'
const validPrice=n=>Number.isSafeInteger(n)&&n>0
const validListing=id=>typeof id==='string'&&id.length===36
const count=key=>({$size:{$ifNull:['$'+key,[]]}})
const increment=key=>({$add:[{$ifNull:['$'+key,0]},1]})
// El índice único de propietarios no admite dos arrays vacíos.
const remaining=(key,condition)=>({$cond:[{$gt:[count(key),1]},
 {$filter:{input:'$'+key,cond:condition}},'$$REMOVE']})

// Una reserva pertenece al comprador y cuenta para el límite de huertas.
// El índice de reservas protege también el instante entre la entrega
// del vendedor y la escritura del nuevo titular en MongoDB sin réplica.
export async function setupPlotMarket(users,clock,bikeColor,plotOwners,onSale){
 await users.createIndex({'vegaOrders.plot':1},{unique:true,sparse:true})
 let retry=false

 async function catalogue(id){
  const me=await users.findOne({_id:new ObjectId(id)},{projection:{coins:1,vegaPlots:1,vespino:1}})
  const {owners,listings}=await ownership()
  return {owners,listings,owned:me.vegaPlots??[],coins:me.coins??0,now:clock(),vespino:me.vespino}
 }
 async function ownership(){
  const owners={},listings={}
  for await(const row of users.find({'vegaPlots.0':{$exists:true}},{projection:{name:1,vegaPlots:1,vegaSales:1}})){
   for(const key of row.vegaPlots){
    owners[key]=row.name
    if(row.vegaSales?.[key])listings[key]=row.vegaSales[key]
    plotOwners?.set(key,String(row._id))
   }
  }
  return {owners,listings}
 }
 async function listSale(id,{plot,price,listing}){
  if(!plots.some(p=>p.id===plot)||listing!==undefined&&!validListing(listing)||
   (price===null?!listing:!validPrice(price)))return {error:'Revisa la parcela y el precio en monedas enteras.'}
  const path='vegaSales.'+plot
  const filter={_id:new ObjectId(id),vegaPlots:plot,[path+'.id']:listing??null,['rentOffers.'+plot]:null}
  const contents='farms.'+plot+'.furniture.0'
  if(price!==null)filter[contents]={$exists:false}
  const update=price===null?{$unset:{[path]:1}}:{$set:{[path]:{price,id:randomUUID()}}}
  const result=await users.updateOne(filter,update)
  const data=await catalogue(id)
  if(!result.matchedCount){
   const occupied=price!==null&&await users.findOne({_id:filter._id,vegaPlots:plot,[contents]:{$exists:true}},{projection:{_id:1}})
   data.error=occupied?furnished:'Solo el dueño puede editar un anuncio vigente. Revisa el tablón.'
  }
  return data
 }

 async function release({seller,plot,price,listing,token,rev}){
  const _id=new ObjectId(seller),sale='vegaSales.'+plot,land='farms.'+plot,paid='vegaSold.'+plot
  // El recibo y la venta son una sola escritura. El dueño puede seguir
  // trabajando hasta este punto. Si cambió la tierra, se devuelve el dinero.
  const sold=await users.updateOne({_id,vegaPlots:plot,[sale+'.id']:listing,[sale+'.price']:price,['rentOffers.'+plot]:null,
   [land+'.rev']:rev,[land+'.furniture.0']:{$exists:false}},[{$set:{
    [paid]:token,[sale]:'$$REMOVE',[land]:'$$REMOVE',
    coins:{$add:[{$ifNull:['$coins',0]},price]},farmVersion:increment('farmVersion'),
    ...ledger('Vega · Venta de huerta '+plot,price,clock()),
    vegaPlots:remaining('vegaPlots',{$ne:['$$this',plot]}),
    irrigation:{$cond:[{$eq:['$irrigation.plot',plot]},'$$REMOVE','$irrigation']}
   }}])
  if(sold.matchedCount)return true
  return !!await users.findOne({_id,[paid]:token},{projection:{_id:1}})
 }

 async function settle(_id,order){
  const {plot,price,seller,token,farm}=order
  const filter={_id,'vegaOrders.token':token}
  const remove=remaining('vegaOrders',{$ne:['$$this.token',token]})
  if(!seller||await release(order)){
   try{
    const before=await users.findOneAndUpdate(filter,[{$set:{
     vegaOrders:remove,vegaPlots:{$concatArrays:[{$ifNull:['$vegaPlots',[]]},[plot]]},
     ['farms.'+plot]:{$literal:farm},farmVersion:increment('farmVersion'),
     vespino:{$ifNull:['$vespino',bikeColor]}
    }}],{projection:{name:1,vespino:1},returnDocument:'before'})
    if(!before)return {error:changed}
    const buyer=String(_id)
    plotOwners?.set(plot,buyer)
    onSale?.({buyer,seller,plot,price,owner:before.name})
    return before.vespino?{}:{gift:true}
   }catch(error){
    // Otra compra municipal ya obtuvo la escritura. En una reventa
    // confirmada se conserva la reserva hasta completar la entrega.
    if(error.code!==11000||seller)throw error
   }
  }
  await users.updateOne(filter,[{$set:{vegaOrders:remove,coins:{$add:['$coins',price]},
   ...ledger('Vega · Reembolso de huerta '+plot,price,clock())}}])
  return {error:changed}
 }

 async function buy(id,{plot,price,listing}){
  const parcel=plots.find(p=>p.id===plot)
  if(!parcel||!validPrice(price)||(listing===undefined?price!==parcel.price:!validListing(listing))){
   return {error:'Revisa la parcela y su precio.'}
  }
  const _id=new ObjectId(id),order={plot,price,token:randomUUID(),farm:{cells:{},water:null,rev:0}}
  const owner=await users.findOne({vegaPlots:plot},{projection:{['vegaSales.'+plot]:1,['farms.'+plot]:1}})
  if(listing){
   const ad=owner?.vegaSales?.[plot]
   if(ad?.id!==listing||ad.price!==price||owner._id.equals(_id)||owner.farms?.[plot]?.furniture?.length){
    return {...await catalogue(id),error:changed}
   }
   order.seller=String(owner._id)
   order.listing=listing
   order.farm=owner.farms?.[plot]??order.farm
   order.rev=order.farm.rev??null
   advanceFarm(parcel,order.farm,clock())
   order.farm.water=null
   order.farm.rev=(order.rev??0)+1
  }else if(owner)return {...await catalogue(id),error:'Esta huerta ya tiene dueño.'}

  let reserved
  try{
   reserved=await users.updateOne({_id,coins:{$gte:price},vegaPlots:{$ne:plot},'vegaOrders.plot':{$ne:plot},
    $expr:{$lt:[{$add:[count('vegaPlots'),count('vegaOrders')]},plotLimit]}},
    annotate({$inc:{coins:-price},$push:{vegaOrders:order}},'Vega · Compra de huerta '+plot,-price,clock()))
  }catch(e){
   if(e.code===11000)return {...await catalogue(id),error:'Otro vecino está comprando esta huerta.'}
   retry=true
   throw e
  }
  if(!reserved.matchedCount){
   const result=await catalogue(id)
   result.error=result.owned.length>=plotLimit?full:result.coins<price?'Te faltan monedas para comprar esta huerta.':changed
   return result
  }
  try{
   const receipt=await settle(_id,order)
   return {...await catalogue(id),...receipt}
  }catch(e){retry=true;throw e}
 }

 // La reserva guarda el terreno y la oferta aceptada. Tras un corte se
 // termina la misma compra, incluso si ya se ingresó el precio al vendedor.
 async function recover(){
  retry=false
  try{
   const rows=users.find({'vegaOrders.0':{$exists:true}},{projection:{vegaOrders:1}})
   for await(const row of rows)for(const order of row.vegaOrders)await settle(row._id,order)
  }catch(e){retry=true;throw e}
 }
 await recover()
 if(plotOwners)await ownership()
 return {catalogue,listSale,buy,retrySales:async()=>{if(retry)await recover()}}
}
