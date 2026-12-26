import express from 'express'
import {limiter} from './auth.js'
import {setupFarms} from './farms.js'
import {inVega,plotAt} from '../shared/vega.js'
import {travelPoint,atTurn} from '../shared/vegaTravel.js'
import {isAtNotice} from '../shared/townHall.js'
import {placeAtTable} from './barTable.js'
import {canMove,floorY} from '../shared/physics.js'

const invalid={error:'No puedes hacer eso aquí.'}
const failure={error:'No se pudo confirmar. Vuelve a consultar la huerta.'}

export async function setupVega(app,db,auth,clients,match){
 const gardens=await setupFarms(db),rate=limiter()
 // Individual usa la misma cuenta. Nunca se acepta saldo, inventario,
 // tiempo de crecimiento ni una lista de parcelas enviada por el navegador.
 app.post('/api/solo/vega',express.json({limit:'2kb'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  const q=req.body
  if(!user||user.id!==q?.userId)return res.status(401).json({error:'Inicia sesión para cuidar tus huertas.'})
  if(clients.has(user.id))return res.status(409).json({error:'Cierra primero la partida multijugador.'})
  if(rate(user.id,360,60000))return res.status(429).json({error:'Espera unos segundos antes de continuar.'})
  const id=user.id
  if(q.type==='near'&&Number.isFinite(q.z))return res.json(await gardens.nearby(q.z,q.known))
  if(q.type==='list'||q.type==='travel'){
   const state=await gardens.catalogue(id)
   if(q.type==='travel'&&q.to!=='vega'&&q.to!=='town'&&!state.owned.includes(q.to)){
    return res.status(403).json(invalid)
   }
   return res.json(state)
  }
  if(q.type==='buy')return res.json(await gardens.buy(id,q))
  if(q.type==='field')return res.json(await gardens.field(id,q))
  res.status(400).json(invalid)
 })
 match.vega=async(p,q,reply)=>{
  if(!q||!p?.connected||p.bot||p.dead||p.trading||p.team||match.duel||p.vehicle||p.cinematic)return reply(invalid)
  const id=p.id,local=inVega(p.x,p.z)
  if(q.type==='near'&&local){
   try{return reply(await gardens.nearby(p.z,q.known))}
   catch{return reply(failure)}
  }
  if(p.vegaBusy)return reply({error:'Espera a que termine tu solicitud.'})
  p.vegaBusy=true
  try{
   if(q.type==='field'&&local&&plotAt(p.x,p.z)?.id===q.plot){
    if(q.action&&(p.jump||p.vault||p.smoke||p.deck!=null))return reply(invalid)
    const result=await gardens.field(id,q,p)
    if(q.action&&!result.error)p.farmGesture={action:q.action,started:match.now}
    return reply(result)
   }
   if(q.type==='travel'){
    if(match.missionFor(p))return reply({error:'Termina o cancela el encargo antes de viajar.'})
    if(!local&&!atTurn(p))return reply(invalid)
    const result=await gardens.catalogue(id)
    const dest=travelPoint(p,q.to,result.owned)
    if(!dest||!p.connected||p.trading||match.missionFor(p))return reply(invalid)
    const point={...dest,deck:null,vault:null,tunnel:false,pitch:0}
    // Deja el vehículo en Robledo y evita reaparecer dentro de él.
    if(q.to==='town'){
     const x=point.x,z=point.z
     let found=false
     for(let r=0;r<=5&&!found;r++)for(let a=0;a<8;a++){
      point.x=x+r*Math.sin(a*Math.PI/4)
      point.z=z+r*Math.cos(a*Math.PI/4)
      if(canMove(point,point.x,point.z)&&!match.carAt(point.x,point.z)){found=true;break}
     }
     if(!found)return reply({error:'La salida está ocupada. Inténtalo en un momento.'})
    }
    point.y=floorY(point)
    placeAtTable(p,point)
    p.vegaOwned=result.owned
    return reply({...result,point})
   }
   if(q.type==='list'&&(local||isAtNotice(p)))return reply(await gardens.catalogue(id))
   if(q.type==='buy'&&isAtNotice(p)){
    // Compartir cola con los pagos de misiones y los comercios.
    const result=await match.publicCoins.board([id],async()=>{
     const receipt=await gardens.buy(id,q)
     return {coins:{[id]:receipt.coins},receipt}
    })
    return reply(result.receipt)
   }
   reply(invalid)
  }catch{reply(failure)}
  finally{delete p.vegaBusy}
 }
}
