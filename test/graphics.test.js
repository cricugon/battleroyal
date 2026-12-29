import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,matchingProfile,normalizeSettings,recommended,frameLimiter,adaptiveResolution,minimapSizes,startupMessage} from '../quality.js'

test('El aviso de WebGL 2 se reserva para fallos al crear el contexto',()=>{
 assert.match(startupMessage(new Error('Error creating WebGL context.')),/WebGL 2/)
 assert.match(startupMessage(new Error('Error creating WebGL context with your selected attributes.')),/WebGL 2/)
 assert.doesNotMatch(startupMessage(new TypeError("Cannot read properties of null (reading 'array')")),/WebGL/)
})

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
 assert.deepEqual(values,{...profiles.alta,reflections:0,fps:false,minimap:1})
 assert.equal(recommended({hardwareConcurrency:2,deviceMemory:2}),'economico')
 assert.equal(recommended({hardwareConcurrency:4,deviceMemory:4}),'equilibrado')
})

test('Un teléfono o tablet empieza en Ahorro incluso con ratón, sin borrar los ajustes elegidos',()=>{
 const fast={hardwareConcurrency:8,deviceMemory:8,maxTouchPoints:5}
 for(const device of [
  {...fast,userAgent:'Android 15'},
  {...fast,userAgent:'iPhone'},
  {...fast,platform:'MacIntel'},
  {...fast,platform:'Linux armv8l'},
  {...fast,userAgentData:{platform:'Android'}}
 ]){
  const base=recommended(device)
  assert.equal(base,'economico')
  assert.deepEqual(normalizeSettings(undefined,base),{...profiles.economico,fps:false,minimap:1})
  assert.deepEqual(normalizeSettings(profiles.alta,base),{...profiles.alta,fps:false,minimap:1})
 }
 assert.equal(recommended({...fast,platform:'Win32'}),'alta')
})

test('El minimapa admite dos ampliaciones sin modificar la calidad gráfica',()=>{
 for(const minimap of [undefined,null,-1,1.5,4,'2',false]){
  assert.equal(normalizeSettings({minimap},'alta').minimap,1)
 }
 assert.deepEqual(minimapSizes.map(s=>s.scale),[.75,1,1.25,1.5])
 for(const minimap of minimapSizes.keys()){
  const saved=normalizeSettings({...profiles.economico,minimap})
  assert.equal(saved.minimap,minimap)
  assert.equal(matchingProfile(saved),'economico')
  assert.equal(normalizeSettings({...saved,...profiles.ultra}).minimap,minimap)
 }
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

test('La resolución ignora parones aislados y exige una recuperación sostenida',()=>{
 const frame=adaptiveResolution()
 for(let i=0;i<240;i++)assert.equal(frame(i===87?.28:1/60,0),1)
 let ratio=1
 for(let i=0;i<96&&ratio===1;i++)ratio=frame(1/30,0)
 assert.ok(ratio<1)
 const low=ratio
 for(let i=0;i<120;i++)assert.equal(frame(1/60,0),low)
 for(let i=0;i<240;i++)ratio=frame(1/60,0)
 assert.ok(ratio>low&&ratio<=1)
 for(let i=0;i<600;i++)ratio=frame(.06,0)
 assert.equal(ratio,.55)
})

test('El límite de 30 FPS no reduce la resolución de un equipo estable',()=>{
 const frame=adaptiveResolution()
 for(let i=0;i<360;i++)assert.equal(frame(1/30,2),1)
})
