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
import {HUNT_DEER} from '../shared/huntTutorial.js'
import {HUNT_BOAR} from '../shared/poaching.js'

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
const major=w=>living(w).filter(a=>a.species==='deer'||a.species==='boar')
const birds=w=>living(w).filter(a=>a.species==='vulture')
const lynxes=w=>living(w).filter(a=>a.species==='lynx')
const hour=3600000

test('La caza mayor necesita visitantes de la Vega y no supera dos vivos aun con cuerpos sin recoger',()=>{
 const w=createWildlife()
 w.tick(0,.025,[{x:0,z:-1000},{...vegaEntry,team:'red'},{...vegaEntry,dead:true}])
 assert.equal(w.animals.size,0)
 w.tick(0,.025,[vegaEntry])
 assert.equal(major(w).length,1)
 w.tick(44000,.025,[vegaEntry])
 assert.equal(major(w).length,1)
 w.tick(100000,.025,[vegaEntry])
 const [a,b]=major(w)
 assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>70)
 w.hit(a,'head',4,101000)
 assert.ok(a.dead)
 assert.equal(a.damage,0)
 assert.equal(w.hit(a,'belly',34,102000),false)
 w.tick(145000,.025,[vegaEntry])
 assert.equal(major(w).length,1)
 w.tick(202000,.025,[vegaEntry])
 assert.equal(major(w).length,2)
 assert.equal(w.animals.get(a.id),a)
 w.tick(a.deadAt+carcassMs-1,.025,[])
 assert.equal(w.animals.has(a.id),true)
 w.tick(a.deadAt+300000,.025,[])
 assert.equal(w.animals.has(a.id),false)
 w.hit(b,'head',34,402000)
 b.locked=true
 w.tick(710000,.025,[vegaEntry])
 assert.equal(w.animals.has(b.id),true)
 assert.equal(major(w).length,2)
})

test('La fauna respeta los límites del monte y del río y solo cruza por cancelas y pasos de fauna',()=>{
 const states=new Set(),places=new Set(),species=new Set(),sizes=new Set(),points=new Set()
 for(let n=0;n<6;n++){
  const {world}=sample(n),people=[plots[0].gate]
  for(let t=0;t<240000;t+=100){
   const from=new Map(living(world).map(a=>[a.id,{x:a.x,z:a.z}]))
   if(n>2&&t%30000===0)for(const p of from.values())world.noise(p.x-5,p.z,t)
   world.tick(t,.10,people)
   for(const a of living(world)){
    assert.ok(inVega(a.x,a.z))
    const previous=from.get(a.id)
    if(!canMoveVega(a,a.x,a.z)||previous&&!canMove(previous,a.x,a.z)){
     assert.ok(wildlifePassages.some(p=>p.road?
      a.z===p.z&&Math.abs(a.x-p.x)<2:p.x===a.x&&Math.abs(a.z-p.z)<=3))
    }
    if(a.leap)assert.equal(a.species,'deer')
    else if(a.state==='fly'){
     assert.ok(['pigeon','partridge'].includes(a.species))
     assert.ok(a.y>vegaHeight(a.x,a.z))
    }else assert.equal(a.y,vegaHeight(a.x,a.z))
    if(a.crouch)assert.ok(['boar','lynx'].includes(a.species))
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
 assert.deepEqual(states,new Set(['graze','idle','drink','walk','run','fly']))
 assert.deepEqual(places,new Set(['huerta','camino','monte']))
 assert.deepEqual(species,new Set(['deer','boar','lynx','partridge','pigeon','rabbit']))
 assert.ok(sizes.size>3&&points.size>2)
})

test('Al espantarlos pasan a la siguiente huerta o salen al camino, sin abrir la valla al jugador',()=>{
 for(const species of ['deer','boar'])for(const road of [false,true]){
  const {world,animal:a}=sample(road?2:4)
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
 for(const species of ['deer','boar'])for(const size of [.82,1.24,1.52])for(const yaw of [0,1.28,-2.16]){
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

test('Doce piezas menores tienen sus propios turnos y el lince es ocasional y único',()=>{
 const {world:w}=sample()
 const tick=now=>w.tick(now,.025,[vegaEntry])
 const of=species=>living(w).filter(a=>a.species===species)
 tick(18000)
 for(const species of ['rabbit','partridge','pigeon'])assert.equal(of(species).length,4)
 w.hit(of('rabbit')[0],'torso',1,18000)
 tick(37999)
 assert.equal(of('rabbit').length,3)
 tick(63000)
 assert.equal(of('rabbit').length,4)
 tick(119999)
 assert.equal(of('lynx').length,0)
 tick(240000)
 assert.equal(of('lynx').length,1)
 const [lynx]=of('lynx')
 assert.equal(major(w).length,2)
 const lesson=w.reserveDeer(HUNT_DEER,[vegaEntry])
 assert.equal(major(w).length,2)
 assert.equal(of('lynx')[0],lynx)
 w.hit(lesson,'head',5,240000)
 w.hit(lynx,'legs',25,240000)
 assert.ok(lynx.hp>0&&lynx.state==='run')
 w.hit(lynx,'head',25,260000)
 assert.ok(lynx.dead&&huntValue(lynx).whole<600)
 tick(360000)
 assert.equal(of('lynx').length,0)
 tick(480001)
 assert.equal(of('lynx').length,0)
 assert.ok(!lesson.visited&&!lesson.eaten&&w.animals.has(lesson.id))
 w.releaseDeer(lesson)
 assert.equal(major(w).length,2)
 tick(240000+hour)
 assert.equal(of('lynx').length,0)
 tick(lynx.deadAt+hour-1)
 assert.equal(of('lynx').length,0)
 tick(lynx.deadAt+hour)
 assert.equal(of('lynx').length,1)
 const later=of('lynx')[0]
 w.tick(lynx.deadAt+hour+160000,.025,[plots.at(-1).gate])
 assert.ok(!w.animals.has(later.id))
})

test('El primer lince espera de dos a cuatro minutos desde que hay visitantes',()=>{
 for(const [random,delay] of [[0,120000],[.5,180000],[.999999,240000]]){
  const w=createWildlife(()=>random),now=Date.parse('2026-04-14T09:00:00Z')
  w.tick(now-hour,.025,[])
  w.tick(now,.025,[vegaEntry])
  w.tick(now+delay-1,.025,[vegaEntry])
  assert.equal(lynxes(w).length,0)
  w.tick(now+delay,.025,[vegaEntry])
  assert.equal(lynxes(w).length,1)
 }
})

test('Seis avistamientos compartidos por día en Madrid aunque se marchen vivos. El del escondite no cuenta',()=>{
 // La medianoche del día 15 en Madrid, tanto en horario de invierno como de verano.
 for(const midnight of [Date.parse('2026-01-14T23:00:00Z'),Date.parse('2026-07-14T22:00:00Z')]){
  const w=createWildlife(()=>.5),first=midnight-8*hour
  const south={...vegaEntry,id:'Ana'},north={...plots.at(-1).gate,id:'Luis'}
  const tick=(now,...people)=>{w.tick(now,.025,people);return lynxes(w)}
  tick(first-180000,south)
  // Ni un tiro más reserva el jabalí hasta la escena privada. Sus animales
  // de observación no se incorporan a la fauna de la sala.
  const bait=w.reserveDeer(HUNT_BOAR,[south])
  w.hit(bait,'head',25,first-179000)
  assert.equal(tick(first-89000,south).length,0)
  assert.equal(birds(w).length,0)
  w.releaseDeer(bait)
  assert.equal(w.lynxQuota.count,0)
  const seen=new Set()
  for(let i=0;i<6;i++){
   const now=first+i*hour,visitor=i%2?north:south,other=i%2?south:north
   const cats=tick(now,visitor)
   assert.equal(cats.length,1)
   const [cat]=cats
   seen.add(cat.id)
   assert.deepEqual(tick(now+10000,visitor,other),[cat])
   assert.equal(tick(now+151000,other).length,0)
   assert.ok(!cat.dead&&!w.animals.has(cat.id))
   assert.equal(tick(now+hour-1,other).length,0)
  }
  assert.equal(seen.size,6)
  assert.equal(tick(first+6*hour,{...south,id:'Olga'}).length,0)
  assert.equal(tick(midnight-1,north,south).length,0)
  assert.equal(major(w).length,2)
  assert.equal(tick(midnight,north,south).length,1)
  assert.equal(w.lynxQuota.count,1)
 }
})

test('El sexto lince puede seguir a la vista más de una hora. Abatirlo antes de medianoche reinicia la espera',()=>{
 const w=createWildlife(()=>.5),midnight=Date.parse('2026-08-15T00:00:00+02:00')
 const first=midnight-7*hour,death=midnight-10000
 const tick=(now,player=vegaEntry)=>{w.tick(now,.025,[player]);return lynxes(w)}
 tick(first-180000)
 for(let i=0;i<5;i++){
  const now=first+i*hour
  const [cat]=tick(now)
  w.hit(cat,'head',25,now)
  assert.ok(cat.dead)
 }
 const [last]=tick(first+5*hour)
 assert.equal(w.lynxQuota.count,6)
 assert.deepEqual(tick(death,{x:last.x,z:last.z}),[last])
 w.hit(last,'head',25,death)
 assert.ok(last.dead)
 assert.equal(tick(midnight).length,0)
 assert.equal(tick(death+hour-1).length,0)
 assert.equal(tick(death+hour).length,1)
 assert.equal(w.lynxQuota.count,1)
})

test('La medianoche y el cambio de hora no acortan ni alargan la hora real desde la muerte del lince',()=>{
 for(const at of ['2026-07-14T23:30:00+02:00','2026-03-29T01:30:00+01:00','2026-10-25T02:30:00+02:00']){
  const w=createWildlife(()=>.5),born=Date.parse(at),death=born+30000
  const tick=now=>{w.tick(now,.025,[vegaEntry]);return lynxes(w)}
  tick(born-180000)
  const [cat]=tick(born)
  w.hit(cat,'head',25,death)
  assert.ok(cat.dead)
  assert.equal(tick(born+hour/2).length,0)
  assert.equal(tick(death+hour-1).length,0)
  assert.equal(tick(death+hour).length,1)
 }
})

test('Perdices, torcaces y conejos caen de un impacto y solo un tiro a la cabeza conserva todo el valor',()=>{
 for(const species of ['rabbit','partridge','pigeon'])for(const size of [.82,1,1.24]){
  for(const zone of ['head','torso']){
   const {world:w,animal:a}=sample()
   Object.assign(a,{species,size,points:0,x:3980,y:0,z:plots[2].gate.z,yaw:0})
   const rabbit=species==='rabbit'
   const front=zone==='head'
   const hit=shoot(w,a,front?(rabbit?.238:.232):rabbit?.155:.138,front?(rabbit?.175:.116):0,'stand')
   assert.equal(hit?.zone,zone)
   w.hit(a,zone,1,10)
   assert.ok(a.dead)
   assert.equal(a.damage,front?0:100)
   const {whole,hide,meat,trophy}=huntValue(a)
   assert.equal(hide+meat+trophy,0)
   assert.ok(front?whole>=20&&whole<=30:whole>=10&&whole<=15)
  }
 }
})

test('Al recorrer la Vega solo se recoloca la caza menor fuera de la vista, nunca los cuerpos',()=>{
 const {world:w}=sample()
 const small=()=>living(w).filter(a=>['rabbit','pigeon','partridge'].includes(a.species))
 w.tick(18000,.025,[vegaEntry])
 const [body]=small(),end=plots.at(-1).gate
 w.hit(body,'head',4,18000)
 w.tick(19000,.025,[end,vegaEntry])
 const first=small()
 w.tick(30000,.025,[end])
 assert.deepEqual(small(),first)
 w.tick(40000,.025,[end])
 assert.ok(small().length>=11)
 for(const a of small())assert.ok(!first.includes(a)&&Math.hypot(a.x-end.x,a.z-end.z)<245)
 assert.equal(w.animals.get(body.id),body)
})

test('Los rayos contra las aves en vuelo siguen la altura real de la cabeza y las alas',()=>{
 for(const species of ['vulture','partridge','pigeon']){
  const {world:w,animal:a}=sample()
  Object.assign(a,{species,size:1,x:3980,y:5,z:plots[2].gate.z,yaw:0,state:'fly'})
  const small=species!=='vulture'
  assert.equal(shoot(w,a,small?.168:.45,small?.174:.455,'stand')?.zone,'head')
  const origin={x:a.x+(small?.209:.74),z:a.z-.05,y:a.y+2}
  assert.equal(w.trace(origin,{x:0,y:-1,z:0},4)?.zone,'wings')
  assert.equal(shoot(w,a,-4.75,0,'stand'),null)
 }
})

test('Buitre y lince se tasan enteros según el impacto y la mira sigue sus cabezas',()=>{
 for(const [species,price,hy,hz] of [['vulture',400,.672,.313],['lynx',600,.588,.455]]){
  const {world:w,animal:a}=sample()
  Object.assign(a,{species,size:1,points:0,x:3980,y:0,z:plots[2].gate.z,yaw:0})
  assert.equal(shoot(w,a,hy,hz,'stand')?.zone,'head')
  assert.equal(shoot(w,a,species==='lynx'?.45:.35,0,'stand')?.zone,'torso')
  a.head=1
  assert.equal(shoot(w,a,species==='lynx'?.146:.212,species==='lynx'?.535:.523,'crouch')?.zone,'head')
  assert.deepEqual(huntValue(a),{whole:price,hide:0,meat:0,trophy:0})
  assert.ok(huntValue({...a,damage:28}).whole<price)
  assert.ok(huntValue({...a,damage:45}).whole<huntValue({...a,damage:28}).whole)
 }
})

test('A los 90 s aún se puede salvar la pieza. Después llegan dos o tres buitres y los restos caducan',()=>{
 const counts=new Set()
 for(let seed=1;seed<=8;seed++){
  const {world:w,animal:a}=sample(seed)
  const tick=now=>w.tick(now,.025,[vegaEntry])
  w.hit(a,'head',1,1000)
  tick(91000)
  assert.equal(birds(w).length,0)
  tick(91001)
  counts.add(birds(w).length)
  const [b]=birds(w),distance=()=>Math.hypot(a.x-b.x,a.z-b.z),start=distance()
  assert.ok(birds(w).every(v=>v.state==='fly'&&v.y>vegaHeight(v.x,v.z)+10))
  tick(94001)
  assert.ok(distance()<start&&!a.eaten)
  tick(100001)
  assert.ok(birds(w).every(v=>v.state==='feed'&&v.head>0))
  assert.ok(distance()<1.1&&a.eaten)
  assert.deepEqual(huntValue(a),{whole:0,hide:0,meat:0,trophy:0,eaten:true})
  tick(116001)
  assert.ok(birds(w).every(v=>v.state==='flee'))
  tick(122001)
  assert.equal(birds(w).length,0)
  assert.ok(w.animals.has(a.id))
  tick(130001)
  assert.ok(!w.animals.has(a.id))
 }
 assert.deepEqual(counts,new Set([2,3]))
})

test('Un disparo espanta a toda la bandada, incluso sin acertar. Ni la presa ni el buitre atraen otra',()=>{
 for(const hit of [false,true]){
  const {world:w,animal:a}=sample()
  w.hit(a,'head',1,0)
  w.tick(90001,.025,[vegaEntry])
  const [first,second]=birds(w)
  if(hit){
   assert.equal(w.hit(first,'wings',1,90500),true)
   assert.ok(first.dead&&first.fallHeight>0&&first.y===vegaHeight(first.x,first.z))
   assert.equal(huntValue(first).whole,232)
  }else w.noise(a.x,a.z,90500)
  assert.equal(second.state,'flee')
  assert.equal(w.hit(second,'head',50,90500),false)
  const y=second.y
  w.tick(91500,.025,[vegaEntry])
  assert.ok(second.y>y)
  w.tick(96500,.025,[vegaEntry])
  w.tick(182000,.025,[vegaEntry])
  assert.equal(birds(w).length,0)
  assert.ok(!a.eaten)
 }
})
