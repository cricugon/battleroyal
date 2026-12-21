import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,matchingProfile,normalizeSettings,recommended,frameLimiter} from '../quality.js'

test('Cada perfil gráfico conserva sus ajustes y admite cambios independientes',()=>{
 for(const [name,profile] of Object.entries(profiles)){
  const value=normalizeSettings({...profile,fps:true})
  assert.equal(matchingProfile(value),name)
  value.shadows=(value.shadows+1)%4
  assert.equal(matchingProfile(value),undefined)
  assert.notEqual(value.shadows,profile.shadows)
 }
})

test('Las preferencias antiguas o dañadas se recuperan sin salir de los límites',()=>{
 const values=normalizeSettings({shadows:8,limit:-1,resolution:9999,distance:0,materials:true,
  reflections:0,contact:1,fps:'false',dynamic:0},'alta')
 assert.deepEqual(values,{...profiles.alta,reflections:0,fps:false})
 assert.equal(recommended({hardwareConcurrency:2,deviceMemory:2}),'economico')
 assert.equal(recommended({hardwareConcurrency:4,deviceMemory:4}),'equilibrado')
})

test('El limitador respeta 30 y 60 FPS en monitores con distintas frecuencias',()=>{
 for(const refresh of [60,75,90,120,144,165]){
  for(const [setting,fps] of [[0,refresh],[1,60],[2,30]]){
   const due=frameLimiter()
   let frames=0
   for(let i=0;i<refresh*5;i++)if(due(i*1000/refresh,setting))frames++
   assert.ok(Math.abs(frames-fps*5)<=1,refresh+' Hz, '+fps+' FPS')
   assert.equal(due(45000,setting),true)
   assert.equal(due(45001,setting),!setting)
   assert.equal(due(45002,0),true)
  }
 }
})
