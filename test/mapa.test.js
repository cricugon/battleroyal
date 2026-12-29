import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import map from '../tools/mapa.cjs'
import {ring,rampStart,rampEnd,shadePoint,tower} from '../shared/fair.js'
import {fairBoundary,fairLayout} from '../shared/fairWall.js'
import {inBounds} from '../shared/perimeter.js'
import {forecourtPoint} from '../shared/forecourt.js'
import {stopPoint,charger,cafe} from '../shared/shelter.js'
import {pt,co,si,garageFront,garagePoint,townWalls} from '../shared/tunnelPlan.js'
import {point as obra,width as frontage} from '../shared/obra.js'
import {patioFences} from '../shared/casaRoja.js'
import {columnasPorche,vallaPorche} from '../shared/porcheZapateros.js'
import {point as windowPoint,dx as wx,dz as wz,lip} from '../shared/rejaZapateros.js'
import {pond,point as pondPoint,walks as pondWalks,lowerTrees,rim,patio} from '../shared/charca.js'
import {tennis,workout,court,bar} from '../sportsGround.js'
import {roofTop} from '../shared/viveros.js'
import {gardenLayout} from '../shared/jardinIglesia.js'
import {cruz,point as calvario,hilada} from '../shared/calvario.js'
import {cubillicoMesh,yardPosts} from '../shared/cubillicoPatio.js'

test('Cubillico 21 · bajada continua y explanada a una cota inferior a las traseras',()=>{
 const y=map.ground(242,-872)
 assert.ok(map.ground(215.33,-836.19)>y+4&&map.ground(245,-843)>y+2)
 let previous=map.ground(218.9,-843.35)
 for(let i=1;i<=100;i++){
  const x=218.9+i*.116,z=-843.35-i*.232
  const h=map.ground(x,z)
  assert.ok(h<=previous+.001&&h>previous-.08)
  assert.ok(Math.abs(h-map.meshHeight(x,z))<.015)
  previous=h
 }
 for(const [x,z] of [[237,-866],[244,-864],[250,-877],[268,-854],[304,-819]]){
  assert.ok(Math.abs(map.ground(x,z)-y)<.04)
  assert.equal(map.street(x,z),'Explanada de Cubillico')
  assert.deepEqual(map.freePosition(x,z,true),[x,z])
 }
})

test('Cubillico 21 · la malla cierra incluso el extremo del camino y permite ver el olivar',()=>{
 for(const [x,z] of [...yardPosts,[259.38,-863.75],[275.32,-854.48]])assert.ok(map.blocked(x,z))
 for(let i=1;i<cubillicoMesh.length;i++){
  const [x,z]=cubillicoMesh[i-1],[u,v]=cubillicoMesh[i]
  for(let k=0;k<=10;k++)assert.ok(map.blocked(x+(u-x)*k/10,z+(v-z)*k/10,.05))
 }
 const ray=h=>map.rayLimit(242.5,map.ground(242.5,-892.5)+h,-890.5,0,0,-1,4)
 assert.ok(ray(.08)<2)
 assert.equal(ray(1.35),4)
 for(const [solo,team] of [[true,null],[false,null],[false,'azul']]){
  const p={x:215.03,z:-836.34,team}
  for(const [x,z] of [[229,-863.54],[240,-868],[264,-851],[304,-819]]){
   map.moveStep(p,x-p.x,z-p.z,null,solo)
   assert.ok(Math.hypot(p.x-x,p.z-z)<.01)
  }
  map.moveStep(p,6,0,null,solo)
  assert.ok(p.x>307&&p.x<308)
 }
})

test('Cubillico 21 · un coche baja entre los pilares, rodea los árboles y vuelve a la calle',()=>{
 const x=215.03,z=-836.34
 const route=[[229,-863.54],[240,-868],[250,-877],[266,-876],[273,-868.65],[279,-857.5],
  [282.55,-846.3],[277,-843],[265,-849.5],[253,-854.2],[240,-868.5],[234,-867.4],
  [229.75,-865.45],[226.32,-859.4],[x,z]]
 for(const duel of [false,true]){
  const car={...map.createCars()[0],x,z,y:map.ground(x,z),yaw:Math.atan2(229-x,-863.54-z)}
  let step=0
  for(let i=0;i<2200&&step<route.length;i++){
   const [a,b]=route[step]
   if(Math.hypot(a-car.x,b-car.z)<3){step++;continue}
   const angle=Math.atan2(a-car.x,b-car.z)-car.yaw
   const right=-3*Math.atan2(Math.sin(angle),Math.cos(angle))
   car.speed=4
   assert.ok(!map.drive(car,{forward:1,right},.025,[car],[],null,duel)&&car.speed>0)
  }
  assert.equal(step,route.length)
 }
})

test('Los ejes de las calles del área jugable quedan libres cada 25 cm',()=>{
 let samples=0
 for(const [i,{pts}] of map.roads.entries()){
  for(let j=1;j<pts.length;j++){
   const [x,z]=pts[j-1],[a,b]=pts[j],len=Math.hypot(a-x,b-z)
   for(let d=0;d<len;d+=.25){
    const u=x+(a-x)*d/len,v=z+(b-z)*d/len
    if(!inBounds(u,v,.328))continue
    samples++
    assert.ok(!map.blocked(u,v,.328),'Obstáculo en el eje '+i+' en '+u+', '+v)
   }
  }
 }
 assert.ok(samples>25000)
})

test('El callejón de la avenida está abierto y el solar de Mayor conserva su malla',()=>{
 const p={x:75.76,z:-1060.79}
 map.moveStep(p,53.57-p.x,-1050.97-p.z)
 assert.ok(Math.hypot(p.x-53.57,p.z+1050.97)<.01)
 const q={x:110,z:-776}
 map.moveStep(q,-8,0)
 assert.ok(q.x>106&&q.x<107.5)
 assert.ok(map.canMove({},-118,-884),'La parcela de Huertas queda abierta por la parte de tierra')
})

test('Iglesia 3 · las portadas cierran el solar de pared a pared y dejan libre el giro',()=>{
 const nx=.63,nz=.776
 for(let i=0;i<=24;i++){
  const x=50.57-2.564*i/24,z=-977.24+2.082*i/24
  for(const height of [.25,1.67,3.8]){
   const hit=map.rayLimit(x-2*nx,map.ground(x,z)+height,z-2*nz,nx,0,nz,4)
   assert.ok(hit>1.8&&hit<2)
  }
  for(const roam of [false,true]){
   const p={x:x-2*nx,z:z-2*nz}
   map.moveStep(p,4*nx,4*nz,null,roam)
   assert.ok((p.x-x)*nx+(p.z-z)*nz<-.4)
  }
 }
 const [x,z]=map.freePosition(55,-960,true)
 assert.ok(Math.hypot(x-55,z+960)>10)
 const p=map.viewpoint('iglesia3')
 for(const [a,b] of map.roads[42].pts.slice(1,3).concat([[53,-983]])){
  map.moveStep(p,a-p.x,b-p.z)
  assert.ok(Math.hypot(a-p.x,b-p.z)<.01)
 }
})

test('Mayor y Correos · las vistas quedan en la calle y el mapa no evita el salto al patio',()=>{
 for(const id of ['mayor25','mayor27','fuente','correos','mayor31','cubillico3']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
 for(const {pts:[a,b]} of patioFences){
  for(let i=0;i<=20;i++)assert.ok(map.blocked(a[0]+(b[0]-a[0])*i/20,a[1]+(b[1]-a[1])*i/20,.328))
 }
 for(let u=0;u<=frontage;u+=.1)assert.ok(map.blocked(...obra(u,.1),.328))
 for(const q of [[106,-834],obra(2,5.2),obra(13,10)]){
  const street=map.freePosition(...q,true)
  assert.ok(Math.hypot(street[0]-q[0],street[1]-q[1])>2)
 }
})

test('En Cubillico la malla baja y la piedra tienen distintas alturas de colisión',()=>{
 const towardLot=(x,z,h)=>map.rayLimit(x,map.ground(x,z)+h,z,0,0,-1,2)
 assert.ok(map.blocked(244,-818.05))
 assert.ok(towardLot(244,-817,.28)<1)
 assert.equal(towardLot(244,-817,1.3),2)
 assert.ok(towardLot(241.4,-818.58,1.3)<1)
})

test('Los peldaños de Huertas comunican la calle y la explanada entre las barandillas',()=>{
 const point=v=>{
  const [x,z]=forecourtPoint(5.59,v)
  assert.ok(map.canMove({},x,z))
  return map.floorY({x,z})
 }
 let y=point(-1.3)
 const base=y
 for(let i=1;i<=38;i++){
  const h=point(-1.3+i*.05)
  assert.ok(Math.abs(h-y)<.15)
  y=h
 }
 assert.ok(y-base>.43)
 for(const u of [4,7])assert.ok(map.blocked(...forecourtPoint(u,0)))
})

test('La marquesina se puede usar desde el frente y cierra por detrás',()=>{
 assert.ok(map.canMove({},...stopPoint(0,.63)))
 assert.ok(map.blocked(...stopPoint(1.96,0)))
 assert.ok(map.blocked(...stopPoint(0,-.77)))
 const [x,z]=stopPoint(0,.45)
 const h=map.rayLimit(x,map.ground(x,z)+1, z,0,1,0,4)
 assert.ok(h>1.2&&h<1.7)
})

test('El recorrido abre puntos válidos, con el mismo rumbo en el mapa y la cámara',()=>{
 const valid=(x,z)=>map.passable({tunnel:map.approach(x,z)},x,z)
 assert.equal(new Set(map.locations.map(q=>q[0])).size,map.locations.length)
 for(const [id,x,z] of map.locations){
  const pos=map.freePosition(x,z,false,valid)
  assert.ok(valid(...pos)&&!map.blocked(...pos,.56),id)
  assert.ok(Math.hypot(pos[0]-x,pos[1]-z)<3,id)
  for(const side of ['izq','der','frente']){
   const {lat,lng,yaw,heading}=map.viewpoint(id,side)
   if(z< -2250){
    assert.ok(lat>38.7702&&lat<38.7725&&Math.abs(z-(38.75-lat)*111001)<.01)
    assert.ok(Math.abs(x-(lng+2.45)*86930)<.01)
   }else assert.ok(lat>38.75&&lat<38.77&&lng> -2.46&&lng< -2.44)
   assert.ok(heading>=0&&heading<360&&Math.abs(yaw*180/Math.PI+heading)<1e-6)
  }
 }
 assert.equal(map.viewpoint('desconocido'),null)
})

// Walk the measured routes in both directions. Check the actual position
// after every step so sliding around a misplaced collider cannot mask it.
function walk(route){
 for(const path of [route,[...route].reverse()]){
  const p={x:path[0][0],z:path[0][1]}
  assert.ok(map.canMove(p,p.x,p.z))
  for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[X,Z]=path[i]
   const n=Math.ceil(Math.hypot(X-x,Z-z)/.1)
   for(let j=1;j<=n;j++){
    const a=x+(X-x)*j/n,b=z+(Z-z)*j/n,y=map.floorY(p)
    map.moveStep(p,a-p.x,b-p.z)
    assert.ok(Math.hypot(a-p.x,b-p.z)<.001,'Paso obstruido en '+a+', '+b)
    assert.ok(Math.abs(map.floorY(p)-y)<.12,'Desnivel brusco en '+a+', '+b)
   }
  }
 }
}

test('Desde Bar Nuevo se rodea el banco y se baja por los vados hasta la avenida',()=>{
 for(const id of ['bar-explanada','bar-nuevo','bar-anexos','bar-esquina','bar-anexo','bar-bajada','bar-avenida']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
 const at=map.barPoint
 walk([[-2.81,-1059],at(4.32,9.23),at(4.28,7.36),at(70,7.06),at(80.86,6.83),
  at(83.13,11.87),at(83.3,12.64),at(82.4,14)])
 const rise=(u,v)=>{
  const [x,z]=at(u,v)
  return map.floorY({x,z})-map.ground(x,z)
 }
 assert.ok(rise(10,7.28)>.37)
 for(const u of map.garages){
  walk([at(u,4.35),at(u,8.28)])
  assert.ok(rise(u,6)<.055&&rise(u,8.28)>.078)
 }
 assert.ok(map.blocked(42.06,-1123.545))
})

test('La barandilla de la N-322 corta el paso y deja huecos entre los tubos',()=>{
 const [x,z]=map.barPoint(7.36,5.14),[X,Z]=map.barPoint(7.36,6.03)
 const [a,b]=map.barPoint(7.36,6.14)
 const y=map.floorY({x:X,z:Z})
 assert.ok(map.blocked(X,Z))
 const reach=h=>map.rayLimit(x,y+h,z,a-x,0,b-z,1.8)
 for(const h of [-.16,.38,.91])assert.ok(reach(h)<1)
 for(const h of [.21,.59,1.14])assert.equal(reach(h),1.8)
})

test('El cargador y las sillas quedan fuera de la zona de paso de la explanada',()=>{
 for(const p of [cafe,charger,[-22.575,-4.36]])assert.ok(map.blocked(...stopPoint(...p)))
 walk([stopPoint(-24,.12),stopPoint(-9.43,.12),stopPoint(-7.3,.12)])
 walk([[-11,-1059],[2,-1054],[9.13,-1050.39],[12.14,-1048.24]])
 const [x,z]=stopPoint(-22.575,-6)
 const hit=map.rayLimit(x,25,z,0,1,0,5)
 assert.ok(hit>2.3&&hit<2.8)
})

test('El destino 19 mira a la cruz y se accede a las doce vistas desde la calle',()=>{
 const [x,z,name,yaw]=map.places[18],v=map.viewpoint('calvario')
 assert.equal(name,'Cruz del Calvario')
 assert.deepEqual([x,z,yaw],[v.x,v.z,v.yaw])
 assert.ok(Math.abs(yaw-Math.atan2(x-cruz.x,z-cruz.z))<.02)
 for(const id of ['subida-calvario','calvario','mayor50','mayor40','fragua24','fragua33',
  'solar-fragua','fragua29','fragua34','fragua-cubillico','fragua21','fragua20']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z],id)
  assert.ok(inBounds(x,z)&&map.canMove({},x,z),id)
 }
 for(const [x,z] of [[129,-694],[163,-760]])assert.deepEqual(map.freePosition(x,z,true),[x,z])
})

test('Mayor alta · el giro a la Fragua llega a Cubillico y deja abierto el frente del solar',()=>{
 const mayor=map.roads[4].pts,fragua=map.roads[8].pts,cubillico=map.roads[6].pts
 walk([...mayor.slice(0,5),...fragua.slice(8,16).reverse(),...cubillico.slice(3,5)])
 walk([[154,-764],[158,-761],[163,-760],[168,-757.03]])
 for(const [x,z] of [[157.62,-753],[173.125,-757.03],[171.66,-764.66]]){
  assert.ok(map.blocked(x,z),'Falta la tapia del solar en '+x+', '+z)
 }
 const hit=map.rayLimit(168,49,-757.03,1,0,0,9)
 assert.ok(hit>5&&hit<5.3)
})

test('Mayor alta · el rellano rodea la nave y el muro retiene el desnivel de la Fragua',()=>{
 walk([[127.6,-704],[127.6,-710],[126.35,-720],[125.46,-728.32],[125.8,-731],[137,-735.7]])
 const top=map.floorY({x:126,z:-731})
 assert.ok(top-map.floorY({x:126,z:-734})>1.4)
 assert.ok(map.blocked(126,-733.5))
 const wall=map.rayLimit(126,top-.69,-734,0,0,1,3)
 assert.ok(wall>.45&&wall<.56)
 assert.equal(map.rayLimit(126,top+.45,-734,0,0,1,3),3)
 assert.ok(map.blocked(149.42,-708.01),'Portón verde de la finca')
 const door=map.rayLimit(138,51,-700,0,0,-1,12)
 assert.ok(door>7.9&&door<8.1)
})

test('Cruz del Calvario · se puede rodear el pedestal tanto en la era como sobre el plinto',()=>{
 assert.ok(map.blocked(cruz.x,cruz.z))
 for(const r of [1.32,2.52]){
  walk([calvario(-r,-r),calvario(r,-r),calvario(r,r),calvario(-r,r),calvario(-r,-r)])
 }
 const [x,z]=calvario(1,0),top=map.floorY({x,z})
 assert.ok(Math.abs(top-map.ground(cruz.x,cruz.z)-cruz.rise)<.01)
 // La transición del suelo al plinto mide menos de medio metro.
 let last=top
 for(let i=0;i<=75;i++){
  const offset=1+i*.02,[u,v]=calvario(offset,0),y=map.floorY({x:u,z:v})
  assert.ok(map.canMove({},u,v))
  assert.ok(Math.abs(y-last)<.08)
  if(offset<=cruz.half)assert.equal(y,top)
  if(i===75)assert.equal(y,map.ground(u,v))
  last=y
 }
})

test('Cruz del Calvario · el brazo de ladrillo detiene el disparo y el hueco inferior lo deja pasar',()=>{
 const [x,z]=calvario(.45,-4),[u,v]=calvario(1,0)
 const top=map.floorY({x:u,z:v})
 const shot=n=>map.rayLimit(x,top+n*hilada,z,-cruz.dz,0,cruz.dx,8)
 const arm=shot(33)
 assert.ok(arm>3.89&&arm<3.92)
 assert.equal(shot(28),8)
})

const church=gardenLayout(JSON.parse(readFileSync(new URL('../data.json',import.meta.url),'utf8')).houses[12].pts)
test('Jardines de la iglesia · las tres aceras y el paseo central conectan con la explanada',()=>{
 const gardenWalk=route=>walk(route.map(p=>church.point(...p)))
 gardenWalk([[-3.23,-6.8],[-3.23,-30.68],[-2.92,-31.29],[-2.23,-31.65],
  [23.43,-37.71],[24.03,-37.36],[24.14,-36.95],[24.75,-15.74]])
 gardenWalk([[11.34,-37],[11.52,-24.3],[8,-21.6],[7.94,-17],[11,-16],
  [15.1,-19.9],[15.34,-21.74],[11.52,-24.3]])
 gardenWalk([[-3.29,-18.04],[24.93,-18.04]])
 gardenWalk([[-3.24,-15.58],[24.73,-15.58]])
 const path=church.point(11.45,-32.14)
 assert.deepEqual(map.freePosition(...path,true),path)
 for(const id of ['jardines-iglesia','sacristia','parterres','paseo-iglesia','lorca-iglesia']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z],id)
 }
})

test('Jardines de la iglesia · la acera llega hasta las seis gradas de la sacristía',()=>{
 const p={x:0,z:0}
 let last,steps=0
 for(let i=0;i<58;i++){
  const [x,z]=church.point(-3.3+i*.05,-11.66)
  if(i===0)Object.assign(p,{x,z})
  else map.moveStep(p,x-p.x,z-p.z)
  assert.ok(Math.hypot(p.x-x,p.z-z)<.001)
  const y=map.floorY(p)
  if(i===0)assert.ok(y-map.ground(x,z)>.06)
  if(i&&y-last>.06)steps++
  if(i)assert.ok(y-last<.18&&y>=last-.001)
  last=y
 }
 assert.equal(steps,6)
})

test('Jardines de la iglesia · el mobiliario y los troncos coinciden con la geometría del servidor',()=>{
 const {gardenPosts,lampPosts,trees,dx,dz}=church
 for(const [x,z] of [...gardenPosts,...lampPosts])assert.ok(map.blocked(x,z,.035))
 assert.ok(!map.blocked(94.3,-1050.5,.1),'Queda el tronco antiguo en el césped')
 const [x,z]=trees[2]
 const hit=map.rayLimit(x+dx*2,map.ground(x,z)+1.4,z+dz*2,-dx,0,-dz,3)
 assert.ok(hit>1.8&&hit<1.9)
})

test('Correos se recorre a pie en ambos sentidos y la barandilla separa el rellano',()=>{
 walk([...map.roads[12].pts,...map.roads[66].pts.slice(1)])
 walk([[103.9,-885.8],[99,-882.8],[99,-878],[99,-873]])
 walk([[103.6,-882.3],[103.82,-879],[103.32,-875],[102.93,-870]])
 for(const [x,z] of [[101.23,-875],[104.17,-861.5],[115.22,-970.2],[118.02,-942.29]]){
  assert.ok(map.blocked(x,z,.1),'Cierre ausente en '+x+', '+z)
 }
 for(const id of ['cortes','correos23','correos18','correos-rellano','alero-correos','correos11','correos7','correos14','correos12','correos10','correos4','parque','correos1','cuartel']){
  const {x,z}=map.viewpoint(id,'frente')
  assert.ok(map.canMove({},x,z),id)
 }
})

test('Correos · la pisada y la cobertura coinciden en ambas vertientes de las tres casas',()=>{
 const deck=38.18
 for(const [x,z] of [[106,-903],[101,-906],[107,-907],[102,-911],[108,-913],[105,-915]]){
  const p={deck,x,z}
  assert.ok(map.canMove(p,x,z)&&!map.canMove({},x,z))
  const hit=map.rayLimit(x,map.floorY(p)+1,z,0,-1,0,2)
  assert.ok(Math.abs(hit-1)<.001)
 }
 assert.ok(!map.canMove({deck},105.54,-910.81),'La chimenea ocupa espacio')
})

test('El estanco deja paso por la esquina de Caracol, la acera y la calzada de Mayor',()=>{
 walk(map.roads[4].pts.slice(5))
 walk(map.roads[38].pts.slice(-2))
 walk([[108.88,-808.57],[108.72,-808.06],[111.95,-796.24]])
 assert.ok(map.floorY({x:108.88,z:-808.57})-map.ground(108.88,-808.57)>.065)
 for(const [x,z] of [[109.13,-804.38],[111.47,-795.8]])assert.ok(map.blocked(x,z))
 // Sin colisiones fantasma en los antiguos postes, el alcorque ni la calzada.
 for(const [x,z] of [[107.283,-805.648],[110.955,-792.382],[109.323,-803.531],[110.3,-798.8]]){
  assert.ok(map.canMove({},x,z))
 }
 for(const id of ['caracol','estanco','estanco-bajada']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
})

test('Huertas conecta Mayor, Iglesia, la travesía y García Lorca con sus aceras y accesos',()=>{
 walk([...map.roads[25].pts,...map.roads[44].pts.slice(1)])
 walk(map.roads[13].pts)
 walk([[24.44,-987.99],[21,-990.4],[18.8,-995.35]])
 for(const [x,z] of [[19.15,-972.24],[38.73,-1024.55],[40.6,-1022.56],[34.83,-998.36],[65.1,-1025.21],
  [74.32,-1034.88],[65.89,-1035.41],[45.95,-1018.69],[47.39,-1018.72]])assert.ok(map.blocked(x,z),[x,z].join(','))
 assert.ok(map.canMove({},48.92,-1018.39),'No queda la colisión del antiguo contenedor')
 assert.ok(map.floorY({x:2.5,z:-944.88})-map.ground(2.5,-944.88)>.065,'Bordillo curvo de Mayor')
 for(const id of ['huertas','huertas1','obra','paneles','esquina','ensanche','super','huertas-vuelta','huertas-mayor']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
})

test('Huertas 7 permite entrar por la obra y ver por el hueco de la placa de hormigón',()=>{
 walk([[44.2,-1011.8],[45.93,-1009.9],[48.52,-1008.1],[51,-1009]])
 const len=Math.hypot(5.11,4.02),dx=-5.11/len,dz=4.02/len
 const ray=(u,h)=>map.rayLimit(52.5+u*dx-1.6*dz,27.1+h,-1014.97+u*dz+1.6*dx,dz,0,-dx,4)
 assert.equal(ray(2,1.6),4)
 for(const h of [.81,2.45])assert.ok(ray(2,h)<1.6)
 assert.ok(ray(4,1.6)<1.6)
 assert.equal(ray(8.1,1.6),4)
 assert.ok(map.blocked(52.5+2*dx,-1014.97+2*dz))
 assert.equal(map.rayLimit(49,29,-1009,0,1,0,8),8,'El solar no conserva el antiguo tejado')
})

test('La explanada de Mayor permite pasar del hormigón al solar y salir a Zapateros',()=>{
 const {x,z,heading}=map.viewpoint('explanada','frente')
 assert.deepEqual([x,z],[2.86,-934.76])
 assert.ok(Math.abs(heading-108.24)<.01)
 walk([[x,z],[8,-933],[15,-934],[15,-926],[22,-921],[27,-915],[30,-911],[30.69,-906.05]])
 walk(map.roads[14].pts.slice(0,4))
 for(const p of [[17,-934],[20,-925],[25,-914]])assert.deepEqual(map.freePosition(...p,true),p)
 for(const p of [[7.35,-936.2],[17.8,-930.08],[23.59,-931.32],[25.87,-934.59]])assert.ok(map.blocked(...p))
 for(const p of [[6.783,-932.771],[26.889,-909.195],[22.3,-914]])assert.ok(map.canMove({},...p))
 const edge={x:15,z:-929.745}
 assert.ok(map.floorY(edge)-map.ground(edge.x,edge.z)>.075)
})

test('La placeta se ve desde ambos extremos y el mobiliario deja sitio para pasar',()=>{
 for(const name of ['placeta','mayor8','mayor11','zapateros','tapia-mayor']){
  const {x,z}=map.viewpoint(name,'frente')
  assert.ok(map.canMove({},x,z),name)
 }
 for(const p of [[17.69,-941.22],[11.38,-937.89],[5.3,-921.8],[3.7,-920.89]])assert.ok(map.blocked(...p))
 walk([[8,-933],[12,-936],[17.7,-939.98],[21.5,-941],[23,-938],[25,-936]])
})

test('Mayor y Zapateros · la casa rosa tiene tejado y el solar de enfrente queda a cielo abierto',()=>{
 for(const [x,z] of [[8,-919],[19,-907],[12,-902],[14,-912],[6,-898]]){
  assert.ok(map.blocked(x,z))
  assert.equal(map.rayLimit(x,map.ground(x,z)+.3,z,0,1,0,15),15)
 }
 for(const [x,z] of [[24,-899],[16,-894]]){
  const techo=map.rayLimit(x,map.ground(x,z)+.3,z,0,1,0,15)
  assert.ok(techo>5&&techo<8)
 }
 walk([[30.69,-906.05],[26.11,-904.74],[10.34,-897.04],[-8.34,-885.19]])
})

test('La tapia de Mayor, el chaflán y el lateral de Zapateros protegen hasta la coronación',()=>{
 const towardPatio=y=>map.rayLimit(9,y,-922,0,0,1,6)
 assert.ok(Math.abs(towardPatio(31.58)-1.95)<.02)
 assert.equal(towardPatio(32.68),6)
 for(const [x,z,X,Z] of [[.63,-894.54,21.6,-904.84],[21.6,-904.84,22.58,-906.57],[22.58,-906.57,6.99,-922.04]]){
  const len=Math.hypot(X-x,Z-z),dx=(Z-z)/len,dz=(x-X)/len
  for(const t of [.1,.25,.49,.65,.82]){
   const u=x+(X-x)*t,v=z+(Z-z)*t,y=map.ground(u,v)
   const across=h=>map.rayLimit(u-dx,y+h,v-dz,dx,0,dz,2)
   assert.ok(map.blocked(u,v,.1))
   assert.ok(Math.abs(across(1.7)-1)<.01)
   assert.equal(across(3.13),2)
  }
 }
})

test('La terraza de Zapateros abre a dos calles y conserva pilar, antepecho y dintel',()=>{
 const across=(x,y)=>map.rayLimit(x,y,-906,0,0,1,6)
 assert.equal(across(32,35.25),6)
 assert.ok(Math.abs(across(31.24,35.25)-2.62)<.02)
 for(const y of [33.5,36.4])assert.ok(Math.abs(across(32,y)-1.94)<.02)
})

test('Zapateros 9 · el suelo sigue las tejas y las medianeras cortan los disparos',()=>{
 const {x,z}=map.viewpoint('reja')
 assert.deepEqual(map.freePosition(x,z),[x,z])
 for(const [u,d] of [[.95,-.88],[1,-1.2],[1,-4.4],[2.5,-1]]){
  const [x,,z]=windowPoint(u,0,d)
  const y=map.floorY({x,z,deck:lip.top})
  assert.ok(Math.abs(39-map.rayLimit(x,39,z,0,-1,0,9)-y)<.005)
 }
 const [X,,Z]=windowPoint(1,0,-2.5)
 const shot=(dx,dz)=>map.rayLimit(X,36.3,Z,dx,0,dz,5)
 assert.ok(shot(-wx,-wz)<1.4&&shot(wz,-wx)<2.5)
 assert.equal(shot(-wz,wx),5)
})

test('Zapateros 13 · la tapa del bidón y el balcón coinciden con la geometría de los disparos',()=>{
 const x=35.98767,z=-913.1884
 assert.ok(map.blocked(x,z,.1))
 assert.ok(Math.abs(map.rayLimit(x,32,z,0,-1,0,2)-.8)<.01)
 assert.ok(Math.abs(map.rayLimit(x,32,z,0,1,0,2)-1.2)<.01)
 // Dentro del balcón hay suelo, techo y línea de tiro sobre el peto.
 const X=36.21633,Z=-914.11874
 assert.ok(Math.abs(map.rayLimit(X,35,Z,0,-1,0,3)-1.59)<.01)
 assert.ok(Math.abs(map.rayLimit(X,35,Z,0,1,0,3)-1.3)<.01)
 assert.equal(map.rayLimit(X,35,Z,.8854,0,.4648,2),2)
 assert.ok(map.rayLimit(X,33.8,Z,.8854,0,.4648,2)<1)
})

test('Zapateros se recorre en ambos sentidos y deja paso entre fachadas al salir de Mayor',()=>{
 walk(map.roads[14].pts)
 for(const name of ['bidon','zapateros15','zapateros19','zapaterosiglesia','zapateros2']){
  const {x,z}=map.viewpoint(name)
  assert.deepEqual(map.freePosition(x,z),[x,z],name)
 }
 // Antes las fachadas se acercaban a poco más de un metro en este tramo.
 for(const [x,z] of [[40.21,-920.94],[41.18,-924.45],[42.15,-927.95]]){
  assert.ok(!map.blocked(x,z,1.31))
 }
})

test('Zapateros 19 · los portones y la reja cierran el patio y el porche tiene cubierta y pilares',()=>{
 for(const {pts:[[x,z],[a,b]]} of vallaPorche){
  for(let k=0;k<=20;k++)assert.ok(map.blocked(x+(a-x)*k/20,z+(b-z)*k/20,.328))
 }
 for(const [x,z] of columnasPorche){
  assert.ok(map.blocked(x,z))
  assert.ok(Math.abs(map.rayLimit(x-1,33,z,1,0,0,2)-.896)<.01)
  assert.ok(Math.abs(map.rayLimit(x,32,z,0,1,0,5)-2.134)<.01)
 }
})

test('Los anexos de Zapateros tienen cubierta baja y el corral queda a cielo abierto',()=>{
 const cima=(x,z)=>42-map.rayLimit(x,42,z,0,-1,0,17)
 for(const p of [[78,-968],[87.6,-987.5],[85,-971],[89,-974],[85,-982]]){
  assert.ok(cima(...p)>32.68&&cima(...p)<34.6)
 }
 assert.equal(map.rayLimit(99,31,-992,0,1,0,9),9)
 // El muro de bloque frente al porche y el portón gris de la otra punta.
 for(const [x,z,dx,dz,h] of [[60.25,-947.82,.645,.764,3.26],[101.23,-999.655,-.879,-.477,2.52]]){
  const ray=y=>map.rayLimit(x+dx,map.ground(x,z)+y,z+dz,-dx,0,-dz,1.8)
  assert.ok(Math.abs(ray(h-.12)-.895)<.02)
  assert.equal(ray(h+.24),1.8)
 }
})

test('Los disparos chocan con la medianera escalonada de Mayor hasta su remate',()=>{
 const hit=(z,y)=>map.rayLimit(23,y,z,1,0,0,9)
 assert.ok(Math.abs(hit(-930,35.9)-5.25)<.02)
 assert.ok(Math.abs(hit(-926,38.2)-5.89)<.02)
 assert.equal(hit(-926,40.5),9)
})

// De fachada a fachada, con la normal dirigida hacia el interior del corral.
function checkClosures(spans){
 for(const [x,z,u,v,side,t=.5] of spans){
  const len=Math.hypot(u-x,v-z),dx=side*(z-v)/len,dz=side*(u-x)/len
  for(let i=0;i<=60;i++){
   const a=x+(u-x)*i/60,b=z+(v-z)*i/60
   assert.ok(map.blocked(a,b,.05))
   for(const h of [.3,1.62,2.1]){
    assert.ok(map.rayLimit(a-dx,map.ground(a,b)+h,b-dz,dx,0,dz,2)<1.1,'Hueco en '+[a,b,h])
   }
  }
  const a=x+(u-x)*t,b=z+(v-z)*t
  for(const roam of [false,true]){
   const p={x:a-dx,z:b-dz}
   assert.ok(map.canMove(p,p.x,p.z,roam),'Acceso obstruido en '+[p.x,p.z])
   map.moveStep(p,3*dx,3*dz,null,roam)
   assert.ok((p.x-a)*dx+(p.z-b)*dz<-.4,'Paso abierto en '+[a,b])
  }
 }
}

test('Veracruz alta y la salida de Plaza Mayor por Zapateros cierran los corrales sin cortar la calle',()=>{
 for(const i of [40,48,49,41])walk(map.roads[i].pts)
 walk([[8.65,-857.55],[5.3,-841.65],[9,-840.2],[12,-836.4]])
 // El último tramo de la tapia de piedra forma un rincón bajo el balcón.
 checkClosures([
  [-.96,-843.83,-1.53,-841.34,1],
  [9.31,-836.96,14.46,-832.22,1],[14.46,-832.22,16.37,-831.85,1,.25],
  [21.31,-862.53,28.21,-862.42,-1],
  [-1.95,-884.54,-.16,-886.14,1]
 ])
 for(const [x,z] of [[3,-880],[19,-867],[-8,-841],[10,-832]]){
  const [a,b]=map.freePosition(x,z,true)
  assert.ok(Math.hypot(x-a,z-b)>4&&map.canMove({},a,b))
 }
 assert.deepEqual(map.freePosition(0,-820,true),[0,-820])
})

test('Milagros, Veracruz, Fragua y Cubillico cierran los patios hasta las esquinas y conservan los callejones',()=>{
 for(const i of [35,72,8,73,6,70])walk(map.roads[i].pts)
 checkClosures([
  [-56.16,-849.95,-54,-853.71,1],[-49.3,-842.75,-47.75,-849.54,1],
  [59,-909.61,58.68,-910.54,-1],[58.68,-910.54,60.43,-912.29,-1],
  [60.43,-912.29,60.91,-912.07,-1],[65.15,-907.36,68.02,-904.23,-1],
  [148.23,-885.76,148.23,-888.04,-1],[148.27,-880.94,147.94,-875.71,1],
  [190.52,-821.44,188.41,-818.76,-1],[188.41,-818.76,186.29,-816.08,-1],
  [186.29,-816.08,184.3,-813.56,-1],[184.3,-813.56,182.96,-811.82,-1],
  [182.96,-811.82,180.88,-813.6,-1]
 ])
 for(const [x,z] of [[-51,-848],[53,-904],[60,-915],[70,-908],[145,-887],[191,-815]]){
  const [a,b]=map.freePosition(x,z,true)
  assert.ok(Math.hypot(x-a,z-b)>4&&map.canMove({},a,b),'Destino dentro del patio en '+[x,z])
 }
})

test('Vera Cruz deja libre el giro hacia Mayor y cierra los dos huecos entre fachadas',()=>{
 const {x,z,heading}=map.viewpoint('veracruz','frente')
 assert.deepEqual([x,z],[53.44,-861.63])
 assert.ok(Math.abs(heading-203.44)<.01)
 walk(map.roads[41].pts)
 walk([[x,z],[48,-855],[43.2,-851.6],[40,-848],[34,-856]])
 for(const [a,b,u,v] of [[50.32,-851.76,49.41,-850.99],[44.16,-846.65,38.24,-845.24]]){
  const len=Math.hypot(u-a,v-b),dx=(v-b)/len,dz=(a-u)/len
  for(let i=0;i<=24;i++){
   const X=a+(u-a)*i/24,Z=b+(v-b)*i/24
   assert.ok(map.blocked(X,Z,.05))
   for(const h of [.3,1.58,2.4]){
    const hit=map.rayLimit(X-dx,map.ground(X,Z)+h,Z-dz,dx,0,dz,2)
    assert.ok(hit<1.1,'Hueco en '+X+', '+Z)
   }
  }
  const X=(a+u)/2,Z=(b+v)/2,p={x:X-dx,z:Z-dz}
  assert.ok(map.canMove(p,p.x,p.z))
  map.moveStep(p,2*dx,2*dz)
  assert.ok((p.x-X)*dx+(p.z-Z)*dz<-.32)
 }
 for(const p of [[41,-843],[46,-833]]){
  const [a,b]=map.freePosition(...p,true)
  assert.ok(b< -854&&map.canMove({},a,b))
 }
})

test('Federico García Lorca conserva el eje transitable, la acera y la pendiente hacia el número 1',()=>{
 const via=map.roads[12].pts
 walk(via)
 walk([[99.31,-1178.74],[95.82,-1155],[94.94,-1148.91],[91.43,-1140.32]])
 for(const [x,z] of via.slice(0,5)){
  assert.ok(Math.abs(map.ground(x-1.4,z)-map.ground(x+1.4,z))<.09)
 }
 assert.ok(map.ground(...via[0])+1.5<map.ground(...via[4]))
 for(const id of ['lorca','corral','verja','cancela','huerto','malla','escuela']){
  const {x,z}=map.viewpoint(id,'frente')
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
})

test('García Lorca tiene acera en ambos giros y se puede bajar al huerto entre los muretes',()=>{
 for(const [x,z] of [[96.9,-1122.9],[95.02,-1148.83]]){
  assert.ok(map.floorY({x,z})-map.ground(x,z)>.073)
 }
 walk([[94.42,-1163.98],[90.05,-1163.98]])
 for(const [x,z] of [[91.11,-1163.26],[91.11,-1164.7],[95.61,-1172.94],[95.04,-1163.07]]){
  assert.ok(map.blocked(x,z))
 }
})

test('La cancela transversal, el portón rojo y los dos frentes del 5 cierran sus parcelas',()=>{
 const rows=JSON.parse(readFileSync(new URL('../geo/fences.json',import.meta.url),'utf8'))
 const fixtures=rows.filter(q=>q.lorca)
 for(const name of ['cancel','corral','celosia','patio','seto','reja','cochera','anexo'])assert.ok(fixtures.some(q=>q.lorca===name))
 for(const {pts:[[x,z],[a,b]]} of fixtures){
  for(let i=0;i<=24;i++)assert.ok(map.blocked(x+(a-x)*i/24,z+(b-z)*i/24,.052))
 }
 const p={x:101.11,z:-1177.43},y=map.floorY(p)
 const hit=map.rayLimit(p.x,y+1.55,p.z,0,0,-1,8)
 assert.ok(hit>2.1&&hit<2.6)
 assert.equal(map.rayLimit(p.x,y+2.55,p.z,0,0,-1,8),8)
 map.moveStep(p,0,-6)
 assert.ok(p.z> -1179.6&&p.z< -1179.1)
 for(const [x,z] of [[97.26,-1169],[94.34,-1149],[102.28,-1160.17],[103.54,-1179.54]])assert.ok(map.blocked(x,z))
})

test('La subida de Mayor, los dos accesos al puente y Travesía hasta Huertas se recorren de ida y vuelta',()=>{
 const via=i=>map.roads[i].pts
 walk([...via(45),...via(74).slice(1),...via(75).slice(1)])
 walk([...via(60),...via(63).slice(1),via(62)[0],via(61).at(-1)])
 walk(via(18))
 for(const name of ['paso','tapias','travesia','subida']){
  const {x,z}=map.viewpoint(name,'frente')
  assert.deepEqual(map.freePosition(x,z),[x,z])
  assert.equal(map.approach(x,z),name==='paso'||name==='subida')
 }
})

test('La bóveda de la N-322 deja paso bajo el tablero y sostiene ambos carriles',()=>{
 for(const u of [-4,0,4]){
  for(const v of [-1.1,0,1.1]){
   const [x,,z]=pt(u,0,v),p={x,z,tunnel:true},y=map.floorY(p)
   const height=.1+map.rayLimit(x,y+.1,z,0,1,0,5)
   assert.ok(Math.abs(height-(v?2.287:2.535))<.01)
   assert.ok(map.floorY({x,z})>y+height+.22)
   assert.ok(map.canMove(p,x,z)&&map.canMove({},x,z))
  }
  for(const s of [-1,1]){
   const [x,,z]=pt(u,0,0),p={x,z,tunnel:true},dx=-s*si,dz=s*co
   assert.ok(Math.abs(map.rayLimit(x,map.floorY(p)+1.62,z,dx,0,dz,4)-1.54)<.01)
   map.moveStep(p,2*dx,2*dz)
   const offset=(p.x-x)*dx+(p.z-z)*dz
   assert.ok(offset>1.1&&offset<1.22)
   assert.equal(map.canMove(p,x+2*dx,z+2*dz),false)
   assert.ok(map.canMove({},x+2*dx,z+2*dz))
  }
 }
 for(const v of [-2,0,2]){
  const [x,,z]=pt(-9,0,v)
  const d=map.rayLimit(x,map.floorY({x,z,tunnel:true})+1.62,z,co,0,si,14)
  assert.ok(Math.abs(d-(v?3.3:14))<.01)
 }
})

test('El destino 20 se sitúa frente al puente y la visita sube hasta Huertas',()=>{
 const [x,z,name,yaw]=map.places[19],v=map.viewpoint('puente')
 assert.equal(name,'Puente de la N-322')
 assert.deepEqual([x,z,yaw],[v.x,v.z,v.yaw])
 assert.ok(map.approach(x,z))
 for(const id of ['puente','aletas','boveda','74-0','barra','porton-mayor','chapa','mayor2','giro-huertas']){
  const {x,z,underBridge}=map.viewpoint(id)
  const p={x,z,tunnel:underBridge||map.approach(x,z)}
  assert.deepEqual(map.freePosition(x,z),[x,z],id)
  assert.ok(map.canMove(p,x,z),id)
  if(id==='74-0'||id==='boveda')assert.ok(map.floorY(p)<map.floorY({x,z})-3)
 }
 walk([[-85.34,-993.53],[-80.5,-993.9],[-73.83,-989.38],[-63.35,-982.41],
  [-55.11,-979.45],[-49.82,-977],...map.roads[45].pts.slice(0,5).reverse()])
})

test('La mampostería, la pared blanca y los dos portones frenan el paso y los disparos a pie de calle',()=>{
 for(const {pts:[a,b]} of townWalls(map.roads)){
  for(let i=0;i<=30;i++){
   const x=a[0]+(b[0]-a[0])*i/30,z=a[1]+(b[1]-a[1])*i/30
   assert.ok(map.blocked(x,z,.1),'Hueco en la tapia junto a la escalera')
  }
 }
 // Test the two sides from the actual floor of the cutting, below the
 // terrain on which conventional fences are placed.
 for(const [u,v,side,range] of [[11,-1,1,2.925],[11,-1,-1,2.794],[16,-2.2,1,2.85],[17,-3,-1,3.51]]){
  const [x,,z]=pt(u,0,v),[X,,Z]=pt(u,0,v+side)
  const p={x,z,tunnel:true},y=map.floorY(p)
  assert.ok(map.canMove(p,x,z))
  for(const height of [.25,1.58]){
   const hit=map.rayLimit(x,y+height,z,X-x,0,Z-z,5)
   assert.ok(Math.abs(hit-range)<.04,'Impacto a '+hit+' m en lugar de '+range)
  }
  // Entre las patas o por encima se alcanza el portón. A media altura
  // la bala impacta en el panel delantero de la barra.
  if(u===16)assert.ok(Math.abs(map.rayLimit(x,y+.6,z,X-x,0,Z-z,5)-1.872)<.01)
  assert.equal(map.rayLimit(x,y+5,z,X-x,0,Z-z,5),5)
  map.moveStep(p,(X-x)*(range+.4),(Z-z)*(range+.4))
  // The player slides along the oblique wall as the input continues.
  assert.ok(!map.blocked(p.x,p.z,.327)&&map.blocked(p.x,p.z,.5))
  assert.ok(map.rayLimit(p.x,y+(u===16?.6:1.58),p.z,X-x,0,Z-z,1)<.58)
 }
 const [x,,z]=pt(16,0,3)
 assert.ok(map.blocked(x,z),'El interior del garaje está cerrado')
 assert.ok(Math.abs(30-map.rayLimit(x,30,z,0,-1,0,9)-garageFront.top[0])<.01)
})

test('Los muretes laterales y trasero del tejadillo dan cobertura hasta el remate',()=>{
 const [x,y,z]=garagePoint(16,2,garageFront.top[0])
 for(const [u,d,range] of [[15,2,1.89],[17,2,1.89],[16,3,2.18]]){
  const [X,,Z]=garagePoint(u,d,0),len=Math.hypot(X-x,Z-z)
  const shot=h=>map.rayLimit(x,y+h,z,(X-x)/len,0,(Z-z)/len,3)
  assert.ok(Math.abs(shot(.75)-range)<.01)
  assert.ok(Math.abs(shot(1.21)-range+.025)<.01)
  assert.equal(shot(1.45),3)
 }
})

test('La esquina de Travesía distingue el murete bajo, la tapia alta y el paso peatonal',()=>{
 for(const [u,v,range,high] of [[.7,30,.91,false],[3,32.25,1.37,true],[12,33.92,1.32,true]]){
  const [x,,z]=pt(u,0,v),[X,,Z]=pt(u,0,v+1)
  const y=map.floorY({x,z}),hit=h=>map.rayLimit(x,y+h,z,X-x,0,Z-z,1.65)
  assert.ok(Math.abs(hit(.18)-range)<.05)
  assert.equal(hit(1.57)<1.65,high)
  assert.ok(map.blocked(x+(X-x)*range,z+(Z-z)*range))
 }
 const roof=(x,z)=>40-map.rayLimit(x,40,z,0,-1,0,20)
 const garage=roof(-76.06,-965.64),house=roof(-81.1,-960.59)
 assert.ok(garage>28.7&&garage<29.1&&house>31.3&&house<32.1)
})

test('Al pulsar en los patios cerrados de la N-322 se llega a una vía transitable',()=>{
 const valid=(x,z)=>map.passable({tunnel:map.approach(x,z)},x,z)
 for(const [x,z] of [[-64.96,-967.87],[-88.8,-953.7],[-51.5,-982.7]]){
  const [a,b]=map.freePosition(x,z,true,valid)
  assert.ok(valid(a,b)&&!map.blocked(a,b,.56))
  assert.ok(Math.hypot(x-a,z-b)>1&&Math.hypot(x-a,z-b)<11)
 }
})

test('El paseo de la piscina empieza en su cancela y los bordillos quedan dentro del recinto',()=>{
 const {x,z,dx,dz}=map.serviceGate
 assert.ok(Math.hypot(x+85.805,z+998.785)<.01)
 assert.deepEqual(map.poolPath[0],[x,z])
 for(const [a,b] of map.poolPath.slice(1)){
  // Distancia hacia dentro desde la línea de la verja. Un portón de
  // Huertas llegó a generar un tramo de casi 100 m sobre la N-322.
  const inside=(b-z)*dx-(a-x)*dz
  assert.ok(inside>1&&inside<31)
  assert.ok(Math.abs((a-x)*dx+(b-z)*dz)<5)
 }
})

test('La tapia del ferial llega a la aleta sin cortar el giro delante del túnel',()=>{
 const point=(u,v)=>{
  const [x,,z]=pt(u,0,v)
  return [x,z]
 }
 walk([point(-14,-4.5),point(-14,4.5)])
 walk([[-87.73,-992.03],point(-15,3.8),point(-12,2.4),point(-8,0),point(8,0),[-61.15,-980.95],[-49.82,-977]])
 for(let u=-16;u<=-10;u+=.1){
  const [x,z]=point(u,0),p={x,z,tunnel:true}
  const hit=h=>map.rayLimit(x,map.floorY(p)+h,z,-si,0,co,7)
  const base=hit(.18)
  assert.ok(base>4&&base<6.5)
  assert.ok(Math.abs(hit(1.08)-base)<.02)
  assert.equal(hit(1.4),7)
  assert.ok(!map.canMove(p,...point(u,base)))
 }
})

test('Hacia Bar Nuevo la contrahuella es maciza y en la escalera azul queda abierta',()=>{
 for(const flight of map.stairways){
  const {at,rise,span,len}=flight
  const metal=at(len,0)[0]<-65
  assert.equal(flight.metal,metal)
  const [x,y,z]=at(span(0)-.25,0,rise(0)+.064)
  const [X,,Z]=at(span(0),0),d=Math.hypot(X-x,Z-z)
  const hit=map.rayLimit(x,y,z,(X-x)/d,0,(Z-z)/d,1)
  assert.ok(Math.abs(hit-(metal?1:d))<.01)
 }
})

test('La bajada enlaza la N-322 con el ferial, Viveros y el paso inferior de Mayor',()=>{
 walk(map.roads[24].pts)
 walk(map.roads[3].pts)
 walk(map.roads[30].pts.slice(0,3))
 walk([[-85.34,-993.53],[-80.5,-993.9],[-73.83,-989.38],[-63.35,-982.41],[-55.11,-979.45],[-49.82,-977]])
 const x=-85.805,z=-998.785
 assert.ok(map.blocked(x,z,.1))
 const gate=map.rayLimit(x+1.562,map.ground(x,z)+1.4,z+1.25,-.781,0,-.625,4)
 assert.ok(gate>1.8&&gate<2)
})

test('El paseo de la piscina, la escalera y la vuelta a la charca se recorren sin saltos',()=>{
 for(const path of pondWalks)walk(path)
 walk([[-14.02,1],[-9,1],[-9,-6.7],[10,-6.7],[10,6.7],[-9,6.7],[-9,1]].map(p=>pondPoint(...p)))
 assert.ok(Math.abs(map.ground(...pondPoint(-14,1))-patio)<.001)
 for(const p of rim)assert.ok(Math.abs(map.ground(...p)-pond.y)<.001)
 for(const [x,z] of lowerTrees)assert.ok(map.blocked(x,z,.1))
 const [x,z,name,yaw]=map.places[17],view=map.viewpoint('charca')
 assert.equal(name,'Charca del parque')
 assert.deepEqual([x,z,yaw],[view.x,view.z,view.yaw])
 for(const id of ['bajada-piscina','cancela-piscina','calle-ferial','vestuarios','alameda-pista','charca','pergola','paseo-bajo','calistenia']){
  const {x,z}=map.viewpoint(id)
  assert.deepEqual(map.freePosition(x,z),[x,z],id)
 }
})

test('La charca queda cerrada y el pretil solo corta los disparos por debajo de la reja',()=>{
 assert.ok(map.blocked(pond.x,pond.z))
 for(const sign of [-1,1]){
  const [x,z]=pondPoint(0,sign*(pond.W+1.5))
  const shoot=h=>map.rayLimit(x,pond.y+h,z,sign*pond.dz,0,-sign*pond.dx,2.4)
  assert.ok(shoot(.17)<1.5)
  assert.equal(shoot(.83),2.4)
  const p={x,z}
  map.moveStep(p,sign*pond.dz*3,-sign*pond.dx*3)
  assert.ok(Math.hypot(p.x-x,p.z-z)<1.1)
 }
})

const local=({x,z,dx,dz},u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v]
test('La calistenia deja libres las entradas de tenis y el paso bajo las dominadas',()=>{
 for(const s of [-1,1])walk([local(tennis,-11.31,s*11.9),local(tennis,-11.31,s*8.7)])
 walk([local(workout,-5.7,-.18),local(workout,5.7,-.18)])
 for(const [x,z] of workout.posts)assert.ok(map.blocked(x,z,.04))
 assert.equal(map.ground(workout.x,workout.z),workout.y)
})

test('La grada deja una entrada a la pista y el tejado del bar coincide con la terraza',()=>{
 walk([local(court,18,-15),local(court,18,-9)])
 const [x,z]=local(bar,0,-15)
 const roof=26-map.rayLimit(x,26,z,0,-1,0,9)
 assert.ok(Math.abs(roof-(bar.y+.046+roofTop))<.001)
})

test('El ferial sigue la parcela de la piscina y conserva el centro del ruedo',()=>{
 const {grounds}=JSON.parse(readFileSync(new URL('../data.json',import.meta.url),'utf8'))
 assert.deepEqual(grounds[13].center,[-124.89,-1031.29])
 assert.deepEqual(fairBoundary,grounds[14].pts.slice(13,17).reverse())
 assert.deepEqual(ring(0,0),grounds[15].center)
 const [x,z,name,yaw]=map.places[16],view=map.viewpoint('ferial','frente')
 assert.equal(name,'Recinto ferial')
 assert.deepEqual([x,z],[view.x,view.z])
 assert.ok(Math.abs(yaw-view.yaw-2*Math.PI)<.001)
 for(const id of ['ferial','casetas','toros']){
  const {x,z}=map.viewpoint(id,'frente')
  assert.deepEqual(map.freePosition(x,z),[x,z])
 }
})

test('La calle del ferial enlaza con las dos puertas de la plaza de toros',()=>{
 walk([[-119,-977],[-136,-971.82],[-143.25,-969.62],[-149.766,-968.894],
  [-163,-965],[-166.875,-950.627],[-168.28,-943.62]])

 // The eastern gate is open below the lintel.
 const [x,z]=[-143.25,-969.62],dx=-163-x,dz=-965-z,d=Math.hypot(dx,dz)
 const shoot=h=>map.rayLimit(x,map.ground(-163,-965)+h,z,dx/d,0,dz/d,d)
 assert.equal(shoot(1.65),d)
 const hit=shoot(2.9)
 assert.ok(hit>6&&hit<6.6)
})

test('Se puede recorrer la explanada del ferial y entrar bajo el porche',()=>{
 walk([[-119,-977],[-127,-980],[-130,-988],[-141,-991],[-156,-992],[-171,-993]])
 walk([[-145.8,-991],[-145.8,-985]])
 const ceiling=(x,z)=>{
  const y=map.floorY({x,z})+1.6
  return y+map.rayLimit(x,y,z,0,1,0,6)
 }
 assert.ok(Math.abs(ceiling(-143,-984)-23.18)<.02)
 assert.ok(Math.abs(ceiling(-145.8,-985)-23.79)<.02)
 const [x,y,z]=shadePoint(.5,.5)
 assert.ok(map.canMove({},x,z))
 assert.ok(Math.abs(ceiling(x,z)-y)<.02)
 assert.ok(Math.abs(30-map.rayLimit(tower[0],30,tower[1],0,-1,0,9)-26.99)<.02)
})

test('La rampa rodea las gradas y llega hasta el lucernario sin saltos',()=>{
 const ramp=Array.from({length:11},(_,i)=>ring(rampEnd-(rampEnd-rampStart)*i/10,25.6))
 walk([[-151.5,-991],ring(.467,27),ring(.467,25.9),...ramp,ring(.067,22.8),ring(.24,22.8),
  ring(.438,22.8),[-150,-985],[-145.8,-985]])
 walk([ring(.38,25.6),ring(.38,23.5)])
 walk([[-169.91,-983.8],[-169.91,-986.6]])
 const levels=ramp.map(([x,z])=>{
  const y=map.floorY({x,z})
  assert.ok(Math.abs(map.rayLimit(x,y+1,z,0,-1,0,2)-1)<.03,'Impacto bajo la rampa')
  return y
 })
 assert.ok(levels.at(-1)-levels[0]>.38)
 for(let i=1;i<levels.length;i++)assert.ok(levels[i]>=levels[i-1])
})

test('El frente de las barracas detiene el paso y los disparos bajo el porche',()=>{
 for(const x of [-144,-140]){
  const p={x,z:-984},y=map.floorY(p)+1.6
  assert.ok(map.canMove(p,x,p.z))
  const hit=map.rayLimit(x,y,p.z,0,0,1,6)
  assert.ok(hit>2&&hit<4)
  map.moveStep(p,0,6)
  const gap=-984+hit-p.z
  assert.ok(gap>.32&&gap<.65)
  assert.ok(!map.canMove(p,x,-979))
 }
})

test('Los anexos cerrados no admiten apariciones en su interior',()=>{
 for(const [x,z] of [[-180,-979],[-175,-983],[-122,-987],[-140,-979]]){
  assert.ok(!map.canMove({},x,z))
  const [a,b]=map.freePosition(x,z)
  assert.ok(map.canMove({},a,b)&&Math.hypot(x-a,z-b)<6)
  const roof=26-map.rayLimit(x,26,z,0,-1,0,9)
  assert.ok(roof>22&&roof<24)
 }
})

test('El murete, la malla y el portón cierran el paso hasta su altura real',()=>{
 const {bays,posts}=fairLayout(map.ground)
 assert.ok(bays.some(b=>b.gate)&&bays.some(b=>!b.gate))
 for(const {start:a,end:b,gate,dx,dz} of bays){
  // Approach from the pool to avoid the shed next to the eastern span.
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=map.ground(x,z)
  const p={x:x+dz,z:z-dx}
  assert.ok(map.canMove(p,p.x,p.z))
  const shoot=h=>map.rayLimit(p.x,y+h,p.z,-dz,0,dx,1.2)
  assert.ok(Math.abs(shoot(.4)-(gate?1:.877))<.01)
  assert.ok(Math.abs(shoot(1.65)-1)<.01)
  assert.equal(shoot(2.45),1.2)
  map.moveStep(p,-2*dz,2*dx)
  const distance=(p.x-x)*dz-(p.z-z)*dx
  assert.ok(distance>.32&&distance<.6,'Colisión incorrecta en '+x+', '+z)
 }
 for(const {x,y,z} of posts){
  const height=3-map.rayLimit(x,y+3,z,0,-1,0,4)
  assert.ok(Math.abs(height-2.22)<.01)
 }
})

test('La Bolea desde Travesía Zapateros hasta la N-322 y el ramal de los adosados quedan transitables',()=>{
 for(const i of [39,2]){
  const {pts}=map.roads[i]
  walk(pts)
  // El centro del coche necesita el radio libre que comprueba driving.clear.
  for(let j=1;j<pts.length;j++){
   const [x,z]=pts[j-1],[X,Z]=pts[j],n=Math.ceil(Math.hypot(X-x,Z-z)/.25)
   for(let k=0;k<=n;k++){
    const u=x+(X-x)*k/n,v=z+(Z-z)*k/n
    assert.ok(!map.blocked(u,v,1.02),'Paso estrecho en '+u+', '+v)
   }
  }
 }
})

test('La Bolea · mallas, ribazos, verjas y tapias frenan el paso y solo la obra detiene los disparos',()=>{
 // Aproximaciones independientes del trazado de los cierres, desde suelo libre.
 for(const [x,z,dx,dz,bajo,alto] of [
  [8,-720,0,-1,false,false],        // Nave de Travesía Zapateros
  [-163,-779,0,1,true,false],       // Piedra seca junto a calle Nueva
  [-198,-764,-1,0,true,false],      // Ladrillo y reja de los adosados
  [-253,-792,0,-1,true,false],      // Zócalo de piedra bajo la tela del chalet
  [-252,-766,-1,0,true,true],       // Tapia de bloques al final de las eras
  [-264,-815,0,-1,false,false]      // Malla del pinar junto a la N-322
 ]){
  const p={x,z},hit=h=>map.rayLimit(x,map.ground(x,z)+h,z,dx,0,dz,3)<3
  assert.ok(map.canMove(p,x,z))
  map.moveStep(p,3*dx,3*dz)
  const avance=(p.x-x)*dx+(p.z-z)*dz
  assert.ok(avance>.3&&avance<2.7,'Cierre en '+x+', '+z)
  assert.equal(hit(.28),bajo)
  assert.equal(hit(1.47),alto)
  assert.equal(hit(2.85),false)
 }
})

test('La Bolea · las dos cocheras de piedra y el chalet del pinar tienen cubiertas sólidas',()=>{
 for(const [x,z,y] of [[-187.9,-789,47.72],[-185.4,-789,46.34],[-182.85,-789,47.72],
                         [-234.35,-801.4,45.55],[-234,-799,44.82],[-234,-804,44.70]]){
  assert.ok(!map.canMove({},x,z))
  const techo=55-map.rayLimit(x,55,z,0,-1,0,18)
  assert.ok(Math.abs(techo-y)<.05,'Altura de cubierta en '+x+', '+z)
 }
})

test('La Bolea · la tapia alta de la era conserva los dos huecos sin invadir Milagros',()=>{
 for(const x of [-171.5,-162.3]){
  const y=map.ground(x,-740.6)
  const tiro=(u,h)=>map.rayLimit(u,y+h,-742,0,0,1,3)
  assert.ok(tiro(x,1)<1.5&&tiro(x,3.2)<1.5)
  assert.equal(tiro(x,2.4),3)
  assert.ok(tiro(x-1,2.4)<1.5&&tiro(x+1,2.4)<1.5)
 }
})
