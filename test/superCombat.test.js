import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {CAPACITY,ITEMS,load} from '../shared/catalog.js'
import {storePoint,insideStore} from '../shared/superM.js'
import {estancoPoint,insideEstanco} from '../shared/estanco.js'
import {barPoint,insideBar} from '../shared/barNuevo.js'
import {SMOKE_MS} from '../shared/smoking.js'
import {gunSpec} from '../shared/store.js'

function scene(team){
 const shots=[]
 const match=new Match({now:100000,crowd:false,echato:!team,emit:(type,data)=>{if(type==='shot')shots.push(data)}})
 const p=match.join({id:'1',name:'Ana',storeUpgrades:['pistol-mag','pistol-scope']},'pc',team)
 const q=match.join({id:'2',name:'Luis'},'pc',team?'red':undefined)
 for(const a of [p,q]){
  Object.assign(a,{shieldUntil:0,pitch:0,weapons:[{id:'pistol',mag:12},null],bag:{light:30}})
 }
 return {match,p,q,shots}
}

for(const [shop,point,inside] of [['Súper M',storePoint,insideStore],['Estanco',estancoPoint,insideEstanco],['Bar Nuevo',barPoint,insideBar]]){
test(shop+' impide los ataques de dentro y de fuera incluso al atravesar la puerta con el gatillo pulsado',()=>{
 const {match:m,p,q,shots}=scene()
 Object.assign(q,point(0,.67))
 Object.assign(p,point(0,.12))
 p.weapons[0]={id:'smg',mag:30}
 m.input(p,{yaw:p.yaw,pitch:0,right:0,forward:1,firing:true,aim:true})
 assert.equal(p.input.firing,true)
 Object.assign(p,point(0,-.25))
 m.step(.02,m.now+20)
 assert.ok(inside(p))
 m.action(p,{type:'fire',yaw:p.yaw,pitch:0})
 m.fire(p,true)
 assert.equal(p.weapons[0].mag,30)
 p.holstered=true
 m.melee(p)
 m.fire(p)
 assert.equal(shots.filter(s=>s.id===p.id).length,0)
 assert.equal(m.publicState(p).weapon,null)
 assert.equal(m.echatoAI.canDetect(p),false)
 for(const weapon of ['pistol','knife','fists','vehicle','airstrike','dogs']){
  assert.equal(m.damage(p,q,weapon,q.life,{amount:200}),false)
  assert.equal(m.damage(q,p,weapon,p.life,{amount:200}),false)
 }
 assert.equal(p.hp,100)
 assert.equal(q.hp,100)
 Object.assign(p,point(0,1.8))
 assert.equal(inside(p),false)
 assert.ok(m.damage(p,q,'pistol'))
 assert.equal(p.hp,100-ITEMS.pistol.damage)
})
}

for(const [kind,duration] of [['cigarette',5000],['cigar',10000]]){
 test('Estanco · '+kind+' consume una unidad, se ve en la sala y protege después de la animación',()=>{
  const {match:m,p,q,shots}=scene()
  Object.assign(p,estancoPoint(0,-1.62),{bag:{[kind]:2,immunity:1},armor:55,hp:10})
  const use=item=>m.action(p,{type:'use',item})
  use(kind)
  assert.equal(p.bag[kind],2)
  p.hp=50
  p.shieldUntil=m.now+50
  use(kind)
  assert.equal(p.bag[kind],2)
  m.now+=100
  const start=m.now
  use(kind)
  assert.deepEqual([p.bag[kind],p.hp,p.armor],[1,40,55])
  assert.deepEqual(m.publicState(p).smoke,{kind,started:start})
  assert.deepEqual(m.privateState(p).smoke,m.publicState(p).smoke)
  Object.assign(p,estancoPoint(0,1.7))
  m.step(0,start+SMOKE_MS-1)
  assert.equal(m.privateState(p).immunity,undefined)
  assert.equal(m.publicState(p).weapon,null)
  m.fire(p)
  m.melee(p)
  assert.equal(shots.filter(s=>s.id===p.id).length,0)
  use(kind);use('immunity')
  assert.deepEqual([p.bag[kind],p.bag.immunity],[1,1])
  m.step(0,start+SMOKE_MS)
  assert.equal(m.publicState(p).smoke,undefined)
  assert.equal(m.privateState(p).shield,duration)
  assert.equal(m.publicState(p).weapon,'pistol')
  m.fire(p)
  assert.equal(p.weapons[0].mag,11)
  m.now+=duration-1
  assert.equal(m.damage(p,q,'knife'),false)
  use(kind)
  assert.equal(p.bag[kind],1)
  m.now++
  assert.ok(m.damage(p,q,'knife'))
  assert.ok(p.dead)
  assert.ok(m.listLoot().some(l=>l.item===kind&&l.count===1))
  assert.ok(m.listLoot().some(l=>l.item==='immunity'&&l.count===1))
 })
}

test('Si muere antes de terminar de fumar no conserva el gesto ni la inmunidad',()=>{
 const {match:m,p,q}=scene()
 p.bag.cigar=1
 m.action(p,{type:'use',item:'cigar'})
 assert.ok(m.publicState(p).smoke)
 assert.ok(m.damage(p,q,'knife'))
 assert.equal(m.publicState(p).smoke,undefined)
 m.step(0,m.now+SMOKE_MS+1)
 assert.equal(m.privateState(p).immunity,undefined)
})

test('Los accesorios son de la cuenta en ambos modos. No se transfieren al recoger un arma ajena',()=>{
 for(const team of [undefined,'blue']){
  const {match:m,p,q}=scene(team)
  const mag=gunSpec('pistol',m.privateState(p).storeUpgrades).mag
  const spec=gunSpec('pistol')
  assert.equal(m.privateState(p).storeUpgrades.length,2)
  assert.equal(m.publicState(p).storeUpgrades,undefined)
  m.action(p,{type:'reload'})
  assert.ok(p.reloadAt)
  m.step(0,p.reloadAt)
  assert.equal(p.weapons[0].mag,mag)
  assert.equal(p.bag.light,30-(mag-spec.mag))
  m.loot.clear()
  m.addLoot(q,'pistol',1,mag)
  m.take(q,[...m.loot.keys()][0])
  assert.equal(q.weapons[1].mag,spec.mag)
  m.action(q,{type:'reload'})
  assert.equal(q.reloadAt,0)
  m.startLife(p,m.spawns[0])
  assert.equal(gunSpec('pistol',m.privateState(p).storeUpgrades).mag,mag)
  assert.ok(gunSpec('pistol',m.privateState(p).storeUpgrades).zoom>spec.zoom)
 }
})

test('Cambiar el cargador o la mira al reconectar respeta la selección y la munición en ambos modos',()=>{
 for(const team of [undefined,'blue']){
  const {match:m,p}=scene(team)
  const mag='pistol-mag',scope='pistol-scope'
  function reconnect(disabledUpgrades){
   m.disconnect(p)
   const user={id:p.id,name:p.name,storeUpgrades:[mag,scope],disabledUpgrades}
   assert.equal(m.join(user,'pc',team),p)
   assert.equal(m.publicState(p).disabledUpgrades,undefined)
   return m.privateState(p).storeUpgrades
  }
  m.action(p,{type:'reload'})
  m.step(0,p.reloadAt)
  const gun=p.weapons[0],base=ITEMS.pistol
  assert.ok(gun.mag>base.mag)
  const scopeOnly=reconnect([mag])
  assert.deepEqual(scopeOnly,[scope])
  assert.equal(gun.mag,base.mag)
  assert.equal(p.bag.light,30)
  m.action(p,{type:'reload'})
  assert.equal(p.reloadAt,0)
  const magOnly=reconnect([scope])
  assert.deepEqual(magOnly,[mag])
  assert.equal(gunSpec('pistol',magOnly).zoom,base.zoom)
  assert.equal(gun.mag,base.mag)
  m.action(p,{type:'reload'})
  assert.ok(p.reloadAt)
  m.step(0,p.reloadAt)
  assert.equal(gun.mag,gunSpec('pistol',magOnly).mag)
  assert.equal(gun.mag+p.bag.light,base.mag+30)
 }
})

test('Al quitar un cargador con la mochila llena, las balas sobrantes se dejan fuera de la tienda',()=>{
 const {match:m,p}=scene()
 Object.assign(p,storePoint(0,-3))
 const gun=p.weapons[0]
 gun.mag=gunSpec('pistol',['pistol-mag']).mag
 const excess=gun.mag-ITEMS.pistol.mag
 p.bag.light=Math.floor((CAPACITY-ITEMS.pistol.weight)/ITEMS.light.weight)
 assert.equal(load(p),CAPACITY)
 m.loot.clear()
 m.disconnect(p)
 m.join({id:p.id,name:p.name,storeUpgrades:['pistol-mag'],disabledUpgrades:['pistol-mag']})
 assert.equal(gun.mag,ITEMS.pistol.mag)
 assert.equal(load(p),CAPACITY)
 const drops=m.listLoot().filter(o=>o.item==='light')
 assert.deepEqual(drops.map(o=>o.count),[excess])
 assert.equal(insideStore(drops[0]),false)
})

test('Los exclusivos solo se usan desde la mochila y la inmunidad dura cinco segundos incluso al disparar',()=>{
 const {match:m,p,q}=scene()
 p.bag={immunity:2,recovery:2}
 const use=item=>m.action(p,{type:'use',item})
 Object.assign(p,storePoint(0,2),{hp:45,armor:3})
 use('recovery')
 assert.deepEqual([p.hp,p.armor,p.bag.recovery],[100,80,1])
 m.now+=600
 use('recovery')
 assert.equal(p.bag.recovery,1)
 use('immunity')
 assert.equal(p.bag.immunity,1)
 assert.equal(m.privateState(p).immunity,true)
 m.fire(p)
 assert.equal(p.weapons[0].mag,11)
 m.now+=4999
 use('immunity')
 assert.equal(p.bag.immunity,1)
 assert.equal(m.damage(p,q,'knife'),false)
 assert.equal(m.eliminate(p,null,'fall'),false)
 assert.equal(m.privateState(p).shield,1)
 m.now++
 assert.equal(m.privateState(p).immunity,undefined)
 assert.equal(m.damage(p,q,'knife'),true)
 assert.ok(p.dead)
 for(const item of ['immunity','recovery'])assert.ok(m.listLoot().some(l=>l.item===item&&l.count===1))
})
