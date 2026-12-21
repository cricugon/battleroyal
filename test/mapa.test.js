import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {inBounds} from '../shared/perimeter.js'
import {forecourtPoint} from '../shared/forecourt.js'
import {stopPoint} from '../shared/shelter.js'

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
   assert.ok(lat>38.75&&lat<38.77&&lng> -2.46&&lng< -2.44)
   assert.ok(heading>=0&&heading<360&&Math.abs(yaw*180/Math.PI+heading)<1e-6)
  }
 }
 assert.equal(map.viewpoint('desconocido'),null)
})
