import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {boleaPlots} from '../shared/boleaPlots.js'
import {annotate} from './wallet.js'

const parcels=new Map(boleaPlots.map(p=>[p.id,p]))
const projection={name:1,coins:1,boleaLots:1}

// La escritura del solar vive en la cuenta, aparte de las huertas.
// El índice impide que dos cuentas adquieran el mismo solar, incluso
// durante un despliegue con dos procesos atendiendo al mismo tiempo.
export async function setupBoleaMarket(users,onSale){
 await users.createIndex({'boleaLots.plot':1},{unique:true,sparse:true})
 const owners={}
 function register({name,boleaLots=[]},notify){
  for(const {plot} of boleaLots){
   if(!parcels.has(plot)||owners[plot]===name)continue
   owners[plot]=name
   if(notify)onSale?.({plot,owner:name})
  }
 }
 async function refresh(notify=true){
  const rows=users.find({'boleaLots.plot':{$in:[...parcels.keys()]}},
   {projection:{_id:0,name:1,'boleaLots.plot':1}})
  for await(const row of rows)register(row,notify)
 }
 await refresh(false)

 function state(user){
  const owned=(user.boleaLots??[]).map(lot=>lot.plot)
  return {owners:{...owners},owned,coins:user.coins??0}
 }
 async function catalogue(id){
  const user=await users.findOne({_id:new ObjectId(id)},{projection})
  await refresh()
  return state(user)
 }
 async function buy(id,{plot,price},token=randomUUID()){
  const parcel=parcels.get(plot)
  if(!parcel||price!==parcel.price)return {error:'Revisa el solar y su precio en el tablón.'}
  const _id=new ObjectId(id),at=Date.now()
  const deed={plot,area:parcel.area,price,at,token}
  const update=annotate({$inc:{coins:-price},$push:{boleaLots:deed}},
   'Ayuntamiento · Compra de solar '+plot+' en la Bolea',-price,at)
  // Saldo, titularidad y extracto cambian juntos. La condición sobre la
  // propia cuenta evita un segundo cobro por doble pulsación.
  let buyer
  try{
   buyer=await users.findOneAndUpdate({_id,coins:{$gte:price},'boleaLots.plot':{$ne:plot}},update,
    {projection,returnDocument:'after'})
  }catch(e){if(e.code!==11000)throw e}
  if(buyer){
   register(buyer,true)
   return state(buyer)
  }
  const user=await users.findOne({_id},{projection})
  await refresh()
  const receipt=user.boleaLots?.find(lot=>lot.plot===plot)
  if(receipt?.token===token)return state(user)
  const error=receipt?'Este solar ya es tuyo.':owners[plot]?'Este solar ya tiene dueño.':
   'Te faltan monedas para comprar este solar.'
  return {...state(user),error}
 }
 return {owners,catalogue,buy}
}
