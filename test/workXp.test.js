import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupPublicRewards} from '../server/publicRewards.js'
import {setupStore} from '../server/store.js'
import {MAX_XP,levelRewards} from '../shared/levels.js'
import {workUnits,XP_UNIT} from '../shared/workXp.js'
import {huntOffers,gameParts} from '../shared/hunting.js'
import {rollFish} from '../shared/fish.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}

async function setup(t,initial={}){
 const client=new MongoClient(uri),db=client.db('work_xp_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),id=_id.toHexString()
 await users.insertOne({_id,coins:40,...initial})
 const p={id,level:1,connected:true,bag:{},weapons:[],wallet:40,dailyStreak:3}
 const sent=[],store=setupPublicRewards(db)
 const match=new Match({now:Date.now(),publicRewards:store,crowd:false,tell:(...args)=>sent.push(args)})
 match.players.set(id,p)
 match.rosterVersion=1
 const bank=match.publicCoins
 return {db,users,_id,id,p,sent,match,store,bank,read:()=>users.findOne({_id})}
}

test('XP · se cuenta el trabajo realizado, independientemente de los lotes',()=>{
 for(const kind of ['sellCrop','sellCrayfish','crayfish']){
  assert.equal(workUnits(kind,5)+workUnits(kind,15),XP_UNIT)
  assert.equal(workUnits(kind,20),XP_UNIT)
 }
 assert.equal(workUnits('craft',200),20*XP_UNIT)
 for(const key of ['till','drop','buy','toString','__proto__'])assert.equal(workUnits(key),0)
 for(const n of [0,-5,1.5,NaN,Infinity,'10'])assert.equal(workUnits('fish',n),0)
})

test('XP · una respuesta perdida no repite puntos ni la skin y el ascenso se ve en la sala',integration,async t=>{
 const {p,bank,match,sent,store,read}=await setup(t,{xp:59,workFraction:19})
 let lost=true
 const work=store.work
 store.work=async(...args)=>{
  const result=await work(...args)
  if(lost){lost=false;throw new Error('Respuesta perdida')}
  return result
 }
 bank.work({...p,team:'red'},'hunt')
 bank.work({...p,bot:true},'hunt')
 match.duel=true
 bank.work(p,'hunt')
 match.duel=false
 bank.work(p,'water')
 const current={...p}
 match.players.set(p.id,current)
 await bank.flush()
 const state=await read(),skin=levelRewards(2)[0].id
 assert.deepEqual([state.xp,state.workFraction,state.skinCounts[skin],state.coins],[60,0,1,40])
 assert.deepEqual([current.level,match.rosterVersion,p.wallet,p.dailyStreak],[2,2,40,3])
 assert.deepEqual(sent,[[p.id,'workXp',{kind:'water',from:1,level:2,units:1}]])
 assert.equal(state.workReceipts.length,1)
})

test('XP · las fracciones sobreviven al reinicio y a una misión concurrente',integration,async t=>{
 const {db,id,store,read}=await setup(t)
 const token=randomUUID()
 await Promise.all([
  store.work(id,token,'crayfish',5),
  store.work(id,token,'crayfish',5),
  store.work(id,randomUUID(),'sellCrop',10),
  store.mowing(id,Date.now(),randomUUID(),180000)
 ])
 const initial=await read()
 assert.deepEqual([initial.xp,initial.workFraction,initial.coins],[80,15,46])
 const next=setupPublicRewards(db)
 await next.work(id,randomUUID(),'harvest')
 const later=await read()
 assert.deepEqual([later.xp,later.workFraction,later.workReceipts.length],[81,0,3])
 assert.equal(later.skinCounts[levelRewards(2)[0].id],1)
})

test('XP · el último trabajo se limita a la fracción que falta para el nivel 100',integration,async t=>{
 const {bank,p,sent,read}=await setup(t,{xp:MAX_XP-1,workFraction:17})
 bank.work(p,'craft',200)
 bank.work(p,'fish')
 await bank.flush()
 const state=await read()
 assert.deepEqual([state.xp,state.workFraction,p.level,sent.length,sent[0][2].units],[MAX_XP,0,100,1,3])
})

test('XP · la venta confirmada paga por producto, sin compras, reventa corriente ni multas',integration,async t=>{
 const missions=Object.fromEntries(['hunt','poaching','fishing','crayfish'].map(k=>[k,{runs:1}]))
 const {db,p,bank,sent,read}=await setup(t,{missions,farmStock:{produce:{beans:15}}})
 Object.assign(p,{huntUnlocked:true,poachingUnlocked:true,fishingDone:true,crayfishDone:true,
  bag:{crayfish:5,light:60},fishBag:[rollFish(3,()=>0)]})
 const store=setupStore(db,undefined,Date.now,()=>0)
 const work=(kind,n)=>bank.work(p,kind,n)
 let version=0
 async function trade(id,shop='super',extra={}){
  const order={id,sell:true,version,...extra}
  const result=await store.trade(p.id,order,p,randomUUID(),shop,null,work)
  assert.ok(!result.error,result.error)
  assert.equal(result.storeVersion,++version)
  return result
 }
 await trade('bait','super',{sell:false})
 await trade('light')
 await trade('produce-beans','estanco',{count:10})
 const stale=await store.trade(p.id,{id:'produce-beans',sell:true,version:2,count:5},p,randomUUID(),'super',null,work)
 assert.ok(stale.error)
 await trade('fish-3')
 await trade('crayfish','estanco')
 const a={species:'deer',id:1,size:1,points:4,damage:0,value:{whole:100,meat:30,hide:10,trophy:20}}
 p.gameBag=gameParts(a)
 await trade(p.gameBag[0].id)
 const whole=async animal=>{
  p.hunt={mode:'carry',animal}
  return trade(huntOffers(p,'hunter')[0].id,'hunter')
 }
 await whole({...a,id:2})
 assert.equal((await whole({...a,id:3,species:'lynx'})).fine,200)
 await bank.flush()
 assert.deepEqual(sent.map(([,event,r])=>[event,r.kind,r.units]),[
  ['workXp','sellCrop',10],['workXp','sellFish',20],['workXp','sellCrayfish',5],
  ['workXp','sellPart',20],['workXp','sellGame',60]
 ])
 const state=await read()
 assert.deepEqual([state.xp,state.workFraction],[5,15])
})

test('XP · la reconciliación de una venta tras perder su respuesta liquida el trabajo una vez',integration,async t=>{
 const {p,db,bank,sent,read}=await setup(t,{farmStock:{produce:{beans:10}}})
 const users=db.collection('users')
 let lost=true
 const proxy=Object.create(users)
 proxy.findOneAndUpdate=async(...args)=>{
  const result=await users.findOneAndUpdate(...args)
  if(lost){lost=false;throw new Error('Respuesta perdida')}
  return result
 }
 const store=setupStore({collection:name=>name==='users'?proxy:db.collection(name)})
 const order={id:'produce-beans',sell:true,count:5,version:0}
 const token=randomUUID(),sell=()=>store.trade(p.id,order,p,token,'super',null,(kind,n)=>bank.work(p,kind,n))
 assert.equal((await sell()).coins,65)
 assert.ok((await sell()).error)
 await bank.flush()
 assert.equal(sent.length,1)
 assert.equal((await read()).workFraction,5)
})
