import test from 'node:test'
import assert from 'node:assert/strict'
import map from '../tools/mapa.cjs'
import {Match} from '../dist/match.mjs'
import {palms,fountain,patioFences} from '../shared/casaRoja.js'
import {START,START_RADIUS,atPatio} from '../shared/housing.js'

test('Mayor 31 · el halo queda despejado y las tres palmeras y la fuente dan cobertura a su altura',()=>{
 assert.equal(palms.length,3)
 const [fx,fz,r,top]=fountain
 for(const roam of [false,true]){
  assert.ok(map.canMove(START,START.x,START.z,roam))
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16
   assert.ok(map.canMove(START,START.x+START_RADIUS*Math.cos(a),START.z+START_RADIUS*Math.sin(a),roam))
  }
  for(const [x,z,height] of [...palms,[fx,fz,top]]){
   assert.ok(!map.canMove(START,x,z,roam))
   // Mirar hacia cada objeto desde el lado del halo, sin cruzar la valla.
   const d=Math.hypot(x-START.x,z-START.z),dx=(x-START.x)/d,dz=(z-START.z)/d
   const shot=h=>map.rayLimit(x-dx*1.5,map.ground(x,z)+h,z-dz*1.5,dx,0,dz,1.5,!roam)
   assert.ok(shot(height/2)<1.5)
   assert.equal(shot(height+.25),1.5)
  }
  // Fuera de la columna, un tiro a media altura debe pasar sobre la pila.
  const across=h=>map.rayLimit(fx-r*.6,map.ground(fx,fz)+h,fz-1.5,0,0,1,1.5,!roam)
  assert.ok(across(.25)<1.5)
  assert.equal(across(top/2),1.5)
 }
})

test('Los dos portones del patio siguen permitiendo saltar y llegar a pie al punto de inicio',()=>{
 const gates=patioFences.filter(f=>f.type==='gate')
 assert.equal(gates.length,2)
 for(const {pts:[[x,z],[a,b]]} of gates){
  const len=Math.hypot(a-x,b-z),dx=(b-z)/len,dz=(x-a)/len
  for(const team of [undefined,'blue']){
   const m=new Match({crowd:false})
   const p=m.join({id:'1',name:'Ana'},'pc',team)
   Object.assign(p,{x:(x+a)/2-.76*dx,z:(z+b)/2-.76*dz,yaw:Math.atan2(-dx,-dz),pitch:0})
   m.action(p,{type:'jump'})
   assert.ok(p.vault)
   for(let i=0;i<45;i++)m.step(.025,m.now+25)
   assert.ok(!p.vault)
   for(let i=0;i<120&&!atPatio(p);i++){
    m.input(p,{yaw:Math.atan2(p.x-START.x,p.z-START.z),pitch:0,forward:1,right:0})
    m.step(.025,m.now+25)
   }
   assert.ok(atPatio(p)&&!p.housing)
   m.action(p,{type:'housingStart'})
   assert.equal(p.housing?.phase,team?undefined:'intro')
  }
 }
})
