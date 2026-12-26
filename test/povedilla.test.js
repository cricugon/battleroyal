import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {ALCARAZ,POVEDILLA,JUNCTION,national,ROUTE,southX} from '../shared/povedilla.js'
import {BOUNDS,HARINA_BOUNDS,DUEL_BOUNDS,boundsFor,inBounds,inSoloBounds} from '../shared/perimeter.js'
import {mapViewport} from '../mapViewport.js'

test('N-322 · desde Huertas conserva el eje del mapa municipal y el ramal de Povedilla sale a la derecha',()=>{
 const source=map.roads[59].pts.slice(7)
 assert.deepEqual(national.slice(0,source.length),source)
 assert.deepEqual(national.at(-1),[JUNCTION.x,JUNCTION.z])
 assert.equal(JUNCTION.x,ALCARAZ.x)
 assert.equal(JUNCTION.z,POVEDILLA.z)
 assert.ok(ALCARAZ.z<JUNCTION.z&&JUNCTION.x>POVEDILLA.x)
})

test('El permiso de viaje solo amplía el recorrido de su titular durante la misión',()=>{
 const player={harinaRoute:true}
 for(const [a,b] of ROUTE.slice(1).entries()){
  const [u,v]=ROUTE[a],d=Math.ceil(Math.hypot(u-b[0],v-b[1])/2)
  let y=map.ground(u,v)
  for(let i=1;i<=d;i++){
   const x=u+(b[0]-u)*i/d,z=v+(b[1]-v)*i/d
   const location=x+','+z
   assert.ok(map.canMove(player,x,z),location)
   assert.ok(map.canMove(player,x,z,true),location)
   assert.ok(inBounds(x,z,2.4,false,true),location)
   if(z> -770){
    assert.ok(!map.canMove({},x,z),location)
    assert.ok(!map.canMove({team:'blue',harinaRoute:true},x,z),location)
   }
   if(z> -287)assert.ok(!map.canMove({},x,z,true),location)
   const Y=map.ground(x,z)
   assert.ok(Math.abs(Y-y)<.24,location+' desnivel '+(Y-y))
   y=Y
  }
 }
 for(const z of [-450,0,490,700,1100,1500,1950]){
  for(const s of [-1,1]){
   assert.ok(inBounds(southX(z)+s*6,z,0,false,true))
   assert.ok(!inBounds(southX(z)+s*16,z,0,false,true))
  }
 }
 for(const [x,z] of [[-490,2015],[-1620,1990],[-1000,1968],[-850,1600],[-330,900]]){
  assert.ok(!inBounds(x,z,0,false,true))
  assert.ok(!inSoloBounds(x,z,0,true))
 }
})

test('Escenas · la carretera queda a la altura de los actores y la fachada del templo detiene los disparos',()=>{
 for(const {x,y,z} of [ALCARAZ,POVEDILLA]){
  assert.equal(map.ground(x,z),y)
  assert.ok(!map.blocked(x,z,2))
 }
 const {x,y,z}=POVEDILLA
 assert.ok(map.blocked(x-9,z,.328))
 assert.ok(Math.abs(map.rayLimit(x,y+1.6,z,-1,0,0,20,true,false,true)-8)<.2)
})

test('El plano de viaje encuadra los dos ramales y permite señalar sus destinos con el ratón o con el dedo',()=>{
 const r={left:19,top:21,width:354,height:306}
 const canvas={width:1180,height:1020,getBoundingClientRect:()=>r}
 assert.equal(boundsFor(true,true),DUEL_BOUNDS)
 assert.equal(boundsFor(false),BOUNDS)
 assert.equal(boundsFor(false,true),HARINA_BOUNDS)
 assert.ok(!mapViewport(canvas,true,true).south)
 assert.ok(!mapViewport(canvas,false).south)
 const {marker,click,worldPoint,south}=mapViewport(canvas,false,true)
 assert.ok(south)
 for(const p of [...HARINA_BOUNDS,...ROUTE]){
  const [u,v]=marker(p)
  assert.ok(u>=30&&u<=1150&&v>=30&&v<=990,p.toString())
  const [x,z]=worldPoint(...click({clientX:r.left+.3*u,clientY:r.top+.3*v}))
  assert.ok(Math.hypot(x-p[0],z-p[1])<1e-8,p.toString())
 }
})
