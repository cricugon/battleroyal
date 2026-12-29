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
