import assert from 'node:assert/strict'
import test from 'node:test'
import {Matrix4} from 'three'
import {canMoveVega,cellSize,frontage,plots,vegaEntry} from '../shared/vega.js'
import {cabinLocations,cabinPass,cabinRay} from '../shared/cabin.js'
import {COOP,coopCenter,coopTask,inCoop} from '../shared/coop.js'
import {DEMO,GOAL} from '../shared/henLesson.js'
import {stationAt} from '../shared/henVisit.js'
import {nearbyPieces,placementPlan,planImage,footprintImage} from '../online/woodPlan.js'
import {makeCoop} from '../coopModel.js'

const plot=plots[0],cell=2*plot.cols+3
const piece={kind:'coop',cell,count:20,mask:1,eggs:7}
const farm={cells:{},furniture:[piece]}
const buildings=cabinLocations(plot,farm,cellSize),[b]=buildings
const cabins={[plot.id]:buildings}

test('Gallinero · huella, entrada, estado público y paso libre ante la puerta de la huerta',()=>{
 assert.deepEqual(b,{...piece,x:plot.x+4*cellSize,z:plot.z+3.5*cellSize})
 assert.deepEqual(coopCenter(plot,piece),{kind:'coop',cell,x:b.x,z:b.z})
 const plan=placementPlan(plot,farm,piece.kind,piece)
 assert.equal(plan.w,2)
 assert.equal(plan.h,3)
 assert.equal(plan.error,null)
 assert.match(footprintImage(plan),/Entrada sur/)
 assert.match(planImage(plot,farm),/Gallinero.*Entrada sur/)
 assert.deepEqual(nearbyPieces(b,plot,farm),[])
 plan.choose(plot.cols-2,plot.rows/2-1)
 assert.match(plan.error,/puerta/)
 plan.choose(plot.cols-3,plot.rows/2-1)
 assert.equal(plan.error,null)
 assert.equal(plan.turn(),true)
 assert.match(plan.error,/puerta/)
 assert.equal(plan.w,3)
 assert.equal(plan.h,2)
 assert.match(footprintImage(plan),/Entrada este/)
 plan.move(-1,0)
 assert.equal(plan.error,null)
})

function walk(p,{x,z}){
 const start={x:p.x,z:p.z}
 const n=Math.ceil(Math.hypot(x-start.x,z-start.z)*10)
 for(let i=1;i<=n;i++){
  const tx=start.x+(x-start.x)*i/n,tz=start.z+(z-start.z)*i/n
  assert.ok(canMoveVega(p,tx,tz),'Paso hacia '+tx+' / '+tz)
  p.x=tx
  p.z=tz
 }
}

test('Gallinero · acceso a pie al pienso, agua y huevos sin atravesar vallas, paredes ni nidos',()=>{
 const door={x:b.x,z:b.z+3.75},p={...door,cabins}
 assert.equal(inCoop(b,p),false)
 for(let i=0;i<3;i++){
  const task=coopTask(b,i)
  walk(p,{x:b.x,z:task.z})
  walk(p,task)
  assert.ok(inCoop(b,p))
  assert.equal(stationAt(b,p),i)
  walk(p,{x:b.x,z:p.z})
 }
 for(const [x,z] of [[COOP.halfX,0],[1.35,COOP.front],[1.35,COOP.gate],
  [0,COOP.back],[0,-2.62],[1.86,1.55],[-1.86,1.55]]){
  assert.equal(canMoveVega(p,b.x+x,b.z+z),false)
 }
 walk(p,door)
 const trapped={x:b.x+COOP.halfX,z:b.z}
 assert.ok(cabinPass(trapped,buildings,trapped.x+.05,b.z,.36))
})

test('Gallinero · incluso al borde sur del huerto se puede rodear la valla y entrar',()=>{
 const piece={kind:'coop',cell:(plot.rows-3)*plot.cols+3}
 const [house]=cabinLocations(plot,{furniture:[piece]},cellSize)
 const p={x:house.x+3,z:house.z+3.26,cabins:{[plot.id]:[house]}}
 walk(p,{x:house.x,z:p.z})
 walk(p,coopTask(house,2))
})

test('Gallinero · la cancela y los tres puestos se desplazan con la caseta en cada giro',()=>{
 for(const [rot,[dx,dz]] of [[0,1],[1,0],[0,-1],[-1,0]].entries()){
  const [house]=cabinLocations(plot,{furniture:[{...piece,rot}]},cellSize)
  const cabins={[plot.id]:[house]}
  const at=(x,z)=>({x:house.x+dz*x+dx*z,z:house.z-dx*x+dz*z})
  assert.equal(house.x,plot.x+(rot%2?4.5:4)*cellSize)
  assert.equal(house.z,plot.z+(rot%2?3:3.5)*cellSize)
  const p={...at(0,3.8),cabins}
  assert.equal(cabinRay(cabins,p.x,1,p.z,-dx,0,-dz,15)>6,true)
  for(const [index,[x,z]] of [[-1.15,1.55],[1.15,1.55],[0,-2.05]].entries()){
   walk(p,at(0,z))
   walk(p,at(x,z))
   assert.equal(stationAt(house,p),index)
   walk(p,at(0,z))
  }
  const back=at(0,COOP.back)
  assert.equal(canMoveVega(p,back.x,back.z),false)
  walk(p,at(0,3.8))
 }
})

test('Gallinero · Axel puede enseñar en el claro de la entrada y se puede salir tras cancelar',()=>{
 const p={...vegaEntry}
 assert.equal(canMoveVega(p,frontage-1,GOAL.z),false)
 p.woodRun={kind:'hens',demo:DEMO}
 walk(p,{x:vegaEntry.x,z:GOAL.z})
 walk(p,GOAL)
 assert.equal(canMoveVega(p,DEMO.x+1.23,DEMO.z+COOP.gate),false)
 walk(p,coopTask(DEMO,2))
 assert.equal(canMoveVega(p,p.x,plots[0].z+plots[0].rows*cellSize+.1),false)
 delete p.woodRun
 walk(p,vegaEntry)
 assert.equal(canMoveVega(p,frontage-1,GOAL.z),false)
})

test('Gallinero · se ve a través de la malla y la puerta, pero no de la caseta o el tejado',()=>{
 const ray=(x,z,dx,dy,dz)=>cabinRay(cabins,b.x+x,1.5,b.z+z,dx,dy,dz,40)
 assert.equal(ray(0,0,1,0,0),40)
 assert.equal(ray(0,-1,0,0,1),40)
 assert.equal(ray(0,-1,1,0,0),COOP.halfX)
 assert.ok(ray(1.5,0,0,0,-1)<.5)
 assert.ok(ray(0,0,0,0,-1)>3.2)
 assert.ok(ray(0,-1,0,1,0)<2)
 assert.equal(ray(0,1,0,1,0),40)
})

test('Gallinero · el modelo anima aves, ponederos, pienso y agua con recursos compartidos',()=>{
 const demo=makeCoop(),placed=makeCoop({dynamicOnly:true})
 const part=name=>demo.getObjectByName('Gallinero · '+name)
 const bodies=part('Plumas'),matrix=new Matrix4()
 assert.equal(placed.getObjectByName('Gallinero · Plumas').geometry,bodies.geometry)
 assert.equal(placed.getObjectByName('Gallinero · Caseta y patio'),undefined)
 assert.equal(bodies.count,0)
 demo.userData.update(50,piece)
 assert.equal(bodies.count,20)
 assert.equal(part('Patas').count,40)
 assert.equal(part('Cabeza').count,20)
 assert.equal(part('Huevos').count,7)
 assert.ok(part('Grano').visible)
 assert.equal(part('Agua').visible,false)
 let patio=false,inside=false
 for(let t=0;t<33000;t+=250){
  demo.userData.update(t,{count:4,mask:3,eggs:0})
  assert.equal(bodies.count,4)
  assert.equal(part('Huevos').count,0)
  assert.ok(part('Agua').visible)
  for(let i=0;i<4;i++){
   bodies.getMatrixAt(i,matrix)
   const [x,,z]=matrix.elements.slice(12)
   for(let j=0;j<3;j++){
    const task=coopTask({x:0,z:0},j)
    assert.ok(Math.hypot(x-task.x,z-task.z)>.5)
   }
  }
  bodies.getMatrixAt(0,matrix)
  const [x,,z]=matrix.elements.slice(12)
  assert.ok(Math.abs(x)<COOP.door/2&&z>COOP.back&&z<COOP.gate)
  if(z>1)patio=true
  if(z< -1)inside=true
 }
 assert.ok(patio&&inside)
 // La colorá es la tercera. Al oír la explicación de Axel se mete
 // en el bebedero y vuelve a tierra antes de renovar el agua.
 for(const bath of [0,.82,2,4.9]){
  demo.userData.update(34000+bath*1000,{count:4,mask:1,bath})
  assert.ok(part('Agua').visible)
  bodies.getMatrixAt(2,matrix)
  const [x,y,z]=matrix.elements.slice(12)
  if(bath===.82)assert.ok(y>.45)
  else if(bath===2)assert.ok(x>1.7&&x<2&&z>1.1&&z<2&&y>.23)
  else assert.ok(x<1.3&&y<.14)
 }
 demo.userData.update(39000,{count:0,eggs:5})
 assert.equal(bodies.count,0)
 assert.equal(part('Huevos').count,5)
 demo.userData.dispose()
 placed.userData.dispose()
})
