import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {MongoClient,ObjectId} from 'mongodb'
import {rollBird} from '../shared/birdSpecies.js'
import {dayAt} from '../shared/farming.js'
import {xpForLevel} from '../shared/levels.js'
import {plots,cellSize} from '../shared/vega.js'
import {setupPoplars} from '../server/poplarBank.js'

const uri=process.env.MONGO_TEST_URI
const local=/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?]|$)/i.test(uri)
const integration={skip:!local&&'Requiere MONGO_TEST_URI local.',timeout:20000}
const {outputFiles}=buildSync({
 entryPoints:[fileURLToPath(new URL('../server/vega.js',import.meta.url))],
 platform:'node',external:['mongodb'],format:'cjs',bundle:true,write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const plot=plots[0]

async function setup(t){
 const client=new MongoClient(uri),db=client.db('work_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const _id=new ObjectId(),now=Date.now(),day=dayAt(now),awards=[]
 const mature={type:'crop',crop:'beans',growth:3,day,watered:day,harvests:0}
 const farmStock={tools:{hoe:true,shovel:true,sickle:true,can:true},seeds:{beans:1}}
 const birdGear={cages:2,birds:[rollBird('park','a',()=>0),rollBird('vega','b',()=>0)]}
 await db.collection('users').insertOne({_id,vegaPlots:[plot.id],farmStock,
  farms:{[plot.id]:{rev:0,cells:{1:mature},day}},wood:{bench:true,logs:20,trailer:230,rev:0},
  xp:xpForLevel(15),birdGear,missions:{ambush:{runs:1}}})
 const p={id:String(_id),connected:true,x:plot.x+cellSize/2,z:plot.z+cellSize/2,
  huntUnlocked:true,poachingUnlocked:true,ambushUnlocked:true,level:15,bag:{},woodDone:true}
 const match={now,emit(){},missionFor:p=>p.woodRun,players:new Map([[p.id,p]]),cars:[],
  wood:{trees:{},busy:new Set(),crafted(){}},
  publicCoins:{work:(who,kind,count=1)=>awards.push([who.id,kind,count])}}
 await bundle.exports.setupVega(db,match)
 async function request(q){
  let result
  await match.vega(p,{plot:plot.id,count:999,xp:999,...q},r=>{result=r})
  return result
 }
 return {db,match,p,awards,request}
}

test('XP · solo cuentan siembras, riegos y cortes confirmados, una vez por casilla',integration,async t=>{
 const {p,awards,request}=await setup(t)
 const field=(action,rev,index=0)=>request({type:'field',action,rev,index,crop:'beans'})
 for(const [rev,action] of ['till','dig','fill','till'].entries())assert.ok(!(await field(action,rev)).error)
 assert.deepEqual(awards,[])
 assert.ok(!(await field('sow',4)).error)
 assert.ok((await field('sow',4)).error)
 assert.ok(!(await field('water',5)).error)
 assert.ok((await field('water',6)).error)
 assert.ok((await field('harvest',6)).error)
 assert.equal((await field('harvest',6,1)).inventory.produce.beans,5)
 assert.ok((await field('harvest',7,1)).error)
 assert.deepEqual(awards,[[p.id,'sow',1],[p.id,'water',1],[p.id,'harvest',1]])
})

test('Vega · retirar una mata usa el gesto de la hoz sin dar XP, semillas ni cosecha',integration,async t=>{
 const {p,match,awards,request}=await setup(t)
 const field=(action,rev,index=0)=>request({type:'field',action,rev,index,crop:'beans'})
 assert.ifError((await field('till',0)).error)
 const sown=await field('sow',1)
 assert.ifError(sown.error)
 assert.ok((await field('uproot',1)).error)
 assert.ok((await field('uproot',2,1)).error)
 assert.equal(p.farmGesture.action,'sow')
 const result=await field('uproot',2)
 assert.ifError(result.error)
 assert.equal(result.rev,3)
 assert.equal(result.cell,null)
 assert.deepEqual(result.inventory,sown.inventory)
 assert.deepEqual(p.farmGesture,{action:'harvest',started:match.now})
 assert.deepEqual(awards,[[p.id,'sow',1]])
 const {farm}=await field()
 assert.equal(farm.cells[0],undefined)
 assert.equal(farm.cells[1].crop,'beans')
})

test('XP · cuenta la receta confirmada, sin premiar la práctica de Axel ni recolocar muebles',integration,async t=>{
 const {p,match,awards,request}=await setup(t)
 const wood=(op,kind,rev)=>request({type:'wood',op,kind,rev,cell:3,useStock:true})
 p.woodRun={kind:'wood',phase:'craft',cut:20}
 assert.equal((await wood('craft','rack',0)).crafted,'rack')
 delete p.woodRun
 assert.ok(!(await wood('place','rack',1)).error)
 assert.ok(!(await wood('pack','rack',2)).error)
 assert.deepEqual(awards,[])
 p.y=0
 const truck={woodTruck:true,owner:p.id,x:p.x,y:0,z:p.z+5,yaw:0,logs:230}
 match.cars.push(truck)
 match.carState=car=>({...car})
 assert.equal((await wood('craft','cabin',3)).crafted,'cabin')
 assert.equal(truck.logs,30)
 assert.equal(p.wood.logs,0)
 assert.ok((await wood('craft','cabin',3)).error)
 assert.equal((await wood('craft','lynxBait',4)).crafted,'lynxBait')
 assert.ok((await wood('craft','lynxBait',5)).error)
 assert.deepEqual(awards,[[p.id,'craft',200],[p.id,'craftBait',1]])
})

test('XP · un chopo por caída, con hacha o motosierra, sin duplicar recibos ni contar prácticas',integration,async t=>{
 const {db,match,p,awards}=await setup(t)
 const {bank}=match.wood,hit=id=>bank.hit(id,p.id,match.now,0,false)
 for(let i=0;i<9;i++)await hit(0)
 assert.deepEqual(awards,[])
 await hit(0)
 await bank.saw(0,p.id,match.now,0)
 await bank.saw(1,p.id,match.now,0)
 await db.collection('poplars').updateOne({_id:1},{$set:{payment:{user:p.id,gift:false,amount:10}}})
 await setupPoplars(db,match)
 p.woodRun={phase:'cut'}
 for(let i=0;i<10;i++)await hit(2)
 await bank.practiceHit(p.id,randomUUID(),false)
 assert.deepEqual(awards,[[p.id,'chop',1],[p.id,'chop',1]])
})
