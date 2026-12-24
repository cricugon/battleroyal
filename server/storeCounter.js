import express from 'express'
import {limiter} from './auth.js'
import {atCounter} from '../shared/superM.js'
import {load} from '../shared/catalog.js'
import {still} from '../shared/motion.js'

const unavailable='Acércate a la caja de Súper M.'
const eligible=p=>p?.connected&&!p.dead&&!p.team&&!p.bot&&!p.vehicle&&!p.cinematic&&!p.vault&&!p.jump&&atCounter(p)

// Un solo mostrador por sala. La reserva se adquiere antes de la primera
// espera de Mongo. Una operación ya aceptada termina aunque se cierre el menú.
export class StoreCounter{
 constructor(match,store){
  this.match=match
  this.store=store
 }
 close(p,notice){
  if(this.owner!==p)return
  this.owner=null
  if(notice)this.match.tell(p.id,'storeClosed',notice)
 }
 step(){
  const p=this.owner
  if(!p||p.trading)return
  if(!eligible(p))this.close(p,unavailable)
  else if(this.match.now>=this.until)this.close(p,'El tendero ha quedado libre por inactividad.')
 }
 request(p,command,order,reply){
  if(command==='close'){this.close(p);return}
  if(typeof reply!=='function')return
  const reject=error=>reply({error,closed:this.owner!==p})
  if(command!=='open'&&command!=='trade'||!eligible(p))return reject(unavailable)
  if(this.owner&&this.owner!==p)return reject('Tendero ocupado')
  if(p.trading)return reject('Espera a que termine el pedido.')
  if(command==='trade'&&this.owner!==p)return reject('Vuelve a hablar con el tendero.')
  this.owner=p
  p.trading=true
  p.input=still()
  p.vx=p.vz=p.reloadAt=0
  // Serializar respecto al bono diario y a los abonos pendientes de misiones.
  // El comercio no se cuenta como premio de la partida.
  this.match.publicCoins.credit(p,'store',async token=>{
   const reward=command==='open'?await this.store.read(p.id,p):await this.store.trade(p.id,order,p,token)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   p.trading=false
   // Un guardado desde otra pestaña pudo llegar mientras se procesaba el pedido.
   if(p.pendingDisabled){
    if(result)result.disabledUpgrades=p.pendingDisabled
    else this.match.setUpgrades(p,p.storeUpgrades,p.pendingDisabled)
    delete p.pendingDisabled
   }
   if(result)this.match.setUpgrades(p,result.storeUpgrades,result.disabledUpgrades)
   if(p.spillAfterTrade){
    delete p.spillAfterTrade
    this.match.spill(p)
   }
   if(!result){
    this.close(p)
    return reject('No se pudo confirmar la operación. Revisa tu saldo.')
   }
   if(this.owner!==p)return reject('El mostrador se ha cerrado.')
   this.until=this.match.now+90000
   reply({...result,bag:{...p.bag},weight:load(p)})
  })
 }
}

// En Individual el mundo y la munición ilimitada residen en el dispositivo.
// La cuenta solo puede adquirir accesorios permanentes, sin acreditar ingresos.
export function soloStore(app,auth,store,clients){
 const rate=limiter()
 app.post('/api/solo/store',express.json({limit:'512b'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  if(!user||user.id!==req.body?.userId)return res.status(401).json({error:'Vuelve a entrar con tu cuenta.'})
  const wait=rate(user.id,30,60000)
  if(wait)return res.status(429).json({error:'Espera unos segundos antes de continuar.'})
  if(clients.has(user.id))return res.status(409).json({error:'Sal de la partida multijugador antes de comprar en Individual.'})
  const {order}=req.body
  res.json(order==null?await store.read(user.id):await store.trade(user.id,order))
 })
}
