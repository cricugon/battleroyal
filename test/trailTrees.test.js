import test from 'node:test'
import assert from 'node:assert/strict'
import {canMoveVega,vegaHeight,trailDistance} from '../shared/vega.js'
import {towerClearance} from '../shared/huntTowers.js'
import {poplars,trailTrees,woodTrees,nearbyTrees,nearPoplar,treeLimit,REGROW} from '../shared/poplar.js'

test('Sendas · los árboles dan de cinco a diez maderas según su copa y los chopos conservan diez',()=>{
 assert.ok(poplars.every(t=>treeLimit(t)===10))
 const ordered=trailTrees.slice().sort((a,b)=>a.r-b.r)
 assert.deepEqual([...new Set(ordered.map(treeLimit))],[5,6,7,8,9,10])
 for(const tree of woodTrees)assert.equal(woodTrees[tree.id],tree)
})

test('Sendas · todos los troncos son accesibles a pie sin invadir las pistas ni los claros de caza',()=>{
 for(const t of trailTrees){
  assert.ok(trailDistance(t.x,t.z)>=3.8&&!towerClearance(t.x,t.z))
  assert.ok(canMoveVega(t,t.x,t.z))
  const state={[t.id]:{limit:t.limit,hits:t.limit,at:0}}
  let reached=false
  for(let i=0;i<24;i++){
   const yaw=i*Math.PI/12,x=t.x+Math.sin(yaw)*1.1,z=t.z+Math.cos(yaw)*1.1
   const p={x,y:vegaHeight(x,z),z,yaw}
   if(!canMoveVega(p,x,z)||nearPoplar(p,{},0)!==t)continue
   assert.equal(nearPoplar(p,{},0,true),undefined)
   assert.notEqual(nearPoplar(p,state,REGROW-1),t)
   assert.equal(nearPoplar(p,state,REGROW),t)
   reached=true
   break
  }
  assert.ok(reached,'Sin posición de tala para el árbol '+t.id)
 }
})

test('Sendas · el índice cubre los extremos del alcance y acota los candidatos de cada consulta',()=>{
 for(const t of woodTrees){
  for(const dx of [-1.7,0,1.7])for(const dz of [-1.7,0,1.7]){
   const rows=nearbyTrees(t.x+dx,t.z+dz)
   assert.ok(rows.includes(t))
   assert.ok(rows.length<=12,'Demasiados candidatos junto al árbol '+t.id)
  }
 }
})
