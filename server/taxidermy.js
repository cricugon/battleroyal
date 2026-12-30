import {ObjectId} from 'mongodb'
import {makeTrophy,taxidermyPrice} from '../shared/taxidermy.js'
import {annotate} from './wallet.js'

const access={
 'missions.hunt.runs':{$gt:0},
 'missions.poaching.runs':{$gt:0},
 'missions.ambush.runs':{$gt:0}
}
const locked='Completa las tres salidas con el Cazador.'

export function taxidermyBank(users,clock=Date.now){
 async function learnTaxidermy(id){
  const _id=new ObjectId(id)
  const row=await users.findOneAndUpdate({_id,...access},{$set:{taxidermySeen:true}},
   {projection:{coins:1},returnDocument:'after'})
  if(row)return {coins:row.coins??0}
  return {coins:(await users.findOne({_id},{projection:{coins:1}}))?.coins??0,error:locked}
 }

 // Toda la oferta procede de la simulación. El recibo, la retirada de la
 // mochila guardada, el gasto y la pieza decorativa comparten una escritura.
 async function orderTrophy(id,token,lot,mount,stamp){
  const _id=new ObjectId(id),price=taxidermyPrice(lot,mount),trophy=makeTrophy(lot,mount,token)
  const small=lot.part==='small',projection={coins:1,wood:1}
  const account=()=>users.findOne({_id},{projection:{...projection,taxidermyReceipts:1}})
  if(!trophy||!Number.isSafeInteger(stamp))return {coins:(await account())?.coins??0,error:'Trae una pieza entera al Cazador.'}
  const filter={_id,...access,taxidermySeen:true,taxidermyReceipts:{$ne:token},coins:{$gte:price},'carried.at':stamp}
  const update={$inc:{coins:-price,'wood.rev':1},$push:{trophies:trophy,taxidermyReceipts:{$each:[token],$slice:-32}}}
  if(small){
   const selector={id:lot.id,part:'small',species:lot.species,price:lot.price}
   filter['carried.stock.gameBag']={$elemMatch:selector}
   update.$pull={'carried.stock.gameBag':selector}
  }else{
   filter['carried.stock.animal.id']=lot.id
   filter['carried.stock.animal.species']=lot.species
   filter['carried.stock.animal.value.whole']=lot.value.whole
   update.$unset={'carried.stock.animal':1,'carried.stock.boot':1}
  }
  annotate(update,'Taxidermia · '+trophy.name,-price,clock())
  let saved,failure
  try{
   saved=await users.findOneAndUpdate(filter,update,{projection,returnDocument:'after'})
  }catch(error){failure=error}
  if(!saved){
   saved=await account()
   if(!saved?.taxidermyReceipts?.includes(token)){
    if(failure)throw failure
    const coins=saved?.coins??0
    return {coins,error:coins<price?'Necesitas '+price+' monedas para la taxidermia.':'Revisa la pieza y las lecciones del Cazador.'}
   }
  }
  return {coins:saved.coins,wood:saved.wood,price,trophy}
 }
 return {learnTaxidermy,orderTrophy}
}
