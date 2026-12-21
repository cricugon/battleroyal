import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {AIR_RADIUS, AIR_DELAY, UAV_DURATION, DOG_DURATION} from '../shared/streaks.js'
import {load} from '../shared/catalog.js'

function duel(teams=true){
 const log=[],m=new Match({now:100000,crowd:false,emit:(event,v)=>log.push({event,...v})})
 const join=(id,team)=>m.join({id,name:id},'pc',teams?team:undefined)
 const a=join('Alba','blue'),b=join('Berta','blue')
 const c=join('Carlos','red'),d=join('Diana','red')
 const plaza=m.spawns[0]
 const teleport=(p,x=0,z=0)=>{
  if(p.dead)m.spawn(p)
  Object.assign(p,plaza,{shieldUntil:0,x:plaza.x+x,z:plaza.z+z})
 }
 function kill(n,owner=a,target=c){
  for(let i=0;i<n;i++){
   teleport(target)
   assert.ok(m.damage(target,owner,'pistol'))
   assert.ok(target.dead)
  }
 }
 const advance=ms=>m.step(0,m.now+ms)
 const air={type:'airstrike',x:plaza.x,z:plaza.z}
 return {m,log,a,b,c,d,kill,teleport,advance,air}
}

test('Las rachas son exclusivas del duelo y el servidor rechaza activaciones sin recompensa',()=>{
 for(const team of [false,true]){
  const {m,a,kill,air}=duel(team)
  if(!team)kill(7)
  m.action(a,{type:'uav'})
  m.action(a,air)
  assert.ok(!m.privateState(a).uav)
  assert.ok(!m.streaks?.strikes.length)
  assert.ok(!m.streaks?.packs.size)
  assert.ok(!m.publicState(a).streak)
  if(!team)assert.equal(a.streak,undefined)
 }
})

test('Un UAV por racha, solo para el equipo y durante 60 s. Morir reinicia la cuenta, no las reservas',()=>{
 const {m,a,b,c,d,kill,advance,teleport}=duel()
 kill(2)
 assert.equal(a.uavs,0)
 kill(1)
 assert.equal(a.uavs,1)
 kill(1,d,a)
 assert.equal(a.streak,0)
 m.action(a,{type:'uav'})
 assert.equal(a.uavs,1)
 teleport(a)
 kill(4)
 assert.equal(a.uavs,2)
 assert.equal(a.airstrikes,0)
 m.action(a,{type:'uav'})
 m.action(a,{type:'uav'})
 assert.equal(a.uavs,1)
 for(const p of [a,b])assert.equal(m.privateState(p).uav,60000)
 for(const p of [c,d])assert.equal(m.privateState(p).uav,0)
 m.disconnect(a)
 assert.equal(m.join(a),a)
 advance(UAV_DURATION-1)
 assert.equal(m.privateState(b).uav,1)
 advance(1)
 assert.equal(m.privateState(a).uav,0)
 m.action(a,{type:'uav'})
 assert.equal(a.uavs,0)
 assert.equal(m.privateState(b).uav,60000)
})

test('Bombardeo a los 5 s con radio de 16 m. Se puede escapar y solo daña rivales al impactar',()=>{
 const {m,a,b,c,d,air,advance,teleport,kill,log}=duel()
 kill(5)
 assert.equal(a.airstrikes,1)
 for(const x of [null,'9',NaN,Infinity,-500])m.action(a,{...air,x})
 assert.equal(a.airstrikes,1)
 for(const p of [a,b,c])teleport(p)
 teleport(d,30)
 d.armor=80
 m.action(a,air)
 m.action(a,air)
 assert.equal(a.airstrikes,0)
 assert.equal(m.streaks.strikes.length,1)
 assert.equal(m.streaks.state(m.now).strikes[0].remaining,5000)
 advance(AIR_DELAY-1)
 assert.equal(c.dead,false)
 teleport(c,AIR_RADIUS+.1)
 teleport(d,-AIR_RADIUS+.1)
 advance(1)
 assert.ok(d.dead)
 assert.ok(!a.dead&&!b.dead&&!c.dead)
 assert.equal(a.streak,6)
 assert.equal(a.kills,6)
 assert.equal(d.by,a.name)
 assert.equal(log.at(-1).weapon,'airstrike')
 teleport(c)
 advance(100)
 assert.ok(!c.dead)
 advance(3400)
 assert.deepEqual(m.streaks.state(m.now).strikes,[])
})

test('La protección de aparición y las rachas de otra vida se respetan en los ataques retardados',()=>{
 const {m,a,c,d,air,advance,teleport,kill}=duel()
 kill(5)
 m.action(a,air)
 kill(1,d,a)
 teleport(c);teleport(d)
 c.shieldUntil=m.now+7000
 advance(5000)
 assert.ok(!a.dead&&!c.dead&&d.dead)
 assert.equal(a.kills,6)
 assert.equal(a.streak,0)
})

test('Un perro necesita dos mordiscos con blindaje y uno sin él. No hay fuego amigo',()=>{
 const {m,a,b,c,d,teleport,log}=duel()
 teleport(b);teleport(c)
 assert.equal(m.damage(b,a,'dogs'),false)
 assert.equal(m.damage(d,a,'dogs'),false)
 m.damage(c,a,'dogs')
 assert.ok(c.dead)
 for(const armor of [55,80]){
  teleport(c)
  c.armor=armor
  const weight=load(c)
  m.damage(c,a,'dogs')
  assert.equal(c.hp,50)
  assert.equal(c.armor,Math.floor(armor/2))
  assert.equal(load(c),weight)
  m.damage(c,a,'dogs')
  assert.ok(c.dead)
  assert.equal(log.at(-1).weapon,'dogs')
 }
 assert.equal(a.kills,3)
})

test('A las 7 bajas sale una jauría. Abatir un perro enemigo no suma bajas humanas',()=>{
 const {m,a,c,d,kill,teleport,advance,log}=duel()
 kill(6)
 assert.equal(m.streaks.packs.size,0)
 kill(1)
 teleport(a,12)
 teleport(d)
 advance(25)
 const pack=m.streaks.packs.get(a.team)
 const dog=pack.dogs.find(v=>v.target===d.id)
 assert.ok(dog)
 assert.ok(!pack.dogs.some(v=>v.target===c.id))
 teleport(dog,0,-3)
 d.weapons[0]={id:'pistol',mag:10}
 m.action(d,{type:'fire',yaw:0,pitch:-.35})
 assert.equal(log.at(-1).hit,true)
 assert.equal(d.kills,0)
 assert.equal(d.streak,0)
 assert.ok(!pack.dogs.includes(dog))
 assert.ok(!m.streaks.state(m.now).dogs.some(v=>v.id===dog.id))
 assert.deepEqual(m.streaks.state(m.now).fallen,[dog.id])
 assert.deepEqual(m.streaks.state(m.now+1001).fallen,[])
 assert.equal(c.dead,true)
 advance(DOG_DURATION-25)
 assert.equal(m.streaks.packs.size,0)
 assert.equal(m.streaks.state(m.now).dogs.length,0)
})

test('Dos jaurías del mismo equipo se turnan y la contraria se gestiona por separado',()=>{
 const {m,a,b,c,d,kill,advance}=duel()
 kill(7,a,c)
 kill(7,b,c)
 kill(7,d,a)
 advance(50)
 const {packs,waiting}=m.streaks
 assert.equal(packs.size,2)
 assert.equal(packs.get('blue').owner,a)
 assert.equal(packs.get('red').owner,d)
 assert.equal(waiting.length,1)
 advance(DOG_DURATION-50)
 assert.equal(packs.size,1)
 assert.equal(packs.get('blue').owner,b)
 assert.equal(waiting.length,0)
 assert.equal(m.streaks.state(m.now).packs[0].remaining,30000)
})
