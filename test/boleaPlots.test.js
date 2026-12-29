import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {boleaPlots,boleaStreets,boleaTurn,roadWidth,rate} from '../shared/boleaPlots.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {installObstacles} from './shared/physics.js'
  export {ground,blocked,street,lineDist,inside,roads} from './world.js'
  export {inBounds} from './shared/perimeter.js'
  export {createCars,drive} from './shared/driving.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {installObstacles,blocked,ground,street,inside,roads,lineDist,inBounds,createCars,drive}=bundle.exports
installObstacles()

const dist=([x,z],[a,b])=>Math.hypot(x-a,z-b)
const lerp=([x,z],[a,b],t)=>[x+t*(a-x),z+t*(b-z)]
test('Bolea · veinte solares dentro del pueblo con superficie, dimensiones y precio reales',()=>{
 assert.equal(boleaPlots.length,20)
 assert.equal(new Set(boleaPlots.map(p=>p.id)).size,20)
 for(const {id,area,width,depth,price,pts,center,sign} of boleaPlots){
  const [a,b,c]=pts
  assert.ok(Math.abs(dist(a,b)-width)<1e-6&&Math.abs(dist(b,c)-depth)<1e-6)
  const twice=pts.reduce((sum,[x,z],i)=>{
   const [u,v]=pts[(i+1)%4]
   return sum+x*v-z*u
  },0)
  assert.ok(Math.abs(Math.abs(twice)/2-area)<1e-6)
  assert.equal(price,area*rate)
  assert.ok(width>=15&&depth>=19&&price>=10000&&price<=20000)
  assert.ok(inside(...sign.at,pts)&&blocked(...sign.at,.25))
  assert.equal(street(...center),'La Bolea · Solar '+id)
  for(const p of pts){
   assert.ok(inBounds(...p,2,true)&&inBounds(...p,2,false),id)
   assert.ok(!blocked(...p,.28),id)
   assert.deepEqual(boleaPlots.filter(lot=>inside(...lerp(p,center,.01),lot.pts)).map(lot=>lot.id),[id])
  }
 }
})

function driveSegment(a,b){
 const length=dist(a,b),yaw=Math.atan2(b[0]-a[0],b[1]-a[1])
 const car={...createCars()[0],x:a[0],z:a[1],y:ground(...a),yaw}
 for(let i=0;i<length*8;i++){
  const remaining=length-dist(a,[car.x,car.z])
  if(remaining<.22)return
  car.speed=6
  assert.ok(!drive(car,{forward:1,right:0},.025,[car],[]))
  assert.ok(car.speed>0,'Obstáculo en '+[car.x,car.z])
 }
 assert.fail('El coche no llegó a '+b)
}

test('Bolea · calle transitable desde la Bolea al camino del oeste y al giro, con entrada propia en cada solar',()=>{
 const [street,spur]=boleaStreets
 assert.equal(roadWidth,6)
 assert.ok(lineDist(...spur[0],...roads[39].pts.slice(4,6))<.05)
 assert.deepEqual(street[0],roads[1].pts.at(-2))
 const paths=[street,spur]
 for(const {entry,center} of boleaPlots){
  const sidewalk=lerp(entry,center,-4/dist(entry,center))
  assert.ok(lineDist(...sidewalk,...street.slice(1))<.01)
  paths.push([sidewalk,center])
 }
 for(const path of paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i]
  for(let j=0;j<=dist(a,b)*2;j++){
   const point=lerp(a,b,j/(dist(a,b)*2))
   assert.ok(!blocked(...point,path.length===2?2.45:2.99),'Paso ocupado en '+point)
  }
  driveSegment(a,b)
  driveSegment(b,a)
 }
 assert.ok(!blocked(boleaTurn.x,boleaTurn.z,boleaTurn.r))
})
