import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'

// Exercise the real GLBs without a DOM. Three.js decodes the geometry,
// animation and skeleton. Only bitmap decoding is supplied by the test.
const {outputFiles}=buildSync({
  entryPoints:[fileURLToPath(new URL('../models.js',import.meta.url))],
  bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent',outputFiles[0].text)
async function load(profile){
  const module={exports:{}}
  init(module,globalThis,{location:{search:'?graficos='+profile}},async blob=>{
    assert.equal(blob.type,'image/webp')
    return {width:1,height:1}
  },class {})
  await module.exports.actorsReady()
  return module.exports
}
for(const profile of ['economico','alta']){
 test('Modelos y animación de marcha, carrera, reposo y caída en '+profile, async()=>{
  const {makePerson,makeCar}=await load(profile)
  for(let i=0;i<12;i++){
   const a=makePerson(i),b=makePerson(i)
   const {joints,pose}=a.userData,mesh=a.children[0]
   assert.equal(mesh.geometry,b.children[0].geometry)
   assert.notEqual(joints.Pelvis,b.userData.joints.Pelvis)
   assert.equal(mesh.geometry.index.count<12000,profile==='economico')
   const foot=joints.R_Foot.position.clone()
   let min=Infinity,max=-Infinity
   for(let j=0;j<=60;j++){
    const speed=j<30?1.35:j<45?4:0
    a.position.z+=speed/20
    pose(0,Number(speed>3),Math.max(0,(j-50)/10),{time:j/20,dt:.05,speed})
    a.updateMatrixWorld(true)
    if(j<30){
     const reach=joints.R_Foot.getWorldPosition(foot).z-a.position.z
     min=Math.min(min,reach);max=Math.max(max,reach)
    }
    for(const bone of mesh.skeleton.bones)assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
   }
   assert.ok(max-min>.39)
   assert.notEqual(joints.Head.rotation.y,b.userData.joints.Head.rotation.y)
   const car=makeCar(i)
   for(const distance of [50,4,36]){
    car.userData.pose(.81,0,0,{distance,steer:.22,accel:-1.3,brake:.7,time:1,roll:.02,speed:2.4})
    car.updateMatrixWorld(true)
    car.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
   }
  }
 })
}
