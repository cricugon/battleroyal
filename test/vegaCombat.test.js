import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {safeZone} from '../shared/shops.js'
import {plots,vegaEntry} from '../shared/vega.js'
import {navaPlots,navaHeight} from '../shared/nava.js'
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

test('Vega · se puede cazar en el camino y en una huerta propia o ajena',()=>{
 const plot=plots.at(-1)
 for(const point of [vegaEntry,plot.gate,plot.inside]){
  const {m,a,events}=scene()
  Object.assign(a,point)
  a.vegaOwned=[plot.id]
  assert.ok(!safeZone(a))
  m.input(a,{yaw:0,pitch:0,right:0,forward:0,firing:true,aim:true})
  assert.equal(a.input.firing,true)
  assert.equal(a.input.aim,true)
  m.action(a,{type:'fire',yaw:0,pitch:0})
  assert.equal(a.weapons[0].mag,9)
  assert.ok(events.includes('shot'))
  assert.equal(m.publicState(a).weapon,'smg')
  m.action(a,{type:'equip',slot:1})
  assert.equal(m.privateState(a).weapon,'pistol')
 }
})

test('Vega · el dueño está a salvo dentro de su finca, incluso frente a disparos desde fuera',()=>{
 const {m,a,b}=scene()
 const plot=plots[2]
 a.vegaOwned=[plot.id]
 Object.assign(a,plot.inside,{armor:45})
 for(const from of [plot.gate,plot.inside,vegaEntry]){
  Object.assign(b,from)
  for(const gun of ['smg','fists','knife','vehicle','airstrike','dogs']){
   assert.equal(m.damage(a,b,gun,b.life,{amount:200}),false)
  }
  assert.equal(m.eliminate(a,b,'explosion'),false)
  assert.deepEqual([a.hp,a.armor],[100,45])
 }
 Object.assign(b,plot.inside)
 assert.ok(m.damage(b,a,'smg'))
 assert.ok(b.hp<100)
 Object.assign(a,plots[3].inside)
 assert.ok(m.damage(a,b,'smg'))
 assert.ok(a.armor<45)
})

test('Rento · dueño e inquilino protegidos en su parcela, la protección cesa al devolverla',()=>{
 const [x,z]=navaPlots[0].center
 for(const [region,plot,inside] of [['vega',plots[2],plots[2].inside],['nava',navaPlots[0],{x,z,y:navaHeight(x,z)}]]){
  const {m,a,b}=scene()
  Object.assign(a,inside,{[region+'Owned']:[plot.id],[region+'Leased']:[plot.id]})
  Object.assign(b,inside,{[region+'Rented']:[plot.id]})
  assert.equal(m.damage(a,b,'smg'),false)
  assert.equal(m.damage(b,a,'smg'),false)
  assert.deepEqual(m.privateState(b)[region+'Rented'],[plot.id])
  b[region+'Rented']=[]
  assert.ok(m.damage(b,a,'smg'))
 }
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
 assert.ok(!safeZone(a))
 assert.equal(m.publicState(a).weapon,'smg')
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
