// Ejecutar desde la raíz con node tools/bandwidth.cjs both 60 move
// [both|legacy|current] [segundos] [move|idle|combat|all] [semilla] [5,6] [public,duel]
// Cuenta TODOS los mensajes de la sala con el codificador que usa Socket.IO.
// Añade prefijo Engine.IO y cabecera de trama WebSocket sin máscara. No estima
// TLS, TCP, subidas, pings, paquetes descartados, MongoDB, HTTP ni CDN.
const {buildSync}=require('esbuild')
const {Encoder,PacketType}=require('socket.io-parser')
const {strict:assert}=require('node:assert')
const encoder=new Encoder()
const [protocol='both',duration='60',profile='move',seed='4231',counts='5,6',modes='public,duel']=process.argv.slice(2)
const seconds=Number(duration),warmup=10
assert(Number.isInteger(seconds)&&seconds>0&&seconds+warmup<600)
assert(['both','legacy','current'].includes(protocol))
assert(['move','idle','combat','all'].includes(profile))
const bundle=buildSync({entryPoints:['server/rooms.js'],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text
const init=new Function('module','require','Math','Date',bundle)
const round=x=>Number(x.toFixed(3))
function frames(event,args){
 const payload=encoder.encode({type:PacketType.EVENT,nsp:'/',data:[event,...args]})
 let bytes=0
 for(const part of payload){
  const n=typeof part==='string'?1+Buffer.byteLength(part):part.byteLength
  bytes+=n+(n<126?2:n<65536?4:10)
 }
 return bytes
}
async function trial(mode,count,version,behavior){
 let now=1797400000000,randomSeed=Number(seed)
 const random=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296)
 const fixedMath=Object.assign(Object.create(Math),{random})
 class GameClock extends Date{static now(){return now}}
 const module={exports:{}}
 const gameCrypto={...require('node:crypto'),randomInt:max=>Math.floor(random()*max)}
 init(module,id=>id==='node:crypto'?gameCrypto:require(id),fixedMath,GameClock)
 const receipt=async()=>({coins:48,day:3,amount:0})
 const rooms=module.exports.createRooms(()=>{},()=>{},()=>{},{daily:receipt,kill:receipt,secret:receipt,echato:receipt})
 let data={},startup=true,startupBytes=0,steps=0
 const sockets=Array.from({length:count},(_,i)=>{
  const handlers={}
  const socket={
   id:'s'+i,connected:true,request:{headers:{}},
   handshake:{auth:{mode,...(version&&{frames:version})}},
   data:{user:{id:'65896f80ece4cdeb63cc00a'+i,name:'Jugador'+(i+1),level:4,
    avatar:{body:i%2,hair:i+1,hairColor:3,skin:2,outfit:i,glasses:1}}},
   on(name,cb){handlers[name]=cb;return this},
   send(name,...args){handlers[name](...args)},
   emit(event,...args){
    const bytes=frames(event,args)
    if(startup){startupBytes+=bytes;return true}
    const stat=data[event]??={bytes:0,n:0}
    stat.bytes+=bytes
    stat.n++
    return true
   }
  }
  socket.volatile=socket
  rooms.enter(socket)
  return socket
 })
 if(mode==='duel'){
  for(const s of sockets)s.send('duel:ready')
  sockets[0].send('duel:start')
 }
 const room=sockets[0].data.room
 assert(room&&room.sockets.size===count)
 await room.match.publicCoins?.flush()
 for(const s of sockets){
  const p=s.data.player
  p.weapons[0]={id:'rifle',mag:30}
  p.weapons[1]={id:'pistol',mag:12}
  p.bag={light:30,heavy:90,bandage:2}
  p.armor=55
 }
 startup=false
 for(let k=0;k<(seconds+warmup)*40;k++){
  if(k===warmup*40){data={};steps=0}
  now+=25
  const old=sockets.map(({data:{player:p}})=>[p.x,p.z])
  if(k%2===0)for(let i=0;i<count;i++){
   const s=sockets[i],t=k/40+i,move=behavior!=='idle'
   s.send('input',{forward:move?1:0,right:move?.35*Math.sin(1.37*t):0,
    yaw:move?.52*t+.62*Math.sin(1.52*t):0,pitch:move?.16*Math.sin(.82*t):0,
    run:move&&Math.floor(t/2)%3===1,firing:behavior==='combat'&&t%5<.4})
   if(behavior==='combat'&&t%5>=1&&t%5<1.05)s.send('action',{type:'reload'})
  }
  room.tick(now,.025)
  for(let i=0;i<count;i++){
   const p=sockets[i].data.player
   if(Math.hypot(p.x-old[i][0],p.z-old[i][1])>.001)steps++
  }
 }
 const total=Object.values(data).reduce((sum,s)=>sum+s.bytes,0)
 const perSecond=total/(seconds*count)
 const events=Object.fromEntries(Object.entries(data).map(([name,s])=>[name,
  {kBps:round(s.bytes/(seconds*count*1000)),Hz:round(s.n/(seconds*count))}]))
 console.log(JSON.stringify({mode,count,version,behavior,seconds,warmup,seed,movingPct:round(100*steps/(seconds*40*count)),
  MBhPlayer:round(perSecond*3600/1e6),GBRoom6h:round(perSecond*3600*6*count/1e9),
  connectKB:round(startupBytes/(count*1000)),events}))
 return total
}
;(async()=>{
 const {FRAME_VERSION}=await import('../shared/stateFrames.js')
 for(const behavior of profile==='all'?['move','idle','combat']:[profile])
 for(const mode of modes.split(','))
 for(const count of counts.split(',').map(Number)){
  assert(['public','duel'].includes(mode)&&Number.isInteger(count)&&count>=(mode==='duel'?2:1)&&count<=24)
  if(protocol==='both'){
   const before=await trial(mode,count,0,behavior),after=await trial(mode,count,FRAME_VERSION,behavior)
   console.log(JSON.stringify({mode,count,behavior,reductionPct:round((1-after/before)*100)}))
  }else await trial(mode,count,protocol==='legacy'?0:FRAME_VERSION,behavior)
 }
})().catch(error=>{console.error(error);process.exitCode=1})
