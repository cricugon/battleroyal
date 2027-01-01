import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {builderEntry,filmMs,builderLines} from '../shared/builder.js'

function visit(homePlot='B01',duel=false){
 const prizes=[],messages=[]
 const m=new Match({now:100000,crowd:false,duel,tell:(_,event,data)=>messages.push({event,data}),publicRewards:{
  async builder(id,now,token,elapsed,plot){
   prizes.push({id,elapsed,plot})
   return {coins:300,day:1,reward:{first:true,coins:0,xp:80,level:2,elapsed}}
  }
 }})
 const user={id:'a'.repeat(24),name:'Sonia',homePlot}
 const p=m.join(user,'desktop',duel?'red':undefined)
 Object.assign(p,builderEntry('B01'),{y:50.5,shieldUntil:0})
 const act=type=>m.action(p,{type})
 const step=ms=>m.step(.025,m.now+ms)
 return {m,p,user,act,step,prizes,messages}
}

test('Bolea · solo se inicia a pie y con confirmación en el halo del propietario, sin otro encargo',()=>{
 for(const args of [[null],['B02'],['B01',true]]){
  const {p,act}=visit(...args)
  act('builderStart')
  assert.ok(!p.builderRun)
 }
 const {p,act,step}=visit()
 step(100)
 assert.ok(!p.builderRun)
 for(const changed of [{x:p.x-4},{jump:.1},{builderDone:true},{trading:true},{woodRun:{}}]){
  const key=Object.keys(changed)[0],old=p[key]
  Object.assign(p,changed)
  act('builderStart')
  assert.ok(!p.builderRun)
  p[key]=old
 }
 act('builderStart')
 assert.equal(p.builderRun.kind,'builder')
})

test('Bolea · tanto al saltar como al ver la escena hay protección y una sola entrega, incluso al volver',async()=>{
 for(const skip of [true,false]){
  const {m,p,user,act,step,prizes,messages}=visit()
  act('builderStart')
  assert.equal(m.privateState(p).mission.plot,'B01')
  assert.equal(m.publicState(p).cinematic,true)
  assert.equal(m.publicState(p).mission,undefined)
  assert.equal(m.eliminate(p),false)
  assert.equal(m.damage(p,p,'knife'),false)
  if(skip)act('missionSkip')
  else{
   step(filmMs-1)
   assert.ok(p.builderRun)
   step(1)
  }
  assert.ok(!p.cinematic&&!p.builderRun)
  act('missionSkip')
  act('builderStart')
  assert.ok(!p.builderRun)
  await m.publicCoins.flush()
  assert.deepEqual(prizes,[{id:p.id,elapsed:skip?1:filmMs,plot:'B01'}])
  assert.equal(m.privateState(p).builderDone,true)
  assert.equal(m.publicState(p).builderDone,undefined)
  assert.equal(messages.filter(({event,data})=>event==='missionResult'&&data.kind==='builder').length,1)
  m.disconnect(p)
  const back=m.join({...user,builderDone:true},'mobile')
  Object.assign(back,builderEntry('B01'),{y:50.5})
  m.action(back,{type:'builderStart'})
  assert.ok(!back.builderRun&&back.builderDone)
 }
})

test('Bolea · la desconexión permite reintentar y la venta durante la visita cancela sin premio',()=>{
 const {m,p,user,act,step,prizes}=visit()
 act('builderStart')
 m.disconnect(p)
 const back=m.join(user,'mobile')
 Object.assign(back,builderEntry('B01'),{y:50.5})
 m.action(back,{type:'builderStart'})
 assert.ok(back.cinematic)
 back.homePlot=null
 step(100)
 assert.ok(!back.builderRun&&!back.cinematic)
 assert.deepEqual(prizes,[])
 for(const [a,b,,line] of builderLines)assert.ok(b-a>=line.length/10+2)
})
