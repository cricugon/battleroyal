import {ObjectId} from 'mongodb'
import {dayAt} from '../shared/farming.js'
import {lynxNotice} from './lynxNotice.js'

// Una vez acreditado el permiso, reservar el reclamo diario de esta
// cuenta por separado del máximo de fauna de la sala.
export function setupLynxBait(db,match){
 const users=db.collection('users'),pending=new Set()
 match.hunting.reserveLynxBait=(p,place)=>{
  const day=dayAt(match.now),_id=new ObjectId(p.id)
  match.counter.beginTrade(p)
  const task=users.updateOne({_id,'missions.ambush.runs':{$gt:0},$or:[{lynxBaitDay:null},{lynxBaitDay:{$lt:day}}]},
   {$set:{lynxBaitDay:day}}).then(async({matchedCount})=>{
    if(!matchedCount)return lynxNotice(match,p,'personal')
    if(!place())await users.updateOne({_id,lynxBaitDay:day},{$unset:{lynxBaitDay:1}})
   }).catch(()=>match.notice(p,'No se pudo confirmar el reclamo de lince.'))
   .finally(()=>{match.counter.endTrade(p);pending.delete(task)})
  pending.add(task)
 }
 return ()=>Promise.all(pending)
}

// La sala comparte una sola cuenta de apariciones. Guardar la reserva
// antes de mostrar al animal evita duplicarla durante un despliegue.
export async function setupLynxQuota(db,quota){
 const records=db.collection('wildlife'),key={_id:'lynx'}
 const restore=({day,count,nextAt})=>Object.assign(quota,{day,count,nextAt})
 restore(await records.findOneAndUpdate(key,{$setOnInsert:{day:null,count:0,nextAt:0}},
  {upsert:true,returnDocument:'after'}))
 let pending=Promise.resolve()
 quota.reserve=(now,next,show,retry)=>{
  pending=pending.then(async()=>{
   const result=await records.updateOne({...key,day:quota.day,count:quota.count,nextAt:{$lte:now}},{$set:next})
   if(result.matchedCount)return show()
   restore(await records.findOne(key))
   retry()
  }).catch(err=>{
   console.error('No se pudo reservar la aparición del lince',err.name)
   retry()
  })
 }
 quota.died=nextAt=>{
  pending=pending.then(async()=>{
   for(let i=0;;i++){
    try{
     await records.updateOne(key,{$max:{nextAt}})
     return
    }catch(err){if(i===2)throw err}
   }
  }).catch(err=>console.error('No se pudo guardar la espera del lince',err.name))
 }
 return ()=>pending
}
