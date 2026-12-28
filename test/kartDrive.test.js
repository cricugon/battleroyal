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
  export {ground,street,blocked} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const api={exports:{}}
new Function('module',bundle.outputFiles[0].text)(api)
const {installObstacles,blocked,ground,street}=api.exports
installObstacles()

test('De la fuente por Correos, Avenida, Huertas y Mayor sin tocar fachadas ni salir de la rasante',()=>{
 const t=tracks.town
 assert.deepEqual([0,202,285,422].map(s=>{
  const p=t.points.find(p=>p.s>=s)
  return street(p.x,p.z)
 }),['Calle Correos','Avenida del Ayuntamiento','Calle Huertas','Calle Mayor'])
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
