import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {makeWeapon} from '../sidearm.js'
import {knifeModel,meleePhase} from '../firstPersonMelee.js'

function visible(gun,name){
 const result=[]
 gun.scene.traverseVisible(node=>{
  if(node.isMesh&&(!name||node.name===name))result.push(node)
 })
 return result
}

test('Los puños alternan, recogen el brazo y se ocultan al equipar un arma',()=>{
 const gun=makeWeapon()
 gun.setWeapon('fists')
 const hands=visible(gun,'closed-hand')
 assert.equal(hands.length,2)
 const guard=hands.map(h=>h.position.clone())
 for(const left of [false,true]){
  for(const age of [.16,.5]){
   gun.update(0,1.77,0,0,0,0,0,0,null,null,false,{weapon:'fists',age,left})
   for(const [i,h] of hands.entries()){
    if(age===.5)assert.deepEqual(h.position,guard[i])
    else assert.equal(h.position.z<-500,left===(guard[i].x<0))
   }
  }
 }
 gun.setWeapon('pistol')
 assert.equal(visible(gun,'closed-hand').length,0)
 assert.equal(visible(gun,'trigger-hand').length,1)
 gun.setWeapon(null)
 assert.equal(visible(gun).length,0)
})

test('El cuchillo despeja la mira en reposo y coincide con ella al golpear también en vertical',()=>{
 const gun=makeWeapon()
 gun.setWeapon('knife')
 const [blade]=visible(gun,'knife')
 assert.equal(blade.geometry,knifeModel().geometry)
 for(const aspect of [.45,.75,1.33,1.78,2.1]){
  for(const age of [0,.16,1]){
   gun.update(0,aspect,0,0,0,0,0,0,null,null,false,{weapon:'knife',age,kill:true})
   const tip=blade.localToWorld(new Vector3(0,218,2)).project(gun.camera)
   if(age===.16)assert.ok(Math.hypot(tip.x,tip.y)<.02)
   else assert.ok(tip.x>.18&&tip.x<1)
  }
 }
 const phase=kill=>meleePhase('knife',{weapon:'knife',age:.4,kill})
 assert.ok(phase(true).reach>phase(false).reach)
 assert.ok(phase(true).twist>phase(false).twist)
 gun.setWeapon('fists')
 assert.equal(visible(gun,'knife').length,0)
 gun.update(0,1.77,0,0,0,0,0,0,null,null,true)
 assert.equal(visible(gun).length,0)
})
