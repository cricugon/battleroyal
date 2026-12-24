import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeWeapon} from '../sidearm.js'
import {PUFFS,SMOKE_MS,smokingPhase} from '../shared/smoking.js'

function meshes(scene){
 const result=new Map()
 scene.traverseVisible(node=>{if(node.isMesh)result.set(node.name,node)})
 return result
}

test('El mechero se apaga tras el encendido y siguen tres caladas separadas',()=>{
 assert.equal(smokingPhase(0).raise,0)
 assert.equal(smokingPhase(1380).flame,1)
 assert.equal(PUFFS.length,3)
 for(const [index,t] of PUFFS.entries()){
  assert.equal(smokingPhase(t).lips,1)
  assert.equal(smokingPhase(t).draw,1)
  assert.equal(smokingPhase(t+640).lips,0)
  assert.equal(smokingPhase(t+640).burn,index+1)
  assert.equal(smokingPhase(t+640).flame,0)
 }
 assert.equal(smokingPhase(SMOKE_MS).raise,0)
})

test('La cámara del arma enseña el mechero en zona segura y retira ambas manos al acabar',()=>{
 const gun=makeWeapon()
 gun.setWeapon('knife')
 for(const kind of ['cigarette','cigar']){
  for(const aspect of [.44,1.77,2.18]){
   const pose=(elapsed,hidden=true)=>{
    gun.update(.016,aspect,1,.65,0,0,0,0,null,null,hidden,null,{kind,elapsed})
    return meshes(gun.scene)
   }
   const lighting=pose(1410)
   assert.ok(!lighting.has('knife'))
   for(const name of [kind,'flame','lighter','smoking-glove','lighter-glove','ember']){
    const mesh=lighting.get(name)
    const v=mesh.localToWorld(new Vector3()).project(gun.camera)
    assert.ok(Math.abs(v.x)<1&&Math.abs(v.y)<1,name)
   }
   const length=lighting.get(kind).scale.z
   const smoke=pose(2600)
   assert.ok(!smoke.has('lighter'))
   assert.ok(!smoke.has('flame'))
   assert.ok(smoke.get(kind).scale.z<length)
   assert.ok(smoke.get('smoke').geometry.instanceCount>13)
   assert.equal(pose(SMOKE_MS).size,0)
   assert.ok(pose(SMOKE_MS,false).has('knife'))
  }
 }
})
