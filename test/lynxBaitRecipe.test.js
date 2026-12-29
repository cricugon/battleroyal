import test from 'node:test'
import assert from 'node:assert/strict'
import {ObjectId} from 'mongodb'
import {rollBird} from '../shared/birdSpecies.js'
import {lynxBaitRecipe,lynxBaitState,lynxBaitUnlocked} from '../shared/lynxBait.js'
import {xpForLevel,unlockedRewards} from '../shared/levels.js'
import {furniture,woodStock} from '../shared/woodStore.js'
import {lynxBaitCard} from '../online/wood.js'
import {setupWoodStore} from '../server/woodStore.js'

const bird=(zone,id)=>rollBird(zone,id,()=>0)
const gear=()=>({cages:3,birds:[bird('park','a'),bird('vega','b'),bird('park','c')]})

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
 assert.match(state.error,/misión.*no está disponible/)
 const card=lynxBaitCard(me)
 assert.match(card,/Nivel 15/)
 assert.match(card,/1 reclamo al día por cuenta/)
 assert.match(card,/Gorrión.*2 \/ 1/)
 assert.match(card,/Perdiz.*1 \/ 1/)
 assert.match(card,/disabled>Bloqueado/)
 assert.doesNotMatch(card,/data-make|data-place|undefined|NaN/)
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
 const result=await store.request(p,{op:'craft',kind:'lynxBait',rev:p.wood.rev,level:100,lynxBaitUnlocked:true})
 assert.equal(result.error,lynxBaitRecipe.missionNote)
 assert.equal(result.crafted,undefined)
 assert.deepEqual(p,before)
})
