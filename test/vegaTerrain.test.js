import test from 'node:test'
import assert from 'node:assert/strict'
import {plots,groves,plotAt,canMoveVega,validCell,mountainEdge,frontage,cellSize,vegaEnd,vegaEntry,
 roadEdge,trailHeads,trailZ,ridgeX,vegaHeight} from '../shared/vega.js'
import {aimedCell} from '../shared/vegaAim.js'
import {eyeHeight} from '../shared/stance.js'
import {travelPoint,vegaTurn,townReturn} from '../shared/vegaTravel.js'

test('La mira en primera persona corta el bancal sin saltar de fila ni alcanzar la otra orilla',()=>{
 const lot=plots[0]
 for(const stance of ['stand','crouch','prone']){
  const p={x:lot.x+1.25,z:lot.z+3.75,stance,yaw:-Math.PI/2}
  p.pitch=-Math.atan2(eyeHeight(p),2.5)
  assert.equal(aimedCell(p,lot),lot.cols+1)
  assert.equal(aimedCell({...p,yaw:0},lot),0)
  assert.equal(aimedCell({...p,yaw:Math.PI/2},lot),null)
  assert.equal(aimedCell({...p,pitch:-.01},lot),null)
  assert.equal(aimedCell({...p,pitch:0},lot),null)
  assert.equal(aimedCell({...p,jump:.5},lot),null)
 }
 const notch=plots[1]
 const p={x:notch.x+(notch.widths[0]-.5)*cellSize,z:notch.z+1.25,yaw:-Math.PI/2,pitch:-.65}
 assert.equal(aimedCell(p,notch),null)
})

test('El viaje en vehículo o a pie se inicia en el ramal, sin equipo, y solo lleva a cancelas propias',()=>{
 const owned=[plots[0].id]
 assert.equal(travelPoint(vegaTurn,'vega',owned),vegaEntry)
 assert.equal(travelPoint({...vegaTurn,vehicle:'car'},'vega',owned),vegaEntry)
 for(const extra of [{team:1},{x:0},{jump:1},{dead:true}]){
  assert.equal(travelPoint({...vegaTurn,...extra},'vega',owned),undefined)
 }
 assert.equal(travelPoint(vegaEntry,plots[1].id,owned),undefined)
 assert.equal(travelPoint(vegaEntry,owned[0],owned).x,plots[0].gate.x)
 assert.equal(travelPoint(plots[1].gate,'town',owned),undefined)
 assert.equal(travelPoint(plots[0].gate,'town',owned),townReturn)
})

test('El plano de la Vega, las casillas y las superficies registradas coinciden hasta en los recortes',()=>{
 assert.equal(new Set(plots.map(p=>p.id)).size,plots.length)
 assert.ok(plots.some(p=>p.price===250)&&plots.some(p=>p.price===750))
 assert.ok(new Set(plots.map(p=>p.outline.length)).size>=3)
 for(const p of plots){
  const {id,x,z,cols,rows,area,price,outline}=p
  assert.ok(Number.isInteger(price)&&price>=250&&price<=750)
  assert.equal(area,price*10)
  let twice=0,count=0
  for(let i=0;i<outline.length;i++){
   const [u,v]=outline[i],[U,V]=outline[(i+1)%outline.length]
   twice+=u*V-U*v
  }
  assert.equal(twice*cellSize**2/2,area)
  for(let row=0;row<rows;row++){
   // Todas las filas empiezan a la orilla del río.
   assert.ok(validCell(p,row*cols))
   for(let col=0;col<cols;col++){
    const valid=validCell(p,row*cols+col)
    if(valid)count++
    const found=plotAt(x+(col+.5)*cellSize,z+(row+.5)*cellSize)
    assert.equal(found?.id,valid?id:undefined)
   }
  }
  assert.equal(count*cellSize**2,area)
  for(const i of [-1,cols*rows,.5,NaN])assert.equal(validCell(p,i),false)
 }
})

test('Camino transitable de extremo a extremo, con las cuatro choperas abiertas salvo las esquinas',()=>{
 const all=plots.map(p=>p.id),p={...vegaEntry}
 for(;p.z>vegaEnd;p.z-=.125){
  assert.equal(canMoveVega(p,p.x,p.z-.125),true)
  assert.equal(canMoveVega({...p,x:mountainEdge(p.z)},mountainEdge(p.z)+.01,p.z,all),false)
 }
 assert.equal(canMoveVega(p,p.x,vegaEnd-.1,all),false)
 for(const g of groves)for(let offset=-15;offset<=15;offset++){
  const z=g.gateZ+offset
  assert.equal(canMoveVega({x:frontage+.41,z},frontage+.3,z,all),Math.abs(offset)<=13)
  assert.equal(canMoveVega({x:frontage-.4,z},frontage-.3,z,all),Math.abs(offset)<=13)
 }
 for(const q of plots){
  const z=q.inside.z
  assert.equal(canMoveVega({x:q.x+.4,z},q.x+.28,z,all),false)
 }
})

test('Toda cancela admite visitas a pie, con o sin dueño. Las vallas no se atraviesan ni saltando',()=>{
 for(const q of plots){
  const {gate,inside,id}=q,own=[id]
  assert.equal(plotAt(gate.x,gate.z),undefined)
  assert.equal(plotAt(inside.x,inside.z),q)
  for(let x=gate.x;x>inside.x;x-=.1){
   assert.ok(canMoveVega({x,z:gate.z},x-.1,gate.z))
   assert.ok(canMoveVega({x:x-.1,z:gate.z},x,gate.z))
  }
  for(const z of [gate.z,gate.z+3]){
   const p={x:frontage+.39,z,jump:1.55}
   assert.equal(canMoveVega(p,frontage+.27,z,['otra']),z===gate.z)
   assert.equal(canMoveVega(p,frontage+.27,z,own),z===gate.z)
   assert.equal(canMoveVega({...p,team:1},frontage+.27,z,own),false)
   assert.equal(canMoveVega({...p,vehicle:'car'},frontage+.27,z,own),false)
  }
 }
})

test('Cada acceso señalizado enlaza la pista de las huertas con la vereda alta del monte',()=>{
 assert.ok(trailHeads.length>=3)
 function walk(p,x,z){
  assert.ok(canMoveVega(p,x,p.z)&&canMoveVega({...p,x},x,z))
  const y=vegaHeight(x,z)
  assert.ok(Math.abs(y-p.y)<.13)
  Object.assign(p,{x,y,z})
 }
 for(const head of trailHeads){
  const p={...vegaEntry,z:head}
  while(p.x<ridgeX(p.z)){
   const x=p.x+.125
   walk(p,x,trailZ(head,x))
  }
  assert.ok(p.y>6)
  for(let x=p.x;x>=vegaEntry.x;x-=.125)walk(p,x,trailZ(head,x))
  assert.equal(p.y,0)
 }
 const start=vegaEntry.z-10
 const p={x:ridgeX(start),z:start,y:vegaHeight(ridgeX(start),start)}
 for(let z=start;z>vegaEnd+13;z-=.125)walk(p,ridgeX(z),z)
 const z=trailHeads[0]-42,x=roadEdge(z)
 assert.equal(canMoveVega({x,z},x+.125,z),false)
 assert.equal(canMoveVega({x:ridgeX(z),z},mountainEdge(z)+.1,z),false)
})
