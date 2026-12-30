import express from 'express'
import {limiter} from './auth.js'
import {LIMIT_MS} from '../shared/forage.js'
import {LIMIT_MS as FAIR_MS} from '../shared/fiesta.js'
import {soloMissionKinds} from './wineProgress.js'

// El cliente no controla la duración de la partida. Si falta un latido,
// no contar como juego toda una noche con la pestaña suspendida.
const maxGap=100000
const events=['play','tick','pause','finish','mission','complete']

export async function setupSoloActivity(app,db,auth,clients,publicRewards,online){
 const sessions=db.collection('soloActivity')
 await sessions.createIndex({userId:1,startedAt:-1,_id:-1})
 const limit=limiter()
 const router=express.Router()
 // La partida individual solo puede gastar en un intento de feria en curso.
 // La identidad, el importe y el recibo de ese intento los fija el servidor.
 router.post('/fine',express.json({limit:'512b'}),async(req,res)=>{
  const {id,userId,attempt}=req.body??{}
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||!Number.isSafeInteger(attempt))return res.sendStatus(400)
  const user=await auth.identify(req)
  if(!user||user.id!==userId)return res.sendStatus(401)
  if(limit(user.id,60,60000))return res.sendStatus(429)
  if(clients.has(user.id))return res.sendStatus(409)
  const active=await sessions.findOne({_id:user.id+':'+id,status:'active','attempt.kind':'fiesta','attempt.seq':attempt},
   {projection:{_id:1}})
  if(!active)return res.sendStatus(409)
  const {coins,reward}=await publicRewards.fine(user.id,Date.now(),'solo-'+id+'-'+attempt)
  res.json({...reward,coins})
 })
 router.post('/',express.json({limit:'512b'}),async(req,res)=>{
  const {id,userId,seq,event,kind,elapsed}=req.body??{}
  const mission=event==='mission'||event==='complete'
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||!Number.isSafeInteger(seq)||seq<1||
   !events.includes(event)||mission&&!soloMissionKinds.includes(kind)||
   event==='complete'&&(!Number.isSafeInteger(elapsed)||elapsed<1||kind==='forage'&&elapsed>LIMIT_MS||kind==='fiesta'&&elapsed>FAIR_MS)){
   return res.sendStatus(400)
  }
  const user=await auth.identify(req,{forRoster:true})
  if(!user)return res.sendStatus(401)
  if(user.id!==userId)return res.sendStatus(403)
  const retry=limit(user.id,60,60000)
  if(retry)return res.set('Retry-After',String(retry)).sendStatus(429)
  const now=Date.now()
  const status=event==='pause'?'paused':event==='finish'?'finished':'active'
  const canStart=event==='play'||event==='tick'
  // El número de secuencia impide contabilizar un reintento o volver a
  // abrir una partida tras recibir un mensaje atrasado de otra pestaña.
  const filter={_id:user.id+':'+id,seq:{$lt:seq},status:mission?'active':{$ne:'finished'}}
  if(mission&&(kind==='birds'||kind==='nava'))filter['missions.kind']={$ne:kind}
  const lastAt=status==='active'?now:{$cond:[{$eq:['$status','paused']},'$lastAt',now]}
  const delta={$cond:[{$eq:['$status','active']},{$min:[maxGap,{$max:[0,{$subtract:[now,'$lastAt']}]}]},0]}
  const durationMs={$add:[{$ifNull:['$durationMs',0]},delta]}
  const fields={userId:user.id,mode:'solo',seq,status,lastAt,durationMs,
   startedAt:{$ifNull:['$startedAt',now]},endedAt:status==='active'?null:lastAt,
   missions:{$ifNull:['$missions',[]]}}
  if(event==='mission')fields.attempt={kind,start:durationMs,...(kind==='fiesta'&&{seq})}
  if(event==='complete'){
   // El tiempo mostrado por la simulación omite pausas y, en la mini,
   // el desenlace. Debe caber en el tiempo activo del intento, con margen
   // para el viaje de los dos mensajes. No afecta al saldo ni al progreso.
   filter['attempt.kind']=kind
   filter['missions.2047']={$exists:false}
   filter.$expr={$lte:[elapsed,{$add:[{$subtract:[durationMs,'$attempt.start']},2000]}]}
   fields.missions={$concatArrays:['$missions',[{kind,elapsed,at:now}]]}
   fields.attempt='$$REMOVE'
  }
  try{
   const result=await sessions.updateOne(filter,[{$set:fields}],{upsert:canStart})
   if(result.matchedCount||result.upsertedCount){
    online?.heartbeat({user,headers:req.headers,key:auth.sessionKey(req),networkTag:auth.networkTag?.(req),
     mode:'Individual',session:id,now,ttl:status==='active'?maxGap:0})
   }
  }catch(error){
   // Un inicio repetido no pasa el filtro de secuencia ni puede insertar
   // otra fila con el mismo identificador.
   if(error.code!==11000)throw error
  }
  res.status(204).end()
 })
 router.use((err,req,res,next)=>{
  if(err.status===400||err.status===413||err.status===415)return res.sendStatus(err.status)
  next(err)
 })
 app.use('/api/solo/activity',router)
}
