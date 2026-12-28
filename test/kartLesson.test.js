import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {counter,films,trialLaps} from '../shared/kartLesson.js'
import {driveHz,driveKart,resetKart,tracks} from '../shared/kartDrive.js'
import {kartStats} from '../shared/kartParts.js'
import {kartPilot} from './helpers/kartPilot.js'

function scene(){
 const m=new Match({now:100000,crowd:false})
 const p=m.join({id:'a'.repeat(24),name:'Ana'})
 const guest=m.join({id:'b'.repeat(24),name:'Bea'},'mobile')
 for(const player of [p,guest])Object.assign(player,counter,{shieldUntil:0,immunityUntil:0})
 const receipts=[]
 m.publicCoins={collect(){},kill(){},hidden:{},mission(player,elapsed,kind,fined){
  receipts.push({id:player.id,elapsed,kind,fined})
 }}
 const act=(type,more={},player=p)=>m.action(player,{type,...more})
 const skip=()=>act('missionSkip',{phase:p.kartTrial?.phase})
 const tick=ms=>m.step(.025,m.now+ms)
 function laps(){
  // El cliente calcula su predicción, el servidor solo recibe controles.
  const k=resetKart(tracks.trial),stats=kartStats({})
  const since=p.kartTrial.since
  while(k.lap<trialLaps&&k.ticks<driveHz*160){
   const start=k.ticks,samples=[]
   for(let i=0;i<6;i++){
    const sample=kartPilot(k,tracks.trial,stats)
    samples.push(sample)
    driveKart(k,tracks.trial,stats,sample)
   }
   tick(6000/driveHz)
   act('kartInput',{start,since,samples})
   if(k.lap<trialLaps){
    assert.equal(p.kartTrial.phase,'drive')
    assert.equal(p.x,k.x)
    assert.equal(p.z,k.z)
    assert.equal(receipts.length,0)
   }
  }
  assert.equal(k.lap,2)
  assert.equal(p.kartTrial.phase,'outro')
  assert.equal(m.publicState(p).karting,undefined)
  assert.ok(p.cinematic)
 }
 return {m,p,guest,act,skip,tick,laps,receipts}
}

for(const quick of [false,true])test('A ras de suelo · dos vueltas y un solo kart '+(quick?'saltando las escenas':'viendo las escenas'),()=>{
 const {m,p,guest,act,skip,tick,laps,receipts}=scene()
 const start=m.now
 act('kartStart')
 assert.equal(m.privateState(p).kartTrial.phase,'intro')
 assert.equal(m.damage(p,guest,'knife'),false)
 act('kartStart',{},guest)
 assert.ok(!guest.kartTrial)
 if(quick)skip()
 else tick(films.intro.duration+10)
 assert.equal(m.publicState(p).karting,true)
 assert.equal(m.publicState(p).weapon,null)
 assert.ok(!p.cinematic)
 skip()
 assert.equal(p.kartTrial.phase,'drive')
 laps()
 assert.equal(m.damage(p,guest,'knife'),false)
 if(quick)skip()
 else tick(films.outro.duration+10)
 assert.ok(!p.cinematic&&!p.kartTrial)
 assert.equal(p.x,counter.x)
 assert.equal(p.z,counter.z)
 assert.deepEqual(receipts,[{id:p.id,elapsed:m.now-start,kind:'kart',fined:false}])
 assert.ok(p.savingKart)
 act('kartStart')
 assert.ok(!p.kartTrial)
 // Al confirmar la escritura de la cuenta se retira el bloqueo temporal.
 delete p.savingKart
 p.kartDone=true
 assert.equal(m.privateState(p).kartDone,true)
 act('kartStart',{kartDone:false})
 assert.ok(!p.kartTrial)
 assert.equal(receipts.length,1)
})

test('El kart del taller es independiente de la lección de pesca al entrar o reconectar',()=>{
 const m=new Match({now:100000,crowd:false})
 const user={id:'a'.repeat(24),name:'Paz',kartDone:true}
 const p=m.join(user)
 assert.equal(m.privateState(p).kartDone,true)
 assert.ok(!p.fishingDone)
 m.disconnect(p)
 delete p.kartDone
 assert.equal(m.privateState(m.join(user)).kartDone,true)
})

test('A ras de suelo · sin acceso a distancia y sin reutilizar controles tras el reinicio',()=>{
 const {m,p,act,skip,tick,receipts}=scene()
 p.z+=8
 act('kartStart')
 assert.ok(!p.kartTrial)
 Object.assign(p,counter)
 act('kartStart')
 skip()
 const since=p.kartTrial.since
 const input={since,start:0,samples:Array(6).fill(15)}
 act('kartInput',{...input,start:6})
 act('kartInput',{...input,samples:[100000]})
 assert.equal(m.karts.kart.ticks,0)
 tick(600)
 act('kartInput',input)
 assert.equal(m.karts.kart.ticks,6)
 act('kartReset')
 assert.ok(since!==p.kartTrial.since)
 act('kartInput',input)
 assert.equal(m.karts.kart.ticks,0)
 assert.equal(receipts.length,0)
})

for(const reason of ['cancelar','desconectar','morir'])test('A ras de suelo · al '+reason+' se libera la prueba sin premio',()=>{
 const {m,p,guest,act,skip,receipts}=scene()
 act('kartStart')
 skip()
 const {x,z}=p
 if(reason==='cancelar')act('missionCancel')
 if(reason==='desconectar')m.disconnect(p)
 if(reason==='morir'){
  assert.equal(m.damage(p,guest,'knife'),true)
  assert.ok(p.dead)
  assert.equal(p.x,x)
  assert.equal(p.z,z)
 }
 assert.ok(!p.kartTrial&&!p.cinematic&&!m.karts.owner)
 assert.equal(receipts.length,0)
 act('kartStart',{},guest)
 assert.equal(guest.kartTrial.phase,'intro')
})
