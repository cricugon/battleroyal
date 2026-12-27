import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {Box3} from 'three'
import {makeWildlife} from '../vegaWildlife.js'
import {createWildlife,huntValue,carcassMs,pickupRange,wildlifePose} from '../shared/wildlife.js'
import {inVega,canMoveVega,vegaHeight,vegaNormal,plots,plotAt,vegaEntry,frontage,wildlifePassages} from '../shared/vega.js'
import {shotDirection,shotDamage} from '../shared/ballistics.js'
import {eyeHeight} from '../shared/stance.js'
import {ITEMS} from '../shared/catalog.js'

const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:
  "export {canMove,rayLimit} from './shared/physics.js'"},
 platform:'node',bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {canMove,rayLimit}=bundle.exports

function sample(seed=1){
 const world=createWildlife(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
 world.tick(0,.025,[vegaEntry])
 return {world,animal:world.animals.values().next().value}
}
const living=w=>Array.from(w.animals.values()).filter(a=>!a.dead)

test('La fauna necesita visitantes de la Vega y no supera dos vivos aun con cuerpos sin recoger',()=>{
 const w=createWildlife()
 w.tick(0,.025,[{x:0,z:-1000},{...vegaEntry,team:'red'},{...vegaEntry,dead:true}])
 assert.equal(w.animals.size,0)
 w.tick(0,.025,[vegaEntry])
 assert.equal(living(w).length,1)
 w.tick(44000,.025,[vegaEntry])
 assert.equal(living(w).length,1)
 w.tick(100000,.025,[vegaEntry])
 const [a,b]=living(w)
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>70)
 w.hit(a,'head',4,101000)
 assert.ok(a.dead)
 assert.equal(a.damage,0)
 assert.equal(w.hit(a,'belly',34,102000),false)
 w.tick(145000,.025,[vegaEntry])
 assert.equal(living(w).length,1)
 w.tick(202000,.025,[vegaEntry])
 assert.equal(living(w).length,2)
 assert.equal(w.animals.size,3)
 w.tick(a.deadAt+carcassMs-1,.025,[])
 assert.equal(w.animals.has(a.id),true)
 w.tick(a.deadAt+300000,.025,[])
 assert.equal(w.animals.has(a.id),false)
 w.hit(b,'head',34,402000)
 b.locked=true
 w.tick(710000,.025,[vegaEntry])
 assert.equal(w.animals.has(b.id),true)
 assert.equal(living(w).length,2)
})

test('La fauna respeta los límites del monte y del río y solo cruza por cancelas y pasos de fauna',()=>{
 const states=new Set(),places=new Set(),species=new Set(),sizes=new Set(),points=new Set()
 for(let n=0;n<6;n++){
  const {world}=sample(n),people=[plots[0].gate]
  for(let t=0;t<240000;t+=100){
   const from=living(world).map(a=>({x:a.x,z:a.z}))
   if(n>2&&t%30000===0)for(const p of from)world.noise(p.x-5,p.z,t)
   world.tick(t,.10,people)
   for(const [i,a] of living(world).entries()){
    assert.ok(inVega(a.x,a.z))
    if(!canMoveVega(a,a.x,a.z)||from[i]&&!canMove(from[i],a.x,a.z)){
     assert.ok(wildlifePassages.some(p=>p.road?
      a.z===p.z&&Math.abs(a.x-p.x)<2:p.x===a.x&&Math.abs(a.z-p.z)<=3))
    }
    if(a.leap)assert.equal(a.species,'deer')
    else assert.equal(a.y,vegaHeight(a.x,a.z))
    if(a.crouch)assert.equal(a.species,'boar')
    if(a.state==='drink'){
     const plot=plotAt(a.x,a.z)
     assert.ok(a.x-plot.x<.6)
     assert.ok(Math.sin(a.yaw)<-.95)
    }
    states.add(a.state)
    places.add(a.y>4?'monte':plotAt(a.x,a.z)?'huerta':'camino')
    sizes.add(a.size)
    points.add(a.points)
    species.add(a.species)
   }
  }
 }
 assert.deepEqual(states,new Set(['graze','idle','drink','walk','run']))
 assert.deepEqual(places,new Set(['huerta','camino','monte']))
 assert.deepEqual(species,new Set(['deer','boar']))
 assert.ok(sizes.size>3&&points.size>2)
})

test('Al espantarlos pasan a la siguiente huerta o salen al camino, sin abrir la valla al jugador',()=>{
 for(const species of ['deer','boar'])for(const road of [false,true]){
  const {world,animal:a}=sample(road?7:4)
  a.species=species
  const origin=plotAt(a.x,a.z)
  world.noise(a.x-(road?5:0),a.z+(road?0:5),0)
  let crossings=0,under=false,arrived=false
  for(let t=0;t<12000;t+=50){
   world.tick(t,.05,[vegaEntry])
   const crossing=(species==='deer'?a.leap:a.crouch)>.9
   if(crossing&&!under)crossings++
   under=crossing
   if(road?a.x>frontage:plotAt(a.x,a.z)===plots[1]){
    arrived=true
    break
   }
  }
  assert.ok(arrived)
  assert.equal(crossings,road?1:2)
  assert.equal(origin,plots[road?1:0])
  assert.equal(canMoveVega(a,a.x,a.z),false)
 }
 const gap=wildlifePassages.find(p=>p.opposite)
 const body={x:gap.x,z:gap.z-3}
 assert.equal(canMoveVega(body,body.x,body.z),false)
 assert.ok(pickupRange(body)>=3.36)
 assert.equal(pickupRange(vegaEntry),3)
})

test('Las patas del ciervo salvan la tabla y el lomo del jabalí pasa por debajo. El impacto sigue a la cabeza',()=>{
 const pass=wildlifePassages.find(p=>p.opposite)
 for(const species of ['deer','boar']){
  const {world,animal:a}=sample()
  const deer=species==='deer'
  Object.assign(a,{species,x:pass.x,z:pass.z,yaw:0,size:1.24,head:0,speed:deer?9:3.6})
  wildlifePose(a)
  const model=makeWildlife(a)
  model.position.y=a.y
  model.userData.pose(1,a)
  model.updateMatrixWorld(true)
  const bounds=new Box3().setFromObject(model.children[0],true)
  if(deer)assert.ok(bounds.min.y>1.18)
  else assert.ok(bounds.max.y<1.079)
  const hit=shoot(world,a,deer?1.47:.30,deer?.84:.77,'stand')
  assert.equal(hit?.zone,'head')
  if(deer)assert.equal(shoot(world,a,.10,.41,'stand'),null)
  world.hit(a,hit.zone,42,1000)
  assert.equal(a.y,0)
  assert.equal(a.x,pass.x)
  assert.equal(a.z,pass.z)
  assert.equal(a.leap+a.crouch,0)
 }
})

test('Reducir el paso permite acercarse, el motor, la carrera y los disparos espantan la caza',()=>{
 for(const mode of ['stand','run','drive','shoot']){
  const {animal:a,world:w}=sample()
  const p={x:a.x+13,z:a.z,vx:mode==='run'?6:0}
  if(mode==='shoot')w.noise(a.x-30,a.z,0)
  const cars=mode==='drive'?[{...p,x:a.x-38,speed:14}]:[]
  const {x,z}=a
  for(let t=0;t<1900;t+=50)w.tick(t,.05,[p],cars)
  if(mode==='stand'){
   assert.equal(a.state,'graze')
   assert.equal(a.head,1)
  }else{
   assert.equal(a.state,'run')
   assert.ok(Math.hypot(a.x-x,a.z-z)>4)
  }
 }
})

// Tiro desde un costado, pasando por el cálculo de mira y la superficie
// de la Vega igual que en Match.fire. Incluye la cabeza inclinada al beber.
function shoot(w,a,height,offset,stance,limit=ITEMS.pistol.range){
 const x=a.x+Math.sin(a.yaw)*offset*a.size,z=a.z+Math.cos(a.yaw)*offset*a.size
 const o={x:x+Math.cos(a.yaw)*12,z:z-Math.sin(a.yaw)*12}
 o.y=vegaHeight(o.x,o.z)+eyeHeight({stance})
 const pitch=Math.atan2(a.y+height*a.size-o.y,12)
 const d=shotDirection(a.yaw+Math.PI/2,pitch)
 const end=rayLimit(o.x,o.y,o.z,d.x,d.y,d.z,limit)
 return w.trace(o,d,end)
}

test('Los tiros a altura de jugador distinguen la frente, el pecho, el vientre y las patas',()=>{
 const {world,animal:a}=sample()
 Object.assign(a,{x:plots[2].x+34,z:plots[2].gate.z,y:0})
 for(const species of ['deer','boar'])for(const size of [.82,1.24])for(const yaw of [0,1.28,-2.16]){
  const deer=species==='deer'
  Object.assign(a,{species,size,yaw,head:0})
  const chest=deer?.92:.56
  for(const stance of ['stand','crouch','prone']){
   for(const [zone,h,l] of [
    ['torso',chest,.18],['belly',chest-.17,0],['legs',deer?.31:.14,deer?.409:.37],
    ['head',deer?1.47:.47,deer?.84:.77]
   ]){
    const hit=shoot(world,a,h,l,stance)
    assert.equal(hit?.zone,zone)
    assert.ok(hit.distance>11&&hit.distance<12.5)
   }
   a.head=1
   assert.equal(shoot(world,a,deer?.2:.21,deer?.975:.705,stance)?.zone,'head')
   a.head=0
   assert.equal(shoot(world,a,chest,0,stance,8),null)
   assert.equal(shoot(world,a,.10,0,stance),null)
  }
 }
})

test('Las zonas de impacto acompañan al ciervo cuando está inclinado en la ladera',()=>{
 const {world,animal:a}=sample()
 const x=4016,z=plots[0].gate.z,y=vegaHeight(x,z)
 Object.assign(a,{x,y,z,species:'deer',head:0,yaw:0,size:1})
 const n=vegaNormal(x,z)
 const tilt=.84*n.z/(1+n.y)
 const target={x:x+n.x*(1.47-tilt),y:y+1.47*n.y-.84*n.z,z:z+.84+n.z*(1.47-tilt)}
 const hit=world.trace({...target,y:target.y+4},{x:0,y:-1,z:0},6)
 assert.equal(hit?.zone,'head')
})

test('El disparo limpio abate de inmediato. Herir reduce la velocidad y deteriora la pieza',()=>{
 const amount=shotDamage(ITEMS.pistol,'torso',12)
 const {world:w,animal:a}=sample()
 const {world:clean,animal:b}=sample()
 w.noise(a.x-15,a.z,0)
 clean.noise(b.x-15,b.z,0)
 w.hit(a,'legs',amount,0)
 assert.ok(a.hp>0&&a.hp<100)
 for(let t=0;t<1600;t+=50){
  w.tick(t,.05,[vegaEntry])
  clean.tick(t,.05,[vegaEntry])
 }
 assert.ok(a.speed>0&&a.speed<b.speed)
 clean.hit(b,'head',amount,1600)
 assert.equal(b.dead,true)
 assert.equal(b.damage,0)
 w.hit(a,'belly',amount,1600)
 w.hit(a,'legs',amount,2000)
 assert.ok(a.dead&&a.damage>80)
 assert.equal(w.trace({x:a.x+3,y:a.y+.5,z:a.z},{x:-1,y:0,z:0},10),null)
})

test('La pieza intacta vale más entera y la dañada por lotes en todas las tallas',()=>{
 for(const species of ['deer','boar'])for(let n=82;n<=124;n++){
  const deer=species==='deer'
  for(let points=deer?0:1;points<=(deer?6:4);points++){
   const a={species,points,size:n/100}
   const good=huntValue(a)
   assert.ok(good.whole>good.hide+good.meat+good.trophy)
   assert.equal(good.trophy===0,points===0)
   for(const damage of [28,42,45,56,70,84,100]){
    const bad=huntValue({...a,damage})
    assert.ok(bad.whole<bad.hide+bad.meat+bad.trophy)
    assert.ok(bad.whole<good.whole)
    assert.ok(good.meat-bad.meat<=1&&good.trophy-bad.trophy<=1)
    if(damage===100)assert.equal(bad.hide,1)
   }
  }
 }
})
