import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {EYE_HEIGHT,ITEMS,load} from '../shared/catalog.js'
import {nextShotAt,shotDamage,traceShot,shotAim,recoilOffset,shotDirection} from '../shared/ballistics.js'
import {markHit} from '../hitMarker.js'

// Keep the line of sight above the roofs for range tests. No physics
// step is needed between shots unless testing the actual automatic fire.
function scene(id='pistol',distance=8){
 const shots=[],wounds=[]
 const m=new Match({now:5000,crowd:false,
  emit:(event,v)=>{if(event==='shot')shots.push(v)},
  tell:(p,event,v)=>{if(event==='wound')wounds.push(v)}})
 const a=m.join({id:'a',name:'Ana'}),b=m.join({id:'b',name:'Bruno'})
 Object.assign(a,{x:-245,z:-900,y:100,weapons:[{id,mag:ITEMS[id].mag},null]})
 Object.assign(b,{x:a.x+distance,z:a.z,y:a.y,shieldUntil:0})
 const fire=(height,extra={})=>{
  m.now+=ITEMS[id].interval
  m.action(a,{type:'fire',yaw:-Math.PI/2,pitch:Math.atan2(height-EYE_HEIGHT,distance),...extra})
  return shots.at(-1)
 }
 return {m,a,b,fire,shots,wounds}
}

test('El servidor distingue cabeza, torso, piernas y pies y no admite daño enviado por el cliente',()=>{
 for(const distance of [.5,1,2,8])for(const [height,damage,zone] of [[1.63,102,'head'],[1.2,34,'torso'],[.51,21,'legs'],[.08,11,'feet']]){
  const {b,fire,wounds}=scene('pistol',distance)
  const shot=fire(height,{damage:999,zone:'head',weapon:'sniper',headshot:true})
  assert.equal(shot.hit,true)
  assert.equal(shot.zone,zone,'a '+distance+' m, altura '+height)
  assert.equal(!!shot.headshot,height===1.63)
  assert.equal(b.hp,Math.max(0,100-damage))
  assert.equal(wounds[0].damage,damage)
  assert.equal(b.dead,height===1.63)
 }
})

test('La mira marca la zona que confirma el servidor y no muestra aciertos con protección de reaparición',()=>{
 let red
 const marker={dataset:{},classList:{toggle:(key,state)=>{red=state}}}
 for(const [height,label] of [[1.62,'Cabeza'],[.11,'Pie'],[.5,'Pierna'],[1.1,'Torso']]){
  const {fire}=scene()
  markHit(marker,fire(height).zone)
  assert.equal(marker.dataset.zone,label)
  assert.equal(red,label==='Cabeza')
 }
 const {b,fire}=scene()
 b.shieldUntil=9000
 const shot=fire(1.62)
 assert.equal(shot.hit,false)
 assert.equal(shot.zone,undefined)
 assert.equal(shot.headshot,undefined)
 assert.equal(b.hp,100)
})

test('La zona de cabeza es más estrecha que los hombros y respeta la altura del salto',()=>{
 const origin={x:0,y:EYE_HEIGHT,z:0},d=shotDirection(0,0)
 const victim={x:.25,y:0,z:-8}
 assert.equal(traceShot(origin,d,20,[victim],[]).target,null)
 victim.y=.4
 assert.equal(traceShot(origin,d,20,[victim],[]).zone,'torso')
 assert.equal(traceShot(origin,d,6,[victim],[]).target,null)
})

test('Arquillo · se apunta al pescador sentado y no al centro del hidropedal',()=>{
 const origin={x:-4000,y:0,z:-4000}
 for(const state of [{fishing:{kind:'angling'}},{fishing:{kind:'fishing',boardedAt:100}},{pedal:{dock:0}}]){
  for(const yaw of [0,Math.PI/2,Math.PI,-.72]){
   const rider={...origin,...state,yaw}
   const c=Math.cos(yaw),s=Math.sin(yaw)
   const aim=(side,y,limit=20)=>traceShot({x:origin.x+side*c+8*s,y,z:origin.z-side*s+8*c},
    {x:-s,y:0,z:-c},limit,[rider],[])
   assert.equal(aim(.39,1.43).zone,'head')
   assert.equal(aim(.39,.96).zone,'torso')
   assert.equal(aim(.39,.47).zone,'legs')
   assert.equal(aim(.39,1.68).target,null)
   assert.equal(aim(0,.96).target,null)
   assert.equal(aim(-.39,.96).target,null)
   assert.equal(aim(.39,.96,6).target,null)
  }
 }
 const standing={...origin,yaw:0,fishing:{kind:'fishing',phase:'ride'}}
 assert.equal(traceShot({...origin,y:1.65,z:origin.z+8},shotDirection(0,0),20,[standing],[]).zone,'head')
})

test('Arquillo · se puede distinguir a los dos ocupantes del hidropedal al apuntar desde tierra',()=>{
 for(const yaw of [0,Math.PI/2,-1.7])for(const field of ['pedal','fishing']){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const crew=[false,true].map(passenger=>({x:-4000,y:0,z:-4000,yaw,[field]:{kind:'angling',passenger}}))
  const hit=side=>traceShot({x:-4000+side*c+12*s,y:1.04,z:-4000-side*s+12*c},{x:-s,y:0,z:-c},20,crew,[]).target
  assert.equal(hit(.39),crew[0])
  assert.equal(hit(-.39),crew[1])
  assert.equal(hit(0),null)
 }
})

test('Las seis armas pierden potencia con la distancia y dejan de impactar fuera de alcance',()=>{
 for(const [id,g] of Object.entries(ITEMS)){
  if(g.type!=='weapon'||!g.mag)continue
  assert.equal(shotDamage(g,'torso',g.effective),g.damage)
  assert.ok(shotDamage(g,'torso',g.range)<g.damage)
  assert.equal(shotDamage(g,'head',g.range+.001),0)
  const outside=scene(id,g.range+2)
  assert.equal(outside.fire(1.2).hit,false,id)
  assert.equal(outside.b.hp,100)
  const inside=scene(id,g.range-2)
  assert.equal(inside.fire(1.2).hit,true,id)
  assert.ok(inside.b.hp>100-g.damage&&inside.b.hp<100,id)
 }
 assert.equal(scene('pistol',150).fire(1.62).hit,false)
 assert.equal(scene('sniper',150).fire(1.2).kill,true)
 assert.equal(scene('smg').fire(1.62).kill,false)
})

test('El blindaje protege solo el torso y conserva su tipo y peso hasta agotarse',()=>{
 const {m,b,fire,wounds}=scene()
 b.bag.plate=1
 m.action(b,{type:'use',item:'plate'})
 fire(1.2)
 assert.equal(b.hp,100)
 assert.equal(wounds[0].absorbed,34)
 assert.equal(b.armor,46)
 assert.equal(m.publicState(b).plate,true)
 assert.equal(load(b),ITEMS.plate.weight)
 fire(.08)
 assert.equal(b.hp,89)
 assert.equal(b.armor,46)
 fire(1.2)
 fire(1.2)
 assert.equal(b.hp,67)
 assert.equal(b.armor,0)
 assert.equal(load(b),0)
 assert.ok(!m.publicState(b).plate)
 const full=scene()
 full.b.armor=80
 assert.equal(full.fire(1.64).kill,true)
})

test('El cartucho suma solo los perdigones que impactan y produce una sola herida',()=>{
 const close=scene('shotgun',5),far=scene('shotgun',24)
 assert.equal(close.fire(1.2).kill,true)
 assert.equal(close.a.kills,1)
 assert.equal(close.wounds.length,1)
 assert.equal(close.wounds[0].damage,119)
 assert.equal(far.fire(1.2).kill,false)
 assert.ok(far.b.hp>80&&far.b.hp<100)
})

test('El subfusil requiere cuatro impactos cercanos al torso y el francotirador uno',()=>{
 const {b,fire}=scene('smg')
 for(const hp of [75,50,25,0]){
  assert.equal(fire(1.2).kill,hp===0)
  assert.equal(b.hp,hp)
 }
 assert.equal(scene('sniper').fire(1.2).kill,true)
})

test('El fusil normal deja de eliminar de un solo tiro a la cabeza a media y larga distancia',()=>{
 assert.equal(scene('rifle',8).fire(1.62).kill,true)
 for(const d of [23,45,65,100,140]){
  const {b,fire}=scene('rifle',d)
  const shot=fire(1.62)
  assert.equal(shot.headshot,true)
  assert.ok(b.hp>0&&b.hp<100)
 }
 assert.equal(scene('marksman',65).fire(1.62).kill,true)
 assert.equal(scene('marksman',100).fire(1.62).kill,false)
 assert.equal(scene('marksman',150).fire(1.62).kill,false)
 assert.equal(scene('sniper',150).fire(1.62).kill,true)
})

test('La ráfaga desvía el rayo del servidor aunque se pulse varias veces y se envíe siempre el mismo ángulo',()=>{
 for(const id of ['rifle','smg']){
  const {m,a,b,fire}=scene(id,48)
  b.shieldUntil=m.now+10000
  const first=fire(1.62)
  assert.equal(first.endY,first.y)
  const start=a.recoil
  m.action(a,{type:'fire',yaw:-Math.PI/2,pitch:0})
  assert.equal(a.recoil,start,'un disparo rechazado no añade retroceso')
  const second=fire(1.62,{recoil:null})
  assert.ok(second.endY>second.y)
  assert.ok(second.recoil.pitch>first.recoil.pitch)
  let last
  for(let i=0;i<10;i++)last=fire(1.62,{recoil:null})
  assert.ok(last.endY-last.y>2)
  assert.ok(last.recoil.pitch>second.recoil.pitch)
  assert.equal(a.pitch,0)
  m.now+=500
  const recovered=fire(1.62)
  assert.equal(recovered.endY,recovered.y)
  assert.deepEqual(recovered.recoil,first.recoil)
 }
})

test('La mira sigue el retroceso vertical y lateral, estabilizado al apuntar y bajar la postura',()=>{
 for(const id of ['rifle','smg']){
  const dt=ITEMS[id].interval
  function burst(aim=false,posture=0){
   const actor={yaw:0,pitch:0,posture}
   for(let i=0;i<12;i++){
    const now=i*dt
    const expected=recoilOffset(actor.recoil,now)
    assert.deepEqual(shotAim(actor,id,now,aim,()=>0),expected)
   }
   return actor.recoil
  }
  const full=burst(),aim=burst(true),low=burst(true,1),prone=burst(true,2)
  assert.notEqual(full.yaw,0)
  assert.ok(full.pitch>aim.pitch&&aim.pitch>low.pitch&&low.pitch>prone.pitch&&prone.pitch>0)
  const half=recoilOffset(full,full.at+dt+165)
  assert.ok(half.pitch<full.pitch&&half.pitch>0)
  assert.deepEqual(recoilOffset(full,full.at+500),{yaw:0,pitch:0})
 }
})

test('Las ráfagas mantienen su cadencia con pasos de 25, 40 y 50 ms sin acumular disparos tras pausas',()=>{
 for(const tick of [25,40,50])for(const id of ['smg','rifle']){
  const {m,a,shots}=scene(id)
  Object.assign(a,m.spawns[0])
  const start=m.now
  for(let elapsed=0;elapsed<=1000;elapsed+=tick){
   m.input(a,{yaw:0,pitch:1,forward:0,right:0,firing:true})
   m.step(tick/1000,start+elapsed)
  }
  assert.equal(shots.length,1+Math.floor(1000/ITEMS[id].interval))
  assert.equal(a.weapons[0].mag,ITEMS[id].mag-shots.length)
  const interval=ITEMS[id].interval
  assert.equal(nextShotAt(1000,500,interval,true),1000+interval)
  assert.equal(nextShotAt(1000,980,interval,false),1000+interval)
 }
})

test('Los peatones comparten su salud entre disparos y atropellos y no otorgan bajas',()=>{
 const {m,a,b,fire}=scene()
 const pedestrian={x:b.x,y:b.y,z:b.z,id:0,hp:100}
 b.z+=10
 m.traffic={actors:[pedestrian],panic(){},kill(id){assert.equal(id,0);pedestrian.dead=true}}
 assert.ok(fire(1.2).hit)
 assert.equal(pedestrian.hp,66)
 m.runOver(a,pedestrian,35)
 assert.equal(pedestrian.hp,31)
 assert.ok(fire(1.2).hit)
 assert.ok(pedestrian.dead)
 assert.equal(a.kills,0)
})
