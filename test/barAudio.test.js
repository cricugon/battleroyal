import test from 'node:test'
import assert from 'node:assert/strict'
import {createBarAudio} from '../barAudio.js'

function setup(t){
 const players=[],fades=[],muted=new Set()
 const oldAudio=globalThis.Audio,oldDocument=globalThis.document
 globalThis.document=new EventTarget()
 globalThis.Audio=class{
  paused=true
  currentTime=0
  readyState=1
  starts=0
  constructor(){players.push(this)}
  hasAttribute(key){return key in this}
  removeAttribute(key){delete this[key]}
  async play(){this.starts++;this.paused=false;this.onplaying()}
  pause(){this.paused=true}
  load(){this.currentTime=0}
 }
 t.after(()=>{
  if(oldAudio)globalThis.Audio=oldAudio
  else delete globalThis.Audio
  if(oldDocument)globalThis.document=oldDocument
  else delete globalThis.document
 })
 const ctx={
  currentTime:3,
  createGain:()=>({gain:{setTargetAtTime(v){this.value=v}},connect(bus){this.bus=bus}}),
  createMediaElementSource:el=>({connect(out){el.output=out}})
 }
 const buses={radio:{},ambience:{},guitar:{gain:{setTargetAtTime:v=>fades.push(v)}}}
 const mix=createBarAudio(ctx,buses,{radio:'pop.mp3',ambience:'bar.mp3'})
 return {players,fades,buses,muted,update:(inside,now)=>mix(inside,c=>muted.has(c),now)}
}

test('El bar solo carga los canales audibles al entrar, con voz de fondo y sin guitarra',t=>{
 const {players,muted,buses,fades,update}=setup(t)
 update(false)
 assert.equal(players.length,0)
 muted.add('radio')
 update(true)
 assert.equal(players.length,1)
 const [room]=players
 assert.equal(room.output.bus,buses.ambience)
 assert.equal(room.src,'bar.mp3')
 muted.clear()
 for(let i=0;i<60;i++)update(true)
 const pop=players[1]
 assert.equal(pop.output.bus,buses.radio)
 assert.equal(pop.src,'pop.mp3')
 assert.ok(room.output.gain.value<pop.output.gain.value)
 assert.ok(players.every(el=>el.loop&&el.starts===1&&el.preload==='none'))
 assert.deepEqual(fades,[0])
 muted.add('ambience')
 update(true,true)
 assert.ok(room.paused&&!pop.paused)
 update(false,true)
 assert.deepEqual(fades,[0,1])
})

test('Cruzar el umbral funde las dos pistas, pausa la descarga y conserva la posición',t=>{
 const {players,update}=setup(t)
 update(true)
 players[0].currentTime=1734
 players[1].currentTime=26
 update(false)
 assert.ok(players.every(el=>el.output.gain.value===0&&!el.paused))
 update(true)
 assert.ok(players.every(el=>el.starts===1&&el.output.gain.value>0))
 update(false)
 update(false,true)
 assert.ok(players.every(el=>el.paused&&!el.src))
 update(true)
 assert.deepEqual(players.map(el=>el.currentTime),[1734,26])
 assert.ok(players.every(el=>el.starts===2))
 update(false,true)
})
