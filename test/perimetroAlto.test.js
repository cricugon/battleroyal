import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {BOUNDS,inBounds} from '../shared/perimeter.js'
import {mapViewport} from '../mapViewport.js'
import map from '../tools/mapa.cjs'

const bolea=map.roads[37].pts,mayor=map.roads[68].pts
const cruce=bolea[0]
const enlace=mayor.findIndex(([x,z])=>x===cruce[0]&&z===cruce[1])
const camino=[...bolea.slice().reverse(),...mayor.slice(enlace+1),...map.roads[4].pts.slice(1,3)]

test('La curva de las cuadras tiene margen de maniobra y el campo exterior sigue fuera del mapa',()=>{
 assert.ok(enlace>0)
 // inBounds usa semiplanos, por lo que todos los vértices deben seguir dentro.
 for(const p of BOUNDS)assert.ok(inBounds(...p))
 for(const p of camino)assert.ok(inBounds(...p,20))
 for(const p of [[60,-580],[159,-581]])assert.ok(inBounds(...p))
 assert.ok(!inBounds(...mayor[enlace-1]))
 const [x,z]=cruce
 assert.ok(map.canMove({},x,z))
 assert.deepEqual(map.freePosition(x,z,true),cruce)
 assert.equal(map.rayLimit(x,map.ground(x,z)+1.62,z,0,0,1,6),6)
})

test('El plano encuadra el perímetro y el toque en el camino coincide con el destino en el mundo',()=>{
 const r={left:19,top:21,width:354,height:306}
 const {marker,click,worldPoint}=mapViewport({width:1180,height:1020,getBoundingClientRect:()=>r})
 for(const p of [...BOUNDS,...camino]){
  const [u,v]=marker(p)
  assert.ok(u>=30&&u<=1150&&v>=30&&v<=990)
  const [x,z]=worldPoint(...click({clientX:r.left+.3*u,clientY:r.top+.3*v}))
  assert.ok(Math.hypot(x-p[0],z-p[1])<1e-8)
 }
})

test('Individual · el destino 21 permite llegar a las cuadras desde el camino y continuar hasta Mayor',()=>{
 const [x,z,nombre]=map.places[20]
 assert.equal(nombre,'Cuadras de caballos')
 assert.deepEqual(map.freePosition(x,z),[x,z])
 const p={x:camino[0][0],z:camino[0][1]}
 const ruta=camino.slice(1)
 const antesDeLaCurva=ruta.findIndex(([a,b])=>b>z)
 ruta.splice(antesDeLaCurva,0,[x,z])
 for(const [a,b] of ruta){
  map.moveStep(p,a-p.x,b-p.z,null,true)
  assert.ok(Math.hypot(p.x-a,p.z-b)<.01,'Paso bloqueado en '+[p.x,p.z])
 }
})

// Seguir el trazado real con el acelerador y la dirección del servidor.
// Las muestras cada metro permiten anticipar el giro sin recolocar el coche.
function conducir(m,p,ruta){
 const car=m.cars[0],samples=[]
 Object.assign(car,{x:p.x,y:p.y,z:p.z,yaw:Math.atan2(ruta[1][0]-p.x,ruta[1][1]-p.z)})
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 for(let i=1;i<ruta.length;i++){
  const [x,z]=ruta[i-1],[u,v]=ruta[i],n=Math.ceil(Math.hypot(u-x,v-z))
  for(let j=1;j<=n;j++)samples.push([x+(u-x)*j/n,z+(v-z)*j/n])
 }
 const distancia=([x,z])=>Math.hypot(x-p.x,z-p.z)
 let j=0
 for(let i=0;i<2000&&distancia(ruta.at(-1))>1;i++){
  while(j+1<samples.length&&distancia(samples[j])<4.2)j++
  const [x,z]=samples[j],right=-2.2*Math.sin(Math.atan2(x-p.x,z-p.z)-car.yaw)
  m.input(p,{yaw:0,pitch:0,right,forward:car.speed<4.5?1:0})
  m.step(.05,m.now+50)
  assert.ok(car.speed>0,'Coche detenido en '+[p.x,p.z])
 }
 assert.equal(car.integrity,100)
 assert.ok(distancia(ruta.at(-1))<=1)
}

for(const team of [undefined,'blue']){
 const modo=team?'Duelo por equipos':'Todos contra todos'
 const ruta=team?camino.slice().reverse():camino
 for(const coche of [false,true])test(modo+' · por las cuadras entre Bolea y el Calvario '+(coche?'en coche':'a pie'),()=>{
  const m=new Match({crowd:false,now:1_000_000})
  const p=m.join({id:'1',name:'Ana'},'pc',team)
  const [x,z]=ruta[0]
  Object.assign(p,{x,z,y:map.ground(x,z)})
  if(coche)return conducir(m,p,ruta)
  for(const [a,b] of ruta.slice(1)){
   for(let i=0;i<400&&Math.hypot(a-p.x,b-p.z)>.4;i++){
    m.input(p,{yaw:Math.atan2(p.x-a,p.z-b),pitch:0,right:0,forward:1,run:true})
    m.step(.05,m.now+50)
   }
   const estado=m.publicState(p)
   assert.ok(Math.hypot(a-estado.x,b-estado.z)<.42,'Paso bloqueado en '+[p.x,p.z])
  }
 })
}
