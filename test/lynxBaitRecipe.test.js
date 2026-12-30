import test from 'node:test'
import assert from 'node:assert/strict'
import {ObjectId} from 'mongodb'
import {rollBird} from '../shared/birdSpecies.js'
import {pickupPlan} from '../shared/catalog.js'
import {baitError,baitOffers} from '../shared/huntBait.js'
import {STORES,offersFor} from '../shared/store.js'
import {setupStore} from '../server/store.js'
import {vegaEntry} from '../shared/vega.js'
import {lynxBaitRecipe,lynxBaitState,lynxBaitUnlocked} from '../shared/lynxBait.js'
import {xpForLevel,unlockedRewards} from '../shared/levels.js'
import {furniture,woodStock} from '../shared/woodStore.js'
import {lynxBaitCard} from '../online/wood.js'
import {setupWoodStore} from '../server/woodStore.js'

const bird=(zone,id)=>rollBird(zone,id,()=>0)
const gear=()=>({cages:3,birds:[bird('park','a'),bird('vega','b'),bird('park','c')]})

test('Cebo de lince · sigue fuera de ambos mostradores tras desbloquear la receta',async()=>{
 const user={_id:new ObjectId(),coins:500,storeVersion:3}
 const me={id:String(user._id),level:15,huntUnlocked:true,poachingUnlocked:true,ambushUnlocked:true,
  birdGear:gear(),bag:{lynxBait:1},weapons:[]}
 const before=structuredClone(me)
 const store=setupStore({collection:()=>({findOne:async()=>user,findOneAndUpdate:async()=>assert.fail('Cobro inesperado')})})
 assert.equal(lynxBaitState(me).error,null)
 assert.deepEqual(baitOffers.map(o=>o.item),['boarBait','deerBait'])
 for(const shop of Object.keys(STORES)){
  assert.ok(!offersFor(shop).some(o=>o.item===lynxBaitRecipe.id))
  for(const sell of [false,true]){
   const order={id:lynxBaitRecipe.id,sell,version:user.storeVersion}
   const result=await store.trade(me.id,order,me,undefined,shop)
   assert.match(result.error,/solo se fabrica en la mesa de trabajo de Axel/)
   assert.equal(result.coins,500)
   assert.equal(result.storeVersion,3)
   assert.deepEqual(me,before)
  }
 }
})

test('Cebo de lince · el nivel es un requisito, no entrega la receta ni un mueble',()=>{
 assert.equal(lynxBaitRecipe.level,15)
 assert.equal(furniture.lynxBait,undefined)
 assert.ok(!unlockedRewards({from:14,level:15}).some(r=>r.id===lynxBaitRecipe.id))
 const me={level:15,birdGear:gear(),huntUnlocked:true,poachingUnlocked:true}
 assert.equal(lynxBaitUnlocked(me),false)
 const state=lynxBaitState(me)
 assert.equal(state.levelMet,true)
 assert.equal(lynxBaitState({...me,level:14}).levelMet,false)
 assert.deepEqual(state.ingredients.map(i=>[i.name,i.have,i.count]),[['Gorrión',2,1],['Perdiz',1,1]])
 assert.match(state.error,/A la espera/)
 const card=lynxBaitCard(me)
 assert.match(card,/Receta exclusiva de la mesa/)
 assert.match(card,/Nivel 15/)
 assert.match(card,/1 reclamo al día por cuenta/)
 assert.match(card,/Gorrión.*2 \/ 1/)
 assert.match(card,/Perdiz.*1 \/ 1/)
 assert.match(card,/disabled>Bloqueado/)
 assert.doesNotMatch(card,/data-make|data-place|undefined|NaN/)
 me.ambushUnlocked=true
 assert.equal(lynxBaitUnlocked(me),true)
 assert.match(lynxBaitCard(me),/data-make="lynxBait">Fabricar/)
 assert.match(lynxBaitCard({...me,level:14}),/nivel 15/)
 assert.match(lynxBaitCard({...me,weight:16}),/Haz hueco/)
 assert.match(lynxBaitCard({...me,weight:29.9,bigBag:true}),/data-make="lynxBait">Fabricar/)
 assert.match(lynxBaitCard({...me,weight:30,bigBag:true}),/Haz hueco/)
 assert.match(lynxBaitCard({...me,lynxBaitMadeAt:Date.now()}),/hoy/)
 assert.match(lynxBaitCard({...me,birdGear:{cages:1,birds:gear().birds}}),/jaulas/)
})

test('Cebos antes de A la espera · las compras antiguas tampoco se pueden poner ni recoger',()=>{
 const p={...vegaEntry,level:15,huntUnlocked:true,poachingUnlocked:true,weapons:[],bag:{boarBait:1,deerBait:1,lynxBait:1}}
 for(const item of Object.keys(p.bag)){
  assert.match(baitError(p,item),/A la espera/)
  assert.ok(pickupPlan(p,{item,count:1}).locked)
  const ready={...p,ambushUnlocked:true}
  assert.equal(baitError(ready,item),undefined)
  assert.equal(pickupPlan(ready,{item,count:1}).amount,1)
  assert.ok(pickupPlan({...ready,team:'red'},{item,count:1}).locked)
  assert.ok(pickupPlan({...ready,huntPermit:true},{item,count:1}).locked)
 }
 p.ambushUnlocked=true
 p.level=14
 assert.match(baitError(p,'lynxBait'),/nivel 15/)
 assert.ok(pickupPlan(p,{item:'lynxBait',count:1}).locked)
 assert.equal(baitError(p,'deerBait'),undefined)
})

test('Cebo de lince · solo cuentan las jaulas y el cupo cambia a medianoche de Madrid',()=>{
 const me={birdGear:{...gear(),cages:1},gameBag:[{species:'perdiz'}],lynxBaitMadeAt:Date.parse('2026-07-14T21:59:58Z')}
 const today=lynxBaitState(me,Date.parse('2026-07-14T21:59:59Z'))
 assert.deepEqual(today.ingredients.map(i=>i.have),[1,0])
 assert.equal(today.remaining,0)
 assert.equal(lynxBaitState(me,Date.parse('2026-07-14T22:00:00Z')).remaining,1)
})

test('Mesa · incluso con ambas aves el servidor rechaza la petición sin tocar las jaulas ni la mochila',async()=>{
 const user={_id:new ObjectId(),xp:xpForLevel(15),birdGear:gear(),wood:woodStock({bench:true,logs:80})}
 const p={id:String(user._id),wood:user.wood,level:15,birdGear:user.birdGear,bag:{bait:2},huntUnlocked:true}
 const before=structuredClone(p)
 const store=setupWoodStore({collection:()=>({findOne:async()=>user,findOneAndUpdate:async()=>assert.fail('Escritura inesperada')})})
 const result=await store.request(p,{op:'craft',kind:'lynxBait',rev:p.wood.rev,level:100,ambushUnlocked:true})
 assert.equal(result.error,lynxBaitRecipe.missionNote)
 assert.equal(result.crafted,undefined)
 assert.deepEqual(p,before)
})
