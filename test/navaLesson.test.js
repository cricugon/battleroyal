import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {julesStart} from '../shared/julesYard.js'
import {navaEntry,navaDemo,navaEnd,navaPlots,navaHeight,navaWorkExit} from '../shared/nava.js'
import {travelPoint,vegaTurn,townReturn,navaReturn} from '../shared/vegaTravel.js'
import {vegaEntry} from '../shared/vega.js'
import {readSoloNava,recordSoloNava,soloVegaVisited,visitSoloVega} from '../solo/missionStats.js'
import {setupSecano} from '../server/navaCrops.js'
import {cropChoices,PASS_MS,yieldQuote} from '../shared/navaCrops.js'
import {setupNavaMarket} from '../server/navaMarket.js'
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

test('La Nava · el menú permite volver desde todas las parcelas y respeta las labores y los encargos',()=>{
 const canReturn=p=>{
  assert.ok(navaReturn(p))
  assert.equal(travelPoint(p,'town',[]),townReturn)
 }
 for(const plot of navaPlots){
  const [x,z]=plot.center
  canReturn({x,z,navaUnlocked:true})
  canReturn({...navaWorkExit(plot),vehicle:'moto',navaUnlocked:true})
 }
 canReturn({...navaEnd,navaUnlocked:true})
 canReturn(navaEntry)
 const free={...navaWorkExit(navaPlots[0]),navaUnlocked:true}
 for(const blocked of [{navaUnlocked:false},vegaTurn,{team:1},{dead:true},{copilot:true},{jump:1},{deck:0},
    {cinematic:true},{navaRun:{}},{pigRun:{}},{mission:{}},{farmWork:{}},{farmPass:{}}]){
  const p={...free,...blocked}
  assert.equal(navaReturn(p),false)
  assert.equal(travelPoint(p,'town',[]),undefined)
 }
 assert.equal(navaReturn(vegaEntry),false)
 assert.equal(travelPoint(vegaEntry,'town',[]),townReturn)
})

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
 assert.equal(recordSoloNava(id,180000,5678),null)
 const stats=readSoloNava(id)
 assert.deepEqual([stats.runs,stats.best,stats.bestAt,stats.recent.length],[1,225000,1234,1])
 assert.ok(!p.navaUnlocked)
})

test('Por el surco · con o sin saltos, tres labores en orden, tractor retirado y final único',()=>{
 for(const manual of [true,false]){
  const {m,p,q,act,tick,skip}=setup()
  const film=()=>manual?skip():tick(400000)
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
  assert.ok(!p.navaRun&&!p.navaCar)
  assert.equal(m.privateState(p).navaUnlocked,true)
 }
})

test('Por el surco · reconectar durante el guardado solo permite reintentar si la entrega falla',async()=>{
 for(const error of [undefined,'completed','locked']){
  let confirm
  const m=new Match({crowd:false,publicRewards:{nava:()=>new Promise(resolve=>{confirm=resolve})}})
  const user={id:'a'.repeat(24),name:'Ana',vegaVisited:true}
  const p=m.join(user)
  m.publicCoins.mission(p,150000,'nava')
  m.leave(p)
  const back=Object.assign(m.join(user,'mobile'),julesStart)
  m.action(back,{type:'navaStart'})
  assert.ok(!back.navaRun&&!back.navaCar)
  confirm({coins:20,day:1,reward:error?{error}:{coins:20,xp:80,level:2,elapsed:150000}})
  await m.publicCoins.flush()
  assert.equal(!!m.privateState(back).navaUnlocked,error!=='locked')
  m.action(back,{type:'navaStart'})
  assert.equal(!!back.navaRun,error==='locked')
 }
})

test('Por el surco · una cuenta que ya acabó conserva La Nava y no vuelve a sacar el tractor',()=>{
 const m=new Match({crowd:false})
 const p=m.join({id:'a'.repeat(24),name:'Ana',navaUnlocked:true,navaOwned:['N01']})
 Object.assign(p,julesStart)
 m.action(p,{type:'navaStart'})
 assert.ok(!p.navaCar&&!p.navaRun)
 assert.deepEqual(m.privateState(p).navaOwned,['N01'])
})

test('Jules · antes de prestar el tractor comprueba el historial y la presencia del jugador',async()=>{
 for(const result of ['completed','new','away']){
  let answer,reads=0
  const m=new Match({crowd:false,publicRewards:{navaCompleted:()=>new Promise(resolve=>{reads++;answer=resolve})}})
  const p=Object.assign(m.join({id:'c'.repeat(24),name:'Carlos',vegaVisited:true}),julesStart)
  const pending=m.action(p,{type:'navaStart'})
  m.action(p,{type:'navaStart'})
  assert.equal(reads,1)
  assert.ok(!p.navaCar&&!p.navaRun)
  if(result==='away')p.x+=6
  answer(result==='completed')
  await pending
  assert.equal(!!p.navaRun,result==='new')
  assert.equal(!!p.navaCar,result==='new')
  assert.equal(!!p.navaUnlocked,result==='completed')
  if(result==='completed'){
   m.action(p,{type:'navaStart'})
   assert.equal(reads,1)
  }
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
async function farm(t,coins=20000){
 const client=new MongoClient(uri),db=client.db('nava_crops_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),[plot,other]=navaPlots
 const navaOwned=[plot.id,other.id],navaFields=Object.fromEntries(navaOwned.map(key=>[key,{rev:0}]))
 await users.insertOne({_id,name:'Irene',coins,navaOwned,navaFields,missions:{nava:{runs:1}}})
 const p={connected:true,id:String(_id),...julesStart,navaUnlocked:true,navaOwned}
 let now=Date.now()
 const m={emit(){},missionFor(){},publicCoins:{board:(_,op)=>op()}}
 const secano=await setupSecano(users,m,()=>now)
 const read=()=>users.findOne({_id})
 const move=({center:[x,z]}=plot)=>Object.assign(p,{x,z})
 const buy=(item,rev,area)=>secano.shop(p,{action:'buy',item,area,rev})
 const work=(rev,gearRev,action,choice,key=plot.id)=>secano.work(p,{plot:key,rev,gearRev,action,choice})
 return {users,p,plot,other,m,secano,read,move,buy,work,advance:ms=>now+=ms}
}

test('Jules · tienda presencial, equipo persistente, revisión y saldo bajo compras simultáneas',{skip:!local},async t=>{
 const {users,p,secano,read,move,buy,m}=await farm(t,1500)
 const order={action:'buy',item:'sierra',rev:0}
 for(const prop of [{vehicle:{}},{jump:1},{dead:true},{team:'blue'},{navaUnlocked:false},{connected:false}]){
  assert.ok((await secano.shop({...p,...prop},order)).error)
 }
 m.missionFor=()=>true
 assert.ok((await buy('sierra',0)).error)
 m.missionFor=()=>null
 move()
 assert.ok((await buy('sierra',0)).error)
 Object.assign(p,julesStart)
 assert.equal((await secano.shop(p,{})).gear.rev,0)
 for(const item of ['constructor','__proto__',null,{},'nava'])assert.ok((await buy(item,0)).error)
 for(const area of [0,undefined,NaN,-1,'1',.5,40001])assert.ok((await buy('wheat',0,area)).error)
 assert.ok((await secano.shop(p,{action:'select',item:'sierra',rev:0})).error)
 assert.ok((await buy('sierra')).error)
 const results=await Promise.all([buy('sierra',0),secano.shop(p,{...order,amount:0,coins:9000})])
 assert.equal(results.filter(r=>r.amount===-1500).length,1)
 const restored=await setupSecano(users,m)
 const {gear,coins}=await restored.shop(p,{})
 assert.equal(coins,0)
 assert.equal(gear.selected,'sierra')
 assert.deepEqual(gear.tractors,['sierra'])
 assert.ok((await buy('plow',gear.rev)).error)
 assert.ok((await buy('sierra',gear.rev)).error)
 assert.deepEqual((await read()).walletPending.map(r=>r.amount),[-1500])
})

test('Jules · si se pierde la respuesta de Mongo, el reintento confirma la compra una sola vez',{skip:!local},async t=>{
 const {users,p,buy,m,read}=await farm(t,2000)
 const server=new Match({now:Date.now(),crowd:false,publicRewards:{}})
 server.players.set(p.id,p)
 m.publicCoins=server.publicCoins
 const write=users.findOneAndUpdate.bind(users)
 users.findOneAndUpdate=async(...args)=>{
  users.findOneAndUpdate=write
  await write(...args)
  throw Error('Corte después de la escritura')
 }
 const receipt=await buy('barley',0,10000)
 assert.equal(receipt.amount,-103)
 assert.equal(receipt.gear.stock.barley,10000)
 assert.equal(p.wallet,1897)
 assert.deepEqual((await read()).walletPending.map(r=>r.amount),[-103])
})

test('Secano · la pasada y las existencias se validan en la cuenta y solo paga la venta a Jules',{skip:!local},async t=>{
 const {users,p,plot,other,m,secano,read,move,buy,work,advance}=await farm(t)
 move()
 assert.ok((await work(0,0,'plow')).error)
 Object.assign(p,julesStart)
 const list=['nava','sierra','plow','sow','harvest','spreader','wheat','poultry']
 for(const [rev,item] of list.entries()){
  const receipt=await buy(item,rev,rev>=6?plot.area:undefined)
  assert.ok(!receipt.error,receipt.error)
 }
 const select=item=>secano.shop(p,{action:'select',item,rev:8})
 assert.ok((await select('vega')).error)
 assert.equal((await select('nava')).amount,0)
 const paid=(await read()).coins
 move()
 assert.ok((await work(0,8,'plow')).error)
 assert.ok((await work(0,9,'harvest')).error)
 const pass=await work(0,9,'plow')
 assert.equal(pass.field.model,'nava')
 assert.equal(pass.field.passMs,6000)
 assert.equal(pass.field.rowZ,p.z-7)
 assert.ok((await work(1,9,'sow','wheat')).error)
 move(other)
 assert.ok((await work(0,9,'plow',undefined,other.id)).error)
 move()
 advance(PASS_MS)
 assert.ok((await work(1,9,'sow','barley')).error)
 assert.ok((await work(1,9,'sow','inventado')).error)
 const orders=await Promise.all([work(1,9,'sow','wheat'),work(1,9,'sow','wheat')])
 const sow=orders.find(r=>!r.error)
 assert.equal(orders.filter(r=>!!r.error).length,1)
 assert.equal(sow.field.readyAt-sow.now,86400000)
 assert.equal(sow.gear.stock.wheat,undefined)
 const afterSow=advance(PASS_MS)
 assert.equal(cropChoices(plot,secano.state[plot.id],afterSow,sow.gear).length,3)
 assert.ok((await work(2,10,'feed','pig')).error)
 const fed=await work(2,10,'feed','poultry')
 assert.equal(fed.field.readyAt,sow.field.readyAt)
 assert.deepEqual(fed.gear.stock,{})
 advance(fed.field.readyAt-afterSow-1)
 assert.ok((await work(3,11,'harvest')).error)
 advance(1)
 const harvested=await work(3,11,'harvest')
 assert.equal(harvested.field.stage,'harvested')
 assert.equal(harvested.coins,paid)
 assert.ok((await work(4,11,'sell')).error)
 advance(PASS_MS)
 const sales=await Promise.all([work(4,11,'sell'),work(4,11,'sell')])
 const sale=sales.find(r=>!r.error)
 assert.equal(sales.filter(r=>!!r.error).length,1)
 assert.equal(sale.amount,yieldQuote(plot,'wheat','poultry').gross)
 assert.deepEqual(sale.field.buyerAt,{x:p.x,z:p.z,yaw:p.yaw})
 const account=await read()
 assert.equal(account.coins,paid+sale.amount)
 assert.equal(account.walletPending.length,list.length+1)
 assert.equal(account.walletPending.at(-1).amount,sale.amount)
 const restored=await setupSecano(users,m)
 assert.equal(restored.state[plot.id].tool,'sell')
 advance(PASS_MS)
 assert.equal((await work(5,11,'plow')).field.rev,6)
})

test('Secano · una siembra anterior sigue sin abono y el comprador recibe el grano, no el tractor',{skip:!local},async t=>{
 const {users,plot,p,move,buy,work,advance,read,secano}=await farm(t)
 const path='navaFields.'+plot.id
 await users.updateOne({_id:new ObjectId(p.id)},{$set:{[path]:{stage:'sown',cereal:'barley',rev:1}}})
 move()
 const fed=await work(1,0,'feed','none')
 assert.equal(fed.field.readyAt-fed.now,18*3600000)
 advance(18*3600000)
 assert.ok((await work(2,0,'harvest')).error)
 Object.assign(p,julesStart)
 await buy('vega',0)
 await buy('harvest',1)
 move()
 const harvested=await secano.work(p,{plot:plot.id,rev:2,gearRev:2,action:'harvest',hire:true})
 assert.equal(harvested.field.passMs,PASS_MS)
 assert.equal(harvested.amount,-140)
 advance(PASS_MS)
 const market=await setupNavaMarket(users)
 const buyer=new ObjectId()
 await users.insertOne({_id:buyer,name:'Bruno',coins:2000,missions:{nava:{runs:1}}})
 const {listings}=await market.listSale(p.id,{plot:plot.id,price:1600})
 const transfer=await market.buy(String(buyer),{plot:plot.id,price:1600,listing:listings[plot.id].id})
 assert.ok(!transfer.error,transfer.error)
 assert.ok((await work(3,2,'sell')).error)
 const newOwner={...p,id:String(buyer),navaOwned:[plot.id]}
 const after=await setupSecano(users,{emit(){},missionFor(){},publicCoins:{board:(_,op)=>op()}},()=>harvested.now+PASS_MS)
 const sale=await after.work(newOwner,{plot:plot.id,rev:3,gearRev:0,action:'sell'})
 assert.deepEqual(sale.gear.tractors,[])
 assert.equal((await read()).navaGear.selected,'vega')
 assert.equal(sale.coins,400+yieldQuote(plot,'barley').gross)
})

test('Secano · contratación por labor, sin adelantar el grano ni descontar dos veces el jornal',{skip:!local},async t=>{
 const {p,users,plot,read,buy,move,advance,secano}=await farm(t)
 const items=['sierra','plow','sow','tank','harvest','wheat','pig']
 for(const [rev,item] of items.entries())await buy(item,rev,plot.area)
 move()
 const hire=(rev,gearRev,action,choice)=>secano.work(p,{plot:plot.id,rev,gearRev,action,choice,hire:true,amount:0,hireCost:1})
 const filter={_id:new ObjectId(p.id)}
 await users.updateOne(filter,{$set:{coins:124}})
 assert.ok((await hire(0,7,'plow')).error)
 assert.equal((await read()).navaFields.N01.rev,0)
 await users.updateOne(filter,{$set:{coins:2000}})
 for(const [rev,gear,action,choice,fee] of [[0,7,'plow',undefined,125],[1,7,'sow','wheat',210],[2,8,'feed','pig',230],[3,9,'harvest',undefined,210]]){
  const q=()=>hire(rev,gear,action,choice)
  const replies=await Promise.all([q(),q()])
  assert.equal(replies.filter(r=>r.error).length,1)
  const ok=replies.find(r=>!r.error)
  assert.equal(ok.amount,-fee)
  assert.equal(ok.field.hired,true)
  assert.equal(ok.field.passMs,PASS_MS)
  advance(action==='feed'?86400000:PASS_MS)
  if(action==='sow')assert.ok((await hire(2,8,'feed','none')).error)
 }
 assert.equal((await read()).navaFields.N01.fees,775)
 const sold=await secano.work(p,{plot:plot.id,rev:4,gearRev:9,action:'sell'})
 assert.equal(sold.coins,2000-775+1875)
 assert.equal(sold.field.fees,undefined)
 assert.deepEqual((await read()).walletPending.slice(-5).map(r=>r.amount),[-125,-210,-230,-210,1875])
})

test('Secano · Sierra y Vega requieren conducción real en las cuatro labores y permiten pausar',{skip:!local},async t=>{
 for(const model of ['sierra','vega']){
  const {p:account,users,plot,buy,read}=await farm(t)
  for(const [rev,item] of [model,'plow','sow','spreader','harvest','barley','poultry'].entries())await buy(item,rev,plot.area)
  const m=new Match({crowd:false,now:Date.now(),publicRewards:{}})
  const p=m.join({...account,name:'Irene'})
  Object.assign(p,{x:plot.center[0],z:plot.center[1]})
  const xp=[]
  m.publicCoins.work=(_,action)=>xp.push(action)
  let now=m.now
  const secano=await setupSecano(users,m,()=>now)
  const balance=(await read()).coins
  for(const [rev,gearRev,action,choice] of [[0,7,'plow'],[1,7,'sow','barley'],[2,8,'feed','poultry'],[3,9,'harvest']]){
   const q={rev,gearRev,action,choice,plot:plot.id,manual:false,done:999,passMs:0}
   const start=await secano.work(p,q)
   assert.ok(start.manual,start.error)
   assert.equal(m.carState(p.vehicle).farmModel,model)
   assert.equal(p.vehicle.farmTool,choice==='poultry'?'spreader':action)
   assert.equal(m.privateState(p).farmWork.done,0)
   assert.ok((await secano.work(p,{...q,hire:true})).error)
   for(let i=0;i<80;i++){
    m.input(p,{yaw:0,pitch:0,right:0,forward:1})
    m.step(.025,m.now+25)
   }
   const partial=p.farmWork.done
   assert.ok(partial>0)
   m.park(p,true)
   assert.ok(!m.cars.some(c=>c.farmPlot))
   const prior=await read()
   assert.equal(prior.navaFields.N01.rev,rev)
   assert.equal(prior.navaGear.rev,gearRev)
   const state=await secano.work(p,{plot:plot.id})
   assert.equal(state.paused.action,action)
   assert.ok(state.paused.percent>0)
   assert.ok((await secano.work(p,q)).manual)
   const {car,grid:g}=p.farmWork
   assert.equal(p.farmWork.done,partial)
   for(let i=0;i<g.cols;i++)for(let j=0;j<g.rows;j++){
    const x=g.x+i*g.dx,z=g.z+j*g.dz
    Object.assign(car,{x,z,y:navaHeight(x,z),speed:i%2?3:-3})
    m.seat(p,car)
    await m.fieldWork.step(p)
   }
   assert.ok(!p.farmWork&&!p.vehicle&&!m.cars.includes(car))
   const after=await read()
   assert.equal(after.navaFields.N01.rev,rev+1)
   assert.equal(after.navaFields.N01.passMs,0)
   assert.equal(after.coins,balance)
   if(choice)assert.equal(after.navaGear.stock[choice]??0,0)
   if(action==='feed')now+=86400000
  }
  assert.deepEqual(xp,['sow','harvest'])
 }
})
