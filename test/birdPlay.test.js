import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {START,LESSON,WAIT_VIEW,TREE_VIEW} from '../shared/birdSite.js'
import {delay,LOOT_MS} from '../shared/birds.js'
import {duration,lines} from '../shared/birdDialogue.js'
import {rollBird,validBird} from '../shared/birdSpecies.js'

const vega=i=>({x:4000,y:0,z:-4020-i*5,yaw:0})

function game(duel=false){
 const publicRewards={
  async kill(){return {coins:100,day:1}},
  async birds(id,now,token,elapsed){
   return {coins:100,day:1,reward:{kind:'birds',elapsed,first:true,coins:0,xp:80,level:2}}
  },
  async birdAction(id,token,kind,bird){
   const p=m.players.get(id),gear=structuredClone(p.birdGear)
   if(kind==='bait')gear.bait--
   if(kind==='catch')gear.birds.push(bird)
   if(kind==='release')gear.birds=gear.birds.filter(b=>b.id!==bird.id)
   const coins=kind==='sell'?gear.birds.shift().price:0,wallet=p.wallet+coins
   return {coins:wallet,day:1,reward:{gear,wallet,coins}}
  }
 }
 const m=new Match({now:100000,crowd:false,publicRewards,duel})
 const join=(id,done=true,previous=true)=>{
  const p=m.join({id:id.repeat(24),name:id+'na',fishingDone:true,crayfishDone:previous,birdsDone:done,
   birdGear:{cages:3,bait:5,birds:[]}},'desktop',duel?'red':undefined)
  return Object.assign(p,START,{wallet:100,shieldUntil:0})
 }
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const act=(p,op,id)=>m.action(p,{type:'birdAct',op,id,phase:p.birdRun?.phase})
 const skip=p=>{m.action(p,{type:'missionSkip'});tick()}
 const flush=()=>m.publicCoins.flush()
 return {m,join,act,tick,skip,flush}
}

test('Aves · exige El rey del río y deja el duelo al margen',()=>{
 for(const duel of [true,false]){
  const {m,join,act}=game(duel)
  const p=join('a',true,duel)
  act(p,'start')
  assert.ok(!p.birdRun&&!p.birdsDone&&!m.privateState(p).birdGear)
 }
})

for(const skipAll of [false,true])test('Aves · lección completa '+(skipAll?'saltando las escenas':'con todos los diálogos'),async()=>{
 const {m,join,act,tick,skip,flush}=game()
 const p=join('a',false),q=join('b',false)
 const watch=phase=>{
  assert.equal(p.birdRun.phase,phase)
  assert.ok(p.cinematic&&m.privateState(p).cinematic)
  m.eliminate(p)
  assert.ok(!p.dead)
  for(const [a,b,,text] of lines(p.birdRun))assert.ok(b-a>text.length/10+2)
  if(skipAll)skip(p)
  else tick(duration(p.birdRun))
 }
 act(p,'start')
 act(q,'start')
 assert.ok(!q.birdRun&&m.privateState(q).birdsBusy)
 watch('intro')
 act(p,'lesson')
 assert.equal(p.birdRun.phase,'setup')
 Object.assign(p,LESSON)
 act(p,'lesson')
 watch('place')
 assert.equal(p.x,WAIT_VIEW.x)
 assert.equal(p.yaw,WAIT_VIEW.yaw)
 const left=p.birdRun.readyAt-m.now
 assert.ok(left>=20000&&left<=60000)
 skip(p)
 act(p,'lesson')
 assert.equal(p.birdRun.phase,'wait')
 tick(left)
 act(p,'lesson')
 watch('collect')
 assert.equal(p.birdRun.phase,'return')
 Object.assign(p,START)
 act(p,'lesson')
 watch('outro')
 await flush()
 assert.equal(p.x,TREE_VIEW.x)
 assert.equal(p.yaw,TREE_VIEW.yaw)
 assert.ok(p.birdsDone&&!p.birdRun&&!m.birds.owner&&!p.cinematic)
 assert.deepEqual(p.birdGear.birds,[])
 act(p,'start')
 assert.ok(!p.birdRun&&!m.birds.owner)
 act(q,'start')
 assert.equal(q.birdRun.phase,'intro')
 assert.ok(!m.privateState(p).birdsBusy)
 skip(q)
 m.action(q,{type:'missionCancel'})
 assert.ok(!m.birds.owner&&!q.birdRun)
 act(q,'start')
 assert.equal(q.birdRun.phase,'intro')
})

test('Aves · al volver con la lección hecha solo se ofrecen ventas, incluso mientras otro aprende',async()=>{
 const {m,join,act,skip,flush}=game()
 const p=join('a'),q=join('b',false)
 act(p,'start')
 assert.ok(!p.birdRun&&!m.birds.owner)
 act(q,'start')
 for(const id of ['primero','segundo']){
  const bird=rollBird('park',id),wallet=p.wallet
  p.birdGear.birds.push(bird)
  act(p,'sell',id)
  await flush()
  assert.equal(p.birdRun.kind,'birdSale')
  skip(p)
  assert.equal(p.wallet,wallet+bird.price)
  assert.deepEqual(p.birdGear.birds,[])
  act(p,'start')
  assert.ok(!p.birdRun&&m.birds.owner===q)
 }
})

test('Aves · al morir durante la práctica se reanuda junto al árbol',()=>{
 const {m,join,act,tick,skip}=game()
 const p=join('a',false)
 act(p,'start')
 skip(p)
 Object.assign(p,LESSON)
 act(p,'lesson')
 skip(p)
 m.eliminate(p)
 assert.ok(p.dead&&!p.birdRun&&!p.birdsDone)
 const q=join('b',false)
 act(q,'start')
 assert.ok(!q.birdRun&&m.privateState(q).birdsBusy)
 tick(p.respawnAt-m.now+1)
 assert.equal(p.birdRun?.phase,'intro')
 assert.equal(p.x,START.x)
 assert.equal(p.z,START.z)
})

test('Aves · un cebo por palo, tres reservas, venta de una en una solo a Axel',async()=>{
 const {m,join,act,tick,skip,flush}=game()
 const p=join('a')
 Object.assign(p,{x:0,z:0})
 act(p,'place')
 assert.equal(m.birds.sticks.size,0)
 for(const point of [LESSON,vega(0),vega(1),vega(2)]){
  Object.assign(p,point)
  act(p,'place')
  act(p,'place')
  await flush()
 }
 const sticks=[...m.birds.sticks.values()]
 assert.equal(sticks.length,3)
 assert.equal(p.birdGear.bait,2)
 const s=sticks[0]
 assert.ok(!['perdiz','torcaz'].includes(s.bird.species))
 assert.ok(sticks.slice(1).every(s=>['perdiz','torcaz'].includes(s.bird.species)))
 assert.ok(m.privateState(p).birdSticks.every(s=>!s.bird&&s.mine))
 Object.assign(p,LESSON)
 act(p,'take',s.id)
 await flush()
 assert.equal(p.birdGear.birds.length,0)
 tick(60001)
 act(p,'take',s.id)
 act(p,'take',s.id)
 await flush()
 assert.deepEqual(p.birdGear.birds,[s.bird])
 act(p,'sell',s.id)
 assert.equal(m.birds.sticks.size,2)
 Object.assign(p,START)
 act(p,'sell','otro')
 await flush()
 assert.equal(p.wallet,100)
 act(p,'sell',s.id)
 act(p,'sell',s.id)
 await flush()
 assert.equal(p.birdRun.phase,'sale')
 assert.ok(p.cinematic)
 skip(p)
 assert.equal(p.wallet,100+s.bird.price)
 assert.equal(p.z,TREE_VIEW.z)
 assert.equal(p.pitch,TREE_VIEW.pitch)
 assert.equal(p.birdGear.birds.length,0)
 assert.equal(p.birdGear.cages,3)
 assert.ok(!p.cinematic&&!p.birdRun)
})

test('Aves · solo el dueño puede soltar una picada, sin recuperarla, cobrarla ni recuperar el cebo',async()=>{
 const {m,join,act,tick,flush}=game()
 const p=join('a'),q=join('b'),flights=[],captures=[]
 m.tell=(id,event,data)=>{if(event==='birdFlight')flights.push({id,...data})}
 m.capture=(_,row)=>captures.push(row)
 Object.assign(p,LESSON)
 Object.assign(q,LESSON)
 p.birdGear.cages=1
 act(p,'place')
 const [s]=m.birds.sticks.values()
 await flush()
 act(p,'free',s.id)
 assert.equal(m.birds.sticks.size,1)
 tick(61000)
 act(q,'free',s.id)
 Object.assign(p,START)
 act(p,'free',s.id)
 assert.equal(m.birds.sticks.size,1)
 Object.assign(p,LESSON)
 act(p,'free',s.id)
 act(p,'free',s.id)
 act(p,'take',s.id)
 await flush()
 assert.equal(m.birds.sticks.size,0)
 assert.equal(flights.length,2)
 assert.ok(flights.every(f=>f.source==='stick'&&f.bird.id===s.id&&f.x===s.x&&f.z===s.z))
 assert.equal(captures.length,0)
 assert.deepEqual(p.birdGear,{cages:1,bait:4,birds:[]})
 assert.equal(p.wallet,100)
 act(p,'place')
 await flush()
 assert.equal(m.birds.sticks.size,1)
 assert.equal(p.birdGear.bait,3)
})

test('Aves · se puede liberar la segunda jaula con el cupo de ventas agotado',async()=>{
 const {m,join,act,flush}=game()
 const p=join('a'),flights=[]
 m.tell=(_,event,f)=>{if(event==='birdFlight')flights.push(f)}
 const first=rollBird('park','primero'),second=rollBird('vega','segundo')
 p.birdGear.birds=[first,second]
 p.birdSellAt=m.now+3500000
 act(p,'release','ajeno')
 assert.equal(m.birds.pending.size,0)
 act(p,'release',second.id)
 act(p,'release',second.id)
 await flush()
 assert.deepEqual(p.birdGear,{cages:3,bait:5,birds:[first]})
 assert.equal(flights.length,1)
 assert.equal(flights[0].source,'cage')
 assert.deepEqual(flights[0].bird,second)
 assert.ok(!p.birdRun)
 assert.equal(p.wallet,100)
})

test('Aves · la baja deja libres las picadas futuras, protege las jaulas y evita dos cobros por el mismo palo',async()=>{
 const {m,join,act,tick,flush}=game()
 const p=join('a'),q=join('b'),r=join('c')
 const secured=rollBird('park','ya-enjaulado')
 p.birdGear.birds.push(secured)
 for(let i=0;i<2;i++){
  Object.assign(p,vega(i))
  act(p,'place')
  await flush()
 }
 const [s,t]=m.birds.sticks.values()
 Object.assign(q,vega(0))
 Object.assign(r,vega(0))
 assert.equal(m.privateState(q).birdSticks[0].loot,false)
 m.eliminate(p,q)
 assert.ok(p.dead&&m.privateState(q).birdSticks[0].loot)
 assert.equal(s.expires,s.readyAt+LOOT_MS)
 act(q,'take',s.id)
 await flush()
 assert.equal(q.birdGear.birds.length,0)
 tick(61000)
 assert.deepEqual(p.birdGear.birds,[secured])
 act(q,'free',s.id)
 assert.ok(m.birds.sticks.has(s.id))
 q.birdGear.cages=0
 act(q,'take',s.id)
 assert.ok(!s.busy)
 q.birdGear.cages=1
 act(q,'take',s.id)
 act(r,'take',s.id)
 act(r,'free',s.id)
 await flush()
 assert.deepEqual(q.birdGear.birds,[s.bird])
 assert.deepEqual(r.birdGear.birds,[])
 tick(t.expires-m.now+1)
 assert.equal(m.birds.sticks.size,0)
})

test('Aves · no se puede coger la pieza ajena mientras su dueño siga vivo',async()=>{
 const {m,join,act,tick,flush}=game()
 const p=join('a'),q=join('b')
 Object.assign(p,vega(0))
 act(p,'place')
 await flush()
 const [s]=m.birds.sticks.values()
 tick(60001)
 Object.assign(q,vega(0))
 act(q,'take',s.id)
 await flush()
 assert.ok(!q.birdGear.birds.length&&m.birds.sticks.has(s.id))
 m.eliminate(p,q)
 assert.equal(s.expires,m.now+LOOT_MS)
 act(q,'take',s.id)
 await flush()
 assert.deepEqual(q.birdGear.birds,[s.bird])
})

test('Aves · esperan de 20 a 60 s, predominan las baratas y las de 900 son excepcionales',()=>{
 assert.equal(delay(()=>0),20000)
 assert.equal(delay(()=>.999999),60000)
 for(const zone of ['park','vega']){
  let common=0,top=0
  for(let i=0;i<100;i++)for(let j=0;j<100;j++)for(let k=0;k<100;k+=5){
   const roll=[i/100,j/100,k/100]
   const b=rollBird(zone,'test',()=>roll.shift())
   assert.ok(b.price>=30&&b.price<=900&&validBird(b))
   if(b.price<=75)common++
   if(b.price===900)top++
  }
  assert.ok(common>150000&&top>0&&top<200)
 }
})
