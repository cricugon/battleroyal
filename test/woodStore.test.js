import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {setupFarms} from '../server/farms.js'
import {setupWoodStore} from '../server/woodStore.js'
import {cellSize,plots} from '../shared/vega.js'
import {dayAt,workFarm} from '../shared/farming.js'
import {rollFish} from '../shared/fish.js'
import {gameParts,smallGameLot} from '../shared/hunting.js'
import {footprint,furnitureAt,nearFurniture,placementError,woodStock,SHED_KG} from '../shared/woodStore.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const plot=plots[1],key=plot.id,cell=3*plot.cols+3
const at=index=>({x:plot.x+cellSize*(index%plot.cols+.5),y:0,z:plot.z+cellSize*(Math.floor(index/plot.cols)+.5)})
const player=(id,wood)=>({id,connected:true,wood,bag:{},weapons:[],fishingDone:true,crayfishDone:true,huntUnlocked:true,...at(cell)})
async function setup(t,home=true){
 const client=new MongoClient(uri)
 const db=client.db('wood_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),other=new ObjectId()
 const farm={rev:0,cells:{},water:null,day:dayAt(Date.now())}
 const farmStock={tools:{hoe:true,shovel:true},seeds:{beans:15},produce:{watermelon:90}}
 const wood=woodStock({bench:home,logs:home?600:20})
 await users.insertMany([
  {_id,name:'Carmen',wood,farmStock,...(home&&{vegaPlots:[key],farms:{[key]:farm}})},
  {_id:other,name:'María',coins:2000,wood}
 ])
 const gardens=await setupFarms(db),store=setupWoodStore(db)
 const p=player(String(_id),wood),neighbor=player(String(other),wood)
 const read=()=>users.findOne({_id})
 const run=(op,args={})=>store.request(p,{type:'wood',op,plot:key,cell,rev:p.wood.rev,...args})
 async function build(kind){
  const made=await run('craft',{kind})
  assert.equal(made.crafted,kind,made.error)
  const result=await run('place',{kind})
  assert.ok(!result.error,result.error)
  return result
 }
 return {db,users,_id,p,neighbor,read,store,gardens,run,build}
}

test('Muebles · las 18 casillas respetan las lindes y las herramientas, también al girar',()=>{
 assert.equal(SHED_KG,320)
 assert.deepEqual(footprint(plot,'rack',cell),[cell])
 assert.equal(footprint(plot,'shed',cell).length,18)
 assert.equal(footprint(plot,'shed',cell,1).at(-1),cell+plot.cols*2+5)
 assert.deepEqual(footprint(plot,'shed',plot.widths[0]-2),[])
 assert.deepEqual(footprint(plot,'shed',plot.cols*9+plot.cols-1),[])
 assert.deepEqual(footprint(plot,'shed',plot.cols*(plot.rows-1)),[])
 assert.deepEqual(footprint(plot,'shed',cell,'0'),[])
 assert.deepEqual(footprint(plot,'constructor',cell),[])
 const piece={kind:'shed',cell,rot:1},farm={cells:{},furniture:[piece]}
 for(const i of footprint(plot,piece.kind,cell,1)){
  assert.equal(furnitureAt(plot,farm,i),piece)
  assert.ok(nearFurniture(at(i),plot,piece))
  assert.ok(placementError(plot,farm,'rack',i))
  for(const action of ['till','dig'])assert.ok(workFarm(plot,farm,{tools:{hoe:true,shovel:true}},
   {action,index:i},Date.now()))
 }
 assert.deepEqual(farm.cells,{})
 for(const type of ['crop','ditch','dry'])assert.ok(placementError(plot,{cells:{[cell+1]:{type}}},'shed',cell))
 assert.equal(placementError(plot,{cells:{[cell+1]:{type:'soil'}}},'shed',cell),null)
})

test('Mesa de Axel · solo se fabrica un leñero en la fase indicada, incluso sin parcela',integration,async t=>{
 const {p,run,read,store,db}=await setup(t,false)
 assert.ok((await run('craft',{kind:'rack'})).error)
 p.woodRun={kind:'wood',phase:'cut'}
 assert.ok((await run('craft',{kind:'rack'})).error)
 p.woodRun.phase='craft'
 assert.ok((await run('craft',{kind:'shed'})).error)
 const order={type:'wood',op:'craft',kind:'rack',rev:0}
 const results=await Promise.all([store.request(p,order),setupWoodStore(db).request({...p},order)])
 assert.equal(results.filter(r=>r.crafted==='rack').length,1)
 assert.equal(results.filter(r=>r.error).length,1)
 assert.deepEqual((await run('list')).wood,woodStock({rack:1,rev:1}))
 assert.ok((await run('craft',{kind:'rack'})).error)
 delete p.woodRun
 assert.ok((await run('place',{kind:'rack'})).error)
 assert.deepEqual((await read()).wood,p.wood)
})

test('Mesa de Axel · si se pierden la respuesta y la consulta, al volver se confirma el mismo leñero',integration,async t=>{
 const {p,users,read}=await setup(t,false)
 p.woodRun={kind:'wood',phase:'craft'}
 let fail=false
 const store=setupWoodStore({collection:()=>({
  findOne(...args){
   if(fail){fail=false;throw new Error('Lectura perdida')}
   return users.findOne(...args)
  },
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   fail=true
   throw new Error('Respuesta perdida')
  }
 })})
 const q={op:'craft',kind:'rack',rev:0}
 await assert.rejects(store.request(p,q),/Lectura perdida/)
 assert.deepEqual(await store.request(p,q),{crafted:'rack',wood:woodStock({rack:1,rev:1})})
 assert.deepEqual((await read()).wood,p.wood)
 assert.ok((await store.request(p,q)).error)
})

test('Leñero · propiedad, distancia, contenido privado y retirada antes de transferir la huerta',integration,async t=>{
 const {p,run,build,store,read,neighbor,gardens}=await setup(t)
 const {farm}=await build('rack')
 assert.equal(p.wood.logs,580)
 assert.equal(p.wood.rack,0)
 assert.deepEqual(farm.furniture,[{kind:'rack',cell,rot:0}])
 p.bag.bait=2
 assert.ok((await run('deposit',{id:'bag-bait',count:1})).error)
 const deposit=await run('deposit',{id:'logs',count:450})
 assert.equal(deposit.capacity,null)
 assert.equal(deposit.inside[0].count,450)
 assert.equal(deposit.outside[0].count,130)
 assert.ok((await run('pack')).error)
 const data=await gardens.nearby(p.z)
 assert.deepEqual(data.farms[key].furniture,farm.furniture)
 assert.deepEqual(Object.keys(data.farms[key]).sort(),['cells','day','furniture','owner','rev','water'])
 assert.ok((await gardens.field(p.id,{plot:key,action:'dig',index:cell,rev:farm.rev},p)).error)
 const sale={plot:key,price:250}
 assert.ok((await gardens.listSale(p.id,sale)).error)
 const before=await read()
 for(const op of ['open','deposit','withdraw','pack']){
  const q={op,plot:key,cell,id:'logs',count:1,rev:p.wood.rev}
  const result=await store.request(neighbor,q)
  assert.ok(result.error&&!result.inside&&!result.outside)
  assert.ok((await store.request({...p,...at(cell+7)},q)).error)
  assert.ok((await store.request({...p,team:'red'},q)).error)
 }
 assert.deepEqual(await read(),before)
 assert.equal((await run('withdraw',{id:'logs',count:450})).inside.length,0)
 const packed=await run('pack')
 assert.equal(packed.wood.rack,1)
 assert.equal(packed.wood.logs,580)
 assert.deepEqual(packed.farm.furniture,[])
 const listing=(await gardens.listSale(p.id,sale)).listings[key].id
 assert.ok((await run('place',{kind:'rack'})).error)
 assert.ok(!(await gardens.buy(neighbor.id,{...sale,listing})).error)
 assert.ok((await run('place',{kind:'rack'})).error)
 assert.equal((await read()).wood.rack,1)
})

test('Cobertizo · pesos, existencias agrícolas y lotes de caza y pesca conservan su valor y su origen',integration,async t=>{
 const {p,run,build,read,db}=await setup(t)
 await build('shed')
 assert.equal(p.wood.logs,550)
 assert.equal((await run('open')).capacity,320)
 const fish=rollFish(randomUUID(),()=>0)
 const [hide]=gameParts({id:42,species:'deer',value:{hide:44},coto:{owner:'vecino',plot:key}})
 const rabbit=smallGameLot({id:43,species:'rabbit',size:1,value:{whole:28},damage:0})
 p.gameBag=[hide,rabbit]
 p.fishBag=[fish]
 p.bag={bait:7,crayfish:2,light:15}
 for(const [id,count] of [[fish.id,1],[hide.id,1],[rabbit.id,1],['bag-bait',6],['bag-crayfish',2],
  ['bag-light',10],['seed-beans',4],['produce-watermelon',1]]){
  const r=await run('deposit',{id,count,price:9000,weight:0})
  assert.ok(!r.error,r.error)
 }
 assert.deepEqual(p.bag,{bait:1,light:5})
 assert.deepEqual(p.fishBag,[])
 assert.deepEqual(p.gameBag,[])
 assert.deepEqual((await read()).farmStock,{tools:{hoe:true,shovel:true},seeds:{beans:11},produce:{watermelon:89}})
 const restarted=setupWoodStore(db)
 const opened=await restarted.request(p,{op:'open',plot:key,cell})
 assert.equal(opened.inside.length,8)
 assert.ok((await run('pack')).error)
 for(const count of [NaN,-1,0,1.5,2,'1',Number.MAX_SAFE_INTEGER]){
  assert.ok((await run('withdraw',{id:fish.id,count})).error)
 }
 p.bag.medkit=14
 assert.ok((await run('withdraw',{id:rabbit.id,count:1})).error)
 delete p.bag.medkit
 for(const {id,count} of opened.inside){
  const r=await run('withdraw',{id,count,price:999})
  assert.ok(!r.error,r.error)
 }
 assert.deepEqual(p.bag,{bait:7,light:15,crayfish:2})
 assert.deepEqual(p.gameBag,[hide,rabbit])
 assert.deepEqual(p.fishBag,[fish])
 assert.deepEqual((await read()).farmStock,{tools:{hoe:true,shovel:true},seeds:{beans:15},produce:{watermelon:90}})
 assert.equal((await run('deposit',{id:'logs',count:320})).kg,320)
 assert.ok((await run('deposit',{id:'bag-bait',count:1})).error)
 assert.equal(p.bag.bait,7)
 assert.equal((await run('withdraw',{id:'logs',count:320})).kg,0)
 assert.equal((await run('pack')).wood.shed,1)
})

test('Cobertizo · dos retiradas simultáneas y una respuesta perdida no duplican la captura',integration,async t=>{
 const {db,p,run,build,users}=await setup(t)
 await build('shed')
 const fish=rollFish(randomUUID(),()=>0)
 p.fishBag=[fish]
 const counter={beginTrade(p){p.trading=true},endTrade(p){delete p.trading}}
 const lost=setupWoodStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   assert.ok(p.trading)
   assert.deepEqual(p.fishBag,[])
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  }
 })},counter)
 const deposit={op:'deposit',id:fish.id,count:1,rev:p.wood.rev,plot:key,cell}
 assert.equal((await lost.request(p,deposit)).inside.length,1)
 assert.ok(!p.trading)
 assert.deepEqual(p.fishBag,[])
 assert.ok((await lost.request(p,deposit)).error)
 const b=player(p.id,p.wood),withdraw={...deposit,op:'withdraw',rev:p.wood.rev}
 const replies=await Promise.all([setupWoodStore(db).request(p,withdraw),setupWoodStore(db).request(b,withdraw)])
 assert.equal(replies.filter(r=>r.error).length,1)
 assert.deepEqual([...(p.fishBag??[]),...(b.fishBag??[])],[fish])
 assert.deepEqual((await run('open')).inside,[])
})

test('Vega · una parcela nunca puede quedar anunciada y amueblada a la vez',integration,async t=>{
 const {p,run,read,gardens}=await setup(t)
 await run('craft',{kind:'rack'})
 const [sale,place]=await Promise.all([
  gardens.listSale(p.id,{plot:key,price:200}),
  run('place',{kind:'rack'})
 ])
 assert.notEqual(!!sale.error,!!place.error)
 const owner=await read()
 assert.equal(!!owner.vegaSales?.[key],!sale.error)
 assert.equal(!!owner.farms[key].furniture?.length,!place.error)
 assert.equal(owner.wood.rack,place.error?1:0)
})

test('Cobertizo · si falla la escritura y la comprobación solo se devuelve lo reservado',integration,async t=>{
 const {p,build,users}=await setup(t)
 await build('shed')
 p.bag={bait:5,light:10}
 let fail=false
 const store=setupWoodStore({collection:()=>({
  findOne(...args){
   if(fail){fail=false;throw new Error('Lectura perdida')}
   return users.findOne(...args)
  },
  async findOneAndUpdate(){
   assert.deepEqual(p.bag,{bait:2,light:10})
   fail=true
   throw new Error('No se guardó')
  }
 })})
 await assert.rejects(store.request(p,{op:'deposit',id:'bag-bait',count:3,rev:p.wood.rev,plot:key,cell}),/Lectura perdida/)
 p.bag.light=1
 p.bag.bait--
 assert.deepEqual((await store.request(p,{op:'open',plot:key,cell})).inside,[])
 assert.deepEqual(p.bag,{bait:4,light:1})
})
