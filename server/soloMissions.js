import express from 'express'
import {randomUUID} from 'node:crypto'
import {beginMowing,advanceMowing,unloadMowing,createMower,INTRO_MS,OUTRO_MS,TOTAL} from '../shared/mowing.js'

// Individual no tiene un socket de partida. Se reconstruye el avance a
// partir de las pasadas que cortaron algún sector y la parada de descarga.
// No se recibe saldo, porcentaje, número de victorias ni XP del navegador.
export function verifyMowing(path,elapsed,wallTime,skipped={}){
 if(!Array.isArray(path)||path.length>TOTAL+1||!Number.isFinite(elapsed)||elapsed>wallTime+1500)return false
 if(!skipped||typeof skipped!=='object'||Array.isArray(skipped))return false
 const {intro=INTRO_MS,outro=OUTRO_MS}=skipped
 if(!Number.isFinite(intro)||intro<0||intro>INTRO_MS||!Number.isFinite(outro)||outro<0||outro>OUTRO_MS)return false
 const m=beginMowing(0,'solo'),car=createMower('solo')
 m.skipped={intro,outro}
 advanceMowing(m,intro)
 let last=intro
 for(const point of path){
  if(!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite))return false
  const [time,x,z]=point
  if(time<last||time>elapsed-outro+1||Math.hypot(car.x-x,car.z-z)>(time-last)*.0052+.01)return false
  Object.assign(car,{x,z,speed:1})
  if(m.phase==='unload'){
   if(!unloadMowing(m,time,car))return false
  }else{
   const count=m.count
   advanceMowing(m,time,car,true)
   if(count===m.count)return false
  }
  last=time
 }
 return m.phase==='outro'&&elapsed-m.since>=outro-1
}

export function setupSoloMissions(app,auth,rewards,clock=Date.now){
 const runs=new Map()
 const route='/api/missions/mowing'
 app.post(route,express.json({limit:'48kb'}),async(req,res)=>{
  const user=await auth.identify(req)
  if(!user)return res.sendStatus(401)
  const now=clock()
  if(req.body?.action==='start'){
   for(const [id,r] of runs)if(r.expires<now)runs.delete(id)
   const run={token:randomUUID(),start:now,expires:now+86400000}
   runs.set(user.id,run)
   return res.json({token:run.token})
  }
  const run=runs.get(user.id)
  if(!run||req.body?.token!==run.token||run.expires<now)return res.sendStatus(409)
  const {path,elapsed,skipped}=req.body
  if(!verifyMowing(path,elapsed,now-run.start,skipped))return res.sendStatus(400)
  // El mismo recibo sirve si se pierde la respuesta de fin de misión.
  run.payment??=rewards.mowing(user.id,now,run.token,Math.round(elapsed))
  try{
   const {reward}=await run.payment
   res.json(reward)
  }catch{
   run.payment=null
   res.sendStatus(503)
  }
 })
}
