import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import map from '../tools/mapa.cjs'
import {along,gardenY,libraryGround,railings,roadside,table} from '../libraryGround.js'
import {Match} from '../dist/match.mjs'

const require=createRequire(import.meta.url)
const {houses}=require('../data.json')
const roof=(x,z)=>31-map.rayLimit(x,31,z,0,-1,0,15)

test('El parque se recorre desde la avenida hasta la mesa y de vuelta',()=>{
 const path=[[56.6,-1104.45],[62.9,-1107.27],[65.1,-1107.3],[65.1,-1102.21],[68,-1094],[68,-1092]]
 const p={x:path[0][0],z:path[0][1]}
 for(const [x,z] of [...path.slice(1),...path.slice(0,-1).reverse()]){
  const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.15)
  for(let i=n;i>0;i--){
   const y=map.floorY(p)
   map.moveStep(p,(x-p.x)/i,(z-p.z)/i)
   assert.ok(Math.abs(map.floorY(p)-y)<.12,'Escalón en la entrada o el paseo')
  }
  assert.ok(Math.hypot(p.x-x,p.z-z)<.001,`Paso cortado hacia ${x}, ${z}`)
 }
 assert.ok(map.blocked(...table.center,.01))
 assert.ok(Math.abs(roof(...table.center)-gardenY(...table.center)-.76)<.001)
})

test('La verja llega al colegio y el cerramiento de la N-322 enlaza con las casas',()=>{
 const {pts}=require('../geo/fences.json').find(q=>q.hiedra)
 const runs=[...railings,...pts.slice(1).map((b,i)=>[pts[i],b])]
 for(const [a,b] of runs){
  const {at,l}=along(a,b)
  for(let u=0;u<=l;u+=.18)assert.ok(map.blocked(...at(u),.025),`Hueco en ${at(u)}`)
 }
 // Antiguo paso de la avenida y extremo del colegio.
 assert.ok(map.blocked(65.5,-1095.2,.03))
 assert.ok(map.blocked(71.28,-1084.48,.03))
 assert.ok(map.blocked(74.81,-1160.46,.03))
})

test('N-322 · el guardarraíl deja libre el vado y el bloque alto conserva su terraza trasera',()=>{
 for(const p of [[65.605,-1165.83],[64.405,-1166.66]])assert.ok(map.canMove({},...p))
 for(let d=1;d<15;d+=.3)assert.ok(map.canMove({},...roadside.at(-6,d)))
 assert.ok(map.blocked(74.07,-1179.32,.03))
 assert.ok(map.canMove({},73,-1180.05))
 assert.ok(Math.abs(roof(72,-1152)-28.9)<.01)
 assert.ok(Math.abs(roof(84,-1145)-27.17)<.01)
})

test('La caseta queda al pie del muro, con la acera libre delante de la ventana',()=>{
 const {pts,ctr}=houses[28]
 for(const p of pts)assert.equal(libraryGround(...p,0),0)
 assert.ok(map.ground(...roadside.at(11,-1))-map.ground(...ctr)>1.2)
 assert.ok(Math.abs(roof(...ctr)-22.26)<.01)
 for(let s=8;s<20;s+=.2)assert.ok(map.canMove({},...roadside.at(s,5)))
})

for(const team of [undefined,'blue']){
 test((team?'Duelo por equipos':'Todos contra todos')+' · el servidor permite entrar por la puerta nueva',()=>{
  const m=new Match({now:100000,crowd:false})
  const p=m.join({id:'1',name:'Ana'},team?'mobile':'pc',team)
  Object.assign(p,{x:56.6,z:-1104.45})
  p.y=map.floorY(p)
  for(let i=0;i<36;i++){
   m.input(p,{yaw:-66*Math.PI/180,pitch:0,right:0,forward:1,run:false})
   m.step(.05,m.now+50)
  }
  assert.ok(p.x>62.6&&p.z< -1107)
  assert.ok(Math.abs(p.y-gardenY(p.x,p.z))<.01)
 })
}
