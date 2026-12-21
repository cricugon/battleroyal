import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Match} from '../dist/match.mjs'

const {roads}=JSON.parse(readFileSync(new URL('../data.json',import.meta.url)))

test('Ambas escaleras enlazan con Calle Mayor bajo la N-322 en los dos sentidos',()=>{
 const match=new Match({crowd:false})
 const player=match.join({id:'1',name:'Paseante'})
 const paths=roads.filter(r=>r.type==='steps'&&r.pts.at(-1)[0]===-61.15).map(r=>r.pts)
 assert.equal(paths.length,2)
 for(const path of paths){
  const [x,z]=path[0]
  Object.assign(player,{x,z,tunnel:false,vx:0,vz:0})
  match.step(0,match.now)
  const high=player.y
  for(const direction of [path,[...path].reverse()]){
   for(const [a,b] of direction.slice(1)){
    const distance=()=>Math.hypot(player.x-a,player.z-b)
    for(let i=0;i<200&&distance()>.14;i++){
     const yaw=Math.atan2(player.x-a,player.z-b)
     match.input(player,{yaw,pitch:0,right:0,forward:1})
     const prev=player.y
     match.step(.025,match.now+25)
     assert.ok(Math.abs(player.y-prev)<.14,'Salto de cota en la escalera')
    }
    assert.ok(distance()<=.14,'Acceso obstruido')
   }
   if(direction===path){
    assert.equal(player.tunnel,true)
    assert.ok(high-player.y>2)
   }
  }
  assert.equal(player.tunnel,false)
  assert.ok(Math.abs(player.y-high)<.08)
 }
})

test('El tablero de la carretera y la calle inferior son dos superficies distintas',()=>{
 const shots=[]
 const match=new Match({crowd:false,emit:(event,data)=>{if(event==='shot')shots.push(data)}})
 const player=match.join({id:'1',name:'Paseante'})
 Object.assign(player,{x:-68.59,z:-985.895,tunnel:false})
 match.step(0,match.now)
 const deck=player.y
 player.tunnel=true
 match.step(0,match.now)
 assert.ok(deck-player.y>3)
 player.weapons[0]={id:'pistol',mag:2}
 match.action(player,{type:'fire',yaw:0,pitch:1.45})
 assert.equal(shots.length,1)
 const hit=shots[0].endY
 assert.ok(hit>player.y+2.2&&hit<deck-.2,'El disparo debe detenerse en el techo del paso')

 // En el carril oeste el antiguo techo horizontal sobresalía del asfalto.
 Object.assign(player,{x:-71.92,z:-988.11,tunnel:false})
 match.step(0,match.now+1000)
 match.action(player,{type:'fire',yaw:0,pitch:-1.45})
 assert.equal(shots.length,2)
 assert.ok(Math.abs(shots[1].endY-player.y)<.09,'El tablero debe quedar bajo la calzada')
})
