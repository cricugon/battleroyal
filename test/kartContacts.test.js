import test from 'node:test'
import assert from 'node:assert/strict'
import {driveHz,packDrive,resetKart,tracks} from '../shared/kartDrive.js'
import {maxRacers} from '../shared/kartGrid.js'
import {gridKart,raceStep,realign} from '../shared/kartStart.js'
import {resolveKartContacts} from '../shared/kartContacts.js'
import {kartPilot} from './helpers/kartPilot.js'

const {points}=tracks.town
const grid=()=>Array.from({length:maxRacers},(_,slot)=>({slot,k:gridKart(slot)}))
const close=(a,b,tolerance=.0002)=>assert.ok(Math.abs(a-b)<tolerance,`${a} frente a ${b}`)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const straight=points.find(p=>p.s>=118)

// Colocar los ejes respecto a un mismo punto del circuito permite medir
// el golpe aunque la calle no coincida con los ejes del mundo.
function driver(slot,side,along,speed=0,heading=0,p=straight){
 const k=resetKart(),c=Math.cos(p.yaw),s=Math.sin(p.yaw)
 const d=p.s+along
 Object.assign(k,{x:p.x+c*side-s*along,z:p.z-s*side-c*along,y:p.y+p.bank*side,
  yaw:p.yaw+heading,speed,offset:side,distance:d,progress:d,index:points.findLastIndex(q=>q.s<=d)})
 return {slot,k}
}

test('La parrilla cabe en la curva de la fuente y no se mueve antes de salir',()=>{
 const group=grid(),before=structuredClone(group)
 assert.equal(resolveKartContacts(group).size,0)
 assert.deepEqual(group,before)
 for(const {k} of group)assert.ok(k.progress<0&&Math.abs(k.offset)<=points[k.index].half-.76)
})

test('Un rival que terminó o abandonó no corta el paso ni recibe un empujón',()=>{
 const group=[driver(0,0,0,18),{...driver(1,0,1.7),finished:80000},{...driver(2,0,1.6),left:true}]
 const before=structuredClone(group)
 assert.equal(resolveKartContacts(group).size,0)
 assert.deepEqual(group,before)
})

test('Caben dos karts en paralelo, pero la defensa de uno cruzado sí alcanza al otro',()=>{
 const a=driver(0,-.73,0),b=driver(1,.73,0)
 assert.equal(resolveKartContacts([a,b]).size,0)
 b.k.yaw+=Math.PI/2
 assert.deepEqual(resolveKartContacts([a,b]),new Set([0,1]))
 close(distance(a.k,b.k),.7+.89)
 assert.equal(a.k.crash,0)
 assert.equal(b.k.crash,0)
})

test('Alcance centrado transmite el empuje sin girar ni repetir el golpe',()=>{
 const a=driver(0,0,0,14),b=driver(1,0,1.68,4),far=driver(2,0,5,4)
 const before=structuredClone(far)
 assert.deepEqual(resolveKartContacts([a,b,far]),new Set([0,1]))
 assert.deepEqual(far,before)
 close(distance(a.k,b.k),1.78)
 assert.ok(b.k.speed>a.k.speed&&a.k.speed>4&&b.k.speed<14)
 close(a.k.speed+b.k.speed,18)
 close(a.k.spin,0)
 close(b.k.spin,0)
 assert.ok(a.k.crash>0&&b.k.crash>0)
 const after=structuredClone([a,b])
 assert.equal(resolveKartContacts([a,b]).size,0)
 assert.deepEqual([a,b],after)
})

test('El roce con el pontón frena el deslizamiento relativo. Separándose no hay un segundo impulso',()=>{
 const a=driver(0,-.66,0,12),b=driver(1,.66,0,6)
 a.k.side=2
 b.k.side=-.2
 resolveKartContacts([a,b])
 close(distance(a.k,b.k),1.4)
 assert.ok(a.k.side<b.k.side)
 close(a.k.side+b.k.side,1.8)
 assert.ok(a.k.speed<12&&b.k.speed>6&&a.k.speed>b.k.speed)
 assert.ok(a.k.spin>0&&b.k.spin>0)
 close(b.k.slip,Math.atan2(b.k.side,b.k.speed))
 const c=driver(2,-.68,0,8),d=driver(3,.68,0,8)
 c.k.side=-1
 d.k.side=1
 resolveKartContacts([c,d])
 close(distance(c.k,d.k),1.4)
 assert.equal(c.k.side,-1)
 assert.equal(d.k.side,1)
 assert.equal(c.k.crash,0)
})

test('El alcance descentrado gira ambos chasis y conserva volante, reloj, puertas y vueltas',()=>{
 const a=driver(0,0,0,14),b=driver(1,.56,1.68,4)
 Object.assign(b.k,{lap:3,next:4,ticks:620,gas:1,steer:.6,elapsedMs:2500,lastMs:70000})
 const state=k=>[k.lap,k.next,k.ticks,k.gas,k.steer,k.elapsedMs,k.lastMs,k.distance,k.progress]
 const before=state(b.k)
 resolveKartContacts([a,b])
 assert.deepEqual(state(b.k),before)
 assert.ok(Math.abs(a.k.spin)>.1&&Math.abs(b.k.spin)>.1)
 const progress=b.k.progress
 raceStep(b.k,{},packDrive(1))
 assert.ok(b.k.progress>progress&&b.k.progress<progress+.4)
})

test('Dos karts a más de 95 km/h de frente rebotan sin intercambiar sus posiciones',()=>{
 const a=driver(0,0,0,28),b=driver(1,0,1.79,28,Math.PI)
 const dx=b.k.x-a.k.x,dz=b.k.z-a.k.z
 for(const {k} of [a,b])raceStep(k,{speed:1.28},packDrive(1))
 assert.ok(distance(a.k,b.k)<1)
 resolveKartContacts([a,b])
 assert.ok((b.k.x-a.k.x)*dx+(b.k.z-a.k.z)*dz>0)
 assert.ok(distance(a.k,b.k)>=1.779)
 for(const {k} of [a,b])assert.ok(k.speed<0&&k.speed>=-4.1&&k.crash>10)
})

test('Un golpe contra la valla se resuelve hacia la calle y conserva la rasante',()=>{
 const edge=straight.half-.76
 const a=driver(0,edge-1.28,0,9),b=driver(1,edge,0,9)
 a.k.side=4
 resolveKartContacts([a,b])
 assert.ok(distance(a.k,b.k)>1.399)
 assert.ok(b.k.offset<=edge+.0001&&b.k.side<=0)
 close(b.k.speed,9)
 close(b.k.y,straight.y+b.k.offset*straight.bank)
 assert.ok(a.k.offset<edge-1.39)
})

test('Al estrecharse Correos dos pilotos en paralelo se ponen en fila sin darse un volantazo',()=>{
 const p=points.find(p=>p.s>=15.7)
 const group=[driver(0,-.73,0,14,0,p),driver(1,.73,0,14,0,p)]
 const [a,b]=group
 let contacts=0
 for(let t=0;t<driveHz*3;t++){
  for(const {k} of group)raceStep(k,{},packDrive(.48))
  const before=group.map(d=>({...d.k}))
  contacts+=resolveKartContacts(group).size
  for(const {k,slot} of group){
   assert.equal(k.yaw,before[slot].yaw)
   assert.ok(Math.abs(k.spin)<2)
   assert.ok(distance(k,before[slot])<.3)
   assert.ok(Math.abs(k.offset)<points[k.index].half-.65)
  }
  assert.ok(distance(a.k,b.k)>1.38)
 }
 assert.ok(contacts>0)
 assert.ok(a.k.progress>b.k.progress+1.78&&b.k.progress>32)
})

test('La montonera transmite el alcance hasta el último y no depende del orden de clasificación',()=>{
 const group=Array.from({length:maxRacers},(_,i)=>driver(i,0,i*1.78,i?0:26))
 const copy=structuredClone(group).reverse()
 for(let t=0;t<45;t++){
  for(const d of [...group,...copy])raceStep(d.k,{speed:1.28},0)
  const touched=resolveKartContacts(group)
  assert.deepEqual(resolveKartContacts(copy),touched)
  if(!t)assert.equal(touched.size,maxRacers)
  for(let i=1;i<group.length;i++){
   const a=group[i-1].k,b=group[i].k
   assert.ok(distance(a,b)>1.75&&b.progress>a.progress)
  }
 }
 assert.deepEqual(group,copy.reverse())
 assert.ok(group.at(-1).k.speed>0)
})

test('Recuperar a dos pilotos a la vez sobre el mismo eje no lanza a ninguno de ellos',()=>{
 const group=[driver(0,-.8,0),driver(1,.8,0)]
 const [a,b]=group
 for(const {k} of group)raceStep(k,{},realign)
 close(distance(a.k,b.k),0)
 for(let i=0;i<4;i++){
  const before=structuredClone(group)
  resolveKartContacts(group)
  for(const {k,slot} of group){
   assert.ok(distance(k,before[slot].k)<.53)
   assert.equal(k.speed,0)
   raceStep(k,{},0)
  }
 }
 assert.ok(distance(a.k,b.k)>1.399)
})

test('Recolocar justo al empujarlo sobre meta no salta al otro extremo del circuito ni suma vuelta',()=>{
 const group=[driver(0,0,-1.62,16,0,points[0]),driver(1,0,-.08,16,0,points[0])]
 for(const {k} of group){
  k.distance+=tracks.town.length
  k.progress=k.distance
  k.index=points.findLastIndex(p=>p.s<=k.distance)
  k.next=tracks.town.gates.length
 }
 const {k}=group[1]
 resolveKartContacts(group)
 assert.equal(k.index,0)
 assert.equal(k.lap,0)
 raceStep(k,{},realign)
 assert.equal(k.index,points.length-1)
 assert.equal(k.lap,0)
 assert.ok(distance(k,points[0])<.1)
})

test('Ocho pilotos toman juntos la salida y completan una vuelta, también por los estrechamientos',()=>{
 const group=grid()
 let contacts=0
 for(let t=0;t<driveHz*100&&group.some(d=>!d.k.lap);t++){
  for(const {k} of group)raceStep(k,{},kartPilot(k,tracks.town))
  contacts+=resolveKartContacts(group).size
  for(const {k,slot} of group){
   assert.ok(Number.isFinite(k.x+k.z+k.y+k.speed+k.spin+k.side+k.slip))
   assert.ok(Math.abs(k.offset)<points[k.index].half-.64)
   for(let j=0;j<slot;j++)assert.ok(distance(k,group[j].k)>1.38)
  }
 }
 assert.ok(contacts>0)
 assert.ok(group.every(d=>d.k.lap===1))
})
