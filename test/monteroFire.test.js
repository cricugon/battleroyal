import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {copilotEye,copilotYaw} from '../shared/montero.js'
import {plots} from '../shared/vega.js'

function setup(){
 const shots=[]
 const m=new Match({now:100000,crowd:false,emit:(name,event)=>{if(name==='shot')shots.push(event)}})
 const car=m.montero
 Object.assign(car,{x:4000,z:plots[0].gate.z,y:0,yaw:Math.PI/2})
 const join=id=>{
  const p=m.join({id:id.repeat(24),name:id,huntUnlocked:true},'pc')
  return Object.assign(p,{weapons:[{id:'pistol',mag:12},{id:'rifle',mag:30},{id:'knife'}],
   slot:0,holstered:false,shieldUntil:0,armor:0,hp:100})
 }
 const driver=join('a'),passenger=join('b'),target=join('c')
 m.mount(driver,car)
 m.mount(passenger,car)
 const o=copilotEye(car)
 Object.assign(target,{x:o.x,y:0,z:o.z+10,deck:null})
 const fire=(p,yaw=copilotYaw(car),pitch=-.022)=>m.action(p,{type:'fire',yaw,pitch})
 return {m,shots,car,driver,passenger,target,o,fire}
}

test('El disparo del copiloto nace en la ventanilla y alcanza al rival, el conductor no dispara',()=>{
 const {shots,car,driver,passenger,target,o,fire}=setup()
 fire(driver)
 assert.equal(shots.length,0)
 assert.equal(driver.weapons[0].mag,12)
 car.speed=9
 fire(passenger)
 assert.equal(shots.length,1)
 const shot=shots[0]
 assert.equal(shot.vehicle,car.id)
 assert.equal(shot.id,passenger.id)
 for(const axis of ['x','y','z'])assert.equal(shot[axis],o[axis])
 assert.equal(shot.hit,true)
 assert.equal(shot.zone,'torso')
 assert.ok(target.hp<100)
 assert.equal(driver.hp,100)
 assert.equal(passenger.weapons[0].mag,11)
 fire(passenger)
 assert.equal(shots.length,1)
})

test('Un ángulo enviado hacia el interior se limita y la ráfaga termina al soltar el gatillo',()=>{
 const {m,shots,car,driver,passenger:p,fire,o}=setup()
 m.action(p,{type:'equip',slot:1})
 fire(p,0,1.4)
 assert.ok(shots[0].endZ>o.z)
 assert.equal(p.pitch,Math.PI/4)
 const input={yaw:copilotYaw(car),pitch:0,forward:1,right:1,firing:true}
 m.input(p,input)
 for(let i=0;i<10;i++)m.step(.025,m.now+25)
 assert.equal(shots.length,3)
 assert.equal(car.speed,0)
 assert.equal(driver.hp,100)
 m.input(p,{...input,firing:false})
 m.step(.025,m.now+130)
 assert.equal(shots.length,3)
 m.action(p,{type:'equip',slot:2})
 fire(p)
 assert.equal(shots.length,3)
})
