import test from 'node:test'
import assert from 'node:assert/strict'
import {createFiestaChat} from '../fiestaChat.js'
import {HOTEL,STOP,TURN,advanceFiesta,createPickup} from '../shared/fiesta.js'

function setup(random=()=>0){
 const m={kind:'fiesta',phase:'return',since:0,started:0,carId:'pickup-1'}
 const car={...createPickup(m.carId),...HOTEL,fill:1,speed:60/3.6}
 const chat=createFiestaChat(random)
 return {m,car,read:t=>chat(m,t,car)}
}

test('Feria · solo se inicia la charla en marcha con el grupo y en la pickup del intento',()=>{
 const {m,car,read}=setup()
 assert.equal(read(3450),undefined)
 car.speed=0
 assert.equal(read(5200),undefined)
 car.speed=10
 for(const [key,value] of [['fill',0],['id','otra'],['destroyed',true],['pickup',false]]){
  const before=car[key]
  car[key]=value
  assert.equal(read(5600),undefined)
  car[key]=before
 }
 const start=read(6000)
 assert.equal(start.age,0)
 car.speed=0
 assert.deepEqual(read(8300),{...start,age:2300})
 for(const phase of ['intro','outbound','load','stop','choice','paid','refused','arrest','outro','done']){
  m.phase=phase
  assert.equal(read(8500),undefined)
 }
})

for(const [kmh,count] of [[60,2],[100,1]])test('Feria · a '+kmh+' km/h se leen las anécdotas completas y el aviso de los civiles',()=>{
 for(const seed of [0,.24,.63,.999]){
  const {m,car,read}=setup(()=>seed)
  car.speed=kmh/3.6
  const lines=[]
  for(let t=0;t<65000;t+=100){
   car.z=HOTEL.z+t*car.speed/1000
   advanceFiesta(m,t,car,true)
   const line=read(t)
   if(m.warningAt!=null){
    assert.match(line.text,/civiles/)
    assert.ok((Math.hypot(car.x-STOP.x,car.z-STOP.z)-12)/car.speed>=14.4)
    break
   }
   if(!line)continue
   const prev=lines.at(-1)
   if(prev?.text===line.text)prev.end=t
   else lines.push({...line,begin:t,end:t})
  }
  assert.ok(m.warningAt)
  assert.equal(lines.length,count*3)
  const speakers=new Set(lines.map(l=>l.speaker))
  assert.ok(speakers.size>=(count>1?3:2))
  for(const {text,begin,end} of lines)assert.ok(end-begin>=text.length*100+2000,text)
  if(count>1)assert.ok(lines[3].begin-lines[2].end>=5000)
 }
})

test('Feria · las conversaciones no se repiten ni arrancan igual en dos intentos consecutivos',()=>{
 const {m,car,read}=setup()
 const lines=new Set()
 for(let t=3500;t<=360000;t+=100){
  const line=read(t)
  if(line?.age===0){
   assert.ok(!lines.has(line.text))
   lines.add(line.text)
  }
 }
 assert.equal(lines.size,30)
 m.carId=car.id='pickup-2'
 m.since=360000
 assert.notEqual(read(363500).text,[...lines][0])
})

test('Feria · los avisos interrumpen la broma, el desvío y el pago tienen conversaciones distintas',()=>{
 const {m,car,read}=setup()
 assert.ok(read(3500))
 Object.assign(car,{x:99,z:-1300})
 advanceFiesta(m,4000,car,true)
 assert.match(read(4000).text,/civiles/)
 assert.match(read(11500).text,/detrás/)
 assert.equal(read(21000),undefined)
 Object.assign(m,{phase:'detour',since:22000})
 Object.assign(car,STOP)
 assert.match(read(25000).text,/guardia/)
 Object.assign(car,TURN)
 advanceFiesta(m,36000,car,true)
 assert.match(read(36000).text,/Vuelve/)
 assert.equal(read(46000),undefined)
 assert.ok(read(48000))
 const paid=setup()
 Object.assign(paid.m,{phase:'fair',paid:true})
 Object.assign(paid.car,STOP)
 assert.match(paid.read(2100).text,/diez monedas/)
})
