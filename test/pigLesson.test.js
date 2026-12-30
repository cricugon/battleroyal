import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {josuaStart,demoPen,barnPoint,pigPens,penPoint} from '../shared/pigBarn.js'
import {pigLines,taskMs} from '../shared/josua.js'
import {atStation} from '../shared/pigVisit.js'
import {safeZone,blockedInSafeZone} from '../shared/shops.js'

function setup(){
 const m=new Match({now:100000,crowd:false})
 m.pigs.store={}
 const user={id:'a'.repeat(24),name:'Nacho',navaUnlocked:true,navaOwned:['N01']}
 const p=m.join(user)
 Object.assign(p,josuaStart,{shieldUntil:0,immunityUntil:0})
 return {m,p,user}
}
const start={type:'pigStart'},skip={type:'missionSkip'}
const job=(index,rev)=>({type:'pigAct',index,rev})

test('Josua · solo los titulares sin corral empiezan y se verifica cada estación a pie',async()=>{
 const {m,p}=setup()
 for(const flags of [{pigPen:19},{navaOwned:[]},{x:p.x-30},{vehicle:{}},{smoke:{}},{team:'red'},{cinematic:true}]){
  const old={...p}
  Object.assign(p,flags)
  m.action(p,start)
  assert.ok(!p.pigRun)
  for(const key of Object.keys(flags))p[key]=old[key]
 }
 m.action(p,start)
 assert.equal(p.pigRun.phase,'intro')
 assert.ok((await m.pigs.trade(p,{op:'accept'})).error)
 assert.ok(m.publicState(p).cinematic)
 m.step(.016,m.now+pigLines.intro.at(-1)[1]*1000+5)
 assert.equal(p.pigRun.phase,'work')
 assert.equal(p.cinematic,false)
 m.action(p,job(0))
 assert.equal(p.pigRun.phase,'work')
 Object.assign(p,demoPen.tasks[0])
 m.action(p,job(2))
 assert.equal(p.pigRun.phase,'work')
 m.action(p,job(0));m.action(p,skip)
 assert.equal(p.pigRun.phase,'task')
 m.step(.02,m.now+taskMs-1)
 assert.equal(p.pigRun.index,0)
 m.step(.02,m.now+1)
 assert.equal(p.pigRun.index,1)
 p.navaOwned=[]
 m.step(.02,m.now+20)
 assert.equal(m.missionFor(p),undefined)
 assert.equal(p.cinematic,false)
})

test('La nave protege a dueños y visitas, la entrada exterior y el camino siguen expuestos',()=>{
 const {m,p}=setup()
 const q=m.join({id:'b'.repeat(24),name:'Inés',navaUnlocked:true})
 Object.assign(q,barnPoint(0,-18),{shieldUntil:0,immunityUntil:0})
 assert.ok(!safeZone(q))
 for(const spot of [barnPoint(0,-14.5),josuaStart,demoPen,...pigPens]){
  Object.assign(p,{x:spot.x,z:spot.z,y:spot.y})
  assert.ok(safeZone(p))
  for(const action of ['fire','pickup','drop','enter'])assert.ok(blockedInSafeZone(p,action))
  assert.equal(m.damage(p,q,'knife'),false)
  assert.equal(m.damage(q,p,'knife'),false)
  assert.equal(m.eliminate(p,null,'fall'),false)
 }
 Object.assign(p,josuaStart)
 m.action(p,start);m.action(p,skip)
 const started=p.pigRun.started
 Object.assign(p,barnPoint(0,-20))
 assert.ok(m.eliminate(p,null,'fall'))
 m.step(.02,p.respawnAt+100)
 assert.ok(!p.dead&&safeZone(p)&&p.cinematic)
 assert.equal(p.pigRun.phase,'intro')
 assert.equal(p.pigRun.started,started)
 m.disconnect(p,'transport close')
 assert.ok(!p.pigRun&&!p.cinematic)
})

test('Corral propio · no se puede atender a distancia, desde otra cancela ni al otro lado de un tabique',()=>{
 const {m,p}=setup()
 m.pigs.remember(p,{id:20,mask:1,count:8,rev:4})
 assert.equal(m.publicState(p).pigFarm,undefined)
 assert.equal(m.privateState(p).pigFarm.count,8)
 const pen=pigPens[19]
 for(const other of [demoPen,...pigPens.slice(0,19)]){
  Object.assign(p,other.tasks[1])
  m.action(p,job(1,4))
  assert.ok(!p.pigRun)
 }
 Object.assign(p,pen.tasks[0]);m.action(p,job(0,4))
 assert.ok(!p.pigRun)
 const point=pen.tasks[1]
 assert.ok(!atStation(penPoint(point,0,1.71),point))
 Object.assign(p,point)
 m.action(p,job(1,3))
 assert.ok(!p.pigRun)
 m.action(p,job(1,4))
 assert.equal(p.pigRun.pen,20)
 assert.equal(p.pigRun.phase,'task')
 m.disconnect(p,'transport close')
 assert.ok(!p.pigRun&&!p.cinematic)
})

test('La reconexión en el propio corral restaura la ubicación y no reabre la misión',()=>{
 const {m,user}=setup()
 const spot={...pigPens[7],pitch:0}
 const match=new Match({now:m.now+100,crowd:false})
 match.pigs.store={}
 const p=match.join({...user,pigPen:8,carried:{stock:null,location:spot,at:m.now}})
 assert.equal(p.pigPen,8)
 assert.equal(p.x,spot.x)
 assert.equal(p.z,spot.z)
 Object.assign(p,josuaStart)
 match.action(p,start)
 assert.ok(!p.pigRun)
})
