import test from 'node:test'
import assert from 'node:assert/strict'
import { Match } from '../dist/match.mjs'
import { ITEMS, EYE_HEIGHT } from '../shared/catalog.js'
import { addShotHit, vehicleFallHit } from '../shared/ballistics.js'
import { proneLength } from '../shared/stance.js'

// Línea de tiro despejada en el eje +X. El desplazamiento Z cambia el
// lado del golpe sin alterar el giro del que dispara ni el de la víctima.
function scene(weapon='sniper',duel=false){
 const m=new Match({now:10000,crowd:false})
 const shooter=m.join({id:'a',name:'Ana'},'pc',duel?'red':undefined)
 const victim=m.join({id:'b',name:'Luis'},'pc',duel?'blue':undefined)
 Object.assign(shooter,{x:-245,z:-900,y:100,weapons:[{id:weapon,mag:ITEMS[weapon].mag},null]})
 Object.assign(victim,{x:-240,z:-900,y:100,yaw:0,shieldUntil:0})
 function shoot(height){
  m.now+=ITEMS[weapon].interval
  m.action(shooter,{type:'fire',yaw:-Math.PI/2,pitch:Math.atan2(height-EYE_HEIGHT,5),
   fallHit:{zone:'head',angle:32,side:-20,power:25}})
 }
 return {m,shooter,victim,shoot}
}

test('La caída conserva la zona y dirección del impacto letal en ambos modos hasta reaparecer',()=>{
 for(const [zone,height] of [['head',1.64],['torso',1.12],['legs',.55],['feet',.1]]){
  const {m,victim,shoot}=scene('sniper',zone==='feet'||zone==='torso')
  victim.hp=31
  shoot(height)
  assert.ok(victim.dead)
  const hit=m.publicState(victim).fallHit
  assert.equal(hit.zone,zone)
  assert.ok(Math.abs(hit.angle-Math.PI/2)<.001)
  assert.equal(Math.abs(hit.side),0)
  assert.equal(hit.power,1)
  assert.deepEqual(m.privateState(victim).fallHit,hit)
  m.step(.025,victim.respawnAt)
  assert.ok(!victim.dead && !victim.fallHit)
  assert.ok(!('fallHit' in m.publicState(victim)))
 }
})

test('Protección, heridas y chaleco no anticipan la caída y un tiro descentrado invierte el giro',()=>{
 for(const sign of [-1,1]){
  const {m,shooter,victim,shoot}=scene('pistol')
  victim.shieldUntil=m.now+ITEMS.pistol.interval+1
  shoot(1.62)
  victim.armor=ITEMS.vest.value
  shoot(1.2)
  shoot(1.2)
  assert.equal(victim.hp,87)
  assert.ok(!('fallHit' in m.privateState(victim)))
  victim.z+=sign*.15
  shoot(1.62)
  const {side,power}=m.publicState(victim).fallHit
  assert.ok(side*sign>.7 && Math.abs(side)<=1)
  assert.ok(power>0 && power<1)
  assert.equal(shooter.kills,1)
 }
})

test('El giro de un jugador tumbado se mide respecto a la zona que recibe el tiro',()=>{
 const prone={x:0,z:0,yaw:0,posture:2},d={x:1,z:0}
 for(const [zone,z] of [['head',0],['torso',.47],['legs',1.07],['feet',proneLength]]){
  const hits=new Map()
  addShotHit(hits,ITEMS.rifle,{x:-5,z},d,prone,zone,5)
  assert.equal(Math.abs(hits.get(prone).fallHit.side),0)
 }
})

test('Un cartucho da un único impulso por víctima y la potencia se atenúa con la distancia',()=>{
 const hits=new Map(),a={x:0,z:0},b={x:1,z:0},o={x:0,z:5},d={x:0,z:-1}
 addShotHit(hits,ITEMS.shotgun,o,d,a,'torso',5)
 const initial=hits.get(a).fallHit.power
 addShotHit(hits,ITEMS.shotgun,o,d,b,'legs',30)
 assert.ok(hits.get(b).fallHit.power<initial)
 d.x=.02
 addShotHit(hits,ITEMS.shotgun,o,d,a,'head',5)
 const hit=hits.get(a)
 assert.ok(hit.fallHit.power>initial && hit.fallHit.power<=1)
 assert.equal(hit.fallHit.zone,'head')
 assert.ok(hit.fallHit.side<0)
 assert.equal(hit.torso,17)
 assert.equal(hit.amount,43)
 const {m,shooter,victim,shoot}=scene('shotgun')
 shoot(1.2)
 assert.equal(shooter.kills,1)
 assert.equal(m.publicState(victim).fallHit.power,1)
})

test('Los peatones reciben el mismo impacto balístico y el atropello respeta la marcha atrás',()=>{
 const {m,shooter,victim,shoot}=scene()
 const pedestrian={x:victim.x,y:victim.y,z:victim.z,hp:100,id:0}
 victim.z+=8
 const deaths=[]
 m.traffic={actors:[pedestrian],panic(){},kill(id,hit){deaths.push({id,hit})}}
 shoot(1.2)
 assert.equal(deaths.length,1)
 assert.equal(deaths[0].hit.zone,'torso')
 assert.equal(deaths[0].hit.power,1)
 assert.equal(shooter.kills,0)
 const car=shooter.vehicle={x:victim.x,z:victim.z+1,yaw:0,speed:-4}
 m.runOver(shooter,victim,100)
 const hit=m.publicState(victim).fallHit
 assert.equal(hit.zone,'legs')
 assert.ok(Math.cos(hit.angle)<-.99)
 assert.ok(Math.cos(vehicleFallHit({...car,speed:4},victim).angle)>.99)
})
