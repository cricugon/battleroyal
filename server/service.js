import http from 'node:http'
import {fileURLToPath} from 'node:url'
import {existsSync} from 'node:fs'
import express from 'express'
import {Server} from 'socket.io'
import {MongoClient,ObjectId} from 'mongodb'
import {setupAuth} from './auth.js'
import {AccountSuspended,setupSuspensions} from './suspensions.js'
import {setupReports} from './playerReports.js'
import {setupHistory} from './history.js'
import {setupWallet} from './walletHistory.js'
import {setupSoloActivity} from './soloActivity.js'
import {setupActivityInbox} from './activityInbox.js'
import {setupRestartNotice} from './restartNotice.js'
import {setupPanel} from './panel.js'
import {setupStore} from './store.js'
import {setupSalesBank} from './salesBank.js'
import {StoreCounter} from './storeCounter.js'
import {soloStore} from './soloStore.js'
import {setupKart} from './kart.js'
import {raceRewards} from './kartGrid.js'
import {setupPigFarm} from './pigFarm.js'
import {setupVega} from './vega.js'
import {setupWoodTools} from './woodTools.js'
import {quarryBank} from './quarry.js'
import {returnOffer,returnPlot} from './plotReturn.js'
import {setupWineRecovery} from './wineRecovery.js'
import {setupFleet} from './fleetRecovery.js'
import {setupLynxQuota,setupLynxBait} from './lynxQuota.js'
import {createRooms} from './rooms.js'
import {setupRewards} from './rewards.js'
import {setupPublicRewards} from './publicRewards.js'
import {staticFiles} from './staticFiles.js'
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
 const auth=await setupAuth(app,db,(id,key)=>{
  const active=clients.get(id)
  return active&&auth.sessionKey(active.request)===key
 },(req,id,switching)=>suspensions.check(req,id,switching))
 const history=await setupHistory(app,db,auth)
 const wallet=await setupWallet(app,db,auth)
 const server=http.createServer(app)
 const io=new Server(server,{serveClient:false,pingInterval:10000,pingTimeout:20000,maxHttpBufferSize:8192,
  allowRequest:(req,next)=>next(null,originAllowed(req))})
 const pending=new Set()
 const publicRewards=setupPublicRewards(db)
 const rooms=createRooms((...args)=>{
  const task=auth.record(...args).catch(e=>console.error('No se pudieron guardar estadísticas',e.name)).finally(()=>pending.delete(task))
  pending.add(task)
 },history.save,setupRewards(db),publicRewards,raceRewards(db.collection('users')))
 const {clients,online,publicRoom,duels,queue}=rooms
 const closeInbox=setupActivityInbox(app,auth,online)
 const {match}=publicRoom
 const fleet=match.fleet=setupFleet(db,match,()=>{
  // La versión nueva ya está aceptando jugadores. El cierre de transporte
  // conserva la sesión y permite al cliente volver a conectar.
  for(const socket of publicRoom.sockets.values())socket.conn.close()
 })
 match.inventory.write=(id,row)=>{
  const filter={_id:new ObjectId(id),$or:[{carried:null},{'carried.at':{$lt:row.at}}]}
  const changes={$set:{carried:row}}
  // Solo al pulsar Salir se pierde la leña suelta, nunca la almacenada
  // en muebles. El sello de la mochila hace idempotente el descuento.
  if(row.logsRev){
   changes.$set['wood.logs']=0
   changes.$inc={'wood.rev':1}
  }
  return db.collection('users').updateOne(filter,changes)
 }
 match.capture=history.capture
 match.wine.recovery=setupWineRecovery(db)
 const flushLynx=await setupLynxQuota(db,match.hunting.wild.lynxQuota)
 function refreshWallet(id){
  if(!match.players.has(id))return
  // Refrescar el saldo en su propia cola sin bloquear la del vendedor.
  match.publicCoins.board([id],async()=>({coins:{[id]:(await store.read(id)).coins}}))
   .catch(err=>console.error('No se pudo actualizar el saldo de la Vega',err.name))
 }
 const store=setupStore(db,refreshWallet)
 await store.recoverBoards()
 await store.recoverCotos()
 publicRoom.match.counter=new StoreCounter(publicRoom.match,store)
 match.sales=await setupSalesBank(db,match)
 match.rememberMarket=id=>{
  const task=db.collection('users').updateOne({_id:new ObjectId(id)},{$set:{marketSeen:true}})
   .catch(err=>console.error('No se pudo guardar la visita al mercadillo',err.name))
   .finally(()=>pending.delete(task))
  pending.add(task)
 }
 const flushBait=setupLynxBait(db,match)
 soloStore(app,auth,store,clients)
 await setupKart(app,db,auth,match,clients,online)
 match.pigs.store=await setupPigFarm(db,match)
 const retrySales=await setupVega(db,publicRoom.match,refreshWallet)
 const toolChanges=setupWoodTools(db,match)
 match.quarry.credit=quarryBank(db.collection('users'))
 await setupSoloActivity(app,db,auth,clients,publicRewards,online)
 await setupPanel(app,db,clients)
 const archiveName='Robledo-Royale.zip'
 const archives=[archiveName,'Robledo-Online.zip'].map(name=>fileURLToPath(new URL('../../../output/'+name,import.meta.url)))
 const findArchive=()=>previewHost&&archives.find(existsSync)
 app.get('/api/clock',(req,res)=>res.set('Cache-Control','no-store').json(Date.now()))
 app.get('/api/status',(req,res)=>res.set('Cache-Control','no-store').json({
  players:online.members().size,publicPlayers:publicRoom.sockets.size,
  waiting:queue.size,raceWaiting:rooms.grid.queue.size,max:MAX_PLAYERS,archive:Boolean(findArchive())
 }))
 app.get('/api/playing',async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req,{forEntry:true})
  if(!user)return res.status(401).json({error:'Vuelve a iniciar sesión.'})
  const plotReturn=user.plotReturnPending?await returnOffer(db.collection('users'),user.id):undefined
  const current=clients.get(user.id)
  if(!current){
   const room=rooms.duelSeat(user.id)?.room
   return res.json({active:null,plotReturn,...(room&&{duelId:room.id,remaining:room.endsAt-Date.now()})})
  }
  const {room,ticket}=current.data
  res.json({plotReturn,active:{mode:current.data.racing?'race':room?.id?'duel':room?'public':'queue',duelId:room?.id,ticket,
   sameSession:auth.sessionKey(req)===auth.sessionKey(current.request)}})
 })
 app.post('/api/plot-return',express.json({limit:'512b'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req,{forEntry:true})
  if(!user)return res.status(401).json({error:'Vuelve a iniciar sesión.'})
  if(!user.plotReturnPending)return res.status(409).json({error:'No tienes ninguna devolución pendiente.'})
  const {id}=user
  const result=await match.publicCoins.board([id],async()=>{
   const receipt=await returnPlot(db.collection('users'),match,id,req.body)
   return {coins:{[id]:receipt?.coins},receipt}
  })
  if(!result.receipt)return res.status(409).json({error:'Revisa las huertas y vuelve a elegir antes de entrar.'})
  res.json(result.receipt)
 })
 app.get('/api/players',async(req,res)=>{
  res.set('Cache-Control','no-store')
  if(!await auth.identify(req))return res.status(401).json({error:'Inicia sesión para ver los jugadores.'})
  res.json(online.snapshot())
 })
 const terminate=(s,reason)=>{
  s.emit('end',reason)
  s.disconnect(true)
 }
 function* connections(){
  for(const [id,s] of clients)if(s.connected){
   yield {id,key:s.data.networkTag,end:reason=>terminate(s,reason)}
  }
  for(const entry of online.httpPlayers(Date.now())){
   yield {id:entry.player.id,key:entry.networkTag,end:()=>online.revoke(entry.key)}
  }
 }
 const suspensions=await setupSuspensions(db,connections,app.get('trust proxy')||0)
 auth.networkTag=suspensions.tag
 setupReports(app,auth,suspensions)
 app.get('/api/download',(req,res)=>{
  const archive=findArchive()
  if(!archive)return res.sendStatus(404)
  res.download(archive,archiveName)
 })
 app.get('/health',async(req,res)=>{
  await db.command({ping:1})
  res.json({ok:true})
 })
 const closeRestartNotice=setupRestartNotice(app,db)
 app.use(await staticFiles(publicDir))
 app.use((err,req,res,next)=>{
  if(err instanceof AccountSuspended)return res.status(403).json({error:err.message,...err.data})
  console.error('Error de servicio',err.name)
  res.status(503).json({error:'Servicio temporalmente no disponible.'})
 })
 io.use(async(socket,next)=>{
  try{
   let user=await auth.identify(socket.request,{forMatch:true})
   if(!user)return next(new Error('Vuelve a iniciar sesión.'))
   if(user.plotReturnPending&&!['duel','race'].includes(socket.handshake.auth?.mode)){
    return next(new Error('Vuelve a la portada y elige qué huerta devolver al Ayuntamiento.'))
   }
   if(socket.handshake.auth?.mode==='race'&&!user.kartDone)return next(new Error('Consigue tu kart en «A ras de suelo» en El Cubillo.'))
   const reason=rooms.admission(user.id,socket.handshake.auth)
   if(reason)return next(new Error(reason))
   if(!['race','duel'].includes(socket.handshake.auth?.mode)){
    if(await fleet.enter()){
     // La anterior instancia puede haber guardado la posición y la
     // mochila mientras se entregaban los coches.
     user=await auth.identify(socket.request,{forMatch:true})
     if(!user)return next(new Error('Vuelve a iniciar sesión.'))
    }
    await match.inventory.trades.get(user.id)
    if(toolChanges.has(user.id))user.woodTool=await toolChanges.get(user.id)??user.woodTool
   }
   await suspensions.check(socket.request,user.id)
   socket.data.networkTag=suspensions.tag(socket.request)
   socket.data.user=user
   next()
  }catch(err){next(err instanceof AccountSuspended?err:new Error('No se ha podido validar la sesión.'))}
 })
 auth.events.on('revoke',key=>{
  online.revoke(key)
  for(const s of clients.values())if(auth.sessionKey(s.request)===key)terminate(s,'Sesión cerrada.')
 })
 auth.events.on('avatar',rooms.updateAvatar)
 io.on('connection',socket=>{
  const old=rooms.enter(socket)
  // Dos pestañas pueden compartir cookie. Cerrar la sesión anterior solo
  // cuando sea distinta de la que acaba de entrar.
  if(!old||auth.sessionKey(old.request)===auth.sessionKey(socket.request))return
  const task=auth.revoke(old.request).catch(e=>console.error('No se pudo cerrar la sesión anterior',e.name))
   .finally(()=>pending.delete(task))
  pending.add(task)
 })
 let last=Date.now()
 const loop=setInterval(()=>{
  const now=Date.now(),dt=Math.max(0,Math.min(.1,(now-last)/1000))
  last=now
  rooms.tick(now,dt)
  fleet.tick(now)
 },25)
 const check=setInterval(()=>{
  for(const s of clients.values()){
   auth.identify(s.request).then(user=>{
    if(!user&&s.connected)terminate(s,'Tu sesión ha caducado.')
   }).catch(err=>{
    if(s.connected)terminate(s,err instanceof AccountSuspended?err.message:'No se ha podido verificar la sesión.')
   })
  }
 },60000)
 let retry
 const payments=setInterval(()=>{
  retry??=Promise.all([
   wallet.flush().catch(err=>console.error('No se pudo archivar el extracto',err.name)),
   store.retryBoards((ids,pay)=>match.publicCoins.board(ids,pay))
    .catch(err=>console.error('No se pudo liquidar el bote del bar',err.name)),
   store.retryCotos().catch(err=>console.error('No se pudieron liquidar los cotos',err.name)),
   retrySales().catch(err=>console.error('No se pudieron completar las compras de huertas o solares',err.name))
  ]).finally(()=>{retry=null})
 },15000)
 async function close(){
  closeInbox()
  clearInterval(loop);clearInterval(check);clearInterval(payments)
  fleet.freeze()
  if(match.board)match.board.shutdown=true
  await Promise.all([closeRestartNotice(),suspensions.close(),new Promise(resolve=>io.close(resolve))])
  await retry
  await rooms.close()
  await flushBait()
  await match.inventory.flush()
  await fleet.flush()
  await Promise.all([...pending,...toolChanges.values(),...match.quarry.pending.values(),history.flush(),match.wine.recovery.flush(),match.wood?.bank?.flush(),flushLynx()])
  // La última tala puede haber confirmado su XP al vaciar el banco de chopos.
  await match.publicCoins.flush()
  try{await store.closeBoards()}finally{await mongo.close()}
 }
 return {app,server,match,duels,db,close}
}
