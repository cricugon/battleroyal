import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import map from '../tools/mapa.cjs'

const fences=JSON.parse(readFileSync(new URL('../geo/fences.json',import.meta.url)))

test('Desde Mayor se puede recorrer la explanada de la fuente hasta las portadas',()=>{
 for(const roam of [false,true]){
  const p={x:91.6,z:-834.7}
  let height=map.floorY(p)
  for(let i=0;i<120;i++){
   assert.ok(map.moveStep(p,3.4/120,-.1,null,roam))
   const next=map.floorY(p)
   assert.ok(Math.abs(next-height)<.04)
   height=next
  }
  assert.ok(Math.hypot(p.x-95,p.z+846.7)<.001)
  assert.ok(!map.canMove(p,95,-847.41,roam))
  for(let x=92.65;x<=96.35;x+=.1)assert.ok(map.canMove(p,x,-845.66,roam))
 }
 const door=map.rayLimit(95,map.ground(95,-843)+1.4,-843,0,0,-1,8)
 assert.ok(door>4.2&&door<4.4)
})

test('El murete separa la explanada baja de Correos y enlaza con la cochera',()=>{
 const gate=fences.find(q=>q.correos==='cochera')
 const high=fences.find(q=>q.correos==='barandilla')
 const low=fences.find(q=>q.correos==='barandillaBaja')
 assert.deepEqual(gate.pts[1],high.pts[0])
 assert.deepEqual(high.pts[1],low.pts[0])
 for(const {pts:[[x,z],[a,b]]} of [gate,high,low]){
  for(let i=0;i<=40;i++)assert.ok(map.blocked(x+(a-x)*i/40,z+(b-z)*i/40,.1))
 }
 const y=map.floorY({x:95,z:-845})
 assert.ok(map.floorY({x:98,z:-845})-y>.55)
 assert.ok(map.rayLimit(95,y+.48,-845,1,0,0,4)<2.1)
 assert.equal(map.rayLimit(95,y+2,-845,1,0,0,4),4)
})
