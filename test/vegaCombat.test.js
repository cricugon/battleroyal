import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {safeZone} from '../shared/shops.js'
import {plots,vegaEntry} from '../shared/vega.js'
import {travelPoint,vegaTurn,townReturn} from '../shared/vegaTravel.js'

function scene(){
 const events=[]
 const m=new Match({now:100000,crowd:false,emit:type=>events.push(type)})
 const a=m.join({id:'a',name:'Ana'},'pc')
 const b=m.join({id:'b',name:'Bea'},'mobile')
 for(const p of [a,b])Object.assign(p,vegaEntry,{shieldUntil:0,slot:0,bag:{light:30},
  weapons:[{id:'smg',mag:10},{id:'pistol',mag:12},{id:'knife'}]})
 b.z-=1
 events.length=0
 return {m,a,b,events}
}

test('Vega · en el camino y las huertas no se puede apuntar, disparar, golpear ni cambiar armas',()=>{
 const {m,a,b,events}=scene()
 const plot=plots.at(-1)
 a.vegaOwned=[plot.id]
 for(const point of [vegaEntry,plot.gate,plot.inside]){
  Object.assign(a,point)
  assert.ok(safeZone(a))
  m.input(a,{yaw:0,pitch:0,right:0,forward:0,firing:true,aim:true})
  assert.equal(a.input.firing,false)
  assert.equal(a.input.aim,false)
  m.step(.025,m.now+25)
  m.action(a,{type:'fire',yaw:0,pitch:0})
  m.fire(a,true)
  assert.equal(a.weapons[0].mag,10)
  assert.equal(m.publicState(a).weapon,null)
  assert.equal(m.privateState(a).weapon,null)
  m.action(a,{type:'equip',slot:1})
  assert.equal(a.slot,0)
  m.action(a,{type:'holster'})
  assert.ok(!a.holstered)
  m.action(a,{type:'reload'})
  assert.equal(a.reloadAt,0)
  // También si se llegó con el cuchillo o con el arma ya guardada.
  a.slot=2
  m.melee(a)
  a.holstered=true
  m.melee(a)
  assert.equal(m.publicState(a).weapon,null)
  a.slot=0
  a.holstered=false
 }
 assert.equal(b.hp,100)
 assert.ok(!events.includes('shot'))
 m.loot.clear()
 m.addLoot(a,'light',10)
 m.action(a,{type:'pickup',id:[...m.loot.keys()][0]})
 m.action(a,{type:'drop',slot:0})
 assert.deepEqual(a.bag,{light:30})
 assert.equal(a.weapons[0].mag,10)
 assert.equal(m.loot.size,1)
})

test('Vega · los ataques tardíos no cruzan el viaje y al volver a Robledo se recupera el combate',()=>{
 const {m,a,b,events}=scene()
 Object.assign(b,vegaTurn,{armor:55})
 for(const gun of ['smg','fists','knife','vehicle','airstrike','dogs']){
  assert.equal(m.damage(a,b,gun,b.life,{amount:200}),false)
  assert.equal(m.damage(b,a,gun,a.life,{amount:200}),false)
 }
 assert.equal(m.eliminate(a,b,'explosion'),false)
 assert.equal(m.harmCar(m.cars[0],1800,a),false)
 assert.equal(m.cars[0].integrity,100)
 assert.deepEqual([a.hp,b.hp,b.armor],[100,100,55])
 const back=travelPoint(a,'town',[])
 assert.deepEqual(back,townReturn)
 Object.assign(a,back)
 assert.ok(!safeZone(a))
 assert.equal(m.publicState(a).weapon,'smg')
 m.action(a,{type:'fire',yaw:a.yaw,pitch:0})
 assert.ok(events.includes('shot'))
 assert.equal(a.weapons[0].mag,9)
 m.action(a,{type:'reload'})
 assert.ok(a.reloadAt>m.now)
 m.action(a,{type:'equip',slot:1})
 assert.equal(m.publicState(a).weapon,'pistol')
 assert.ok(m.damage(a,b,'smg'))
 assert.ok(a.hp<100)
})

for(const bike of [false,true])test('Vega · se puede subir, frenar y bajar sin atropellar con el '+(bike?'Vespino':'coche'),()=>{
 const {m,a,b,events}=scene()
 const c=m.cars[0]
 if(bike)Object.assign(c,{id:'vespino-'+a.id,vespino:'red',owner:a.id})
 Object.assign(c,vegaEntry,{yaw:Math.PI})
 Object.assign(a,{x:c.x+1.6})
 m.action(a,{type:'enter',id:c.id})
 assert.equal(m.privateState(a).vehicle,c.id)
 b.z=c.z-(bike?1.23:2.48)
 b.armor=80
 c.speed=12
 m.input(a,{yaw:0,pitch:0,right:0,forward:1})
 m.step(.025,m.now+25)
 assert.equal(c.speed,0)
 assert.deepEqual([b.hp,b.armor,b.deaths,a.kills],[100,80,0,0])
 assert.ok(!events.includes('impact'))
 m.action(a,{type:'exit'})
 assert.equal(a.vehicle,null)
 assert.ok(safeZone(a))
 assert.equal(m.publicState(a).weapon,null)
 m.action(a,{type:'enter',id:c.id})
 assert.equal(c.driver,a.id)
})

test('Vega · la protección del coche y su conductor frente a choques termina al volver al pueblo',()=>{
 const {m,a,b,events}=scene()
 const [car,other]=m.cars
 Object.assign(car,vegaEntry,{yaw:Math.PI,integrity:5})
 Object.assign(other,vegaEntry,{z:car.z-4.3,yaw:car.yaw,integrity:5})
 Object.assign(b,vegaTurn)
 m.mount(a,car)
 car.speed=14
 m.input(a,{yaw:0,pitch:0,right:0,forward:1})
 m.step(.025,m.now+25)
 assert.equal(car.speed,0)
 for(const c of [car,other]){
  m.harmCar(c,1800,b)
  assert.equal(c.integrity,5)
  assert.ok(!c.destroyed)
 }
 assert.ok(!events.includes('carExplosion'))
 assert.equal(a.hp,100)
 assert.equal(car.driver,a.id)
 Object.assign(car,townReturn)
 m.seat(a,car)
 assert.ok(m.harmCar(car,18,b))
 assert.equal(car.integrity,4)
})
