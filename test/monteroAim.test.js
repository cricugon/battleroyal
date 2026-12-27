import test from 'node:test'
import assert from 'node:assert/strict'
import {createMontero,copilotYaw,copilotPitch,copilotEye,copilotWindowClear} from '../shared/montero.js'
import {traceShot,shotDirection,shotAim} from '../shared/ballistics.js'

const pi=Math.PI
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`)

test('La cámara del copiloto mira por la derecha y el tope de giro sigue al coche al cruzar ±π',()=>{
 const car={...createMontero(),yaw:pi/2}
 const eye=copilotEye(car)
 close(eye.x,car.x+.11)
 close(eye.y,car.y+1.48)
 close(eye.z,car.z+.97)
 const dir=shotDirection(copilotYaw(car),0)
 close(dir.x,0)
 close(dir.z,1)
 const arc=80*pi/180
 close(copilotYaw(car,pi+2),pi+arc)
 close(copilotYaw(car,pi-2),pi-arc)
 close(copilotPitch(1.3),pi/4)
 close(copilotPitch(-1.3),-pi/4)
 car.yaw=pi-.01
 const atEdge=copilotYaw(car,copilotYaw(car)-arc)
 car.yaw=-pi+.01
 close(copilotYaw(car,atEdge),atEdge+.02)
})

test('El disparo no puede nacer al otro lado de un muro pegado a la puerta',()=>{
 const car=createMontero(),eye=copilotEye(car)
 assert.equal(copilotWindowClear(car,(x,y,z,dx,dy,dz,max)=>{
  close(x,car.x)
  close(z,car.z)
  close(x+dx*max,eye.x)
  close(y+dy*max,eye.y)
  close(z+dz*max,eye.z)
  return max
 }),true)
 assert.equal(copilotWindowClear(car,()=>.93),false)
})

test('El conductor y el Montero quedan fuera del tiro incluso en los extremos y con dispersión',()=>{
 const car=createMontero(),eye=copilotEye(car)
 const driver={x:car.x,y:car.y,z:car.z,vehicle:car}
 for(const side of [-2,0,2])for(const tilt of [-1,0,1]){
  const shooter={yaw:copilotYaw(car,copilotYaw(car)+side),pitch:copilotPitch(tilt)}
  const free=d=>assert.equal(traceShot(eye,d,30,[driver],[car]).distance,30)
  for(let i=0;i<7;i++)free(shotDirection(shooter.yaw,shooter.pitch,i))
  for(let i=0;i<16;i++){
   const {yaw,pitch}=shotAim(shooter,'smg',1000+75*i,false,()=>.75)
   free(shotDirection(yaw,pitch))
  }
 }
 const victim={x:eye.x-8*Math.cos(car.yaw),y:car.y,z:eye.z+8*Math.sin(car.yaw)}
 const hit=traceShot(eye,shotDirection(copilotYaw(car),0),30,[driver,victim],[car])
 assert.equal(hit.target,victim)
})

test('Cada ventanilla expone a su ocupante y la chapa cubre a los dos',()=>{
 const car={...createMontero(),x:0,y:0,z:0,yaw:0}
 const driver={x:0,y:0,z:0,vehicle:car},copilot={...driver,copilot:true}
 const shoot=(x,y,z,dx,dz)=>traceShot({x,y,z},{x:dx,y:0,z:dz},20,[driver,copilot],[car])
 for(const [sign,person] of [[-1,copilot],[1,driver]]){
  const side=(y,z=.11)=>shoot(sign*7,y,z,-sign,0)
  assert.equal(side(1.46).target,person)
  assert.equal(side(1.46).zone,'head')
  assert.equal(side(1.22).target,person)
  assert.equal(side(1.22).zone,'torso')
  assert.equal(side(.99).target,car)
  assert.equal(side(1.78).target,car)
  assert.equal(side(1.46,-.47).target,car)
  assert.equal(side(1.46,.56).target,car)
 }
 assert.equal(shoot(.405,1.46,7,0,-1).target,driver)
 assert.equal(shoot(-.88,1.46,7,0,-1).target,copilot)
 assert.equal(shoot(-.67,1.22,7,0,-1).target,copilot)
 assert.equal(shoot(0,1.46,7,0,-1).target,null)
})
