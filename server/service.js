import http from 'node:http'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import express from 'express'
import {Server} from 'socket.io'
import {MongoClient} from 'mongodb'
import {setupAuth} from './auth.js'
import {Match} from './match.js'
import {detectDevice} from './device.js'
import {MAX_PLAYERS} from '../shared/catalog.js'

const publicDir=fileURLToPath(new URL('../public/',import.meta.url))
const previewHost=process.env.CODEX_PREVIEW_HOST
const expected=process.env.PUBLIC_ORIGIN?new URL(process.env.PUBLIC_ORIGIN).origin:null
function originAllowed(req){
 const {origin,host}=req.headers
 if(!origin)return req.headers['sec-fetch-site']!=='cross-site'
 if(expected)return origin===expected
 return origin==='https://'+host||origin==='http://'+host||Boolean(previewHost&&origin==='https://'+previewHost)
}
export async function createService({uri=process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/robledo',database}={}){
 const mongo=new MongoClient(uri,{serverSelectionTimeoutMS:8000,maxPoolSize:12})
 await mongo.connect()
 const db=mongo.db(database||process.env.MONGODB_DB||undefined)
 const app=express()
 const hops=Number(process.env.TRUST_PROXY||0)
 if(Number.isInteger(hops)&&hops>0)app.set('trust proxy',hops)
 app.disable('x-powered-by')
 app.use((req,res,next)=>{
  res.set('X-Content-Type-Options','nosniff')
  res.set('Referrer-Policy','same-origin')
  if(req.method!=='GET'&&req.method!=='HEAD'&&!originAllowed(req))return res.status(403).json({error:'Origen no autorizado.'})
  next()
 })
 const auth=await setupAuth(app,db)
 const server=http.createServer(app)
 const io=new Server(server,{serveClient:false,pingInterval:10000,pingTimeout:20000,maxHttpBufferSize:8192,
  allowRequest:(req,next)=>next(null,originAllowed(req))})
 const clients=new Map(),pending=new Set()
 const match=new Match({
  emit:(event,data)=>io.emit(event,data),
  tell:(id,event,data)=>clients.get(id)?.emit(event,data),
  record:(...args)=>{
   const task=auth.record(...args).catch(e=>console.error('No se pudieron guardar estadísticas',e.name)).finally(()=>pending.delete(task))
   pending.add(task)
  }
 })
 const archive=fileURLToPath(new URL('../../../output/Robledo-Online.zip',import.meta.url))
 const downloadable=()=>Boolean(previewHost&&existsSync(archive))
 app.get('/api/status',(req,res)=>res.set('Cache-Control','no-store').json({
  players:clients.size,max:MAX_PLAYERS,archive:downloadable()
 }))
 app.get('/api/players',async(req,res)=>{
  res.set('Cache-Control','no-store')
  if(!await auth.identify(req))return res.status(401).json({error:'Inicia sesión para ver los jugadores.'})
  res.json(match.roster())
 })
 app.get('/api/download',(req,res)=>downloadable()?res.download(archive,'Robledo-Online.zip'):res.sendStatus(404))
 app.get('/health',async(req,res)=>{
  await db.command({ping:1})
  res.json({ok:true})
 })
 app.use(express.static(publicDir,{setHeaders:(res,file)=>{
  // esbuild gives each texture and model a new URL when its contents change.
  const hashedAsset=/[\\/]relief[\\/][\w-]+-[A-Z0-9]{8}\.(jpg|glb)$/i.test(file)
  res.set('Cache-Control',hashedAsset?'public, max-age=31536000, immutable':'no-cache')
 }}))
 app.use((err,req,res,next)=>{
  console.error('Error de servicio',err.name)
  res.status(503).json({error:'Servicio temporalmente no disponible.'})
 })
 io.use(async(socket,next)=>{
  try{
   const user=await auth.identify(socket.request,{forMatch:true})
   if(!user)return next(new Error('Vuelve a iniciar sesión.'))
   if(clients.has(user.id))return next(new Error('Esta cuenta ya está jugando. Usa otra cuenta o sal de la otra partida.'))
   if(clients.size>=MAX_PLAYERS)return next(new Error('Sala completa. Vuelve en unos instantes.'))
   socket.data.user=user
   next()
  }catch{next(new Error('No se ha podido validar la sesión.'))}
 })
 const terminate=(s,reason)=>{
  s.emit('end',reason)
  s.disconnect(true)
 }
 auth.events.on('revoke',key=>{
  for(const s of clients.values())if(auth.sessionKey(s.request)===key)terminate(s,'Sesión cerrada.')
 })
 io.on('connection',socket=>{
  const user=socket.data.user
  let p
  match.now=Date.now()
  const device=detectDevice(socket.request.headers,socket.handshake.auth)
  try{p=match.join(user,device)}catch(err){terminate(socket,err.message);return}
  clients.set(p.id,socket)
  const {id}=p
  socket.emit('welcome',{serverTime:Date.now(),me:match.privateState(p),players:[...match.players.values()].map(q=>match.publicState(q)),
    loot:match.listLoot(),crowd:match.traffic.snapshot()})
  let quota=110,stamp=Date.now()
  function allow(cost){
   const t=Date.now()
   quota=Math.min(110,quota+Math.max(0,t-stamp)*.082)-cost;stamp=t
   if(quota< -100)terminate(socket,'Demasiados mensajes.')
   return quota>=0&&socket.connected
  }
  socket.on('input',v=>{if(allow(1))match.input(p,v)})
  socket.on('action',v=>{if(allow(2))match.action(p,v)})
  socket.on('leave',()=>{if(!p.dead)match.leave(p);socket.disconnect(true)})
  socket.on('disconnect',()=>{
   if(clients.get(id)===socket){clients.delete(id);match.disconnect(p)}
  })
 })
 let frame=0,last=Date.now(),version=-1,rosterVersion=-1
 const loop=setInterval(()=>{
  const now=Date.now(),dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now
  if(!match.players.size&&version===match.version&& ![...match.loot.values()].some(l=>l.respawn||l.expires))return
  match.step(dt,now)
  if(!clients.size)return
  // Reliable, event-driven updates. Never repeat profile data at 20 Hz.
  if(match.rosterVersion!==rosterVersion){rosterVersion=match.rosterVersion;io.emit('roster',match.roster())}
  if(match.version!==version){version=match.version;io.emit('loot',match.listLoot())}
  frame++
  // Separate volatile sends so crowd traffic cannot displace player snapshots.
  if(frame%4===1)io.volatile.emit('crowd',match.traffic.snapshot())
  if(frame%2===0){
   const players=[...match.players.values()].map(p=>match.publicState(p))
   for(const p of match.online)clients.get(p.id)?.volatile.emit('state',{me:match.privateState(p),players})
  }
 },25)
 const check=setInterval(()=>{
  for(const s of clients.values()){
   auth.identify(s.request).then(user=>{
    if(!user&&s.connected)terminate(s,'Tu sesión ha caducado.')
   }).catch(()=>{if(s.connected)terminate(s,'No se ha podido verificar la sesión.')})
  }
 },60000)
 async function close(){
  clearInterval(loop);clearInterval(check)
  await new Promise(resolve=>io.close(resolve))
  await Promise.allSettled([...pending]);await mongo.close()
 }
 return {app,server,match,db,close}
}
