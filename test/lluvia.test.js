import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'

// Exercise the real geometry and rain uniforms with a simulated canvas,
// image loading and clock so the budget is independent of CPU speed.
const {outputFiles}=buildSync({
  stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
    export {Scene,Fog,PerspectiveCamera,MeshBasicMaterial} from 'three'
    export {graphics} from './quality.js'
    export {wetStreets} from './pavement.js'
    export {createRain} from './rain.js'
    export {chunk,face,flush} from './geometry.js'
    export {tunnelGeometry,underfoot} from './underpass.js'
    export {pt} from './shared/tunnel.js'
    export {churchPoint,insideChurch,churchBase} from './shared/church.js'
  `},loader:{'.jpg':'empty'},bundle:true,format:'cjs',platform:'node',write:false
})
const context=new Proxy({
  createImageData:()=>({data:[]}),
  createLinearGradient:()=>({addColorStop(){}})
},{get:(target,key)=>target[key]??(()=>{})})
const module={exports:{}}
let ticks=0
new Function('module','document','performance',outputFiles[0].text)(
  module,{createElement:()=>({getContext:()=>context}),createElementNS:()=>({addEventListener(){}})},
  {now:()=>++ticks*.2})
const {Scene,createRain,chunk,face,flush,tunnelGeometry,underfoot,pt}=module.exports

// A broad roof, a second higher terrace extending beyond the first window,
// and a distant-detail triangle that should never be part of the rain mask.
chunk(0,0)
face([[-60,82,-60],[60,82,-60],[60,82,60],[-60,82,60]],0xffffff)
face([[28,93,-10],[34,93,-10],[34,93,30],[28,93,30]],0xffffff)
chunk(0,0,3)
face([[-20,112,-20],[20,112,-20],[0,112,20]],0xffffff)
tunnelGeometry()
flush(new Scene())

function setup(player=null){
  const scene=new Scene(),rain=createRain(scene)
  const [near,far]=scene.children
  const uniforms=near.material.uniforms
  const map=uniforms.surface.value,origin=uniforms.origin.value
  function frame(x,z,amount=1,scale=1){
    const start=ticks
    rain({rain:amount,wx:2,wz:1,time:8},{position:{x,z}},player,.016,scale)
    assert.ok(ticks-start<=6,'Se superó el presupuesto de trabajo')
  }
  function finish(x,z){
    for(let i=0;i<500;i++){
      frame(x,z)
      if(origin.x===x-28&&origin.y===z-28)return
    }
    assert.fail('La superficie no terminó de actualizarse')
  }
  function height(x,z){
    return map.image.data[Math.floor((x-origin.x)*4)+224*Math.floor((z-origin.y)*4)]
  }
  return {near,far,uniforms,map,origin,frame,finish,height}
}

test('La lluvia cambia de superficie de una vez y conserva el techo al cruzar el borde',()=>{
  const {near,far,map,origin,frame,finish,height,uniforms}=setup()
  frame(0,0)
  assert.equal(near.visible,false)
  assert.equal(map.version,0)
  finish(0,0)
  assert.ok(map.image.data.every(y=>y===82))
  assert.equal(far.material.uniforms.surface.value,map)
  const version=map.version,previous=map.image.data
  for(let i=0;i<36;i++)frame(i%2?4.12:3.88,0)
  assert.equal(map.version,version)
  frame(8,8)
  assert.equal(near.visible,true)
  assert.equal(map.image.data,previous)
  assert.equal(origin.x,-28)
  finish(8,8)
  assert.notEqual(map.image.data,previous)
  assert.ok(previous.every(y=>y===82))
  assert.equal(height(31,0),93)
  assert.equal(height(24,0),82)
  frame(8,8,1,.25)
  assert.equal(near.geometry.instanceCount,1775)
  assert.equal(far.geometry.instanceCount,3225)
  assert.equal(uniforms.rain.value,1)
  frame(8,8,0)
  assert.equal(near.visible||far.visible,false)
  frame(8,8)
  assert.equal(map.version,version+1)
  assert.equal(near.geometry.instanceCount,7100)
})

test('La cubierta y el porche de la cabaña siguen al edificio al moverlo o guardarlo',()=>{
  const x=3952,z=-4024,player={cabins:{V01:[{x,z}]}}
  const {finish,height}=setup(player)
  finish(x,z)
  assert.ok(height(x,z)>5.5)
  assert.ok(height(x+4,z)>3.5)
  assert.ok(height(x,z+5.7)>2.7)
  assert.ok(height(x,z+7)<.1)
  player.cabins={V01:[{x:x+14,z}]}
  finish(x,z)
  assert.ok(height(x,z)<.1)
  assert.ok(height(x+14,z)>5.5)
  player.cabins={}
  finish(x,z)
  assert.ok(height(x+14,z)<.1)
})

test('Gallinero · solo la caseta trasera está a cubierto de la lluvia',()=>{
  const x=3952,z=-4024,player={cabins:{V01:[{kind:'coop',x,z}]}}
  const {finish,height}=setup(player)
  finish(x,z)
  assert.ok(height(x,z-2)>3)
  assert.ok(height(x+2,z-2)>2)
  assert.ok(height(x+3,z-2)<.1)
  assert.ok(height(x,z+1)<.1)
  player.cabins={}
  finish(x,z)
  assert.ok(height(x,z-2)<.1)
  player.woodRun={kind:'hens',demo:{x,z}}
  finish(x,z)
  assert.ok(height(x,z-2)>3)
  delete player.woodRun
  finish(x,z)
  assert.ok(height(x,z-2)<.1)
})

test('La cubierta de la iglesia protege nave, coro, trastero y torre y deja llover en el atrio',()=>{
  const {churchPoint,churchBase,insideChurch}=module.exports
  const {finish,height}=setup()
  finish(112,-1032)
  for(const [u,v,h] of [[5.44,-.38,0],[12,-4,0],[3,-4.48,3.12],[-2,-3.06,1.56],[-2.35,-3.75,9.1],[17,-10,0],[23.25,-9.805,0]]){
    const p=churchPoint(u,v,h)
    assert.ok(insideChurch(p))
    assert.ok(height(p.x,p.z)>p.y+2.25)
  }
  const outside=churchPoint(5.44,1)
  assert.ok(!insideChurch(outside))
  assert.ok(height(outside.x,outside.z)<churchBase+1)
})

test('Los desplazamientos parciales coinciden con el cálculo completo en el paso de Mayor',()=>{
  const moving=setup(),fresh=setup()
  moving.finish(0,0)
  moving.frame(-72,-984)
  assert.equal(moving.near.visible,false)
  moving.finish(-72,-984)
  moving.finish(-64,-976)
  moving.finish(-64,-984)
  fresh.finish(-64,-984)
  assert.deepEqual(moving.map.image.data,fresh.map.image.data)
  for(const u of [0,-11,12]){
    const [x,,z]=pt(u,0,0)
    const px=Math.floor(x*4)/4+.125,pz=Math.floor(z*4)/4+.125
    assert.ok(Math.abs(moving.height(px,pz)-underfoot({},px,pz))<.002)
    if(!u)assert.ok(moving.height(px,pz)>underfoot({tunnel:true},px,pz)+2)
  }
})

test('Un salto durante el cálculo no publica el campo anterior ni pierde los patios nivelados',()=>{
  const field=setup()
  field.frame(-72,-984)
  field.frame(-208,-1128)
  assert.equal(field.map.version,0)
  field.finish(-208,-1128)
  assert.equal(field.map.version,1)
  assert.equal(field.height(-210,-1126),Math.fround(12.02))
  field.finish(64,-1120)
  assert.equal(field.height(68,-1119),Math.fround(21.035))
  field.finish(80,-1080)
  assert.equal(field.height(88,-1080),24)
})

test('El reflejo reutiliza la captura en reposo y nunca vuelve a dibujar la escena completa',()=>{
  const {Fog,PerspectiveCamera,MeshBasicMaterial,graphics,wetStreets}=module.exports
  const scene=new Scene(),camera=new PerspectiveCamera()
  scene.fog=new Fog(0xffffff,1,100)
  const floor={children:[{material:new MeshBasicMaterial()}]}
  const p={x:0,z:0,pitch:0},climate={wet:.8,rain:.6,time:42}
  camera.position.set(0,20,0)
  const widths=[]
  const renderer={
    shadowMap:{needsUpdate:true},target:null,clear(){},
    getRenderTarget(){return this.target},
    setRenderTarget(target){this.target=target},
    render(other,mirror){
      assert.notEqual(other,scene)
      assert.notEqual(mirror,camera)
      assert.ok(other.children.some(m=>m.visible))
      assert.ok(other.children.every(m=>m.material.isMeshBasicMaterial&&!m.castShadow))
      assert.equal(this.shadowMap.needsUpdate,false)
      widths.push(this.target.width)
    }
  }
  graphics.reflections=1
  const wet=wetStreets(scene,renderer,floor,false)
  const draw=()=>{
    ticks+=15000
    wet(climate,camera,p,.5)
    assert.equal(renderer.target,null)
    assert.equal(renderer.shadowMap.needsUpdate,true)
  }
  draw();draw()
  assert.deepEqual(widths,[400])
  p.x=camera.position.x=1
  draw()
  graphics.reflections=0
  draw()
  graphics.reflections=2
  p.tunnel=true
  draw()
  p.tunnel=false
  draw()
  climate.wet=0
  draw()
  assert.deepEqual(widths,[400,400,768])
})
