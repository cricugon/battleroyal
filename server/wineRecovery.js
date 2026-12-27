import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {RECONNECT_MS} from '../shared/catalog.js'

// Solo hay un encargo de Echato por sala. La copia permite cambiar de
// proceso durante una actualización. En la misma sala manda el jugador
// de la simulación, incluidas sus bajas, cancelaciones y salidas.
export function setupWineRecovery(db){
 const users=db.collection('users'),instance=randomUUID()
 let pending=Promise.resolve()
 function write(filter,update){
  pending=pending.then(()=>users.updateOne(filter,update))
   .catch(err=>console.error('No se pudo guardar el intento de Echato',err.name))
 }
 return {
  valid(data,now){
   return data.instance!==instance&&data.at<=now&&now-data.at<RECONNECT_MS
  },
  save(id,data){
   // No pisar el progreso de otra sala que haya tomado el relevo.
   write({_id:new ObjectId(id),'missions.wine.runs':{$not:{$gt:0}},
    $or:[{wineResume:{$exists:false}},{'wineResume.at':{$lte:data.at}}]},
    {$set:{wineResume:{...data,instance}}})
  },
  clear(id){
   write({_id:new ObjectId(id),'wineResume.instance':instance},{$unset:{wineResume:''}})
  },
  flush:()=>pending
 }
}
