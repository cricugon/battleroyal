import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {MongoClient,ObjectId} from 'mongodb'
import {setupFarms} from '../server/farms.js'
import {setupBirdBank} from '../server/birdBank.js'
import {setupWoodStore} from '../server/woodStore.js'
import {xpForLevel} from '../shared/levels.js'
import {cellSize,plots} from '../shared/vega.js'
import {dayAt,workFarm} from '../shared/farming.js'
import {rollFish} from '../shared/fish.js'
import {rollBird} from '../shared/birdSpecies.js'
import {makeTrophy,trophyFits,taxidermyPrice} from '../shared/taxidermy.js'
import {gameParts,smallGameLot} from '../shared/hunting.js'
import {footprint,furnitureAt,nearFurniture,placementError,woodStock,SHED_KG} from '../shared/woodStore.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const plot=plots[1],key=plot.id,cell=3*plot.cols+3
const at=index=>({x:plot.x+cellSize*(index%plot.cols+.5),y:0,z:plot.z+cellSize*(Math.floor(index/plot.cols)+.5)})
const player=(id,wood)=>({id,connected:true,wood,bag:{},weapons:[],fishingDone:true,crayfishDone:true,huntUnlocked:true,...at(cell)})
async function setup(t,home=true,logs=home?600:20){
 const client=new MongoClient(uri)
 const db=client.db('wood_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const users=db.collection('users'),_id=new ObjectId(),other=new ObjectId()
 const farm={rev:0,cells:{},water:null,day:dayAt(Date.now())}
 const farmStock={tools:{hoe:true,shovel:true},seeds:{beans:15},produce:{watermelon:90}}
 const wood=woodStock({bench:home,logs})
 await users.insertMany([
  {_id,name:'Carmen',wood,farmStock,...(home&&{xp:xpForLevel(15),vegaPlots:[key],farms:{[key]:farm}})},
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

test('Trofeos · el montaje y la tarifa dependen de la especie y de la tasación',()=>{
 const large={species:'deer',points:12,size:1.52,value:{whole:1000}}
 assert.equal(taxidermyPrice(large,'head'),105)
 assert.equal(taxidermyPrice(large,'whole'),null)
 assert.equal(taxidermyPrice({...large,value:{whole:100,eaten:true}},'head'),null)
 assert.equal(taxidermyPrice({part:'meat',species:'boar',price:16},'head'),null)
 const t=makeTrophy(large,'head','deer')
 assert.equal(t.points,12)
 assert.equal(t.size,1.52)
 assert.match(t.name,/especial/)
 assert.equal(trophyFits(t,'wall'),true)
 assert.equal(trophyFits(t,'table'),false)
 for(const species of ['rabbit','partridge','pigeon']){
  const lot=smallGameLot({id:42,species,size:1.2,damage:0,value:{whole:20}})
  assert.equal(taxidermyPrice(lot,'whole'),8)
  assert.equal(makeTrophy(lot,'whole','small').size,1.2)
 }
 for(const species of ['rabbit','partridge','pigeon','lynx','vulture']){
  const a={species,size:1,value:{whole:30}}
  const whole=makeTrophy(a,'whole',species)
  assert.ok(trophyFits(whole,'table')&&trophyFits(whole,'showcase'))
  assert.equal(trophyFits(whole,'shelf'),!['lynx','vulture'].includes(species))
  assert.ok(!trophyFits(whole,'wall'))
  assert.equal(!!makeTrophy(a,'head','head'),species==='lynx')
 }
})

test('Mercadillo · colocar y recuperar una cabaña amueblada por piezas sin desbloquear la mesa ni la receta',integration,async t=>{
 const {users,_id,run,read}=await setup(t)
 await users.updateOne({_id},{$set:{xp:0,'wood.bench':false,'wood.cabin':1,'wood.table':1}})
 assert.match((await run('craft',{kind:'shed'})).error,/mesa/)
 assert.ifError((await run('place',{kind:'cabin'})).error)
 const interior=action=>run('furnish',{action,area:'floor',slot:1,kind:'table'})
 assert.ifError((await interior('place')).error)
 assert.ok((await run('pack')).error)
 assert.ifError((await interior('pack')).error)
 assert.ifError((await run('pack')).error)
 const {wood}=await read()
 assert.equal(wood.table,1)
 assert.equal(wood.cabin,1)
 assert.equal(wood.bench,false)
 assert.equal(wood.logs,600)
})

test('Interior · la mesa exige nivel 16 o 17 y madera, las piezas no se pueden dejar en el huerto',integration,async t=>{
 const {users,_id,p,run,read}=await setup(t)
 for(const [kind,cost] of Object.entries({shelf:10,table:12,showcase:18,bed:24,sofa:22})){
  const level=['bed','sofa'].includes(kind)?17:16
  const craft=()=>run('craft',{kind,level:99,logs:500})
  await users.updateOne({_id},{$set:{xp:xpForLevel(level)-1,'wood.logs':cost}})
  assert.match((await craft()).error,new RegExp('nivel '+level))
  await users.updateOne({_id},{$set:{xp:xpForLevel(level),'wood.logs':cost-1}})
  assert.match((await craft()).error,/leña/)
  await users.updateOne({_id},{$set:{'wood.logs':cost}})
  assert.equal((await craft()).crafted,kind)
  assert.equal(p.wood.logs,0)
  assert.ok((await run('place',{kind})).error)
  assert.equal((await read()).wood[kind],1)
 }
})

test('Interior · paredes, soportes, privacidad, traslado y recuperación sin duplicar la colección',integration,async t=>{
 const {db,p,run,users,_id,build,neighbor,store,read,gardens}=await setup(t)
 const head=makeTrophy({species:'boar',points:8,size:1.52,value:{whole:1000}},'head','colmillos')
 const lynx=makeTrophy({species:'lynx',size:1,value:{whole:600}},'whole','lince')
 const bird=makeTrophy({part:'small',species:'pigeon',weight:.6,price:30},'whole','torcaz')
 await users.updateOne({_id},{$set:{trophies:[head,lynx,bird],xp:xpForLevel(16)}})
 await build('cabin')
 for(const kind of ['table','shelf'])assert.ifError((await run('craft',{kind})).error)
 const make=(action,slot,args={})=>run('furnish',{action,area:'floor',slot,...args})
 const wall={area:'walls',id:head.id}
 assert.deepEqual((await run('collection')).homes,[{plot:key,cell}])
 assert.ok((await store.request(neighbor,{op:'room',plot:key,cell})).error)
 assert.ok((await make('mount',0,{id:bird.id})).error)
 assert.ok((await make('place',0,{kind:'cabin'})).error)
 assert.ok((await make('place',-1,{kind:'table'})).error)
 assert.ok((await make('place',0,{kind:'table',area:'walls'})).error)
 assert.ok((await make('mount',0,{area:'walls',id:bird.id})).error)
 assert.ok((await make('mount',0,{area:'walls',id:'inventado'})).error)
 assert.ifError((await make('mount',0,wall)).error)
 assert.ifError((await make('place',0,{kind:'shelf'})).error)
 assert.ok((await make('mount',0,{id:lynx.id})).error)
 assert.ifError((await make('mount',0,{id:bird.id})).error)
 assert.ifError((await make('place',1,{kind:'table'})).error)
 const rev=p.wood.rev
 assert.ifError((await make('mount',1,{id:lynx.id})).error)
 assert.ok((await make('take',1,{id:lynx.id,rev})).error)
 assert.ok((await make('pack',1)).error)
 assert.ok((await make('move',0,{to:1})).error)
 assert.ifError((await make('move',1,{to:5})).error)
 assert.ok((await run('pack')).error)
 const dest=cell+2
 assert.deepEqual((await run('move',{kind:'cabin',cell:dest,from:cell,rot:3})).filled,[dest])
 const publicFarm=(await gardens.nearby(plot.gate.z)).farms[key]
 assert.equal(publicFarm.furniture[0].rot,3)
 assert.doesNotMatch(JSON.stringify(publicFarm),/colmillos|torcaz|"id"|"name"/)
 assert.equal(publicFarm.furniture[0].room.floor[5].trophy.species,'lynx')
 const next=setupWoodStore(db)
 const open=()=>next.request(p,{op:'room',plot:key,cell:dest})
 const saved=await open()
 assert.equal(saved.farm.furniture[0].rot,3)
 assert.deepEqual(saved.trophies,[])
 assert.deepEqual(saved.room.walls[0],head)
 assert.deepEqual(saved.room.floor[5].trophy,lynx)
 assert.equal((await read()).woodStorage[key][cell],undefined)
 for(const [slot,t] of [[5,lynx],[0,bird]]){
  assert.ifError((await make('take',slot,{cell:dest,id:t.id})).error)
  assert.ifError((await make('pack',slot,{cell:dest})).error)
 }
 assert.ok((await run('pack',{cell:dest})).error)
 const q={op:'furnish',action:'take',cell:dest,plot:key,rev:p.wood.rev,slot:0,...wall}
 const replies=await Promise.all([store.request(p,q),next.request({...p},q)])
 assert.equal(replies.filter(r=>!r.error).length,1)
 const again=await open()
 assert.deepEqual(again.trophies,[lynx,bird,head])
 assert.deepEqual(again.filled,[])
 assert.ifError((await run('pack',{cell:dest})).error)
 assert.equal((await read()).wood.cabin,1)
})

test('Cebo de lince · la mesa comprueba misión, nivel, aves y cupo diario sin retirar las aves',integration,async t=>{
 const {users,_id,p,run,read}=await setup(t,true,2)
 const craft=()=>run('craft',{kind:'lynxBait',ambushUnlocked:true,level:100})
 const birdGear={cages:2,birds:[rollBird('park','a',()=>0),rollBird('vega','b',()=>0)]}
 Object.assign(p,{poachingUnlocked:true,birdGear,level:15})
 assert.match((await craft()).error,/A la espera/)
 p.ambushUnlocked=true
 assert.match((await craft()).error,/A la espera/)
 await users.updateOne({_id},{$set:{'missions.ambush.runs':1}})
 assert.match((await craft()).error,/jaulas/)
 await users.updateOne({_id},{$set:{birdGear,xp:xpForLevel(14)}})
 assert.match((await craft()).error,/nivel 15/)
 await users.updateOne({_id},{$set:{xp:xpForLevel(15)}})
 p.bag={boarBait:160}
 assert.match((await craft()).error,/mochila/)
 assert.equal((await read()).lynxBaitMadeAt,undefined)
 p.bag={}
 const [made,other]=await Promise.all([craft(),craft()])
 assert.equal(made.crafted,'lynxBait')
 assert.ok(other.error)
 assert.equal(made.wood.logs,2)
 assert.equal((await read()).lynxBaitMadeAt,p.lynxBaitMadeAt)
 delete p.lynxBaitMadeAt
 assert.match((await craft()).error,/hoy/)
 assert.deepEqual(p.bag,{lynxBait:1})
 assert.deepEqual((await read()).birdGear,birdGear)
})

test('Muebles · las 18 casillas respetan las lindes y las herramientas, también al girar',()=>{
 assert.equal(SHED_KG,320)
 assert.deepEqual(footprint(plot,'rack',cell),[cell])
 assert.deepEqual(footprint(plot,'armory',cell),[cell])
 assert.deepEqual(footprint(plot,'aviary',cell),[cell])
 assert.deepEqual(footprint(plot,'aviary',cell,1),[cell])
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

test('Mesa · el nivel de la cuenta desbloquea las recetas y los muebles anteriores se conservan',integration,async t=>{
 const {users,_id,p,run,read}=await setup(t)
 const xp=n=>users.updateOne({_id},{$set:{xp:n}})
 const make=kind=>run('craft',{kind,level:100,xp:100000,logs:5000})
 await xp(0)
 assert.equal((await make('shed')).wood.logs,550)
 await xp(xpForLevel(7)-1)
 for(const kind of ['rack','armory'])assert.match((await make(kind)).error,/nivel 7/)
 assert.equal((await read()).wood.logs,550)
 await xp(xpForLevel(7))
 assert.equal((await make('rack')).wood.logs,530)
 assert.equal((await make('armory')).wood.logs,500)
 await xp(xpForLevel(15)-1)
 assert.match((await make('cabin')).error,/nivel 15/)
 assert.equal((await read()).wood.logs,500)
 await xp(xpForLevel(15))
 const made=await make('cabin')
 assert.equal(made.wood.cabin,1)
 assert.equal(made.wood.logs,300)
 assert.ok((await run('craft',{kind:'cabin',rev:made.wood.rev-1})).error)
 await xp(0)
 assert.ok(!(await run('place',{kind:'rack'})).error)
 assert.equal((await run('pack')).wood.rack,1)
 assert.match((await make('rack')).error,/nivel 7/)
 assert.equal(p.wood.logs,300)
})

test('Expositor · nivel 18, 35 de leña y una única fabricación por revisión',integration,async t=>{
 const {users,_id,p,run,read}=await setup(t)
 const craft=()=>run('craft',{kind:'aviary',level:100,logs:500})
 await users.updateOne({_id},{$set:{xp:xpForLevel(18)-1,'wood.logs':35},$unset:{'wood.aviary':1}})
 assert.match((await craft()).error,/nivel 18/)
 assert.equal((await read()).wood.logs,35)
 await users.updateOne({_id},{$set:{xp:xpForLevel(18),'wood.logs':34}})
 assert.match((await craft()).error,/35/)
 assert.equal(p.wood.aviary,0)
 await users.updateOne({_id},{$set:{'wood.logs':35}})
 const rev=p.wood.rev,made=await craft()
 assert.equal(made.wood.aviary,1)
 assert.equal(made.wood.logs,0)
 assert.ok((await run('craft',{kind:'aviary',rev})).error)
 assert.deepEqual((await read()).wood,made.wood)
})

test('Cobertizo · los cebos de caza requieren el permiso correspondiente al meterlos y sacarlos',integration,async t=>{
 const {p,build,run,read,users,_id}=await setup(t,true,50)
 await build('shed')
 p.bag={boarBait:1,deerBait:1,lynxBait:1}
 p.poachingUnlocked=true
 p.level=15
 const move=(op,item)=>run(op,{id:'bag-'+item,count:1})
 for(const item of ['boarBait','deerBait','lynxBait']){
  p.ambushUnlocked=false
  assert.match((await run('open')).outside.find(r=>r.id==='bag-'+item).blocked,/A la espera/)
  assert.ok((await move('deposit',item)).error)
  p.ambushUnlocked=true
  assert.equal((await move('deposit',item)).kg,.1)
  p.ambushUnlocked=false
  assert.match((await run('open')).inside[0].blocked,/A la espera/)
  assert.ok((await move('withdraw',item)).error)
  p.ambushUnlocked=true
  assert.equal((await move('withdraw',item)).kg,0)
 }
 p.level=14
 assert.ok((await move('deposit','lynxBait')).error)
 const slot='woodStorage.'+key+'.'+cell+'.bag.lynxBait'
 await users.updateOne({_id},{$set:{[slot]:1}})
 assert.ok((await move('withdraw','lynxBait')).error)
 assert.equal((await read()).woodStorage[key][cell].bag.lynxBait,1)
 assert.deepEqual(p.bag,{boarBait:1,deerBait:1,lynxBait:1})
})

test('Gallinero · se fabrica a nivel 12 antes de aprender a criar gallinas',integration,async t=>{
 const {p,users,_id,build,run,read,gardens}=await setup(t)
 const craft=()=>run('craft',{kind:'coop',level:50,logs:500})
 await users.updateOne({_id},{$set:{xp:xpForLevel(12)-1,'wood.logs':40}})
 assert.match((await craft()).error,/nivel 12/)
 await users.updateOne({_id},{$set:{xp:xpForLevel(12),'wood.logs':39}})
 assert.match((await craft()).error,/40 unidades/)
 await users.updateOne({_id},{$set:{'wood.logs':40}})
 const {farm}=await build('coop')
 assert.equal(p.wood.logs,0)
 assert.equal(p.wood.coop,0)
 assert.deepEqual(farm.furniture,[{kind:'coop',cell,rot:0,count:0,eggs:0,mask:0}])
 const cells=footprint(plot,'coop',cell)
 assert.equal(cells.length,6)
 assert.equal(cells.at(-1),cell+2*plot.cols+1)
 for(const i of cells)assert.ok(placementError(plot,farm,'rack',i))
 assert.ok((await gardens.field(p.id,{plot:key,action:'till',index:cells[5],rev:farm.rev})).error)
 for(const op of ['open','deposit','withdraw']){
  assert.match((await run(op,{id:'logs',count:1,kind:'rack'})).error,/gallinas/)
 }
 const move=rot=>run('move',{kind:'coop',from:cell,cell:cell+1,rot})
 assert.ok((await move(4)).error)
 const [turned]=(await move(1)).farm.furniture
 assert.equal(turned.cell,cell+1)
 assert.equal(turned.rot,1)
 const packed=await run('pack',{cell:cell+1})
 assert.equal(packed.wood.coop,1)
 assert.equal(packed.farm.furniture.length,0)
 assert.equal((await read()).wood.logs,0)
})

test('Cabaña · 25 casillas, sin almacén ni cultivo debajo, se mueve y se recoge',integration,async t=>{
 const {p,build,run,read,gardens}=await setup(t)
 const {farm}=await build('cabin')
 assert.equal(p.wood.logs,400)
 assert.equal(p.wood.cabin,0)
 assert.deepEqual(farm.furniture,[{kind:'cabin',cell,rot:0}])
 const cells=footprint(plot,'cabin',cell)
 assert.equal(cells.length,25)
 assert.equal(cells.at(-1),cell+4*plot.cols+4)
 for(const i of cells){
  assert.equal(furnitureAt(plot,farm,i).kind,'cabin')
  assert.ok(placementError(plot,farm,'rack',i))
 }
 assert.ok((await gardens.field(p.id,{plot:key,action:'till',index:cells[8],rev:farm.rev})).error)
 for(const op of ['open','deposit','withdraw']){
  assert.match((await run(op,{id:'logs',count:1,kind:'shed'})).error,/puerta/)
 }
 assert.equal((await read()).woodStorage,undefined)
 const relocate=args=>run('move',{kind:'cabin',from:cell,...args})
 assert.ok((await relocate({cell:plot.cols-3})).error)
 for(const rot of [1,2,3,0]){
  assert.equal((await relocate({rot})).farm.furniture[0].rot,rot)
  assert.equal((await read()).farms[key].furniture[0].rot,rot)
 }
 const moved=await relocate({cell:cell+2})
 assert.deepEqual(moved.farm.furniture,[{kind:'cabin',cell:cell+2,rot:0}])
 const packed=await run('pack',{cell:cell+2})
 assert.equal(packed.wood.cabin,1)
 assert.equal(packed.farm.furniture.length,0)
 assert.equal((await read()).wood.logs,400)
})

test('Mesa de Axel · solo se fabrica un leñero en la fase indicada, incluso sin parcela',integration,async t=>{
 const {p,run,read,store,db}=await setup(t,false)
 assert.ok((await run('craft',{kind:'rack'})).error)
 p.woodRun={kind:'wood',phase:'cut'}
 assert.ok((await run('craft',{kind:'rack'})).error)
 p.woodRun.phase='craft'
 assert.match((await run('craft',{kind:'aviary'})).error,/lección/)
 assert.ok((await run('craft',{kind:'armory'})).error)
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

test('Plano · el dueño puede colocar, mover y guardar desde el pueblo, incluso sin cultivo previo',integration,async t=>{
 const {users,_id,p,run,read,store,neighbor,build}=await setup(t)
 await users.updateOne({_id},{$unset:{farms:1}})
 Object.assign(p,{x:0,z:0,y:7,deck:1})
 const plan={op:'plan',plot:key}
 const empty=await store.request(p,plan)
 assert.equal(empty.plot,key)
 assert.deepEqual(empty.farm.cells,{})
 assert.deepEqual(empty.filled,[])
 assert.equal((await read()).farms,undefined)
 const placed=await build('rack')
 assert.equal(placed.farm.rev,1)
 assert.deepEqual((await read()).farms[key].cells,{})
 const last=plot.cols*plot.rows-1,order={op:'move',plot:key,kind:'rack',from:cell,cell:last,rev:p.wood.rev}
 for(const request of [plan,order,{...order,op:'pack',cell},{...order,op:'place'}]){
  for(const other of [neighbor,{...p,team:'red'}]){
   const refused=await store.request(other,request)
   assert.ok(refused.error&&!refused.farm&&!refused.filled)
  }
 }
 for(const bad of [{from:String(cell)},{from:cell+1},{cell:-1},{cell:24},{cell:{x:1}},{rot:4},{rot:-1},{rot:1.5},{rot:'1'},
  {plot:key+'.cells'},{plot:{$in:[key]}},{kind:'shed'},{kind:'constructor'},{rev:0}]){
  assert.ok((await store.request(p,{...order,...bad})).error)
 }
 const moved=await store.request(p,order)
 assert.deepEqual(moved.farm.furniture,[{kind:'rack',cell:last,rot:0}])
 assert.equal(moved.wood.rack,0)
 assert.ok((await store.request(p,order)).error)
 const packed=await run('pack',{cell:last})
 assert.deepEqual(packed.farm.furniture,[])
 assert.equal(packed.farm.rev,3)
 assert.equal(packed.wood.rack,1)
 assert.ok((await run('pack',{cell:last})).error)
 assert.equal((await read()).wood.rack,1)
})

test('Plano · rotar y trasladar un cobertizo lleno conserva su almacén privado y exige ir para vaciarlo',integration,async t=>{
 const {users,_id,p,run,read,store,build}=await setup(t,true,70)
 await build('shed')
 const fish=rollFish(randomUUID(),()=>0)
 p.fishBag=[fish]
 await run('deposit',{id:fish.id,count:1})
 await run('deposit',{id:'seed-beans',count:3})
 const cargo=(await read()).woodStorage[key][cell]
 const rack=cell+8,ditch=cell+10,orphan=cell+12
 await run('craft',{kind:'rack'})
 await run('place',{kind:'rack',cell:rack})
 await users.updateOne({_id},{$set:{['farms.'+key+'.cells.'+ditch]:{type:'ditch'},
  ['woodStorage.'+key+'.'+orphan]:{logs:12}}})
 Object.assign(p,{x:0,z:0})
 const plan=await store.request(p,{op:'plan',plot:key})
 assert.deepEqual(Object.keys(plan).sort(),['farm','filled','plot','wood'])
 assert.deepEqual(plan.filled,[cell])
 assert.ok(!JSON.stringify(plan).includes(fish.id))
 assert.match((await run('pack')).error,/Vacía/)
 const before=await read()
 const order={from:cell,kind:'shed',rot:1}
 for(const target of [rack-3,ditch,orphan]){
  assert.ok((await run('move',{...order,cell:target})).error)
 }
 assert.deepEqual(await read(),before)
 const turn=await run('move',order)
 assert.deepEqual(turn.filled,[cell])
 assert.equal(furnitureAt(plot,turn.farm,cell+5).rot,1)
 const target=cell+1
 const moved=await run('move',{...order,cell:target})
 assert.deepEqual(moved.filled,[target])
 assert.equal(moved.wood.shed,0)
 assert.equal(moved.wood.logs,before.wood.logs)
 assert.deepEqual((await read()).woodStorage[key],{[target]:cargo,[orphan]:{logs:12}})
 for(const op of ['open','deposit','withdraw']){
  assert.ok((await run(op,{cell:target,id:'seed-beans',count:1})).error)
 }
 Object.assign(p,at(target))
 assert.ok((await run('open')).error)
 assert.equal((await run('open',{cell:target})).inside.length,2)
 await run('withdraw',{cell:target,id:'seed-beans',count:3})
 assert.match((await run('pack',{cell:target})).error,/Vacía/)
 await run('withdraw',{cell:target,id:fish.id,count:1})
 assert.deepEqual(p.fishBag,[fish])
 Object.assign(p,{x:0,z:0})
 const packed=await run('pack',{cell:target})
 assert.equal(packed.wood.shed,1)
 assert.deepEqual(packed.filled,[])
 assert.deepEqual((await read()).woodStorage[key],{[orphan]:{logs:12}})
})

test('Plano · una retirada simultánea al traslado solo puede confirmarse una vez',integration,async t=>{
 const {db,p,run,read,build}=await setup(t,true,30)
 await build('rack')
 await run('deposit',{id:'logs',count:10})
 const target=cell+3,rev=p.wood.rev
 const [moved,withdrawn]=await Promise.all([
  run('move',{from:cell,cell:target,kind:'rack'}),
  setupWoodStore(db).request({...p},{op:'withdraw',plot:key,cell,rev,id:'logs',count:10})
 ])
 assert.notEqual(!!moved.error,!!withdrawn.error)
 const saved=await read(),anchor=moved.error?cell:target
 assert.equal(saved.farms[key].furniture[0].cell,anchor)
 assert.deepEqual(Object.keys(saved.woodStorage[key]),[String(anchor)])
 assert.equal(saved.wood.logs+saved.woodStorage[key][anchor].logs,10)
 assert.equal(saved.wood.rev,rev+1)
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
 assert.match((await run('withdraw',{id:'logs',count:450})).error,/mochila/)
 assert.equal((await run('list',{useStock:true})).storedLogs,450)
 assert.ok((await run('craft',{kind:'cabin'})).error)
 for(const kind of ['cabin','cabin','shed','shed','coop','armory']){
  assert.equal((await run('craft',{kind,useStock:true})).crafted,kind)
 }
 assert.equal((await run('withdraw',{id:'logs',count:10})).inside.length,0)
 const packed=await run('pack')
 assert.equal(packed.wood.rack,1)
 assert.equal(packed.wood.logs,10)
 assert.deepEqual(packed.farm.furniture,[])
 const listing=(await gardens.listSale(p.id,sale)).listings[key].id
 assert.ok((await run('place',{kind:'rack'})).error)
 assert.ok(!(await gardens.buy(neighbor.id,{...sale,listing})).error)
 assert.ok((await run('place',{kind:'rack'})).error)
 assert.equal((await read()).wood.rack,1)
})

test('Armero · 30 de leña, solo armas y munición, traslado lleno y cargadores persistentes',integration,async t=>{
 const {db,p,run,read,build,neighbor,store}=await setup(t,true,31)
 await build('armory')
 assert.equal(p.wood.logs,1)
 assert.equal(p.wood.armory,0)
 const knife={id:'knife',mag:0},pistol={id:'pistol',mag:8},second={id:'pistol',mag:3}
 Object.assign(p,{weapons:[pistol,second,knife],slot:0,gunSlot:0,bag:{light:30,bandage:2,bait:4},fishBag:[rollFish(randomUUID(),()=>0)]})
 const initial=await run('open')
 assert.equal(initial.capacity,320)
 assert.deepEqual(initial.outside.map(r=>r.name),['Pistola','Pistola','Cuchillo','9 mm'])
 const [gun,other,blade,ammo]=initial.outside
 for(const id of ['logs','bag-bait','bag-bandage','seed-beans','produce-watermelon',p.fishBag[0].id,'weapon-0-rifle-8']){
  assert.ok((await run('deposit',{id,count:1})).error)
 }
 assert.ok((await run('deposit',{id:gun.id,count:2})).error)
 const deposited=await run('deposit',{id:gun.id,count:1,mag:99,weight:0})
 assert.equal(p.slot,1)
 assert.equal(p.gunSlot,1)
 assert.deepEqual(p.weapons,[null,second,knife])
 assert.equal(deposited.inside.length,1)
 assert.equal(deposited.outside[0].id,other.id)
 assert.match((await run('pack')).error,/Vacía/)
 assert.ok((await store.request(neighbor,{op:'open',plot:key,cell})).error)
 assert.deepEqual((await run('plan')).filled,[cell])
 for(const row of [blade,other,ammo]){
  const result=await run('deposit',{id:row.id,count:row===ammo?20:1})
  assert.ok(!result.error,result.error)
 }
 assert.equal(p.bag.light,10)
 assert.deepEqual(p.weapons,[null,null])
 const dest=cell+6
 const moved=await run('move',{kind:'armory',from:cell,cell:dest})
 assert.deepEqual(moved.filled,[dest])
 assert.ok((await run('open',{cell:dest})).error)
 Object.assign(p,at(dest))
 const restarted=setupWoodStore(db)
 const get=(op,args)=>restarted.request(p,{op,plot:key,cell:dest,rev:p.wood.rev,...args})
 const after=await get('open')
 assert.equal(after.kg,2.59)
 assert.equal(after.inside.length,4)
 assert.deepEqual((await read()).woodStorage[key][dest].weapons,[pistol,knife,second])
 while(true){
  const [next]=(await get('open')).inside
  if(!next)break
  const result=await get('withdraw',{id:next.id,count:next.count})
  assert.ok(!result.error,result.error)
 }
 assert.deepEqual(p.weapons,[pistol,second,knife])
 assert.equal(p.bag.light,30)
 assert.equal((await get('pack')).wood.armory,1)
})

test('Armero · sin sustituciones ni pérdidas al desactivar un cargador ampliado',integration,async t=>{
 const {p,build,run}=await setup(t,true,30)
 await build('armory')
 const rifle={id:'rifle',mag:43},knife={id:'knife',mag:0}
 Object.assign(p,{slot:0,gunSlot:0,weapons:[rifle,null,knife],activeUpgrades:['rifle-mag']})
 for(const {id} of (await run('open')).outside)assert.ok(!(await run('deposit',{id,count:1})).error)
 const gun={id:'smg',mag:0}
 p.weapons=[gun,gun,knife]
 p.activeUpgrades=[]
 const inside=(await run('open')).inside
 for(const row of inside){
  assert.ok(row.blocked)
  assert.equal((await run('withdraw',{id:row.id,count:1})).error,row.blocked)
 }
 assert.deepEqual(p.weapons,[gun,gun,knife])
 const withdraw=()=>run('withdraw',{id:inside[0].id,count:1})
 p.weapons[1]=null
 p.bag={medkit:10}
 assert.match((await withdraw()).error,/mochila/)
 p.bag={}
 const result=await withdraw()
 assert.deepEqual(p.weapons,[gun,{id:'rifle',mag:30},knife])
 assert.equal(p.slot,1)
 assert.equal(result.inside.find(r=>r.id==='bag-heavy').count,13)
 assert.equal((await run('withdraw',{id:'bag-heavy',count:8})).inside.at(-1).count,5)
 assert.deepEqual(p.bag,{heavy:8})
})

test('Cobertizo y leñero · solo el armero admite armas o balas, las reservas antiguas se pueden recuperar',integration,async t=>{
 const {users,_id,p,run,build}=await setup(t,true,70)
 p.bag={light:30,heavy:30,shells:10,precision:10}
 p.weapons=[{id:'pistol',mag:6},null,{id:'knife',mag:0}]
 for(const kind of ['rack','shed']){
  await build(kind)
  assert.ok(!(await run('open')).outside.some(r=>r.id.startsWith('weapon-')||r.id.startsWith('bag-')))
  for(const id of ['weapon-0-pistol-6','weapon-2-knife-0',...Object.keys(p.bag).map(key=>'bag-'+key)]){
   assert.ok((await run('deposit',{id,count:1,kind:'armory'})).error)
  }
  if(kind==='rack')await run('pack')
 }
 await users.updateOne({_id},{$set:{['woodStorage.'+key+'.'+cell]:{bag:{light:14}}}})
 assert.equal((await run('open')).inside[0].count,14)
 assert.ok((await run('deposit',{id:'bag-light',count:1})).error)
 assert.deepEqual((await run('withdraw',{id:'bag-light',count:14})).inside,[])
 assert.equal(p.bag.light,44)
 assert.equal((await run('pack')).wood.shed,1)
})

test('Armero · ni una respuesta perdida ni dos retiradas simultáneas duplican un arma',integration,async t=>{
 const {p,users,db,build}=await setup(t,true,30)
 await build('armory')
 const gun={id:'sniper',mag:2}
 Object.assign(p,{weapons:[gun,null],slot:0,gunSlot:0})
 const lost=setupWoodStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   assert.equal(p.weapons[0],null)
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  }
 })})
 const q={op:'deposit',id:'weapon-0-sniper-2',count:1,rev:p.wood.rev,plot:key,cell}
 const saved=await lost.request(p,q)
 assert.equal(saved.inside.length,1)
 assert.ok((await lost.request(p,q)).error)
 const b=player(p.id,p.wood),take={...q,op:'withdraw',rev:p.wood.rev}
 const replies=await Promise.all([p,b].map(who=>setupWoodStore(db).request(who,take)))
 assert.equal(replies.filter(r=>r.error).length,1)
 assert.deepEqual([...p.weapons,...b.weapons].filter(Boolean),[gun])
})

test('Armero · al recuperar una escritura fallida no se pisa otra arma ni se devuelve equipo tras morir',integration,async t=>{
 const {p,users,build}=await setup(t,true,30)
 await build('armory')
 const gun={id:'shotgun',mag:5},other={id:'pistol',mag:9}
 Object.assign(p,{weapons:[gun,null],slot:0,gunSlot:0})
 let fail=false
 const store=setupWoodStore({collection:()=>({
  findOne(...args){
   if(fail){fail=false;throw new Error('Lectura perdida')}
   return users.findOne(...args)
  },
  async findOneAndUpdate(){
   fail=true
   throw new Error('No se guardó')
  }
 })})
 const open={op:'open',plot:key,cell}
 const deposit=index=>store.request(p,{...open,op:'deposit',id:'weapon-'+index+'-shotgun-5',count:1,rev:p.wood.rev})
 await assert.rejects(deposit(0),/Lectura perdida/)
 p.weapons=[other,other]
 assert.match((await store.request(p,open)).error,/hueco/)
 assert.deepEqual(p.weapons,[other,other])
 p.weapons[1]=null
 assert.deepEqual((await store.request(p,open)).inside,[])
 assert.deepEqual(p.weapons,[other,gun])
 await assert.rejects(deposit(1),/Lectura perdida/)
 Object.assign(p,{bag:{},weapons:[null,null]})
 assert.deepEqual((await store.request(p,open)).inside,[])
 assert.deepEqual(p.weapons,[null,null])
})

test('Cobertizo · pesos, existencias agrícolas y lotes de caza y pesca conservan su valor y su origen',integration,async t=>{
 const {p,run,build,read,db}=await setup(t,true,370)
 await build('shed')
 assert.equal(p.wood.logs,320)
 assert.equal((await run('deposit',{id:'logs',count:320})).kg,320)
 assert.match((await run('withdraw',{id:'logs',count:320})).error,/mochila/)
 p.bag.bait=7
 assert.ok((await run('deposit',{id:'bag-bait',count:1})).error)
 assert.equal(p.bag.bait,7)
 for(const kind of ['cabin','shed','shed','rack']){
  assert.equal((await run('craft',{kind,useStock:true})).crafted,kind)
 }
 assert.equal((await run('open')).kg,0)
 assert.equal((await run('open')).capacity,320)
 const fish=rollFish(randomUUID(),()=>0)
 const [hide]=gameParts({id:42,species:'deer',value:{hide:44},coto:{owner:'vecino',plot:key}})
 const rabbit=smallGameLot({id:43,species:'rabbit',size:1,value:{whole:28},damage:0})
 p.gameBag=[hide,rabbit]
 p.fishBag=[fish]
 p.bag={bait:7,crayfish:2,bandage:3}
 for(const [id,count] of [[fish.id,1],[hide.id,1],[rabbit.id,1],['bag-bait',6],['bag-crayfish',2],
  ['bag-bandage',2],['seed-beans',4],['produce-watermelon',1]]){
  const r=await run('deposit',{id,count,price:9000,weight:0})
  assert.ok(!r.error,r.error)
 }
 assert.deepEqual(p.bag,{bait:1,bandage:1})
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
 assert.deepEqual(p.bag,{bait:7,bandage:3,crayfish:2})
 assert.deepEqual(p.gameBag,[hide,rabbit])
 assert.deepEqual(p.fishBag,[fish])
 assert.deepEqual((await read()).farmStock,{tools:{hoe:true,shovel:true},seeds:{beans:15},produce:{watermelon:90}})
 assert.equal((await run('pack')).wood.shed,3) // El original y los dos de la reserva de madera.
})

test('Cobertizo · la mochila ampliada respeta los 30 kg y no cambia los 320 del mueble',integration,async t=>{
 const {p,run,build}=await setup(t,true,50)
 await build('shed')
 p.bag={bait:2}
 const item={id:'bag-bait',count:1}
 await run('deposit',{...item,count:2})
 p.bag.bait=1600
 assert.match((await run('withdraw',{...item,bigBag:true})).error,/mochila/)
 p.bigBag=true
 p.bag.bait=2999
 const result=await run('withdraw',item)
 assert.equal(result.bigBag,true)
 assert.equal(result.bagKg,30)
 assert.equal(result.capacity,320)
 assert.match((await run('withdraw',item)).error,/mochila/)
 assert.equal(p.bag.bait,3000)
 assert.equal((await run('open')).inside[0].count,1)
})

test('Cobertizo · dos retiradas simultáneas y una respuesta perdida no duplican la captura',integration,async t=>{
 const {db,p,run,build,users}=await setup(t,true,50)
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
 const {p,build,users}=await setup(t,true,50)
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

test('Expositor · tres aves persistentes, sin exponer su valor ni mezclar las jaulas con la mochila',integration,async t=>{
 const {db,p,users,_id,build,store,neighbor,run,read,gardens}=await setup(t)
 const birds=[rollBird('vega','perdiz',()=>0),rollBird('vega','torcaz',()=>.999),rollBird('park','jilguero',()=>.85)]
 const gear={cages:3,bait:4,birds}
 await users.updateOne({_id},{$set:{xp:xpForLevel(18),birdGear:gear,'missions.crayfish.runs':1,'missions.birds.runs':1}})
 await build('aviary')
 p.bag={bait:1600}
 const transfer=(op,id,args)=>run(op,{id,count:1,...args})
 const open=await run('open')
 assert.equal(open.capacity,3)
 assert.deepEqual(open.outside.map(b=>b.id),birds.map(b=>b.id))
 assert.ok((await transfer('deposit','bag-bait')).error)
 assert.ok((await transfer('deposit',birds[0].id,{count:2})).error)
 for(const b of birds){
  const result=await transfer('deposit',b.id,{price:9999,species:'palomo'})
  assert.ifError(result.error)
  assert.deepEqual(result.inside.at(-1),{...b,count:1})
 }
 assert.deepEqual(p.birdGear,{cages:3,bait:4,birds:[]})
 const bank=setupBirdBank(users),extra=rollBird('park','extra',()=>0)
 assert.ok((await bank(p.id,'sell','sell',birds[0])).reward.error)
 assert.ok((await bank(p.id,'free','release',birds[1])).reward.error)
 assert.ifError((await bank(p.id,'catch','catch',extra)).reward.error)
 assert.ok((await run('open')).outside[0].blocked)
 assert.ok((await transfer('deposit',extra.id)).error)
 assert.ifError((await bank(p.id,'release-extra','release',extra)).reward.error)
 for(const op of ['open','deposit','withdraw','pack']){
  assert.ok((await store.request(neighbor,{op,plot:key,cell,rev:p.wood.rev,id:birds[0].id,count:1})).error)
 }
 assert.ok((await run('pack')).error)
 const dest=cell+6
 const moved=await run('move',{kind:'aviary',from:cell,cell:dest,rot:1})
 assert.deepEqual(moved.filled,[dest])
 assert.ok((await transfer('withdraw',birds[0].id,{cell:dest})).error)
 const publicFarm=(await gardens.nearby(plot.gate.z)).farms[key]
 assert.deepEqual(publicFarm.furniture,[{kind:'aviary',cell:dest,rot:1,
  birds:birds.map(({species,color,size})=>({species,color,size}))}])
 const saved=await read()
 assert.equal(saved.woodStorage[key][cell],undefined)
 assert.deepEqual(saved.woodStorage[key][dest].birds,birds)
 const restarted=setupWoodStore(db)
 Object.assign(p,at(dest))
 for(const b of birds){
  const result=await restarted.request(p,{op:'withdraw',plot:key,cell:dest,rev:p.wood.rev,id:b.id,count:1})
  assert.ifError(result.error)
 }
 assert.deepEqual(p.birdGear,gear)
 assert.deepEqual(p.bag,{bait:1600})
 assert.deepEqual((await read()).birdGear,gear)
 assert.equal((await run('pack',{cell:dest})).wood.aviary,1)
 assert.equal((await bank(p.id,'sale','sell',birds[1])).reward.coins,birds[1].price)
})

test('Expositor · una liberación concurrente, un reintento o dos retiradas no duplican aves',integration,async t=>{
 const {db,p,users,_id,build,read,run}=await setup(t)
 const b=rollBird('park','palomo',()=>.999)
 await users.updateOne({_id},{$set:{xp:xpForLevel(18),birdGear:{cages:2,birds:[b]},'missions.crayfish.runs':1,'missions.birds.runs':1}})
 await build('aviary')
 const q={op:'deposit',id:b.id,count:1,rev:p.wood.rev,plot:key,cell}
 const action=setupBirdBank(users)
 const race=setupWoodStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   assert.ifError((await action(p.id,'release','release',b)).reward.error)
   return users.findOneAndUpdate(...args)
  }
 })})
 assert.ok((await race.request(p,q)).error)
 assert.deepEqual((await run('open')).inside,[])
 const bird=rollBird('vega','perdiz',()=>0)
 assert.ifError((await action(p.id,'catch','catch',bird)).reward.error)
 const lost=setupWoodStore({collection:()=>({
  findOne:(...args)=>users.findOne(...args),
  async findOneAndUpdate(...args){
   await users.findOneAndUpdate(...args)
   throw new Error('Respuesta perdida')
  }
 })})
 const deposit={...q,id:bird.id}
 assert.equal((await lost.request(p,deposit)).inside.length,1)
 assert.ok((await lost.request(p,deposit)).error)
 assert.deepEqual(p.birdGear.birds,[])
 const take={...deposit,op:'withdraw',rev:p.wood.rev}
 const replies=await Promise.all([p,player(p.id,p.wood)].map(who=>setupWoodStore(db).request(who,take)))
 assert.equal(replies.filter(r=>!r.error).length,1)
 const owner=await read()
 assert.deepEqual(owner.birdGear.birds,[bird])
 assert.deepEqual(owner.woodStorage[key][cell].birds,[])
})
