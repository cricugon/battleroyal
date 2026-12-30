import {ObjectId} from 'mongodb'
import {cuttingTool} from '../shared/woodLesson.js'
import {truckInTown} from './woodTruck.js'

// La herramienta elegida es propia de la cuenta y no forma parte del
// equipo que cae al morir. El cliente solo solicita una de las dos.
export function setupWoodTools(db,match){
 const users=db.collection('users'),pending=new Map()
 match.wood.truckTrip=(p,car)=>{
  if(!p.wood?.trailer)return
  const inTown=truckInTown(car),{id,wood:{rev}}=p
  p.wood.inTown=inTown
  // El viaje no modifica las cantidades. Una carga o descarga posterior
  // guarda su propio destino con otra revisión.
  const key='truck-'+id
  const save=(pending.get(key)??Promise.resolve()).then(()=>
   users.updateOne({_id:new ObjectId(id),'wood.rev':rev},{$set:{'wood.inTown':inTown}})
  ).catch(()=>match.notice(p,'No se pudo guardar el aparcamiento. La carga sigue en el remolque.'))
   .finally(()=>{if(pending.get(key)===save)pending.delete(key)})
  pending.set(key,save)
 }
 match.wood.select=(p,tool)=>{
  if(!p.woodDone||p.bot||pending.has(p.id)||match.wood.busy.has(p.id)||
     !['axe','chainsaw'].includes(tool)||!p[tool]||tool===cuttingTool(p))return
  p.woodToolPending=true
  const filter={_id:new ObjectId(p.id),'missions.wood.runs':{$gt:0},['farmStock.tools.'+tool]:true}
  const save=users.updateOne(filter,{$set:{woodTool:tool}}).then(({matchedCount})=>{
   if(!matchedCount)throw Error('Herramienta no disponible')
   p.woodTool=tool
   return tool
  }).catch(()=>{
   if(p.connected)match.notice(p,'No se pudo cambiar la herramienta. Vuelve a intentarlo.')
  }).finally(()=>{
   delete p.woodToolPending
   pending.delete(p.id)
  })
  pending.set(p.id,save)
 }
 return pending
}
