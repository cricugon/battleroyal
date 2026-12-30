import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {plots} from '../shared/vega.js'
import {skinMs,liftMs} from '../shared/hunting.js'
import {free,MIN_WAIT} from '../shared/crayfish.js'
import {RIVER_SPOTS} from '../shared/river.js'
import {LESSON,START} from '../shared/birdSite.js'
import {makeStick} from '../shared/birds.js'

function game(){
 const m=new Match({now:100000,crowd:false,publicRewards:{}})
 const p=m.join({id:'a'.repeat(24),name:'Ana',huntUnlocked:true,fishingDone:true,
  crayfishDone:true,birdsDone:true,birdGear:{cages:3,birds:[]}})
 Object.assign(p,{bag:{},weapons:[],armor:0})
 const jobs=[]
 m.publicCoins.work=(player,kind,count=1)=>{
  assert.equal(player,p)
  jobs.push([kind,count])
 }
 return {m,p,jobs}
}

test('XP · solo se premian la baja definitiva con permiso y el despiece terminado, una vez por pieza',()=>{
 const {m,p,jobs}=game()
 Object.assign(p,plots[0].inside,{y:0})
 const tick=ms=>m.hunting.tick(m.now+=ms,.025,[p])
 tick(0)
 tick(18000)
 const [deer,small,lesson,locked,lynx]=m.hunting.wild.animals.values()
 const shoot=(a,zone='head')=>m.hunting.hit(p,a,{zone,amount:6})
 Object.assign(deer,plots[0].inside,{species:'deer',y:0})
 shoot(deer,'belly')
 shoot(Object.assign(lesson,{locked:true}))
 shoot(Object.assign(locked,{species:'lynx'}))
 assert.deepEqual(jobs,[])
 shoot(deer)
 shoot(deer)
 const act=action=>m.action(p,{type:'hunt',action,id:deer.id})
 act('take')
 m.now+=liftMs
 act('drop')
 act('skin')
 tick(skinMs-1)
 assert.deepEqual(jobs,[['hunt',1]])
 tick(1)
 act('skin')
 tick(skinMs)
 assert.ok(p.gameBag.length>1)
 shoot(Object.assign(small,{species:'rabbit'}))
 p.poachingUnlocked=true
 shoot(Object.assign(lynx,{species:'lynx'}))
 assert.deepEqual(jobs,[['hunt',1],['skin',1],['smallGame',1],['hunt',1]])
})

test('XP · la caña solo cuenta peces de pesca libre que entran en la mochila',()=>{
 for(const [kind,full] of [['fishing',false],['angling',true],['angling',false]]){
  const {m,p,jobs}=game()
  if(full)p.bag.bait=1600
  p.fishing={kind,phase:'reel',lastPull:m.now-300,progress:.8}
  const pull=()=>m.action(p,{type:'fishingAct',phase:'reel'})
  pull()
  pull()
  assert.equal(p.fishing.phase,full?'space':'catch')
  assert.deepEqual(jobs,kind==='angling'&&!full?[['fish',1]]:[])
  if(full){
   const keep={type:'fishingAct',phase:'space',fishId:p.fishing.fish.id,discard:[['bag:bait',700]]}
   m.action(p,keep)
   m.action(p,keep)
   assert.equal(p.fishing.phase,'catch')
   assert.deepEqual(jobs,[['fish',1]])
  }
 }
})

test('XP · solo se cuenta el contenido de la cangrejera retirada, aunque se intente levantar varias veces',()=>{
 const {m,p,jobs}=game()
 Object.assign(p,RIVER_SPOTS[0])
 p.riverTrip=free(m.now,'coche')
 p.riverTrip.nets[0]={since:m.now,luck:0}
 const lift=()=>m.action(p,{type:'crayfishAct',op:'lift',spot:0})
 lift()
 m.now+=MIN_WAIT
 p.bag.bait=1600
 lift()
 assert.deepEqual(jobs,[])
 delete p.bag.bait
 lift()
 lift()
 assert.equal(p.bag.crayfish,5)
 assert.deepEqual(jobs,[['crayfish',5]])
})

test('XP · solo cuentan el enjaulado propio y la venta confirmada a Axel',()=>{
 const {m,p,jobs}=game()
 let confirm
 m.publicCoins.birdAction=(_,kind,bird,done)=>{confirm=done}
 Object.assign(p,LESSON)
 const act=(op,id)=>m.action(p,{type:'birdAct',op,id})
 const place=(id,owner)=>m.birds.sticks.set(id,{...makeStick(LESSON,0,id,'park'),owner})
 place('botín',null)
 act('take','botín')
 confirm({})
 place('propio',p.id)
 act('take','propio')
 confirm({error:'Sin espacio'})
 act('take','propio')
 assert.deepEqual(jobs,[])
 p.birdGear.birds.push(m.birds.sticks.get('propio').bird)
 confirm({})
 act('take','propio')
 Object.assign(p,START)
 act('sell','propio')
 confirm({error:'Cupo completo'})
 act('sell','propio')
 assert.deepEqual(jobs,[['bird',1]])
 confirm({})
 assert.deepEqual(jobs,[['bird',1],['sellBird',1]])
})
