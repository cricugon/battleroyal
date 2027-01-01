import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Raycaster,Scene,Vector3} from 'three'
import {createHomes,houseModel} from '../boleaHomes.js'
import {homeRoofY,roofs,storey,threshold} from '../boleaHomeRoof.js'
import {homeSeat} from '../homeSeating.js'
import {boleaPlots} from '../shared/boleaPlots.js'
import {homePlans,homeCell,worldPoint,TILE,homeKinds} from '../shared/homes.js'
import {roomSizes} from '../shared/taxidermy.js'
import {furniture} from '../shared/furniture.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b)
const box=node=>new Box3().setFromObject(node,true)
const items=homeKinds.map((kind,i)=>({kind,cell:[0,1,2,7,8][i],floor:0,rot:i%4}))

test('La Bolea · las diez casas dejan libres la puerta, el pasillo y la entrada del garaje',()=>{
 const names=new Set()
 for(const {level,depth,width,garage,floors} of homePlans){
  const house=houseModel(level,[],level-1),bounds=box(house)
  names.add(house.name)
  assert.ok(bounds.min.z< -depth&&bounds.min.x< -width/2&&bounds.max.x>width/2)
  assert.ok(bounds.max.y>storey*(floors.at(-1)+1))
  assert.ok(house.children.filter(n=>n.isMesh).length<=5)
  house.traverse(n=>{
   if(!n.isMesh)return
   for(const a of Object.values(n.geometry.attributes)){
    assert.equal(a.count,n.geometry.attributes.position.count)
    assert.ok(a.array.every(Number.isFinite))
   }
  })
  const ray=x=>new Raycaster(new Vector3(x,1.56,2),new Vector3(0,0,-1))
  assert.ok(Math.abs(ray(0).intersectObject(house)[0].point.z+depth)<.06)
  for(const x of [TILE,2*TILE])assert.equal(ray(x).intersectObject(house)[0].point.z< -4.5,garage)
  house.userData.dispose()
 }
 assert.equal(names.size,10)
})

test('La Bolea · el mapa de lluvia coincide con los faldones, las buhardillas y el vuelo del porche',()=>{
 for(const roof of roofs){
  const house=houseModel(roof.level)
  const sample=(x,z)=>{
   const casts=new Raycaster(new Vector3(x,25,z),new Vector3(0,-1,0)).intersectObject(house.getObjectByName('wood'))
   assert.ok(casts.length>0)
   near(casts[0].point.y,homeRoofY(roof,x,z))
  }
  for(const x of [-1,1])sample(x,-3)
  for(const d of roof.dormers)sample(d.x-d.side*.2,d.z+.2)
  if(roof.level>=3&&!roof.balcony)sample(.5,1.111)
  if(roof.level===10)sample(.363,1.443)
  assert.equal(homeRoofY(roof,0,2),null)
  assert.equal(homeRoofY(roof,roof.span+.01,-2),null)
  house.userData.dispose()
 }
})

test('La Bolea · la vista en corte respeta la casilla, la planta y la orientación de cada mueble',()=>{
 for(const kind of ['bed','sofa']){
  const seat=homeSeat(kind),bounds=box(seat),size=roomSizes[kind]
  near(bounds.min.y,0)
  assert.ok(Math.abs(bounds.max.y-size.height)<.02)
  assert.ok(bounds.max.x<=size.width/2&&bounds.min.x>=-size.width/2)
  assert.ok(bounds.max.z<=size.depth/2&&bounds.min.z>=-size.depth/2)
  assert.equal(homeSeat(kind).children[0].geometry,seat.children[0].geometry)
 }
 for(const floor of [-1,0,1,2]){
  const room=items.map((item,i)=>({...item,floor,rot:(i+floor+1)%4}))
  const node=houseModel(10,[...room,{kind:'table',cell:15,floor:floor?0:1}],0,floor)
  const placed=node.getObjectByName('Muebles')
  assert.equal(placed.children.length,room.length)
  for(const {cell,kind,rot} of room){
   const m=placed.getObjectByName(furniture[kind].name),at=homeCell(cell),bounds=box(m)
   near(m.position.x,at.x)
   near(m.position.z,at.z)
   near(m.getWorldDirection(new Vector3()).x,Math.sin(rot*Math.PI/2))
   near(m.getWorldDirection(new Vector3()).z,Math.cos(rot*Math.PI/2))
   for(const k of ['x','z']){
    assert.ok(bounds.max[k]<at[k]+TILE/2)
    assert.ok(bounds.min[k]>at[k]-TILE/2)
   }
  }
  node.userData.dispose()
 }
})

test('La Bolea · las veinte parcelas siguen la pendiente y cambian de planta y mobiliario sin dejar modelos viejos',()=>{
 const scene=new Scene(),ground=(x,z)=>.054*x-.033*z
 const view=createHomes(scene,ground)
 const homes=Object.fromEntries(boleaPlots.map(p=>[p.id,{level:10,items}]))
 view.sync(homes)
 for(let i=0;i<20;i++)view.update({x:-85,z:-668})
 assert.equal(scene.children.length,20)
 for(const plot of boleaPlots){
  const entry=worldPoint(plot,0,0),inside=worldPoint(plot,0,-1)
  const house=scene.children.find(n=>n.position.x===entry.x&&n.position.z===entry.z)
  view.update(worldPoint(plot,0,1.5))
  assert.equal(house.getObjectByName('closed').visible,true)
  view.update({...worldPoint(plot,0,1.5),homePlot:plot.id})
  assert.equal(house.getObjectByName('closed').visible,false)
  near(house.rotation.y,entry.yaw)
  near(house.position.y,ground(entry.x,entry.z)+threshold)
  const {x,z}=homeCell(items[0].cell),pos=worldPoint(plot,x,z)
  const loc=house.getObjectByName('Muebles').children[0].getWorldPosition(new Vector3())
  near(loc.x,pos.x);near(loc.z,pos.z);near(loc.y,ground(pos.x,pos.z)+threshold)
  view.update({...inside,homeFloor:-1})
  assert.equal(house.visible,false)
  assert.equal(scene.children.filter(n=>n.visible).length,20)
  assert.equal(scene.children.at(-1).getObjectByName('Muebles').children.length,0)
  view.update(inside)
  assert.equal(scene.children.at(-1).getObjectByName('Muebles').children.length,items.length)
  view.update(worldPoint(plot,0,2))
  assert.equal(house.visible,true)
  assert.equal(scene.children.length,20)
 }
 view.sync({...homes,B01:{level:10,items:[]}})
 view.update(worldPoint(boleaPlots[0],0,2))
 assert.equal(scene.children.at(-1).getObjectByName('Muebles').children.length,0)
 view.sync({})
 assert.equal(scene.children.length,0)
})
