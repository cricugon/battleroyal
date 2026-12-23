import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {AMBUSH_SHOTS,createMini,DROP,LOAD,MINI} from '../shared/forage.js'
import {ambushSite,sites} from '../shared/forageAmbushSites.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {createCars,drive} from './shared/driving.js'
  export {installObstacles,rayLimit,floorY} from './shared/physics.js'
  export {ground,roads,blocked} from './world.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {createCars,drive,installObstacles,rayLimit,floorY,ground,roads,blocked}=bundle.exports
installObstacles()

function visible([x,y,z],[u,v,w]){
 const d=Math.hypot(u-x,v-y,w-z)
 return rayLimit(x,y,z,(u-x)/d,(v-y)/d,(w-z)/d,d)===d
}

for(const [name,start,end] of [
 ['calvario',roads[4].pts[2],roads[4].pts[1]],
 ['bolea',roads[37].pts.at(-1),roads[37].pts.at(-2)]
])test('Javier se ve desde la mini cargada y tiene dónde esconderse en '+name,()=>{
 const site=sites[name]
 assert.ok(Math.abs(site.y-floorY(site))<.005)
 assert.ok(!blocked(site.x,site.z,.328),'Cabe una persona')
 assert.ok(blocked(site.x,site.z,.81),'No cabe la mini')
 const [x,z]=start,[u,v]=end,yaw=Math.atan2(u-x,v-z)
 const car={...createMini('mini1'),x,z,y:ground(x,z),yaw,fill:1,speed:24/3.6}
 const cars=[...createCars(),car]
 const advance=ms=>drive(car,{forward:1},ms/1000,cars)
 assert.equal(ambushSite(car),undefined)
 for(let i=0;i<100&&!ambushSite(car);i++)advance(50)
 assert.equal(ambushSite(car),name)
 const distance=Math.hypot(car.x-site.x,car.z-site.z)
 assert.ok(distance>19&&distance<21)
 const muzzle=[site.x,site.y+1.36,site.z]
 const hidden=[site.x+site.hideX,site.y+.59,site.z]
 let ms=0
 for(const shot of AMBUSH_SHOTS){
  while(ms<shot){
   const step=Math.min(50,shot-ms)
   advance(step)
   ms+=step
  }
  const driver=[car.x,car.y+1.62,car.z]
  const camera=[car.x-4.6*Math.sin(yaw),car.y+7.3,car.z-4.6*Math.cos(yaw)]
  assert.ok(car.speed>6&&car.z<site.z)
  assert.ok(visible(muzzle,driver)&&visible(muzzle,camera))
  assert.ok(!visible(hidden,driver))
 }
})

test('El atajo por la era del Calvario también activa la emboscada y se respetan los alrededores',()=>{
 assert.equal(ambushSite(MINI),'calvario')
 for(const p of [LOAD,DROP,{x:58,z:-690},{x:138,z:-701},{x:26,z:-720}])assert.equal(ambushSite(p),undefined)
})
