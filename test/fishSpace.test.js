import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {load,bagCapacity,pickupPlan} from '../shared/catalog.js'
import {rollFish} from '../shared/fish.js'
import {board,chooseCatch,fishAction,GATE,stepFishing} from '../shared/fishing.js'
import {discardRows,missingGrams} from '../shared/fishSpace.js'
import {practiceWeight} from '../shared/tackle.js'
import {deep,inWater} from '../shared/arquillo.js'

test('El límite de cada mochila se aplica también al botín y al recoger el sedal',()=>{
 const fish=rollFish('A',()=>0)
 for(const bigBag of [false,true]){
  const p={weapons:[],bag:{bait:1576},bigBag,fishingDone:true}
  const run={...board(400,0),phase:'reel',lastPull:400,progress:.8}
  assert.equal(pickupPlan(p,{item:'fish',lot:fish}).amount,bigBag?1:0)
  assert.equal(bagCapacity(p),bigBag?30:16)
  fishAction(run,700,p,'reel',()=>0)
  assert.equal(run.phase,bigBag?'catch':'space')
  assert.equal(load(p),bigBag?16.01:15.76)
 }
})

test('Individual · solo se retira la cantidad elegida, sin cobrar otra vez el cebo',()=>{
 const p={bigBag:true,bag:{bait:50,crayfish:590}}
 const run={...board(400,0),phase:'reel',progress:.8,lastPull:400}
 fishAction(run,700,p,'reel',()=>0)
 assert.equal(run.phase,'space')
 const pending=run.fish
 const choice={phase:'space',fishId:pending.id,discard:[['bag:bait',5],['bag:crayfish',4]]}
 chooseCatch(run,800,p,choice)
 chooseCatch(run,900,p,choice)
 assert.equal(run.phase,'catch')
 assert.deepEqual(p.fishBag,[pending])
 assert.deepEqual(p.bag,{bait:45,crayfish:586})
 assert.equal(practiceWeight(p),30)
 stepFishing(run,5200,p)
 assert.equal(run.phase,'boat')
 assert.equal(run.fish,undefined)
})

function boat(){
 const m=new Match({now:90000,crowd:false})
 const visit=id=>{
  const p=m.join({id,name:id,fishingRod:true,fishingDone:true})
  Object.assign(p,GATE)
  m.action(p,{type:'lakeTravel'})
  m.action(p,{type:'lakeBoard'})
  return p
 }
 const a=visit('Ana'),b=visit('Bruno')
 Object.assign(a.fishing,deep)
 m.step(.025,m.now+25)
 const records=[]
 m.capture=(player,result)=>records.push([player.id,result])
 const old=rollFish('anterior',()=>0)
 Object.assign(a,{bag:{bait:50,light:250,crayfish:219},weapons:[{id:'pistol',mag:8},null],armor:0,
  fishBag:[old],gameBag:[{id:'caza',name:'Piel',weight:.3}]})
 assert.equal(load(a),16)
 Object.assign(a.fishing,{phase:'reel',progress:.8,lastPull:m.now-300})
 m.action(a,{type:'fishingAct',phase:'reel'})
 assert.equal(a.fishing.phase,'space')
 assert.equal(records.length,0)
 const fish=a.fishing.fish
 const act=(v,p=a)=>m.action(p,{type:'fishingAct',phase:'space',fishId:fish.id,...v})
 const loot=()=>[...m.loot.values()].filter(l=>!l.base&&inWater(l.x,l.z))
 return {m,a,b,act,records,fish,old,loot}
}

test('El servidor conserva el pez pendiente y rechaza descartes parciales, duplicados o ajenos',()=>{
 const {m,a,b,act,records,fish,old,loot}=boat()
 const before=structuredClone([a.fishBag,a.gameBag,a.bag,a.weapons])
 const discard=[['bag:crayfish',160]]
 act({discard},b)
 act({discard,fishId:old.id})
 for(const invalid of [[],null,{},'bait',[null],['bait'],[...discard,...discard],[...discard,['bag:light',.5]],
  [['bag:crayfish',220]],[['bag:bait',-5]],[['bag:bait',1]],[['bag:__proto__',3]],[['fish:'+fish.id,1]]])
  act({discard:invalid,price:0,weight:0})
 m.step(.025,m.now+8000)
 assert.equal(a.fishing.phase,'space')
 assert.deepEqual([a.fishBag,a.gameBag,a.bag,a.weapons],before)
 assert.equal(records.length,0)
 assert.equal(loot().length,0)
 act({release:true,discard})
 act({discard})
 assert.equal(a.fishing.released,true)
 assert.equal(records.length,1)
 assert.equal(records[0][1].released,true)
 assert.deepEqual([a.fishBag,a.gameBag,a.bag,a.weapons],before)
 assert.equal(loot().length,0)
 m.step(.025,m.now+4500)
 assert.equal(a.fishing.phase,'boat')
 assert.ok(!b.fishing.mateFishing)
})

test('En pareja, los descartes flotan y la captura se conserva una sola vez con su tasación original',()=>{
 const {a,b,act,records,fish,old,loot}=boat()
 const partner=structuredClone(b.bag)
 const discard=[['fish:'+old.id,1],['game:caza',1],['slot:0:pistol',1],['bag:crayfish',100]]
 act({discard,price:9999,weight:0})
 act({discard})
 assert.deepEqual(b.bag,partner)
 assert.deepEqual(a.fishBag,[fish])
 assert.equal(a.weapons[0],null)
 assert.equal(a.gameBag.length,0)
 assert.equal(a.bag.crayfish,119)
 assert.equal(load(a),Number((9.45+fish.weight).toFixed(3)))
 assert.equal(records.length,1)
 assert.equal(records[0][1].price,fish.price)
 assert.equal(records[0][1].released,false)
 assert.equal(loot().length,4)
 assert.equal(loot().find(l=>l.item==='pistol').mag,8)
 assert.equal(loot().find(l=>l.item==='fish').lot,old)
})

test('El límite usa gramos y excluye mejoras, protección puesta y consumibles especiales',()=>{
 const p={weapons:[],armor:55,bigBag:true,bag:{immunity:1,bait:2713,heavy:1}}
 const fish=rollFish('A',()=>0)
 assert.equal(missingGrams(p,fish),-3)
 assert.deepEqual(discardRows(p).map(r=>r.key),['bag:bait','bag:heavy'])
})
