import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {Scene} from 'three'
import {createPigBarn} from '../pigBarnView.js'
import {navaHeight,navaTrees,navaRoadZ,navaPlotAt,inNava,navaBlocked,navaRay} from '../shared/nava.js'
import {barnPoint,barnLocal,inPigBarn,barnDoor,pigBarn,demoPen,josuaStart,pigPens,penPoint} from '../shared/pigBarn.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {street} from './world.js'
  export {carInBounds} from './shared/driving.js'
  export {canMove,moveStep,PLAYER_RADIUS} from './shared/physics.js'
 `},platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {street,canMove,moveStep,PLAYER_RADIUS,carInBounds}=bundle.exports

test('Naves de Josua · la entrada señalizada admite peatones y deja los vehículos fuera',()=>{
 assert.equal(street(josuaStart.x,josuaStart.z),'La Nava · Granja de Josua')
 assert.ok(!inPigBarn(barnDoor.x,barnDoor.z-1))
 assert.ok(inPigBarn(josuaStart.x,josuaStart.z))
 for(const car of [{},{tractor:true},{vespino:'red'}]){
  assert.equal(carInBounds(car,barnDoor.x,barnDoor.z,false),false)
  const outside=barnPoint(0,-19)
  assert.ok(carInBounds(car,outside.x,outside.z,false))
 }
 for(let z=-46;z<=0;z+=.15){
  const p=barnPoint(0,z)
  assert.ok(canMove(p,p.x,p.z))
  assert.ok(!navaPlotAt(p.x,p.z))
 }
 for(const tree of navaTrees)assert.ok(!inPigBarn(tree.x,tree.z))
 for(const x of [-60.5,60.5])for(const z of [-15,15]){
  const p=barnPoint(x,z)
  assert.ok(inNava(p.x,p.z,2))
  assert.ok(navaRoadZ(p.x)+6<p.z)
  assert.ok(navaBlocked(p.x,p.z,PLAYER_RADIUS))
 }
})

test('Naves de Josua · se llega por el pasillo a las cuatro labores de cada corral y al de prácticas',()=>{
 assert.deepEqual(pigPens.map(t=>t.id),Array.from({length:20},(_,i)=>i+1))
 assert.equal(demoPen.id,0)
 const walk=(a,b,pigPen)=>{
  const player={...a,pigPen}
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.24)
  for(let i=1;i<=n;i++){
   const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n
   assert.ok(inPigBarn(x,z)&&canMove(player,x,z))
   assert.equal(navaHeight(x,z),pigBarn.y)
  }
 }
 for(const p of [demoPen,...pigPens]){
  const q=barnLocal(p.x,p.z),entry=barnPoint(q.x,0)
  walk(pigBarn,entry)
  walk(entry,p,p.id)
  assert.equal(p.tasks.length,4)
  for(const t of p.tasks){
   walk(p,t,p.id)
   assert.ok(Math.hypot(t.x-p.x,t.z-p.z)<5.2)
   const side=penPoint(t,0,1.7)
   assert.ok(navaBlocked(side.x,side.z,PLAYER_RADIUS))
  }
  const rail=penPoint(p,-3,6)
  assert.ok(navaBlocked(rail.x,rail.z,PLAYER_RADIUS))
 }
})

test('Naves de Josua · pasillo y prácticas abiertos, corrales privados cerrados salvo al dueño',()=>{
 for(const p of [demoPen,...pigPens]){
  for(const id of [undefined,0,p.id,p.id%20+1]){
   const entry={...penPoint(p,0,9),pigPen:id}
   const owns=p.id===0||p.id===id
   const door=penPoint(p,0,6)
   assert.ok(canMove(entry,entry.x,entry.z))
   assert.equal(canMove(entry,door.x,door.z),owns)
   assert.equal(canMove(entry,p.x,p.z),owns)
   moveStep(entry,p.x-entry.x,p.z-entry.z)
   const distance=Math.hypot(entry.x-p.x,entry.z-p.z)
   if(owns)assert.ok(distance<1e-6)
   else assert.ok(distance>=6+PLAYER_RADIUS)
  }
 }
})

test('Naves de Josua · el rayo atraviesa la puerta y choca con muros, separadores y cubierta',()=>{
 const ray=(p,y,x,z)=>{
  const b=barnPoint(x,z),d=Math.hypot(b.x-p.x,b.z-p.z)
  return navaRay(p.x,p.y+y,p.z,(b.x-p.x)/d,0,(b.z-p.z)/d,d)
 }
 assert.ok(Math.abs(ray(barnPoint(0,-21),1.6,0,0)-21)<1e-6)
 assert.ok(ray(barnPoint(3.41,-21),1.6,3.41,0)<6.1)
 assert.ok(ray(demoPen,.68,10,9)<5.5)
 assert.ok(ray(pigPens[0],1.61,-65,-9)<5.5)
 assert.ok(ray(pigPens[0],5.5,-65,-9)<5.6)
 for(const t of [demoPen,pigPens[0],pigPens[19]]){
  const d=navaRay(t.x,t.y+1,t.z,0,1,0,20)
  assert.ok(d>4&&d<6)
 }
})

test('Naves de Josua · las placas y el cuidado cambian sin duplicar la granja ni sus mallas',t=>{
 const texts=[],ctx={fillRect(){},strokeRect(){},save(){},restore(){},translate(){},fillText:text=>texts.push(text)}
 const old=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
 const scene=new Scene(),barn=createPigBarn(scene)
 barn.update({x:0,z:0},[],0)
 assert.equal(scene.children.length,0)
 const p={...josuaStart,pigPen:20,pigDemoMask:0}
 const rows=[{id:20,owner:'Patro',count:20,mask:0}]
 barn.update(p,rows,1000)
 const root=scene.children[0],total=root.children.length
 assert.ok(texts.includes('Patro')&&texts.some(s=>s.includes('TU CORRAL   20')))
 const fence=scene.getObjectByName('Cancelas de los corrales privados')
 assert.equal(fence.count,19)
 const closed=()=>Array.from({length:fence.count},(_,i)=>fence.instanceMatrix.array[i*16+12])
 assert.equal(closed().filter(x=>x===55).length,1)
 assert.equal(closed().includes(0),false)
 barn.update(josuaStart,rows,1020)
 assert.equal(fence.count,20)
 assert.equal(closed().filter(x=>x===55).length,2)
 const counts=()=>['Pienso','Estiércol','Barro','Agua'].map(k=>scene.getObjectByName(k).count)
 assert.deepEqual(counts(),[0,2,2,0])
 rows[0].mask=15
 barn.update(p,rows,1700)
 assert.deepEqual(counts(),[1,1,1,1])
 p.pigDemoMask=15
 barn.update(p,rows,2300)
 assert.deepEqual(counts(),[2,0,0,2])
 barn.update({x:0,z:0},[],2800)
 assert.ok(!root.visible)
 barn.update(p,rows,3500)
 assert.ok(root.visible)
 assert.equal(scene.children.length,1)
 assert.equal(root.children.length,total)
 scene.traverseVisible(obj=>{
  if(obj.isMesh)assert.ok(obj.geometry.getAttribute('position').array.every(Number.isFinite),obj.name)
 })
})
