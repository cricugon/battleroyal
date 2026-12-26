import test from 'node:test'
import assert from 'node:assert/strict'
import {createBarAudio} from '../barAudio.js'

const loopMs=2741499
function setup(t,radio='pop.mp3',delay=false){
 const players=[],fades=[],muted=new Set()
 let serverTime=loopMs*650000+1734000
 const oldAudio=globalThis.Audio,oldDocument=globalThis.document
 globalThis.document=new EventTarget()
 globalThis.Audio=class{
  paused=true
  currentTime=0
  readyState=4
  starts=0
  constructor(){players.push(this)}
  hasAttribute(key){return key in this}
  removeAttribute(key){delete this[key]}
  async play(){this.starts++;this.paused=false;if(!delay)this.onplaying()}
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
 const buses={barMusic:{},ambience:{},guitar:{gain:{setTargetAtTime:v=>fades.push(v)}}}
 const create=()=>createBarAudio(ctx,buses,{radio,ambience:'bar.mp3'},()=>serverTime)
 const mix=create()
 return {players,fades,buses,muted,create,update:(inside,immediate)=>mix(inside,c=>muted.has(c),immediate),
  advance:ms=>{serverTime+=ms;ctx.currentTime+=ms/1000}}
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
 assert.equal(pop.output.bus,buses.barMusic)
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

test('Al volver se oye lo que suena en el servidor y el murmullo retoma su posición local',t=>{
 const {players,update,advance}=setup(t)
 update(true)
 assert.equal(players[0].currentTime,1734)
 players[1].currentTime=26
 update(false)
 assert.ok(players.every(el=>el.output.gain.value===0&&!el.paused))
 update(true)
 assert.ok(players.every(el=>el.starts===1&&el.output.gain.value>0))
 update(false)
 update(false,true)
 assert.ok(players.every(el=>el.paused&&!el.src))
 advance(62000)
 update(true)
 assert.deepEqual(players.map(el=>el.currentTime),[1796,26])
 assert.ok(players.every(el=>el.starts===2))
 update(false,true)
})

test('Dos jugadores que entran a distintas horas se sintonizan incluso después de una vuelta',t=>{
 const {players,update,advance,create}=setup(t)
 update(true)
 const second=create()
 advance(loopMs-1734000+3210)
 players[0].currentTime=3.21
 second(true,()=>false)
 assert.equal(players[2].currentTime,3.21)
 assert.equal(players[0].currentTime,players[2].currentTime)
 update(false,true)
 second(false,()=>false,true)
})

test('La copia descargada vuelve a la emisión al quitar el silencio sin volver a cargar el archivo',t=>{
 const {players,update,advance,muted}=setup(t,'data:audio/mpeg;base64,AAA')
 update(true)
 const [radio]=players
 muted.add('radio')
 update(true,true)
 advance(19700)
 assert.ok(radio.paused&&radio.src)
 muted.clear()
 update(true)
 assert.equal(radio.currentTime,1753.7)
 assert.equal(radio.starts,2)
 update(false,true)
})

test('Compensa la carga y los parones sin hacer saltos continuos al reproducir o cerrar el bucle',t=>{
 const {players,update,advance}=setup(t,'pop.mp3',true)
 update(true)
 const [radio]=players
 advance(1200)
 radio.onloadedmetadata()
 assert.equal(radio.currentTime,1735.2)
 advance(2000)
 radio.onplaying()
 assert.equal(radio.currentTime,1737.2)
 advance(1000)
 radio.onplaying()
 assert.equal(radio.currentTime,1737.2)
 advance(8000)
 radio.ontimeupdate()
 assert.equal(radio.currentTime,1746.2)
 advance(loopMs-1746200+100)
 radio.currentTime=2741.4
 radio.ontimeupdate()
 assert.equal(radio.currentTime,2741.4)
 advance(1000)
 radio.ontimeupdate()
 assert.equal(radio.currentTime,2741.4)
 update(false,true)
 radio.onloadedmetadata()
 radio.onplaying()
 assert.equal(radio.currentTime,0)
 assert.equal(radio.output.gain.value,0)
})
