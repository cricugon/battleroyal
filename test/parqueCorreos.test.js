import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {parkPaths,stoneWalls,ironFence,parkTrees,seats,lanterns,board,sculpture} from '../shared/parqueCorreos.js'

const mid=([x,z],[a,b])=>[(x+a)/2,(z+b)/2]
function walk(p,[x,z]){
 map.moveStep(p,x-p.x,z-p.z)
 assert.ok(Math.hypot(p.x-x,p.z-z)<.001,`Paseo cortado antes de ${x}, ${z}`)
}

test('Desde Correos se entra andando y se puede dar la vuelta completa al parque',()=>{
 const p={x:124,z:-1008.3}
 for(const [a,,,d] of parkPaths)walk(p,mid(a,d))
 const [a,,,d]=parkPaths[0]
 walk(p,mid(a,d))
 walk(p,[124,-1008.3])
 for(const [x,z] of [...parkTrees,...seats,...lanterns,board,sculpture]){
  assert.ok(map.blocked(x,z,.1),`Falta obstáculo en ${x}, ${z}`)
 }
})

test('Correos · el pretil y la verja cierran la parcela y dejan paso por delante',()=>{
 for(const [x,z,X,Z,h] of [...stoneWalls.slice(2,11),...ironFence.slice(0,13)]){
  const len=Math.hypot(X-x,Z-z),dx=(z-Z)/len,dz=(X-x)/len
  const a=(x+X)/2,b=(z+Z)/2
  assert.ok(map.blocked(a,b,.01))
  const u=a-dx*.65,v=b-dz*.65
  assert.ok(map.canMove({},u,v))
  const ray=k=>map.rayLimit(u,map.ground(a,b)+k,v,dx,0,dz,1)
  assert.ok(ray(h-.15)<.65)
  assert.equal(ray(h+.15),1)
 }
})
