import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

const {outputFiles}=buildSync({
 entryPoints:[fileURLToPath(new URL('../server/rooms.js',import.meta.url))],
 platform:'node',bundle:true,format:'cjs',external:['mongodb'],write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))

function setup(){
 const rooms=bundle.exports.createRooms(()=>{},()=>{})
 function enter(id,mode='race',auth={}){
  const receive={}
  const s={connected:true,data:{user:{id,name:id,kartDone:true}},handshake:{auth:{mode,...auth}},request:{headers:{}},
   on(event,fn){receive[event]=fn},
   send(event,payload){receive[event](payload)},
   emit(event,...args){s[event]=args.length===1?args[0]:args},
   disconnect(forced){s.connected=false;receive.disconnect(forced?'server namespace disconnect':'transport close')}}
  s.volatile=s
  rooms.enter(s)
  return s
 }
 return {rooms,enter}
}

test('Voz de karts · solo se oye a los pilotos de la misma carrera, desde la parrilla y aunque uno haya llegado',async()=>{
 const {rooms,enter}=setup()
 const a=enter('a'),b=enter('b')
 a.send('race:start')
 a.send('race:ready')
 rooms.grid.tick(Date.now())
 assert.equal(a.voiceRange,undefined)
 b.send('race:ready')
 const c=enter('c'),d=enter('d')
 c.send('race:start')
 c.send('race:ready')
 d.send('race:ready')
 const waiting=enter('e')
 rooms.grid.tick(Date.now())
 assert.deepEqual(a.voiceRange.peers,['b'])
 assert.deepEqual(c.voiceRange.peers,['d'])
 assert.equal(waiting.voiceRange,undefined)
 const race=a.data.race
 race.start=Date.now()-1
 a.data.driver.k.x=b.data.driver.k.x+180
 a.data.driver.finished=123456
 rooms.grid.tick(Date.now())
 for(const to of ['b','c','e'])a.send('barSignal',{to,mic:true})
 assert.deepEqual(b.barSignal,{from:'a',mic:true})
 assert.equal(c.barSignal,undefined)
 assert.equal(waiting.barSignal,undefined)
 b.send('barSignal',{to:'a',backup:true})
 const bytes=Buffer.alloc(364)
 a.send('voiceFrame',bytes)
 assert.deepEqual(b.voiceFrame,['a',bytes])
 assert.equal(c.voiceFrame,undefined)
 b.send('background',true)
 assert.equal(b.voiceRange.inside,false)
 rooms.grid.tick(Date.now())
 assert.deepEqual(a.voiceRange.peers,[])
 b.send('background',false)
 rooms.grid.tick(Date.now())
 assert.deepEqual(b.voiceRange.peers,['a'])
 b.disconnect()
 rooms.grid.tick(Date.now())
 assert.deepEqual(a.voiceRange.peers,[])
 const back=enter('b','race',{raceTicket:b['race:grid'].ticket})
 rooms.grid.tick(Date.now())
 assert.deepEqual(back.voiceRange.peers,['a'])
 assert.deepEqual(a.voiceRange.peers,['b'])
 const outside=enter('b','public',{replace:back.data.ticket})
 rooms.grid.tick(Date.now())
 assert.deepEqual(a.voiceRange.peers,[])
 delete a.barSignal
 outside.send('barSignal',{to:'a',mic:true})
 assert.equal(a.barSignal,undefined)
 await rooms.grid.close()
 assert.equal(a.connected,false)
 assert.equal(race.voice.members.size,0)
})

test('Voz de duelo · los dos equipos comparten la conversación incluso durante la reaparición',()=>{
 const {enter}=setup()
 const a=enter('a','duel'),b=enter('b','duel')
 a.send('duel:ready')
 b.send('duel:ready')
 assert.equal(a.voiceRange,undefined)
 a.send('duel:start')
 const other=enter('c','duel')
 assert.notEqual(a.data.player.team,b.data.player.team)
 a.data.player.x=b.data.player.x+180
 a.data.room.voice.sync(Date.now())
 assert.deepEqual(a.voiceRange.peers,['b'])
 b.data.player.dead=true
 a.data.room.voice.sync(Date.now())
 assert.deepEqual(b.voiceRange.peers,['a'])
 b.send('barSignal',{to:'a',mic:true})
 assert.deepEqual(a.barSignal,{from:'b',mic:true})
 assert.equal(other.voiceRange,undefined)
})
