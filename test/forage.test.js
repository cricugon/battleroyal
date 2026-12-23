import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import test from 'node:test'
import {drivingDialogue} from '../forageCall.js'
import {readSoloForage,readSoloMowing,recordSoloForage,recordSoloMowing} from '../solo/missionStats.js'
import {advanceForage,beginForage,createMini,skipForageScene,loadForage,unloadForage,LOAD,DROP,LIMIT_MS,OUTRO_MS} from '../shared/forage.js'

function start(){
 const m=beginForage(0,'mini')
 skipForageScene(m)
 assert.equal(advanceForage(m,2000),'spawn')
 const c=createMini(m.carId)
 advanceForage(m,20000,c,true)
 return {m,c}
}

test('El comentario empieza al conducir y la llamada solo al acercarse con la mini',()=>{
 const {m,c}=start()
 assert.equal(drivingDialogue(m,20000),undefined)
 c.speed=3
 advanceForage(m,21000,c,true)
 assert.match(drivingDialogue(m,24500).text,/prestaban/)
 Object.assign(c,LOAD,{z:LOAD.z+66})
 advanceForage(m,88000,c,true)
 assert.equal(drivingDialogue(m,88000),undefined)
 c.z-=5
 advanceForage(m,89000,c,false)
 assert.equal(m.callAt,undefined)
 const t=90000
 advanceForage(m,t,c,true)
 assert.equal(drivingDialogue(m,t).cue,'low')
 assert.equal(drivingDialogue(m,t+200).cue,'high')
 assert.equal(drivingDialogue(m,t+2400).speaker,'Tú')
 assert.equal(drivingDialogue(m,t+3000).text,'¿Sí?')
 Object.assign(c,LOAD)
 assert.ok(loadForage(m,t+6000,c))
 const call=drivingDialogue(m,t+13000)
 assert.equal(call.speaker,'Javier')
 assert.match(call.text,/recortada/)
 assert.ok(call.age>=call.text.length*100)
 assert.equal(drivingDialogue(m,t+15500).cue,'hangup')
 advanceForage(m,t+20000,c,true)
 assert.equal(drivingDialogue(m,t+20000),undefined)
})

test('Javier dispara durante la vuelta y se pueden leer las dos frases sin otra llamada',()=>{
 const {m,c}=start()
 const p={hp:100}
 Object.assign(c,LOAD)
 assert.ok(loadForage(m,24000,c))
 const t=62000
 Object.assign(c,{x:26.2,z:-710,speed:5})
 advanceForage(m,t,c,true,p)
 assert.equal(drivingDialogue(m,t),undefined)
 advanceForage(m,t+2000,c,true,p)
 assert.equal(p.hp,76)
 const shout=drivingDialogue(m,t+6500)
 assert.equal(shout.speaker,'Javier')
 assert.equal(shout.text,'Ven para acá, cabrón, que vas a catar la mini esta.')
 assert.ok(shout.age>shout.text.length*100)
 assert.ok(!shout.phone&&!shout.cue)
 const reply=drivingDialogue(m,t+11500)
 assert.equal(reply.speaker,'Tú')
 assert.equal(reply.text,'Me cago en el caballista.')
 assert.ok(reply.age>reply.text.length*100)
 assert.equal(drivingDialogue(m,t+13000),undefined)
 assert.equal(drivingDialogue(beginForage(t+2500,'mini-2',m.started),t+3000),undefined)
 Object.assign(c,DROP)
 assert.ok(unloadForage(m,t+12000,c))
 assert.equal(drivingDialogue(m,t+12000),undefined)
})

test('Los diálogos no se pisan ni sobreviven a la muerte o cancelación',()=>{
 const {m,c}=start()
 Object.assign(c,LOAD,{speed:2})
 advanceForage(m,24000,c,true)
 assert.equal(drivingDialogue(m,25000).speaker,'Tú')
 assert.equal(drivingDialogue(m,30500).speaker,'Javier')
 assert.equal(drivingDialogue(null,32000),undefined)
 const retry=beginForage(32000,'mini-2',m.started)
 assert.equal(drivingDialogue(retry,33000),undefined)
 assert.equal(advanceForage(retry,LIMIT_MS),'timeout')
})

test('Individual registra la entrega antes del límite aunque el desenlace lo rebase. No concede premios ni cambia la siega',()=>{
 const {m,c}=start()
 const id=randomUUID()
 recordSoloMowing(id,55555)
 Object.assign(c,LOAD)
 assert.ok(loadForage(m,85000,c))
 Object.assign(c,DROP)
 const time=LIMIT_MS-1
 assert.ok(unloadForage(m,time,c))
 assert.equal(advanceForage(m,time,c,true),'outro')
 assert.equal(advanceForage(m,time+OUTRO_MS),'complete')
 const result=recordSoloForage(id,m.deliveredAt-m.started,1000000)
 assert.deepEqual(result,{kind:'forage',individual:true,first:true,runs:1,elapsed:time,best:time})
 recordSoloForage(id,410000,2000000)
 assert.deepEqual(readSoloForage(id),{runs:2,best:410000,bestAt:2000000,recent:[
  {at:2000000,elapsed:410000},{at:1000000,elapsed:time}
 ]})
 assert.equal(readSoloMowing(id).best,55555)
 assert.equal(readSoloForage(randomUUID()).runs,0)
})
