import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {julesStart} from '../shared/julesYard.js'
import {navaEntry,navaDemo,navaEnd,navaPlots} from '../shared/nava.js'
import {travelPoint,vegaTurn,townReturn} from '../shared/vegaTravel.js'
import {vegaEntry} from '../shared/vega.js'
import {readSoloNava,recordSoloNava,soloVegaVisited,visitSoloVega} from '../solo/missionStats.js'
import {setupSecano} from '../server/navaCrops.js'
import {cropChoices,PASS_MS} from '../shared/navaCrops.js'
import {knowsVega} from '../server/wineProgress.js'

function setup(visited=true){
 const m=new Match({now:100000,crowd:false})
 const p=m.join({id:'c'.repeat(24),name:'Carlos',vegaVisited:visited})
 const q=m.join({id:'a'.repeat(24),name:'Ana'})
 Object.assign(p,julesStart,{shieldUntil:0,immunityUntil:0})
 Object.assign(q,{x:p.x-4,z:p.z,shieldUntil:0,immunityUntil:0})
 const act=(type,phase)=>m.action(p,{type,phase})
 const tick=(ms=25)=>m.step(.025,m.now+ms)
 const skip=()=>{assert.equal(p.cinematic,true);act('missionSkip');tick()}
 return {m,p,q,act,tick,skip}
}

test('Jules · conocer la Vega, registro independiente y desvíos de ida y vuelta',()=>{
 const {p,act}=setup(false)
 assert.equal(knowsVega({}),false)
 for(const user of [{vegaPlots:['V01']},{missions:{wood:{runs:1}}},{missions:{hunt:{runs:1}}},{vegaVisited:true}])assert.ok(knowsVega(user))
 act('navaStart')
 assert.ok(!p.navaRun)
 const at=(point,to,unlocked=false)=>travelPoint({...point,navaUnlocked:unlocked},to,[])
 assert.equal(at(vegaTurn,'vega'),vegaEntry)
 assert.equal(at(vegaTurn,'nava'),undefined)
 assert.equal(at(vegaEntry,'navaEnd'),undefined)
 assert.equal(at(vegaTurn,'nava',true),navaEntry)
 assert.equal(at(vegaTurn,'vega',true),vegaEntry)
 assert.equal(at(navaEntry,'town',true),townReturn)
 assert.equal(at(navaEnd,'vega',true),vegaEntry)
 assert.equal(at(vegaEntry,'navaEnd',true).x,navaEnd.x)
 const id=randomUUID()
 visitSoloVega(id)
 assert.ok(soloVegaVisited(id))
 assert.equal(readSoloNava(id).runs,0)
 const r=recordSoloNava(id,225000,1234)
 assert.ok(r.individual&&!r.xp&&!r.coins)
 recordSoloNava(id,180000,5678)
 const stats=readSoloNava(id)
 assert.deepEqual([stats.runs,stats.best,stats.bestAt,stats.recent.length],[2,180000,5678,2])
 assert.ok(!p.navaUnlocked)
})

test('Por el surco · mismo final con o sin saltos, tres labores en orden y tractor retirado',()=>{
 for(const manual of [true,false]){
  const {m,p,q,act,tick,skip}=setup()
  const film=()=>manual?skip():tick(120000)
  act('navaStart')
  const car=p.navaCar
  assert.ok(car?.tractor)
  assert.equal(m.missionFor(p),m.nava)
  assert.equal(m.privateState(p).mission.phase,'intro')
  assert.equal(m.damage(p,q,'knife'),false)
  assert.equal(m.publicState(p).cinematic,true)
  film()
  m.mount(q,car)
  assert.ok(!q.vehicle)
  m.mount(p,car)
  assert.equal(m.nava.canTravel(p,'vega'),false)
  assert.ok(m.nava.canTravel(p,'nava'))
  Object.assign(car,navaEntry,{yaw:Math.PI/2})
  m.seat(p,car)
  tick()
  assert.equal(p.navaRun.phase,'drive')
  Object.assign(car,navaDemo.gate,{z:-4000,speed:5})
  m.seat(p,car)
  tick()
  assert.equal(p.navaRun.phase,'drive')
  car.speed=0
  tick()
  assert.ok(!p.vehicle)
  assert.equal(p.navaRun.phase,'arrival')
  film()
  act('navaAct','readyFeed')
  assert.equal(p.navaRun.phase,'readyPlow')
  for(const stage of ['Plow','Sow','Feed']){
   act('navaAct','ready'+stage)
   assert.equal(p.navaRun.phase,stage.toLowerCase())
   film()
  }
  assert.equal(p.navaRun.phase,'outro')
  film()
  assert.ok(!p.navaRun&&!p.cinematic&&p.navaUnlocked)
  assert.ok(!m.cars.includes(car))
  Object.assign(p,julesStart)
  act('navaStart')
  assert.ok(p.navaRun)
 }
})

test('La Nava · al morir se reinicia el viaje y se presta la máquina durante dos minutos',()=>{
 const {m,p,q,act,tick,skip}=setup()
 act('navaStart')
 const car=p.navaCar,started=p.navaRun.started
 skip()
 assert.ok(m.eliminate(p,q,'knife'))
 assert.equal(car.owner,null)
 assert.equal(car.expiresAt,m.now+120000)
 m.spawn(p)
 assert.equal(p.navaRun.started,started)
 assert.notEqual(p.navaCar,car)
 m.mount(q,car)
 assert.equal(q.vehicle,car)
 tick(120001)
 assert.ok(!m.cars.includes(car))
})

test('La Nava · protección personal dentro de la linde y sin inmunidad en el camino',()=>{
 const {m,p,q}=setup()
 const plot=navaPlots[0],x=plot.center[0],z=plot.center[1]
 Object.assign(p,{x,z,navaOwned:[plot.id]})
 Object.assign(q,{x:x+2,z})
 assert.equal(m.damage(p,q,'vehicle',1,{amount:1}),false)
 assert.ok(m.damage(q,p,'vehicle',1,{amount:1}))
 Object.assign(p,plot.gate)
 assert.ok(m.damage(p,q,'vehicle',1,{amount:1}))
})

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
test('Secano · compra de semilla y abono, maduración, cobro único y nueva labranza',{skip:!local},async t=>{
 const client=new MongoClient(uri),db=client.db('nava_crops_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),plot=navaPlots[0],id=plot.id
 await users.insertOne({_id,name:'Irene',coins:100,navaOwned:[id],navaFields:{[id]:{rev:0}}})
 const p={connected:true,id:String(_id),x:plot.center[0],z:plot.center[1],navaUnlocked:true,navaOwned:[id]}
 let now=Date.now()
 const m={emit(){},missionFor(){},publicCoins:{board:(_,op)=>op()}}
 const secano=await setupSecano(users,m,()=>now)
 const work=(rev,action,choice)=>secano.work(p,{plot:id,rev,action,choice})
 assert.ok((await work(0,'harvest')).error)
 assert.equal((await work(0,'plow')).field.rev,1)
 assert.ok((await work(1,'sow','wheat')).error)
 now+=PASS_MS
 assert.equal(cropChoices(plot,secano.state[id],now).length,3)
 assert.ok((await work(1,'sow','inventado')).error)
 assert.equal((await work(1,'sow','wheat')).amount,-48)
 now+=PASS_MS
 assert.equal(cropChoices(plot,secano.state[id],now).length,2)
 const abonado=await work(2,'feed','poultry')
 assert.equal(abonado.amount,-18)
 now=abonado.field.readyAt-1
 assert.ok((await work(3,'harvest')).error)
 now++
 const res=await Promise.all([work(3,'harvest'),work(3,'harvest')])
 assert.equal(res.filter(r=>r.amount===190).length,1)
 assert.equal((await users.findOne({_id})).coins,224)
 now+=PASS_MS
 assert.ok((await work(4,'sow','barley')).error)
 assert.equal((await work(4,'plow')).field.rev,5)
})
