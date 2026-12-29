import test from 'node:test'
import assert from 'node:assert/strict'
import {fishRecord,crayfishRecord,birdRecord,emptySummary} from '../shared/captures.js'
import {lessonBird,rollBird} from '../shared/birdSpecies.js'
import {releaseFish,rollFish} from '../shared/fish.js'
import {readSoloCaptures,recordSoloCapture,SOLO_CAPTURE_LIMIT} from '../solo/captures.js'

const now=Date.parse('2026-12-27T18:35:12Z')
function storage(t){
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const entries=new Map()
 const store={getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)}
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:store})
 t.after(()=>{
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 })
 return store
}

test('Individual · registra la carpa devuelta y los peces soltados sin cruzar cuentas',t=>{
 storage(t)
 const lesson=fishRecord({kind:'fishing',fish:rollFish('A',()=>0,true),released:true},now)
 recordSoloCapture(null,lesson)
 const fish=rollFish('B',()=>.9)
 const player={fishBag:[fish]}
 recordSoloCapture('Ana',fishRecord({kind:'angling',fish},now+5000))
 releaseFish(player,fish.id)
 const guest=readSoloCaptures()
 assert.deepEqual(guest.captures,[lesson])
 assert.equal(guest.captures[0].species,'carp')
 assert.ok(guest.captures[0].released)
 const {captures,summary}=readSoloCaptures('Ana')
 assert.equal(captures.length,1)
 assert.equal(captures[0].at,now+5000)
 assert.equal(captures[0].weight,fish.weight)
 assert.equal(summary.bestFish,fish.weight)
 assert.deepEqual(readSoloCaptures('Luis').summary,emptySummary())
})

test('Individual · el jilguero de práctica y los pájaros del parque se registran sin admitir botín ni datos alterados',t=>{
 storage(t)
 const practice=birdRecord(lessonBird(),false,now,true)
 const rare=birdRecord(rollBird('park','rare',()=>.999),false,now+1)
 for(const row of [practice,rare,{...rare,loot:true},{...rare,price:1},{...rare,color:'inventado'}])recordSoloCapture('Ana',row)
 const {summary,captures}=readSoloCaptures('Ana','birds')
 assert.deepEqual(summary,{...emptySummary(),birds:2,rareBirds:1})
 assert.deepEqual(captures,[rare,practice])
 assert.equal(captures[0].species,'palomo')
 assert.ok(!('id' in captures[0]))
 assert.equal(readSoloCaptures().total,0)
})

test('Individual · cuenta cada red como una tirada y filtra antes de paginar',t=>{
 storage(t)
 recordSoloCapture('Ana',crayfishRecord(20,true,now))
 for(let i=1;i<=8;i++)recordSoloCapture('Ana',crayfishRecord(5,false,now+i*60000))
 recordSoloCapture('Ana',fishRecord({kind:'angling',fish:rollFish('A',()=>0)},now+600000))
 const first=readSoloCaptures('Ana','crayfish')
 assert.equal(first.total,9)
 assert.equal(first.captures.length,8)
 assert.equal(first.captures[0].at,now+480000)
 const last=readSoloCaptures('Ana','crayfish',2)
 assert.deepEqual(last.captures,[crayfishRecord(20,true,now)])
 assert.deepEqual(last.summary,{...emptySummary(),fish:1,bestFish:.25,crayfish:60,bestCrayfish:20})
 assert.equal(readSoloCaptures('Ana','hunt').total,0)
 assert.equal(readSoloCaptures('Ana').total,10)
})

test('Individual · mantiene los récords al recortar y si se agota el espacio local',t=>{
 const store=storage(t)
 recordSoloCapture('Ana',crayfishRecord(20,true,now))
 const save=store.setItem
 store.setItem=()=>{throw new Error('Sin espacio')}
 for(let i=1;i<=SOLO_CAPTURE_LIMIT;i++)recordSoloCapture('Ana',crayfishRecord(5,false,now+i*60000))
 assert.equal(readSoloCaptures('Ana').total,SOLO_CAPTURE_LIMIT)
 store.setItem=save
 recordSoloCapture('Ana',crayfishRecord(7,false,now+36000000))
 const {summary,captures}=readSoloCaptures('Ana')
 assert.equal(summary.bestCrayfish,20)
 assert.equal(summary.crayfish,27+5*SOLO_CAPTURE_LIMIT)
 assert.equal(captures[0].count,7)
})
