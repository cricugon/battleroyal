import {randomUUID} from 'node:crypto'

const key={_id:'restartNotice'}
const settings=db=>db.collection('serverSettings')

// Solo el operador escribe la orden. El juego publica un booleano y no
// acepta mensajes, fechas ni órdenes de administración desde el navegador.
export async function setRestartNotice(db,active){
 if(typeof active!=='boolean')throw new TypeError('Se esperaba activar o desactivar el aviso.')
 const change={active,revision:randomUUID(),changedAt:new Date()}
 await settings(db).updateOne(key,{$set:change,$unset:{seenAt:''}},{upsert:true})
 return change
}

export async function readRestartNotice(db){
 const doc=await settings(db).findOne(key,{projection:{_id:0,active:1,revision:1,changedAt:1,seenAt:1}})
 return doc??{active:false}
}

// Una lectura compartida para todos los modos, también en la portada.
// Sin jugadores a la escucha no hay consultas periódicas a MongoDB.
export function setupRestartNotice(app,db,{pollMs=2500}={}){
 const streams=new Set()
 let active=false,closing=false,pending,checkedAt=0,lastRevision
 const packet=()=>JSON.stringify({active})
 function send(res){
  if(!res.destroyed&&!res.writableEnded)res.write('data: '+packet()+'\n\n')
 }
 async function refresh(){
  const state=await readRestartNotice(db)
  if(closing)return
  checkedAt=Date.now()
  if(active!==(state.active===true)){
   active=state.active===true
   for(const res of streams)send(res)
  }
  // Confirmar la revisión leída sin pisar una orden más reciente.
  if(state.revision&&lastRevision!==state.revision){
   if(!state.seenAt)await settings(db).updateOne({...key,revision:state.revision},{$currentDate:{seenAt:true}})
   lastRevision=state.revision
  }
 }
 function update(){
  if(!pending)pending=refresh().catch(error=>{
   // Mantener el último aviso durante un corte de conexión con la base.
   console.error('No se pudo consultar el aviso de reinicio',error.name)
  }).finally(()=>{pending=null})
  return pending
 }
 const poll=setInterval(()=>{if(streams.size)update()},pollMs).unref()
 const ping=setInterval(()=>{
  for(const res of streams)if(!res.writableNeedDrain)res.write(': ping\n\n')
 },20000).unref()
 app.get('/api/restart-notice',async(req,res)=>{
  res.set('Cache-Control','no-store')
  if(Date.now()-checkedAt>=pollMs)await update()
  res.json({active})
 })
 app.get('/api/restart-notice/events',async(req,res)=>{
  res.set('Cache-Control','no-store, no-transform')
  if(req.method!=='GET'||closing)return res.sendStatus(204)
  if(!streams.size||Date.now()-checkedAt>=pollMs)await update()
  if(res.destroyed)return
  if(closing)return res.sendStatus(204)
  res.set({'Content-Type':'text/event-stream; charset=utf-8','X-Accel-Buffering':'no'})
  streams.add(res)
  res.once('close',()=>streams.delete(res))
  send(res)
 })
 return async()=>{
  closing=true
  clearInterval(poll)
  clearInterval(ping)
  for(const res of streams)res.end()
  streams.clear()
  await pending
 }
}
