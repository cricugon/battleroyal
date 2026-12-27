import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {Match} from '../dist/match.mjs'
import {inVega,plots,vegaEntry} from '../shared/vega.js'
import {eyeHeight} from '../shared/stance.js'
import {load} from '../shared/catalog.js'
import {liftMs,skinMs,gameParts,huntOffers} from '../shared/hunting.js'
import {carcassMs,huntValue} from '../shared/wildlife.js'

// El mostrador y el viaje usan la misma geometría del mundo que Match.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:
  "export {StoreCounter} from './server/storeCounter.js'; export {setupVega} from './server/vega.js'"},
 platform:'node',external:['mongodb'],bundle:true,format:'cjs',write:false
})
const bundle={exports:{}}
new Function('module','require',outputFiles[0].text)(bundle,createRequire(import.meta.url))
const {StoreCounter,setupVega}=bundle.exports

function hunt(){
 const events=[]
 const m=new Match({now:100000,crowd:false,emit:(type,data)=>events.push({type,data})})
 const p=m.join({id:'a'.repeat(24),name:'Ana'}),q=m.join({id:'b',name:'Bea'},'mobile')
 const z=plots[0].gate.z
 for(const player of [p,q])Object.assign(player,{
  x:4000,y:0,z,yaw:Math.PI/2,pitch:0,shieldUntil:0,slot:0,armor:0,hp:100,deck:null,bag:{},
  weapons:[{id:'pistol',mag:12},null,{id:'knife'}]
 })
 q.z-=8
 const {wild,drops}=m.hunting
 wild.tick(m.now,.025,[p])
 const a=wild.animals.values().next().value
 Object.assign(a,{x:3997.6,y:0,z,yaw:0,head:0,species:'deer',points:4,size:1})
 function shoot(y=1.47,off=.84){
  p.z=a.z+off
  p.pitch=Math.atan2(y-(p.y+eyeHeight(p)),p.x-a.x)
  p.yaw=Math.PI/2
  m.fire(p)
  return events.filter(e=>e.type==='shot').at(-1)?.data
 }
 const act=(player,action,id=a.id)=>m.action(player,{type:'hunt',action,id})
 const wait=ms=>m.step(.025,m.now+ms)
 return {m,p,q,wild,drops,a,shoot,act,wait,events}
}

test('La sala publica los cambios de piezas cerca del jugador y solo repite el movimiento',()=>{
 const {m,p,q,a,shoot,act}=hunt()
 const snapshots=[],movement=[]
 const socket={data:{},emit:(event,rows)=>snapshots.push(rows),
  volatile:{emit:(event,rows,time,partial)=>{assert.ok(partial);movement.push(rows)}}}
 const send=()=>m.hunting.publish(socket,p,m.now)
 send();send()
 assert.equal(snapshots.length,1)
 assert.equal(movement.length,1)
 assert.equal(snapshots[0][0][0],a.id)
 shoot()
 send();send();send()
 assert.equal(snapshots[1][0][8],'dead')
 assert.equal(movement.length,1)
 Object.assign(q,{x:10,z:-970})
 m.hunting.publish({data:{},emit:()=>assert.fail('Fuera de alcance')},q,m.now)
 act(p,'take')
 send()
 assert.deepEqual(snapshots[2],[])
})

test('Match.fire usa el primer impacto y cuenta una sola herida por cartucho',()=>{
 const {p,q,m,a,shoot}=hunt()
 Object.assign(q,{x:p.x-1.1,z:a.z})
 assert.equal(shoot(.92,0).hit,true)
 assert.ok(q.hp<100)
 assert.equal(a.hp,100)
 q.z-=8
 p.weapons[0]={id:'shotgun',mag:6}
 m.now+=1000
 const impact=shoot(1,0)
 assert.equal(impact.zone,'torso')
 assert.equal(impact.kill,true)
 assert.equal(a.damage,28)
 assert.equal(p.weapons[0].mag,5)
 assert.equal(a.deadAt,m.now)
})

test('Herir las patas antes del remate devalúa la pieza, sin sumar bajas de jugadores',()=>{
 const {p,m,a,shoot}=hunt()
 const value=huntValue(a),kills=p.kills
 assert.equal(shoot(.25,.409).zone,'legs')
 assert.ok(a.hp>0&&a.hp<100)
 assert.equal(a.state,'run')
 m.now+=500
 const shot=shoot()
 assert.ok(shot.kill&&shot.headshot)
 assert.ok(huntValue(a).whole<value.whole)
 assert.equal(p.kills,kills)
})

test('Recogida exclusiva, alcance, manos ocupadas, tiempo de levantamiento y caducidad',()=>{
 const {p,q,m,a,wild,drops,shoot,act,wait,events}=hunt()
 act(p,'take')
 assert.ok(!p.hunt)
 assert.equal(shoot().zone,'head')
 assert.deepEqual(m.hunting.visible(q).find(row=>row[0]===a.id).at(-1),huntValue(a))
 act(q,'take')
 assert.ok(!q.hunt)
 act(p,'take')
 assert.equal(p.hunt.mode,'carry')
 assert.equal(wild.animals.has(a.id),false)
 assert.deepEqual(m.publicState(p).hunt,p.hunt)
 assert.equal(m.publicState(p).weapon,null)
 q.z=p.z+.5
 act(q,'take')
 act(q,'skin')
 assert.ok(!q.hunt)
 m.now+=liftMs-1
 m.fire(p)
 m.melee(p)
 m.action(p,{type:'fire',yaw:0,pitch:0})
 assert.equal(events.filter(e=>e.type==='shot').length,1)
 assert.equal(p.weapons[0].mag,11)
 act(p,'drop')
 assert.ok(p.hunt)
 m.now++
 act(p,'drop')
 assert.ok(!p.hunt)
 assert.equal(drops.get(a.id).deadAt,m.now)
 wait(carcassMs-1)
 assert.ok(drops.has(a.id))
 wait(1)
 assert.equal(drops.size,0)
})

test('El despiece exige espacio y se entrega una sola vez al terminar, en la mochila privada',()=>{
 const {p,q,m,a,shoot,act,wait,wild}=hunt()
 shoot()
 p.bag={light:1200}
 act(p,'skin')
 assert.ok(!p.hunt&&wild.animals.has(a.id))
 p.bag={}
 const kg=load(p)
 act(p,'skin')
 assert.equal(p.hunt.mode,'skin')
 const parts=gameParts(p.hunt.animal)
 q.z=p.z-1
 act(q,'take')
 assert.ok(!q.hunt)
 wait(skinMs-1)
 assert.ok(!p.gameBag)
 wait(1)
 assert.ok(!p.hunt)
 act(p,'skin')
 wait(skinMs)
 assert.deepEqual(p.gameBag,parts)
 assert.deepEqual(parts.map(l=>l.part),['hide','trophy','meat'])
 assert.deepEqual(m.privateState(p).gameBag,parts)
 assert.ok(!m.publicState(p).gameBag)
 assert.ok(Math.abs(load(p)-kg-parts.reduce((n,t)=>n+t.weight,0))<.001)
})

test('Si interrumpen el despiece, se puede recoger sin duplicar la pieza tras muerte o desconexión',()=>{
 const {p,q,m,a,shoot,act,wait,drops}=hunt()
 shoot()
 act(p,'skin')
 p.z+=2
 wait(25)
 assert.ok(!p.hunt&&!p.gameBag&&drops.has(a.id))
 act(p,'take')
 assert.ok(p.hunt)
 m.damage(p,q,'sniper',q.life,{amount:200})
 assert.ok(p.dead&&!p.hunt&&drops.has(a.id))
 q.z=p.z
 act(q,'take')
 assert.ok(q.hunt&&!drops.size)
 m.disconnect(q)
 assert.ok(!q.hunt&&drops.has(a.id))
 assert.equal(drops.size,1)
})

for(const bike of [false,true])test('Carga y recuperación de la pieza en '+(bike?'Vespino':'maletero'),()=>{
 const {p,q,m,a,shoot,act,drops,events}=hunt()
 shoot()
 act(p,'take')
 const car=m.cars[0]
 Object.assign(car,{x:p.x+1.6,y:0,z:p.z,yaw:0},bike?{vespino:'red',owner:p.id,id:'vespino-a'}:{})
 m.now+=liftMs
 m.action(p,{type:'enter',id:car.id})
 assert.ok(!p.vehicle)
 act(p,'load','wrong')
 assert.ok(p.hunt&&!car.cargo)
 act(p,'load',car.id)
 assert.ok(!p.hunt)
 assert.equal(m.carState(car).cargo.id,a.id)
 assert.equal(events.filter(e=>e.type==='parked').at(-1).data.cargo.id,a.id)
 m.action(p,{type:'enter',id:car.id})
 assert.equal(p.vehicle,car)
 act(p,'unload',car.id)
 assert.ok(!p.hunt)
 m.action(p,{type:'exit'})
 assert.ok(!p.vehicle)
 if(bike){
  q.z=car.z
  act(q,'unload',car.id)
  assert.ok(!q.hunt)
 }
 Object.assign(p,{x:car.x-1.5,z:car.z})
 act(p,'unload',car.id)
 assert.equal(p.hunt.animal.id,a.id)
 assert.ok(!car.cargo)
 m.now+=liftMs
 act(p,'load',car.id)
 if(bike)m.storeBike(p)
 else m.harmCar(car,2000,q)
 assert.ok(!car.cargo&&drops.has(a.id))
 act(p,'take')
 assert.equal(p.hunt?.animal.id,a.id)
})

test('El servidor no permite vender piezas desde la Vega sin llegar al mostrador',()=>{
 const {m,p,shoot,act}=hunt()
 shoot()
 act(p,'take')
 m.now+=liftMs
 const [lot]=huntOffers(p)
 const counter=new StoreCounter(m,{trade:()=>assert.fail('venta a distancia')})
 let reply
 counter.request(p,'trade',{id:lot.id,sell:true,version:0},res=>{reply=res})
 assert.ok(reply.closed&&reply.error)
 assert.equal(huntOffers(p)[0].id,lot.id)
})

for(const mode of ['a pie','coche','Vespino'])test('La pieza viaja una sola vez de la Vega a Robledo en modo '+mode,async()=>{
 const {m,p,a,shoot,act,drops}=hunt()
 const users={createIndex(){},updateMany(){},findOne:query=>query._id?{vegaPlots:[]}:null,find:()=>[]}
 await setupVega({collection:()=>users},m)
 Object.assign(a,{species:'boar',points:2})
 assert.equal(shoot(.47,.77).zone,'head')
 act(p,'take')
 m.now+=liftMs
 const car=mode==='a pie'?null:m.cars[0]
 if(car){
  Object.assign(car,{x:p.x+1.6,y:0,z:p.z,yaw:0})
  if(mode==='Vespino')Object.assign(car,{vespino:'red',owner:p.id})
  act(p,'load',car.id)
  m.action(p,{type:'enter',id:car.id})
  Object.assign(car,vegaEntry)
  m.seat(p,car)
 }else Object.assign(p,vegaEntry)
 let result
 await m.vega(p,{type:'travel',to:'town'},res=>{result=res})
 assert.ok(result.point)
 assert.equal(inVega(p.x,p.z),false)
 if(car){
  assert.ok(!p.hunt&&p.vehicle===car)
  assert.equal(car.cargo.id,a.id)
  m.action(p,{type:'exit'})
  act(p,'unload',car.id)
  assert.ok(!car.cargo)
 }
 assert.equal(p.hunt?.animal.id,a.id)
 assert.equal(drops.size,0)
 assert.equal(huntOffers(p).length,1)
})
