import test from 'node:test'
import assert from 'node:assert/strict'
import {traceShot} from '../shared/ballistics.js'
import {eyeHeight,bodyHeight,proneLength} from '../shared/stance.js'

// Disparos de perfil, a una distancia longitudinal medida desde la cabeza.
function side(a,height,back=0,limit=20){
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
 const o={x:a.x-6*c+back*s,y:a.y+height,z:a.z+6*s+back*c}
 return traceShot(o,{x:c,y:0,z:-s},limit,[a],[])
}

test('La cabeza baja con los ojos y no quedan impactos sobre la postura actual',()=>{
 const a={x:3,y:31,z:8,yaw:.7,stance:'prone'}
 for(const posture of [0,.5,1,1.25,1.5,1.75,2]){
  a.posture=posture
  assert.equal(side(a,eyeHeight(a)).zone,'head')
  assert.equal(side(a,bodyHeight(a)+.01).target,null)
 }
 delete a.posture
 a.stance='crouch'
 for(const [height,zone] of [[1.62,null],[.96,'head'],[.6,'torso'],[.29,'legs'],[.09,'feet']]){
  assert.equal(side(a,height).zone,zone)
 }
})

test('El cuerpo tumbado gira desde la cabeza hasta los pies según la orientación',()=>{
 const a={x:3,y:31,z:8,stance:'prone'}
 for(const yaw of [0,Math.PI/2,Math.PI,-.72]){
  a.yaw=yaw
  assert.equal(side(a,.36).zone,'head')
  assert.equal(side(a,.27,.46).zone,'torso')
  assert.equal(side(a,.16,1.12).zone,'legs')
  assert.equal(side(a,.09,proneLength).zone,'feet')
  assert.equal(side(a,.18,-.55).target,null)
  assert.equal(side(a,.55,1.12).target,null)
  assert.equal(side(a,.09,proneLength+.3).target,null)
 }
})

test('Los pies siguen la pendiente sin mover la cabeza ni dejar impactos en el aire',()=>{
 for(const backSlope of [.2,-.2]){
  const a={x:0,y:30,z:0,yaw:0,stance:'prone',backSlope}
  assert.equal(side(a,.36).zone,'head')
  assert.equal(side(a,.1+backSlope*proneLength,proneLength).zone,'feet')
  assert.equal(side(a,.1,proneLength).target,null)
 }
})

test('Por detrás la espalda puede tapar la cabeza y la cobertura protege los pies',()=>{
 const a={x:0,y:0,z:0,yaw:0,stance:'prone'}
 const front={x:0,y:0,z:1},rear={x:0,y:0,z:-1}
 assert.equal(traceShot({x:0,y:.36,z:-6},front,9,[a],[]).zone,'head')
 assert.equal(traceShot({x:0,y:.36,z:6},rear,9,[a],[]).zone,'torso')
 const o={x:0,y:.1,z:6}
 const hit=traceShot(o,rear,9,[a],[])
 assert.equal(hit.zone,'feet')
 assert.ok(hit.distance<6-proneLength)
 assert.equal(traceShot(o,rear,hit.distance-.01,[a],[]).target,null)
 assert.equal(traceShot(o,rear,hit.distance+.01,[a],[]).target,a)
})

test('Un disparo pasa por encima del tumbado y el primer impacto sigue deteniéndolo',()=>{
 const a={x:0,y:0,z:0,yaw:0,stance:'prone'},b={x:4,y:0,z:0,stance:'crouch'}
 const o={x:-6,y:.96,z:0},d={x:1,y:0,z:0}
 for(const actors of [[a,b],[b,a]]){
  assert.equal(traceShot(o,d,20,actors,[]).target,b)
  assert.equal(traceShot({...o,y:.36},d,20,actors,[]).target,a)
 }
 const car={x:-3,y:0,z:0,yaw:0,car:true}
 assert.equal(traceShot({...o,y:.36},d,20,[a,b],[car]).target,car)
})
