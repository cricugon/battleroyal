import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {setupPoplars} from '../server/poplarBank.js'
import {setupWoodStore} from '../server/woodStore.js'
import {REGROW,felled,poplars} from '../shared/poplar.js'
import {woodStock} from '../shared/woodStore.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const now=Date.parse('2026-03-28T15:00:00Z')
function room(...players){
 const events=[]
 return {players:new Map(players.map(p=>[p.id,p])),wood:{trees:{}},events,
  emit:(type,data)=>events.push({type,data})}
}
async function setup(t){
 const client=new MongoClient(uri)
 const db=client.db('poplars_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const trees=db.collection('poplars'),users=db.collection('users')
 const a={id:String(new ObjectId())},b={id:String(new ObjectId())}
 const query=p=>({_id:new ObjectId(p.id)})
 await users.insertMany([query(a),query(b)])
 const read=p=>users.findOne(query(p))
 const readTree=(_id=0)=>trees.findOne({_id})
 return {db,trees,users,a,b,read,readTree}
}

test('Chopera · dos servidores compiten por el décimo golpe y el árbol vuelve a las 24 horas exactas',integration,async t=>{
 const {db,a,b,read,readTree}=await setup(t)
 const left=room(a),right=room(b)
 const [one,two]=await Promise.all([setupPoplars(db,left),setupPoplars(db,right)])
 for(const invalid of [-1,0.5,poplars.length,'0'])assert.equal(one.hit(invalid,a.id,now,0,false),undefined)
 const hits=Array.from({length:9},(_,i)=>one.hit(0,a.id,now+1200*i,0,false))
 await one.flush()
 assert.deepEqual((await Promise.all(hits)).map(w=>w.logs),[1,2,3,4,5,6,7,8,9])
 const at=now+10800
 const results=await Promise.all([one.hit(0,a.id,at,1,false),two.hit(0,b.id,at,2,false)])
 assert.equal(results.filter(Boolean).length,1)
 const yaw=results[0]?1:2
 assert.deepEqual(await readTree(),{_id:0,hits:10,limit:10,at,yaw,seq:10})
 assert.equal((await read(a)).wood.logs,results[0]?10:9)
 assert.equal((await read(b)).wood?.logs??0,results[1]?1:0)
 for(const m of [left,right]){
  assert.deepEqual(m.wood.trees[0],{hits:10,at,yaw,seq:10})
  assert.deepEqual(m.events.at(-1),{type:'poplar',data:{id:0,hits:10,at,yaw,seq:10}})
 }
 assert.equal(REGROW,86400000)
 assert.ok(felled(left.wood.trees[0],at+REGROW-1))
 assert.equal(await two.hit(0,b.id,at+REGROW-1,2,true),undefined)
 assert.ok(!(await read(b)).wood?.bench)
 const after=room(a),bank=await setupPoplars(db,after)
 assert.deepEqual(after.wood.trees,left.wood.trees)
 assert.ok(!felled(after.wood.trees[0],at+REGROW))
 const revived=await bank.hit(0,a.id,at+REGROW,3,false)
 assert.equal(revived.logs,results[0]?11:10)
 assert.deepEqual(await readTree(),{_id:0,hits:1,limit:10,at:at+REGROW,yaw:3,seq:11})
})

test('Chopera · un tocón antiguo sigue en reposo y un chopo a medio cortar admite diez golpes en total',integration,async t=>{
 const {db,a,trees,readTree,read}=await setup(t)
 await trees.insertMany([{_id:0,hits:5,seq:25,at:now,yaw:0},{_id:1,hits:4,seq:14,at:now,yaw:0}])
 const first=room(a),one=await setupPoplars(db,first)
 assert.ok(felled(first.wood.trees[0],now))
 assert.equal(first.wood.trees[1].hits,4)
 assert.equal(await one.hit(0,a.id,now+1200,0,false),undefined)
 await one.hit(1,a.id,now+1200,0,false)
 const second=room(a),two=await setupPoplars(db,second)
 assert.equal(second.wood.trees[1].hits,5)
 assert.ok(!felled(second.wood.trees[1],now+2400))
 for(let i=2;i<=6;i++)await two.hit(1,a.id,now+1200*i,0,false)
 assert.equal((await readTree(1)).hits,10)
 assert.equal((await read(a)).wood.logs,6)
 assert.equal(await two.hit(0,a.id,now+REGROW-1,0,false),undefined)
 await two.hit(0,a.id,now+REGROW,0,false)
 assert.deepEqual(await readTree(),{_id:0,hits:1,limit:10,at:now+REGROW,yaw:0,seq:26})
 assert.equal((await read(a)).wood.logs,7)
})

test('Chopera · la vigésima leña da la mesa y fabricar conserva los recibos de cada tronco',integration,async t=>{
 const {db,a,read}=await setup(t)
 const match=room(a),bank=await setupPoplars(db,match)
 for(let i=0;i<20;i++){
  const wood=await bank.hit(Math.floor(i/10),a.id,now+1200*i,0,i===19)
  assert.deepEqual(wood,woodStock({logs:i+1,rev:i+1,bench:i===19}))
  assert.deepEqual(a.wood,wood)
 }
 const store=setupWoodStore(db)
 const rack=await store.request(a,{op:'craft',kind:'rack',rev:20})
 assert.equal(rack.crafted,'rack')
 assert.deepEqual(rack.wood,woodStock({bench:true,rev:21,rack:1}))
 const wood=await bank.hit(4,a.id,now+24000,0,false)
 assert.deepEqual(wood,woodStock({logs:1,rack:1,rev:22,bench:true}))
 assert.deepEqual((await read(a)).woodHits,{0:10,1:10,4:1})
})

test('Chopera · un reinicio recupera una entrega pendiente y reconoce otra ya abonada sin repetirla',integration,async t=>{
 const {db,a,users,trees,read,readTree}=await setup(t)
 // Fallo antes de ingresar la primera unidad, con la caída ya guardada.
 await trees.insertOne({_id:0,hits:9,limit:10,seq:9,at:now-1200,yaw:0})
 const broken=await setupPoplars({collection:name=>name==='poplars'?trees:{
  async findOneAndUpdate(){throw new Error('Sin conexión')}
 }},room(a))
 await assert.rejects(broken.hit(0,a.id,now,1,true),/Sin conexión/)
 assert.deepEqual((await readTree()).payment,{user:a.id,gift:true})
 assert.equal((await read(a)).wood,undefined)
 // Dos procesos reanudan la misma entrega, aunque el jugador esté ausente.
 await Promise.all([setupPoplars(db,room()),setupPoplars(db,room())])
 assert.equal((await readTree()).payment,undefined)
 assert.deepEqual((await read(a)).wood,{logs:1,bench:true,rev:1})
 // Esta vez falla la limpieza del recibo después de abonar la leña.
 const pending=await setupPoplars({collection:name=>name==='users'?users:{
  find:(...args)=>trees.find(...args),
  findOneAndUpdate:(...args)=>trees.findOneAndUpdate(...args),
  async updateOne(){throw new Error('Corte después de pagar')}
 }},room(a))
 await assert.rejects(pending.hit(1,a.id,now+1200,0,false),/Corte después de pagar/)
 assert.deepEqual((await readTree(1)).payment,{user:a.id,gift:false})
 const saved=await read(a)
 assert.deepEqual(saved.wood,{logs:2,bench:true,rev:2})
 const restarted=room(a)
 await setupPoplars(db,restarted)
 assert.deepEqual(await read(a),saved)
 assert.equal((await readTree(1)).payment,undefined)
 assert.deepEqual(a.wood,woodStock(saved.wood))
 assert.equal(restarted.wood.trees[0].hits,10)
 assert.equal(restarted.wood.trees[1].hits,1)
})
