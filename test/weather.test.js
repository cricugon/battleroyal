import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createWeather,sampleWeather,PERIOD} from '../weather.js'

test('Los frentes tienen claros y lluvia, mojan gradualmente y dejan secar el suelo',()=>{
 for(let cycle=0;cycle<86400/PERIOD;cycle++){
  const start=cycle*PERIOD
  const sunny=sampleWeather(start),storm=sampleWeather(start+132)
  const after=sampleWeather(start+179),dry=sampleWeather(start+239)
  assert.equal(sunny.wet,0)
  assert.equal(sunny.rain,0)
  assert.ok(sunny.cloud<.23&&storm.cloud>.8)
  assert.ok(storm.rain>.57&&storm.wet>.75)
  assert.ok(after.rain===0&&after.wet>.45)
  assert.ok(after.wet>sampleWeather(start+214).wet)
  assert.equal(dry.wet,0)
  assert.ok(Math.abs(storm.wind-Math.hypot(storm.wx,storm.wz))<1e-8)
  for(let i=1;i<240;i++){
   const w=sampleWeather(start+i)
   assert.ok(w.cloud<=1&&w.cloud>=0&&w.rain>=0&&w.rain<=1&&w.wind>=0&&w.wind<13)
   assert.ok(Math.abs(w.wet-sampleWeather(start+i-1).wet)<.115)
  }
 }
})
test('El tiempo de la sala no depende de la hora local ni de la duración de la partida',()=>{
 let a=510,b=345091
 const first=createWeather(false,'sol',()=>a),second=createWeather(false,'lluvia',()=>b)
 first.sync(110000);a+=22000
 second.sync(132000)
 assert.deepEqual(first.read(),second.read())
 assert.equal(first.select('sol'),false)
 assert.ok(first.read().rain>.7)
 a+=60000;b+=60000
 assert.deepEqual(first.read(),second.read())
 assert.ok(first.read().wet>.1&&first.read().rain===0)
})
test('El modo individual permite forzar lluvia, escampar y volver al ciclo',()=>{
 let clock=0
 const local=createWeather(true,'sol',()=>clock)
 assert.equal(local.read().wet,0)
 assert.ok(local.select('lluvia'))
 assert.equal(local.read().rain,0)
 clock+=5300
 const mid=local.read()
 assert.ok(mid.rain>.7&&mid.wet>.1&&mid.wet<.9)
 clock+=5000
 assert.ok(local.read().wet>.91)
 local.select('sol');clock+=5500
 assert.ok(local.read().rain===0&&local.read().wet>.6)
 clock+=17000
 assert.equal(local.read().wet,0)
 local.select('auto');clock=132000
 assert.deepEqual(local.read(),sampleWeather(132))
})
test('La visita que empieza en el chubasco despeja sola y no cambia la sala',()=>{
 let now=0
 const local=createWeather(true,'chubasco',()=>now)
 assert.equal(local.mode,'auto')
 assert.ok(local.read().rain>.5&&local.read().wet>.77)
 now=59000
 assert.ok(local.read().rain===0&&local.read().wet>.4)
 now=115000
 assert.equal(local.read().wet,0)
})
