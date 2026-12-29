import {ObjectId} from 'mongodb'
import {birdGear} from '../shared/tackle.js'
import {validBird} from '../shared/birdSpecies.js'
import {BIRDS_PER_HOUR,nextBirdSale} from '../shared/birdSales.js'
import {annotate} from './wallet.js'

const access={'missions.crayfish.runs':{$gt:0},'missions.birds.runs':{$gt:0}}
const projection={coins:1,'publicDaily.day':1,birdGear:1,birdSales:1}

// La sala valida el palo y la cercanía a Axel. MongoDB conserva los
// ejemplares y su tasación aunque cambie la conexión durante la operación.
export function setupBirdBank(users,clock=Date.now){
 return async function birdAction(id,token,kind,bird){
  if(typeof token!=='string'||!token)throw new TypeError('Recibo de aves inválido.')
  const _id=ObjectId.createFromHexString(id)
  const birdId=kind==='bait'?null:typeof bird==='string'?bird:bird?.id
  const result=(user,coins=0,error)=>{
   const wallet=user.coins??0
   return {coins:wallet,day:user.publicDaily?.day??0,
    reward:{gear:birdGear(user.birdGear),wallet,coins,birdSellAt:nextBirdSale(user.birdSales),...(error&&{error})}}
  }
  for(let n=0;n<5;n++){
   const user=await users.findOne({_id},{projection:{...projection,birdReceipts:1,
    'missions.crayfish.runs':1,'missions.birds.runs':1}})
   if(!user)throw new Error('Cuenta de jugador no disponible.')
   const reject=message=>result(user,0,message)
   if(!(user.missions?.crayfish?.runs>0&&user.missions?.birds?.runs>0))return reject('Completa «Más vale pájaro en mano» con Axel.')
   const previous=user.birdReceipts?.find(r=>r.token===token)
   if(previous)return previous.kind===kind&&previous.birdId===birdId?result(user,previous.coins):
    reject('Ese recibo pertenece a otra operación.')
   const gear=birdGear(user.birdGear)
   if(gear.birds.length!==(user.birdGear?.birds?.length??0))return reject('No se han podido comprobar las jaulas.')
   let sold,soldAt
   if(kind==='sell'||kind==='release'){
    const index=gear.birds.findIndex(b=>b.id===birdId)
    if(index<0)return reject('Ya no tienes ese pájaro.')
    if(kind==='sell'){
     soldAt=clock()
     if(nextBirdSale(user.birdSales)>soldAt)return reject('Axel ya te ha comprado '+BIRDS_PER_HOUR+' pájaros en la última hora.')
     // El precio lo da el ejemplar guardado, nunca la petición de venta.
     sold=gear.birds[index]
    }
    gear.birds.splice(index,1)
   }else if(kind==='bait'||kind==='catch'){
    if(gear.birds.length>=gear.cages)return reject('Necesitas una jaula libre.')
    if(kind==='bait'){
     if(!gear.bait)return reject('No te queda cebo de liga.')
     gear.bait--
    }else{
     if(!validBird(bird)||birdId==='lesson'||gear.birds.some(b=>b.id===birdId)||
      user.birdReceipts?.some(r=>r.birdId===birdId))return reject('Captura no válida.')
     gear.birds.push(bird)
    }
   }else return reject('Operación no válida.')
   // Comparar el equipo leído impide sobrescribir una compra, agotar dos
   // veces el último cebo o pagar una captura que se acaba de vender.
   const filter={_id,...access,birdGear:user.birdGear??null,'birdReceipts.token':{$ne:token}}
   const coins=sold?.price??0
   const receipt={token,kind,birdId,coins}
   const update={
    $set:{birdGear:birdGear(gear)},$inc:{coins},$push:{birdReceipts:{$each:[receipt],$slice:-32}}
   }
   if(sold){
    // Reservar el hueco, soltar la jaula y pagar en una única escritura.
    // Los recibos de palos y capturas no desplazan el historial de ventas.
    filter.birdSales=user.birdSales??null
    update.$push.birdSales={$each:[soldAt],$slice:-BIRDS_PER_HOUR}
    annotate(update,'Axel · Venta de '+sold.name.toLowerCase()+' · '+sold.color+' · '+sold.size)
   }
   const saved=await users.findOneAndUpdate(filter,update,{projection,returnDocument:'after'})
   if(saved)return result(saved,coins)
  }
  throw new Error('No se ha podido confirmar la operación con aves.')
 }
}
