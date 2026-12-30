import express from 'express'
import {ObjectId} from 'mongodb'
import {limiter} from './auth.js'
import {reportBanHours,reportThreshold,reportWindowHours} from '../shared/reportRules.js'

const hour=3600000
const reason=reportThreshold+' reportes de jugadores distintos en menos de una hora'

// Una sola fila por destino. Hasta alcanzar el umbral solo contiene los votos
// y su caducidad. El cuarto voto la convierte en una suspensión en la misma
// escritura, sin un intervalo en el que un reinicio pueda perder la orden.
export async function recordReport(orders,targetId,reporter,networks,now=new Date()){
 const _id=new ObjectId(targetId),cutoff=now-reportWindowHours*hour
 for(let attempt=0;attempt<=reportThreshold;attempt++){
  const row=await orders.findOne({_id})
  if(row&&(row.permanent||row.until>now||(!row.until&&(row.requestedAt||row.durationMs))))return 'blocked'
  const reports=(row?.reports??[]).filter(r=>r.at>cutoff)
  if(reports.some(r=>r.by===reporter))return 'duplicate'
  reports.push({by:reporter,at:now})
  const suspend=reports.length>=reportThreshold
  const next=suspend?
   {_id,requestedAt:now,startedAt:now,until:new Date(+now+reportBanHours*hour),blockIp:true,networks,reason}:
   {_id,reports,reportExpiry:new Date(+now+reportWindowHours*hour)}
  if(!row){
   try{await orders.insertOne(next)}
   catch(error){if(error.code===11000)continue;throw error}
  }else{
   // Si se adelantó otro reporte o un moderador, releer antes de decidir.
   const filter={_id,permanent:{$ne:true},requestedAt:row.requestedAt??null,
    until:row.until??null,durationMs:row.durationMs??null,reports:row.reports??null}
   if(!(await orders.replaceOne(filter,next)).matchedCount)continue
  }
  return suspend?'suspended':'accepted'
 }
 throw new Error('No se pudo confirmar el reporte concurrente.')
}

export function setupReports(app,auth,suspensions){
 const attempt=limiter()
 app.post('/api/report',express.json({limit:'512b'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  if(!user)return res.status(401).json({error:'Inicia sesión para reportar.'})
  const {targetId,userId}=req.body??{}
  if(userId!==undefined&&userId!==user.id)return res.status(403).json({error:'Ha cambiado tu sesión. Abre otra vez la lista.'})
  if(typeof targetId!=='string'||!/^[a-f0-9]{24}$/.test(targetId)||targetId===user.id)
   return res.status(400).json({error:'Selecciona a otro jugador de la lista.'})
  const wait=attempt(user.id,12,60000)
  if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:'Espera unos segundos antes de reportar otra vez.'})
  const result=await suspensions.report(targetId,user.id)
  if(result==='offline'||result==='blocked')return res.status(409).json({error:'Ese jugador ya no está en línea.'})
  res.json(result==='duplicate'?{duplicate:true}:{ok:true})
 })
}
