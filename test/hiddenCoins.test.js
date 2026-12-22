import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {MAX_PLAYERS} from '../shared/catalog.js'
import {stopPoint} from '../shared/shelter.js'

// Cargar las mismas superficies y colisiones que usa la partida.
const require=createRequire(import.meta.url)
const closed=require('../geo/closed.json')
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {HiddenCoins} from './server/hiddenCoins.js'
  export {installObstacles,canMove,floorY} from './shared/physics.js'
  export {createCars,carBlocks} from './shared/driving.js'
  export {places} from './world.js'
  export {lip} from './shared/rejaZapateros.js'
  export {balconyY} from './shared/balconZapateros.js'
  export {correosDeck} from './shared/tejadosCorreos.js'
  export {terraceY} from './shared/garage.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,require)
const {HiddenCoins,installObstacles,canMove,floorY,createCars,carBlocks,places,
 lip,balconyY,correosDeck,terraceY}=bundle.exports
installObstacles()
const player=({x,y,z})=>({x,y,z,connected:true})
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const hour=60*60*1000

test('Cada escondite tiene su propia hora y llegar al vencer no da premio',()=>{
 const coins=new HiddenCoins(0),first=coins.current
 const a=player(first)
 assert.equal(coins.collect([a],hour-1),a)
 const second=coins.current
 assert.notEqual(second.id,first.id)
 assert.equal(coins.collect([],2*hour-2),undefined)
 assert.equal(coins.current,second)
 assert.equal(coins.collect([player(second)],2*hour-1),undefined)
 const third=coins.current
 assert.ok(gap(third,second)>20)
 assert.equal(coins.collect([],3*hour-2),undefined)
 assert.equal(coins.current,third)
 assert.equal(coins.collect([],3*hour-1),undefined)
 assert.ok(gap(coins.current,third)>20)
})

test('La moneda secreta solo la gana el peatón válido más próximo, una vez',()=>{
 const coins=new HiddenCoins(),first=coins.current
 const a=player(first),b=player(first)
 a.z+=.24
 const invalid=[{bot:true},{dead:true},{connected:false},{vault:{}},{vehicle:{}},{y:b.y+1.2},{x:b.x+1.6}]
  .map(state=>({...b,...state}))
 assert.equal(coins.collect(invalid),undefined)
 assert.equal(coins.current,first)
 assert.equal(coins.collect([...invalid,a,b]),b)
 assert.notEqual(coins.current.id,first.id)
 assert.equal(coins.collect([a,b]),undefined)
 assert.ok(!('coins' in b),'No se mezcla con la bolsa de Duelo')
})

test('El lateral de la marquesina impide cobrar a través del cristal',()=>{
 const coins=new HiddenCoins()
 function point(u){
  const [x,z]=stopPoint(u,.47)
  return {x,z,y:floorY({x,z})}
 }
 Object.assign(coins.current,point(1.3))
 const outside=player(point(2.5))
 assert.ok(gap(outside,coins.current)<1.5)
 assert.equal(coins.collect([outside]),undefined)
 const inside=player(point(1))
 assert.equal(coins.collect([inside]),inside)
})

test('Los escondites son accesibles, cercanos y se agotan antes de repetir con un solo jugador',()=>{
 const coins=new HiddenCoins(),cars=createCars(),seen=[]
 const [a,b]=places[0],roofs=new Set([lip.top,balconyY,correosDeck,terraceY])
 while(!seen.some(site=>gap(site,coins.current)===0)){
  const site=coins.current,{x,y,z}=site
  assert.equal(site.item,'coin')
  assert.equal(site.count,1)
  assert.ok(Math.hypot(x-a,z-b)<215)
  assert.ok(seen.every(other=>gap(site,other)>20))
  const deck=[...roofs].find(h=>canMove({deck:h},x,z))
  if(deck!=null)roofs.delete(deck)
  else{
   // La malla de accesibilidad parte de la Plaza Mayor y excluye corrales.
   const row=closed[Math.round(z)+1189]
   assert.ok(!row.some((lo,i)=>i%2===0&&Math.round(x)>=lo&&Math.round(x)<row[i+1]))
   assert.ok(!carBlocks(cars,x,z))
  }
  assert.ok(canMove({deck},x,z))
  assert.equal(y,floorY({x,z,deck}))
  const p={...player(site),deck}
  assert.equal(coins.collect([p]),p)
  assert.ok(gap(coins.current,site)>20)
  seen.push(site)
 }
 assert.equal(roofs.size,0)
 assert.ok(seen.length>=MAX_PLAYERS+2)

 // Con todas las plazas ocupadas, ni siquiera al reiniciar el ciclo
 // puede aparecer la siguiente debajo de un jugador que esté esperando.
 const waiting=seen.filter(site=>gap(site,coins.current)>0).slice(0,MAX_PLAYERS-1).map(player)
 for(let i=0;i<seen.length;i++){
  const p=player(coins.current),players=[p,...waiting]
  assert.equal(coins.collect(players),p)
  assert.ok(players.every(other=>gap(other,coins.current)>=8))
 }

 // Al caducar, el sitio anterior también queda excluido aunque nadie
 // esté allí y los 24 jugadores ocupen otros tantos escondites.
 const now=Date.now()
 for(let i=1;i<=seen.length;i++){
  const previous=coins.current
  const players=seen.filter(site=>gap(site,previous)>0).slice(0,MAX_PLAYERS).map(player)
  assert.equal(coins.collect(players,now+i*hour),undefined)
  assert.ok(gap(previous,coins.current)>20)
  assert.ok(players.every(other=>gap(other,coins.current)>=8))
 }
})
