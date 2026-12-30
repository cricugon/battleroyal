import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {Match} from '../dist/match.mjs'
import {setupPoplars} from '../server/poplarBank.js'
import {CAPACITY} from '../shared/catalog.js'
import {canMoveVega,vegaHeight} from '../shared/vega.js'
import {poplars,woodTrees,nearPoplar,treeLimit,treeHits,REGROW,poplarStage} from '../shared/poplar.js'

const now=Date.parse('2026-03-28T15:00:00Z')
const trails=woodTrees.slice(poplars.length)
function onSlope(){
 for(const t of trails){
  if(treeLimit(t)!==5||t.y<2)continue
  const x=t.x,z=t.z+1.1,p={x,z,y:vegaHeight(x,z),yaw:0}
  if(canMoveVega(p,x,z)&&nearPoplar(p,{},now)===t)return {t,p}
 }
 assert.fail('Falta un árbol pequeño en la ladera')
}

test('Senda · caminar no consulta árboles, el hacha de prácticas solo permite cortar chopos',()=>{
 const m=new Match({now,crowd:false}),{t,p:point}=onSlope()
 const p=m.join({id:'a'.repeat(24),name:'Alba',woodDone:true,axe:true})
 Object.assign(p,point)
 m.wood.bank={}
 const untouched=()=>assert.fail('Un paso normal no debe consultar árboles')
 m.wood.trees=new Proxy({},{get:untouched,ownKeys:untouched})
 for(let i=0;i<30;i++){
  m.input(p,{yaw:0,pitch:0,right:0,forward:1})
  m.step(.025,m.now+25)
  assert.equal(m.privateState(p).poplars,undefined)
 }
 m.wood.trees={}
 Object.assign(p,point,{woodRun:{kind:'wood',phase:'cut',cut:0}})
 m.wood.chop(p)
 assert.ok(!p.swing)
 delete p.woodRun
 m.action(p,{type:'woodChop'})
 assert.equal(p.swing.id,t.id)
})

test('Senda · la motosierra exige solo el peso restante y lo comprueba otra vez al impactar',async()=>{
 const m=new Match({now,crowd:false}),{t,p:point}=onSlope()
 const p=m.join({id:'b'.repeat(24),name:'Sol',woodDone:true,chainsaw:true})
 Object.assign(p,point)
 const limit=treeLimit(t),amount=limit-2
 m.wood.trees[t.id]={hits:2,limit,at:now-REGROW*4,yaw:0,seq:2}
 let cuts=0
 m.wood.bank={async saw(id){
  cuts++
  assert.equal(id,t.id)
  return {amount,wood:{logs:p.wood.logs+amount,rev:1}}
 }}
 p.wood.logs=CAPACITY-amount+1
 m.wood.chop(p)
 assert.ok(!p.swing)
 p.wood.logs--
 m.wood.chop(p)
 assert.equal(p.swing.id,t.id)
 p.bag.medkit=1
 await m.wood.strike(p,p.swing)
 assert.equal(cuts,0)
 delete p.bag.medkit
 delete p.swing
 m.wood.chop(p)
 await m.wood.strike(p,p.swing)
 assert.equal(cuts,1)
 assert.equal(p.wood.logs,CAPACITY)
 assert.equal(p.chop.amount,amount)
})

test('Senda · al conectar se omiten los árboles regenerados y se mantienen los cortes parciales',()=>{
 const m=new Match({now,crowd:false}),t=trails.find(t=>treeLimit(t)===5)
 const cut={hits:4,limit:5,at:now-REGROW*7,seq:4}
 const fallen={...cut,hits:5,at:now-REGROW+1,seq:5}
 m.wood.trees={[t.id]:fallen,2:{hits:10,at:now-REGROW},3:{hits:9,at:now-REGROW*8}}
 assert.deepEqual(m.wood.treeChanges(now),{[t.id]:fallen,3:m.wood.trees[3]})
 assert.deepEqual(m.wood.treeChanges(now+1),{3:m.wood.trees[3]})
 m.wood.trees[t.id]=cut
 assert.equal(m.wood.treeChanges(now+REGROW)[t.id],cut)
})

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
test('Senda · la última madera y la experiencia se cobran una vez. El tamaño vuelve a las 24 horas',integration,async t=>{
 const client=new MongoClient(uri),db=client.db('senda_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),trees=db.collection('poplars')
 const a=new ObjectId(),b=new ObjectId(),awards=[]
 await users.insertMany([{_id:a},{_id:b}])
 const create=async()=>{
  const events=[],wood={trees:{}}
  const bank=await setupPoplars(db,{wood,
   players:new Map([a,b].map(id=>[String(id),{id:String(id),woodDone:true}])),
   emit:(type,data)=>events.push({type,data}),
   publicCoins:{work:(p,kind)=>awards.push(kind)}})
  return {bank,wood,events}
 }
 const left=await create(),tree=trails.find(t=>treeLimit(t)===5),{id}=tree
 const limit=treeLimit(tree),at=now+7*REGROW
 for(let i=0;i<limit-1;i++)await left.bank.hit(id,String(a),now+i*1200,0,false)
 const right=await create()
 assert.equal(treeHits(right.wood.trees[id],at),limit-1)
 assert.deepEqual(awards,[])
 const results=await Promise.all([left.bank.hit(id,String(a),at,1,false),right.bank.saw(id,String(b),at,2)])
 assert.equal(results.filter(Boolean).length,1)
 if(results[1])assert.equal(results[1].amount,1)
 const total=async()=>(await users.find({}).toArray()).reduce((sum,u)=>sum+(u.wood?.logs??0),0)
 assert.equal(await total(),limit)
 assert.deepEqual(awards,['chop'])
 assert.equal(await trees.countDocuments(),1)
 for(const room of [left,right]){
  assert.equal(room.events.at(-1).data.limit,limit)
  assert.equal(room.wood.trees[id].hits,limit)
  assert.equal(room.wood.trees[id].seq,limit)
 }
 const restart=await create(),state=restart.wood.trees[id]
 for(const [index,stage] of ['stump','sprout','young','growing'].entries()){
  assert.equal(poplarStage(state,at+index*REGROW/4),stage)
 }
 assert.equal(await restart.bank.saw(id,String(a),at+REGROW-1,0),undefined)
 assert.equal(await total(),limit)
 assert.equal(poplarStage(state,at+REGROW),'mature')
 assert.equal((await restart.bank.saw(id,String(a),at+REGROW,0)).amount,limit)
 assert.equal(await total(),2*limit)
 assert.deepEqual(awards,['chop','chop'])
 const large=trails.find(t=>treeLimit(t)===10)
 await restart.bank.hit(large.id,String(a),at,0,false)
 assert.equal((await restart.bank.saw(large.id,String(b),at+1200,0)).amount,9)
 assert.equal(await total(),2*limit+10)
 assert.equal(await trees.countDocuments(),2)
})
