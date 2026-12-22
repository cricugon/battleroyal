import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient} from 'mongodb'
import {io} from 'socket.io-client'
import {createService} from '../dist/service.mjs'
import {Match} from '../dist/match.mjs'
import {MatchLog} from '../server/matchLog.js'

const uri=process.env.MONGO_TEST_URI

test('La moneda secreta cambia de sitio tras una hora con la sala vacía y solo se abona al recogerla',async()=>{
 const credits=[]
 const m=new Match({now:12000,crowd:false,publicRewards:{
  secret:async(id,now)=>{
   credits.push([id,now])
   return {coins:1,amount:1,day:1}
  }
 }})
 const hidden=m.publicCoins.hidden,first={...hidden.current}
 const deadline=m.now+3600000
 m.step(.025,deadline-1)
 assert.deepEqual(hidden.current,first)
 m.step(.025,deadline)
 await m.publicCoins.flush()
 const {id,x,y,z}=hidden.current
 assert.notEqual(id,first.id)
 assert.notDeepEqual([x,z],[first.x,first.z])
 assert.deepEqual(credits,[])

 const p=m.join({id:'a',name:'Ana'})
 // Usar la posición exacta del escondite, incluso en tejados inclinados.
 Object.assign(p,{x,y,z})
 m.publicCoins.collect([p],deadline+25)
 await m.publicCoins.flush()
 assert.deepEqual(credits,[[p.id,deadline+25]])
 assert.equal(p.wallet,1)
 assert.equal(m.privateState(p).coinReward.kind,'secret')
 assert.notEqual(hidden.current.id,id)
})

test('Echato da una moneda en cada vida y solo el jugador real guarda estadísticas',async()=>{
 const receipts=new Set(),records=[],rows=[]
 const history=new MatchLog(row=>rows.push(row))
 let attempts=0
 const m=new Match({crowd:false,echato:true,history,record:(...args)=>records.push(args),publicRewards:{
  echato:async(id,now,token)=>{
   assert.equal(id,'a')
   const amount=receipts.has(token)?0:1
   receipts.add(token)
   if(++attempts===1)throw new Error('Respuesta perdida tras guardar la moneda')
   return {coins:receipts.size,amount,day:1}
  }
 }})
 const player=m.join({id:'a',name:'Ana'})
 history.join(player)
 history.join(m.echato)
 for(let n=1;n<=2;n++){
  assert.ok(m.eliminate(m.echato,player,'pistol',player.life))
  assert.equal(m.eliminate(m.echato,player,'pistol',player.life),false)
  await m.publicCoins.flush()
  assert.equal(player.wallet,n)
  const {coinReward}=m.privateState(player)
  assert.equal(coinReward.kind,'echato')
  assert.equal(coinReward.amount,1)
  assert.ok(receipts.has(coinReward.id))
  m.now+=60000
  m.spawnEchato()
 }
 m.eliminate(player,m.echato,'rifle',m.echato.life)
 await m.publicCoins.flush()
 assert.equal(attempts,3)
 assert.equal(player.wallet,2)
 assert.deepEqual(records,[['a',1,0],['a',1,0],['a',0,1]])
 assert.ok(rows.every(row=>row.userId==='a'))
 const last=rows.at(-1)
 assert.deepEqual(last.publicCoins,{echato:2})
 assert.deepEqual([last.kills,last.deaths,last.bestStreak],[2,1,2])
 assert.deepEqual(last.events.map(e=>[e.kind,e.name]),[['kill','Echato'],['kill','Echato'],['death','Echato']])
})

test('Los abonos siguen en orden al reconectar y se reintentan con el mismo recibo',async()=>{
 const calls=[],visits=new Map()
 const history=new MatchLog(row=>visits.set(row.id,row))
 let finish
 const m=new Match({history,publicRewards:{
  daily:async()=>{
   calls.push('daily')
   if(calls.length===1)return new Promise(resolve=>{finish=resolve})
   return {coins:6,amount:0,day:7}
  },
  kill:async()=>{calls.push('kill');return {coins:5,amount:1,day:7}},
  secret:async(id,now,token)=>{
   calls.push(token)
   if(calls.length===3)throw new Error('Error transitorio')
   return {coins:6,amount:1,day:7}
  }
 }})
 const user={id:'a',name:'Ana'}
 const rewards=m.publicCoins
 const [first]=m.spawns
 Object.assign(rewards.hidden.current,{x:first.x,y:first.y,z:first.z})
 const a=m.join(user),b=m.join({id:'b',name:'Luis'})
 assert.ok(Math.hypot(a.x-first.x,a.z-first.z)>3,'No se reaparece encima de la moneda')
 history.join(a)
 rewards.connect(a,m.now)
 rewards.kill(a,a,m.now)
 rewards.kill(a,{...b,connected:false},m.now)
 m.eliminate(b,a,'pistol',a.life)
 Object.assign(rewards.hidden.current,{x:a.x,y:a.y,z:a.z})
 rewards.collect([a],m.now)
 m.leave(a)
 const again=m.join(user)
 history.join(again)
 rewards.connect(again,m.now)
 assert.deepEqual(calls,['daily'])
 finish({coins:4,amount:4,day:7})
 await rewards.flush()
 assert.deepEqual(calls,['daily','kill',calls[2],calls[2],'daily'])
 assert.ok(calls[2])
 assert.equal(again.wallet,6)
 assert.equal(again.dailyStreak,7)
 assert.equal(again.coinReward,undefined)
 assert.equal(rewards.pending.size,0)
 const [closed,current]=visits.values()
 assert.equal(closed.status,'finished')
 assert.deepEqual(closed.publicCoins,{daily:4,kill:1,secret:1})
 assert.equal(current.publicCoins,undefined)
})

async function next(socket,event,accept=()=>true){
 const signal=AbortSignal.timeout(7500)
 let data
 do{[data]=await once(socket,event,{signal})}while(!accept(data))
 return data
}

test('La sala pública premia entradas, bajas y hallazgos sin soltar ni revelar el saldo',{
 skip:!uri&&'Requiere MongoDB de prueba.',timeout:30000
},async t=>{
 const database='public_coins_'+randomUUID().replaceAll('-','')
 const svc=await createService({uri,database})
 const sockets=[]
 t.after(async()=>{
  for(const s of sockets)s.disconnect()
  await svc.close()
  const mongo=new MongoClient(uri)
  try{await mongo.db(database).dropDatabase()}finally{await mongo.close()}
 })
 svc.server.listen(0,'127.0.0.1')
 await once(svc.server,'listening')
 const url='http://127.0.0.1:'+svc.server.address().port
 const m=svc.match,hidden=m.publicCoins.hidden
 // Partir de dos posiciones conocidas, lejos de la moneda.
 const [square,church,arena]=m.spawns
 m.spawns=[square,church]
 Object.assign(hidden.current,{x:arena.x,y:arena.y,z:arena.z})
 const id=hidden.current.id
 async function register(name){
  const res=await fetch(url+'/api/register',{method:'POST',headers:{'content-type':'application/json'},
   body:JSON.stringify({name,password:randomUUID()})})
  assert.equal(res.status,201)
  return res.headers.get('set-cookie').split(';')[0]
 }
 async function join(cookie){
  const s=io(url,{extraHeaders:{Cookie:cookie},autoConnect:false,reconnection:false,
   forceNew:true,transports:['websocket']})
  sockets.push(s)
  const welcome=next(s,'welcome')
  s.connect()
  const {me,loot}=await welcome
  assert.ok(loot.every(l=>l.item!=='coin'))
  return {s,p:m.players.get(me.id)}
 }
 const alice=await register('Alicia'),bob=await register('Bruno')
 const {s:a,p:pa}=await join(alice)
 const {s:b,p:pb}=await join(bob)
 const daily=await next(a,'state',({me})=>me.wallet!=null)
 assert.equal(daily.me.wallet,1)
 assert.equal(daily.me.dailyStreak,1)
 assert.equal(daily.me.coinReward.kind,'daily')
 assert.ok(!('coins' in daily.me))
 assert.ok(daily.players.every(p=>!('wallet' in p||'dailyStreak' in p||'coinReward' in p)))
 assert.ok(m.roster().players.every(p=>!('wallet' in p)))
 const far=[]
 b.on('secretCoin',coin=>far.push(coin))
 const nearby=next(a,'secretCoin')
 Object.assign(pa,arena,{x:arena.x+5})
 assert.equal((await nearby).id,id)
 // Un mensaje de recogida normal no permite cobrar a distancia.
 const rejected=next(a,'notice')
 a.emit('action',{type:'pickup',id})
 await rejected
 assert.equal(hidden.current.id,id)
 const removed=next(a,'secretCoin')
 Object.assign(pa,arena)
 assert.equal(await removed,null)
 const found=await next(a,'state',({me})=>me.wallet===2)
 assert.equal(found.me.coinReward.kind,'secret')
 assert.notEqual(hidden.current.id,id)
 assert.ok(far.every(coin=>coin?.id!==id))
 assert.equal(pb.wallet,1)
 m.eliminate(pb,pa,'pistol',pa.life)
 const kill=await next(a,'state',({me})=>me.wallet===3)
 assert.equal(kill.me.coinReward.kind,'kill')
 assert.equal(kill.me.coinReward.amount,1)
 m.spawn(pb)
 m.eliminate(pb,pa,'pistol',pa.life)
 m.eliminate(pa,null,'fall')
 await m.publicCoins.flush()
 assert.equal(pa.kills,2)
 assert.equal(pa.wallet,3)
 assert.ok(!m.listLoot().some(l=>l.item==='coin'))
 const offline=next(b,'state',({players})=>players.some(p=>p.id===pa.id&&!p.connected))
 a.disconnect()
 await offline
 const {s:again}=await join(alice)
 await m.publicCoins.flush()
 const resumed=await next(again,'state')
 assert.equal(resumed.me.wallet,3)
 assert.equal(resumed.me.dailyStreak,1)
 assert.equal(resumed.me.coinReward,undefined)
 const profile=await fetch(url+'/api/me',{headers:{cookie:alice}})
 const {user}=await profile.json()
 assert.equal(user.coins,3)
 assert.equal(user.xp,0)
 assert.equal(user.level,1)
 const history=await fetch(url+'/api/history',{headers:{cookie:alice}})
 const {matches}=await history.json()
 assert.equal(matches.length,1)
 const detail=await fetch(url+'/api/history/'+matches[0].id,{headers:{cookie:alice}})
 assert.deepEqual((await detail.json()).match.publicCoins,{daily:1,kill:1,secret:1})
})
