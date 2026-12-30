import assert from 'node:assert/strict'
import test from 'node:test'
import {Raycaster,Vector3} from 'three'
import {aviaryBirds,aviaryShell} from '../aviaryModel.js'
import {AVIARY_CAPACITY,aviaryRoofY} from '../shared/aviary.js'
import {lessonBird,species} from '../shared/birdSpecies.js'
import {cabinLocations,cabinRay,inCabin} from '../shared/cabin.js'
import {canMoveVega,cellSize,plots} from '../shared/vega.js'
import {nearbyPieces} from '../online/woodPlan.js'

const plot=plots[0],cell=2*plot.cols+3
const bird=lessonBird(),piece={kind:'aviary',cell,birds:[bird]}
const farm={furniture:[piece],cells:{}}
const buildings=cabinLocations(plot,farm,cellSize),[b]=buildings
const cabins={[plot.id]:buildings}

test('Expositor · al acercarse se ve el plumaje y se alcanza el banco desde los dos lados',()=>{
 assert.deepEqual(b,{kind:'aviary',cell,rot:0,x:plot.x+3.5*cellSize,z:plot.z+2.5*cellSize,
  birds:[{species:bird.species,color:bird.color,size:bird.size}]})
 for(const side of [-1,1]){
  const p={x:b.x,z:b.z+side*2,cabins}
  assert.ok(canMoveVega(p,b.x,b.z+.85*side))
  assert.equal(canMoveVega(p,b.x,b.z+.47*side),false)
  assert.equal(inCabin(buildings,p.x,p.z),false)
  assert.equal(nearbyPieces(p,plot,farm)[0].kind,'aviary')
  // El dueño puede mover el expositor sin dejar a un visitante atrapado.
  assert.ok(canMoveVega({...b,cabins},b.x,b.z+side*.1))
 }
 assert.equal(cabinRay(cabins,b.x,1.52,b.z+4,0,0,-1,18),18)
})

test('Expositor · caben dos a los lados de la entrada sin tapar la puerta de la huerta',()=>{
 const furniture=[0,1].map(i=>({...piece,cell:(plot.rows/2+i)*plot.cols-1}))
 const buildings=cabinLocations(plot,{furniture},cellSize)
 const p={...plot.gate,cabins:{[plot.id]:buildings}}
 for(let i=0;i<48;i++){
  assert.ok(canMoveVega(p,p.x-.1,p.z))
  p.x-=.1
 }
})

test('Expositor · la superficie de lluvia y los rayos siguen ambas aguas del modelo al girar',()=>{
 const roof=aviaryShell(),down=new Vector3(0,-1,0)
 assert.equal(roof.geometry,aviaryShell().geometry)
 for(const rot of [0,1,2,3]){
  roof.rotation.y=rot*Math.PI/2
  roof.position.y=.02
  roof.updateMatrixWorld()
  const roofs={[plot.id]:[{...b,rot}]}
  for(const x of [-1.12,-.27,.14,1.14])for(const z of [-.61,0,.54]){
   const u=rot%2?z:x,v=rot%2?x:z,y=aviaryRoofY(u,v,rot)
   const [hit]=new Raycaster(new Vector3(u,5,v),down).intersectObject(roof)
   assert.ok(Math.abs(hit.point.y-y)<.065)
   const d=cabinRay(roofs,b.x+u,5,b.z+v,0,-1,0,10)
   assert.ok(Math.abs(5-d-y)<1e-6)
  }
  assert.equal(aviaryRoofY(rot%2?.9:0,rot%2?0:.9,rot),undefined)
 }
})

test('Expositor · tres aves animadas, incluso las más grandes, permanecen en sus jaulas',()=>{
 const point=new Vector3()
 assert.equal(AVIARY_CAPACITY,3)
 assert.equal(aviaryBirds({...b,birds:[]}).children.length,0)
 for(const [key,{colors}] of Object.entries(species)){
  const birds=colors.slice(0,3).map(color=>({species:key,color,size:'grande'}))
  const root=aviaryBirds({...b,birds})
  assert.equal(root.children.length,3)
  const [first,second]=root.children
  assert.notEqual(first.children[0].geometry,second.children[0].geometry)
  const start=first.rotation.y
  for(let time=0;time<4200;time+=430){
   root.userData.update(time)
   root.updateMatrixWorld(true)
   root.children.forEach((node,i)=>node.traverseVisible(mesh=>{
    const positions=mesh.geometry?.attributes.position
    if(!positions)return
    for(let k=0;k<positions.count;k++){
     point.fromBufferAttribute(positions,k).applyMatrix4(mesh.matrixWorld)
     assert.ok(Math.hypot(point.x-(i-1)*.658,point.z)<.30,key)
     assert.ok(point.y>1.28&&point.y<1.73,key)
    }
   }))
  }
  assert.notEqual(first.rotation.y,start)
 }
})
