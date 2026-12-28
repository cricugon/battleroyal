import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {driveHz,driveKart,resetKart,tracks,packDrive} from '../shared/kartDrive.js'
import {practice} from '../shared/cubillo.js'
import {kartPilot} from './helpers/kartPilot.js'

const bundle=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles} from './shared/physics.js'
  export {ground,street,blocked,plazaTrees} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,blocked,ground,street,plazaTrees}=api.exports
installObstacles()

test('Por Huertas hasta Barcelona, rotonda por la derecha y subida a la fuente desde Zapateros por Mayor',()=>{
 const {points}=tracks.town
 const [x,z]=plazaTrees[0]
 // Puntos de paso en orden de marcha. El primer cruce con Mayor queda atrás.
 const route=[[98,-839],[96,-1023],[50,-1017],[-22,-934],[-37,-910],
  [x-6,z],[x,z+6],[-8,-886],[21,-902],[40,-890],[88,-839]]
 let from=0
 const streets=route.map(([u,v])=>{
  const i=points.findIndex((p,i)=>i>=from&&Math.hypot(p.x-u,p.z-v)<1.5)
  assert.ok(i>=0,`Falta el paso por ${u},${v}`)
  from=i+1
  return street(points[i].x,points[i].z)
 })
 assert.deepEqual(streets,['Calle Correos','Avenida del Ayuntamiento','Calle Huertas','Calle Huertas',
  'Calle Barcelona','Plaza Mayor','Plaza Mayor','Calle Zapateros','Calle Zapateros','Calle Mayor','Calle Mayor'])
 // El alcorque circular es más ancho que el tronco. Incluir el pie de la valla.
 for(const p of points)assert.ok(Math.hypot(p.x-x,p.z-z)>2.42+p.half+.32)
})

test('El circuito urbano no toca fachadas ni sale de la rasante',()=>{
 const t=tracks.town
 // Centro y dos extremos transitables con radio de 75 cm cada 17 cm.
 for(const p of t.points)for(let j=0;j<5;j++)for(const side of [-1,0,1]){
  const d=p.len*j/5,u=side*(p.half-.76)
  const x=p.x+p.dx*d-p.dz*u,z=p.z+p.dz*d+p.dx*u
  assert.ok(!blocked(x,z,.75),`Obstáculo en ${x},${z}`)
  assert.ok(Math.abs(ground(x,z)-p.y-p.slope*d-u*p.bank)<.07)
 }
})

test('Ambos bordes del circuito de prueba caben dentro de la explanada de El Cubillo',()=>{
 for(const p of tracks.trial.points)for(const side of [-1,1]){
  const u=side*(p.half+.35)
  assert.ok(Math.abs(p.x-practice.x-p.dz*u)<practice.width/2)
  assert.ok(Math.abs(p.z-practice.z+p.dx*u)<practice.depth/2)
 }
})

for(const track of Object.values(tracks)){
 test(`Dos vueltas con mandos de verdad, puertas ordenadas y repetición determinista en ${track.id}`,()=>{
  const k=resetKart(track),copy=resetKart(track)
  let time=0
  while(k.ticks<driveHz*160&&k.lap<2){
   const input=kartPilot(k,track)
   const prev=k.next
   const ms=driveKart(k,track,{},input)
   assert.equal(driveKart(copy,track,{},input),ms)
   assert.ok(k.crash<.01)
   if(ms){
    assert.equal(prev,track.gates.length)
    assert.equal(k.next,1)
    time+=ms
   }else assert.ok(k.next===prev||k.next===prev+1)
  }
  assert.equal(k.lap,2)
  assert.ok(Math.abs(k.ticks*1000/driveHz-time)<18)
  assert.deepEqual(k,copy)
 })
 test(`Retroceder por meta y volver no da vuelta rápida en ${track.id}`,()=>{
  const k=resetKart(track)
  for(let i=0;i<60;i++)driveKart(k,track,{},packDrive(0,0,1))
  assert.ok(k.speed<0&&k.wrongWay&&k.progress<0)
  for(let i=0;i<90;i++)driveKart(k,track,{},packDrive(1))
  assert.ok(k.progress>0)
  assert.equal(k.next,1)
  assert.equal(k.lap,0)
 })
 test(`Apoyarse en las vallas sin girar no conduce el kart por ${track.id}`,()=>{
  const k=resetKart(track)
  for(let i=0;i<driveHz*600;i++)driveKart(k,track,{},packDrive(1))
  assert.equal(k.lap,0)
  for(let i=0;i<driveHz;i++)driveKart(k,track,{},packDrive(0,0,1))
  assert.ok(k.speed<0)
 })
}

test('El pisotón a la salida de curva provoca más deslizamiento que dosificar el gas',()=>{
 function exit(sudden){
  const k=resetKart(tracks.trial)
  for(let i=0;i<=130;i++){
   const gas=i<80?1:i<104?0:sudden?1:(i-104)/48
   driveKart(k,tracks.trial,{},packDrive(gas,i<80?0:-.55))
  }
  assert.equal(k.crash,0)
  return Math.abs(k.slip)
 }
 assert.ok(exit(true)>exit(false)*2)
})
