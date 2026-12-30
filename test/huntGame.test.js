import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {buildSync} from 'esbuild'
import {Match} from '../dist/match.mjs'
import {inVega,plots,vegaEntry} from '../shared/vega.js'
import {eyeHeight} from '../shared/stance.js'
import {load} from '../shared/catalog.js'
import {liftMs,skinMs,gameParts,huntOffers,animalWeight} from '../shared/hunting.js'
import {makeTrophy,publicRoom} from '../shared/taxidermy.js'
import {carcassMs,huntValue,fallMs,speciesCodes} from '../shared/wildlife.js'
import {huntHouse} from '../shared/montero.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'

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
 for(const player of [p,q])Object.assign(player,{huntUnlocked:true,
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

test('La placa conserva el tiro mortal al soltar, transportar, entregar a otra persona y reconectar',()=>{
 const {p,q,m,a,act,drops}=hunt()
 Object.assign(q,{x:p.x,z:p.z})
 m.hunting.hit(q,a,{zone:'legs',amount:3})
 assert.ok(!a.dead&&!a.catchInfo)
 m.now+=1500
 m.hunting.hit(p,a,{zone:'head',amount:3})
 const catchInfo={hunter:'Ana',at:m.now,weight:120,zone:'head',damage:42}
 assert.deepEqual(a.catchInfo,catchInfo)
 assert.equal(m.hunting.hit(q,a,{zone:'belly',amount:100}),false)
 act(p,'take')
 const car=m.cars[0]
 Object.assign(car,{x:p.x+1.6,y:0,z:p.z})
 m.now+=liftMs
 act(p,'load',car.id)
 act(q,'unload',car.id)
 m.now+=liftMs
 act(q,'drop')
 assert.notEqual(drops.get(a.id).deadAt,catchInfo.at)
 act(q,'take')
 m.disconnect(q)
 m.leave(q)
 const again=m.join({id:q.id,name:q.name,huntUnlocked:true})
 const trophy=makeTrophy(again.hunt.animal,'head','privado')
 assert.deepEqual(trophy.catchInfo,catchInfo)
 assert.notEqual(trophy.catchInfo.hunter,again.name)
 assert.equal(animalWeight(trophy),catchInfo.weight)
 const legacy=makeTrophy({...again.hunt.animal,catchInfo:undefined},'head','viejo')
 assert.ok(!legacy.catchInfo)
 assert.equal(animalWeight(legacy),catchInfo.weight)
})

test('La caza menor entera va a la mochila si cabe, sin ocupar brazos, coto ni despiece',()=>{
 for(const [species,kg] of [['partridge',.45],['pigeon',.50],['rabbit',1.35]]){
  const {p,q,m,a,wild,act}=hunt()
  Object.assign(a,{...plots[0].inside,species,points:0})
  Object.assign(p,plots[0].inside)
  Object.assign(q,plots[0].inside)
  m.hunting.plotOwners.set(plots[0].id,q.id)
  m.hunting.hit(p,a,{zone:'head',amount:3})
  assert.ok(a.dead&&!a.coto)
  assert.equal(speciesCodes[m.hunting.visible(q)[0][1]],species)
  act(p,'skin')
  assert.ok(!p.hunt&&!p.gameBag&&wild.animals.has(a.id))
  p.bag={light:1200}
  act(p,'take')
  assert.ok(!p.hunt&&!p.gameBag&&wild.animals.has(a.id))
  p.bag={}
  const before=load(p)
  act(p,'take')
  act(q,'take')
  assert.ok(!p.hunt&&!q.hunt&&!q.gameBag&&!wild.animals.has(a.id))
  assert.equal(p.gameBag.length,1)
  const [lot]=p.gameBag
  assert.equal(lot.part,'small')
  assert.equal(lot.species,species)
  assert.equal(lot.price,huntValue(a).whole)
  assert.equal(lot.weight,kg)
  const trophy=makeTrophy(lot,'whole','privado')
  const {floor}=publicRoom({walls:[],floor:[{kind:'shelf',trophy}]})
  assert.deepEqual(floor[0].trophy.catchInfo,{hunter:p.name,at:m.now,weight:kg,zone:'head',damage:0})
  assert.ok(Math.abs(load(p)-before-kg)<.0001)
  const sells=[]
  m.counter={sellSmall:(seller,id)=>sells.push([seller.id,id])}
  act(p,'sellSmall',lot.id)
  assert.equal(sells.length,0)
  Object.assign(p,huntHouse)
  act(p,'sellSmall',lot.id)
  assert.deepEqual(sells,[[p.id,lot.id]])
 }
})

test('La caída de un ave se comunica con la muerte y bloquea la recogida hasta tocar suelo',()=>{
 for(const species of ['vulture','partridge','pigeon']){
  const {m,a,p,q,act}=hunt()
  p.poachingUnlocked=true
  Object.assign(a,{species,state:'fly',points:0,y:5})
  m.hunting.hit(p,a,{zone:'torso',amount:12})
  const [row]=m.hunting.visible(q)
  assert.equal(row[5],0)
  assert.equal(row[8],'dead')
  assert.equal(row[13].fallHeight,5)
  m.now+=Math.ceil(fallMs(5))-1
  act(p,'take')
  assert.ok(!p.hunt&&!p.gameBag)
  m.now++
  act(p,'take')
  if(species==='vulture')assert.equal(p.hunt.animal.id,a.id)
  else assert.equal(p.gameBag[0].species,species)
  const lot=p.hunt?.animal??p.gameBag[0]
  assert.equal(lot.catchInfo.at,a.deadAt)
  assert.equal(lot.catchInfo.weight,species==='vulture'?8.5:lot.weight)
 }
})

test('La mochila ampliada permite recoger caza menor y despiezar hasta los 30 kg',()=>{
 for(const [species,op] of [['rabbit','take'],['deer','skin']]){
  const {p,m,a,wild,act,wait}=hunt()
  Object.assign(a,{species,points:0})
  m.hunting.hit(p,a,{zone:'head',amount:3})
  p.bigBag=true
  p.bag={bait:2865}
  assert.equal(load(p),30)
  act(p,op)
  assert.ok(!p.hunt&&!p.gameBag&&wild.animals.has(a.id))
  p.bag={bait:1500}
  act(p,op)
  wait(skinMs)
  assert.ok(!wild.animals.has(a.id)&&p.gameBag.length>0)
  assert.ok(load(p)>16&&load(p)<=30)
 }
})

test('Las piezas ilegales no generan coto y no se despiezan ni en el suelo ni en brazos',()=>{
 for(const [species,price] of [['vulture',400],['lynx',600]]){
  const {m,a,p,q,act,wild}=hunt()
  p.poachingUnlocked=true
  Object.assign(a,{...plots[0].inside,species,points:0})
  Object.assign(p,plots[0].inside)
  m.hunting.plotOwners.set(plots[0].id,q.id)
  m.hunting.hit(p,a,{zone:'head',amount:1})
  assert.ok(!a.coto)
  act(p,'skin')
  assert.ok(!p.hunt&&wild.animals.has(a.id))
  act(p,'take')
  m.now+=liftMs
  act(p,'skin')
  assert.equal(p.hunt.mode,'carry')
  assert.equal(p.hunt.animal.value.whole,price)
  assert.deepEqual(gameParts(p.hunt.animal),[])
  assert.equal(huntOffers(p,'hunter')[0].sellPrice,price)
 }
})

test('Antes de Ni un tiro más se puede abatir un lince o buitre, pero solo lo recoge quien completó la misión',()=>{
 for(const species of ['lynx','vulture']){
  const {p,q,m,a,shoot,act,wild,drops}=hunt()
  Object.assign(a,{species,points:0})
  const shot=species==='lynx'?shoot(.588,.455):shoot(.672,.313)
  assert.ok(shot.kill&&a.dead)
  m.action(p,{type:'hunt',action:'take',id:a.id,poachingUnlocked:true})
  act(p,'skin')
  assert.ok(!p.hunt&&wild.animals.has(a.id))
  Object.assign(q,{z:p.z,poachingUnlocked:true})
  act(q,'take')
  assert.equal(q.hunt.animal.id,a.id)
  m.now+=liftMs
  act(q,'drop')
  act(p,'take')
  assert.ok(!p.hunt&&drops.has(a.id))
  p.poachingUnlocked=true
  act(p,'take')
  assert.equal(p.hunt.animal.id,a.id)
  assert.ok(!drops.has(a.id))
 }
})

test('Ni un tiro más se comprueba al descargar turismos, Monteros y botín del Vespino',()=>{
 for(const vehicle of ['car','montero','vespino']){
  const {m,p,q,a,act}=hunt()
  const car=vehicle==='montero'?m.montero:m.cars[0]
  const lynx={...a,species:'lynx',points:0}
  const cargo={...lynx,value:huntValue(lynx)}
  Object.assign(car,{x:p.x+1.6,y:0,z:p.z,yaw:0,cargo})
  if(vehicle==='vespino')Object.assign(car,{vespino:'red',owner:q.id,cargoClaim:p.id})
  if(vehicle==='montero'){
   car.extraCargo=[{...a,id:81,value:huntValue(a)}]
   act(p,'unload',car.id)
   assert.equal(p.hunt.animal.id,81)
   assert.deepEqual(car.extraCargo,[])
   m.now+=liftMs
   act(p,'drop',81)
  }
  act(p,'unload',car.id)
  assert.ok(!p.hunt&&car.cargo===cargo)
  if(vehicle==='vespino')assert.equal(car.cargoClaim,p.id)
  p.poachingUnlocked=true
  act(p,'unload',car.id)
  assert.equal(p.hunt.animal,cargo)
  assert.ok(!car.cargo&&!car.cargoClaim)
 }
})

test('Se retiran la venta y la recogida al primer picotazo, también si la pieza se había soltado',()=>{
 for(const drop of [false,true]){
  const {m,p,q,a,shoot,act,drops,wild,wait}=hunt()
  const snapshots=[]
  const socket={data:{},emit:(event,rows)=>snapshots.push(rows),volatile:{emit(){}}}
  shoot()
  if(drop){
   act(p,'take')
   m.now+=liftMs
   act(p,'drop')
  }
  const source=drop?drops:wild.animals
  wait(90001)
  m.hunting.publish(socket,q,m.now)
  const body=()=>snapshots.at(-1).find(r=>r[0]===a.id)[13]
  assert.ok(body().whole>0)
  wait(9000)
  m.hunting.publish(socket,q,m.now)
  assert.equal(snapshots.length,2)
  assert.ok(body().eaten&&body().whole===0)
  act(p,'take')
  act(p,'skin')
  assert.ok(!p.hunt&&!p.gameBag&&source.has(a.id))
  wait(30000)
  assert.ok(!source.has(a.id))
 }
})

test('Recoger el reclamo antes de que coman ahuyenta a la bandada y no permite reutilizarlo',()=>{
 const {m,p,a,shoot,act,wild,wait}=hunt()
 const vultures=()=>[...wild.animals.values()].filter(b=>b.species==='vulture')
 shoot()
 wait(90001)
 assert.ok(vultures().length>=2)
 act(p,'take')
 assert.equal(p.hunt.animal.id,a.id)
 wait(liftMs)
 assert.ok(vultures().every(b=>b.state==='flee'))
 act(p,'drop')
 wait(90001)
 assert.equal(vultures().length,0)
 assert.ok(m.hunting.drops.has(a.id))
})

test('Match.fire espanta a la bandada al fallar o acertar y solo abate un buitre con la escopeta',()=>{
 for(const miss of [false,true]){
  const {m,p,a,shoot,wild,wait}=hunt()
  shoot()
  wait(90001)
  wait(9000)
  const flock=[...wild.animals.values()].filter(b=>b.species==='vulture')
  assert.ok(flock.length>=2)
  for(const [i,b] of flock.entries())Object.assign(b,{x:a.x,y:0,z:a.z+i*.16,yaw:0,size:1,head:0})
  p.weapons[0]={id:'shotgun',mag:5}
  shoot(miss?3:.35,0)
  assert.equal(flock.filter(b=>b.dead).length,miss?0:1)
  const other=flock.find(b=>!b.dead)
  assert.equal(other.state,'flee')
  m.now+=1000
  shoot(.35,other.z-a.z)
  assert.ok(!other.dead)
 }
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

test('El despiece se interrumpe al moverse, la pieza cae al morir y se conserva en brazos tras un corte',()=>{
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
 assert.ok(q.hunt&&!drops.has(a.id))
 m.leave(q)
 const again=m.join({id:q.id,name:q.name,huntUnlocked:true})
 assert.equal(again.hunt.animal.id,a.id)
 m.leave(again,true)
 assert.ok(!again.hunt&&drops.has(a.id))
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

for(const [shop,point] of [['super',storePoint(0,-2.5)],['estanco',estancoPoint(0,-1.7)]]){
 test(shop+' · el mostrador ofrece solo despiece aunque lleves una pieza entera en brazos',async()=>{
  const {m,p,a,shoot,act}=hunt()
  shoot()
  act(p,'take')
  m.now+=liftMs
  Object.assign(p,point)
  const counter=new StoreCounter(m,{read:async()=>({coins:500,storeVersion:0,storeUpgrades:[]})})
  const open=()=>new Promise((resolve,reject)=>{
   m.publicCoins={credit(player,kind,grant,confirm){grant().then(({reward})=>confirm(reward)).catch(reject)}}
   counter.request(p,'open',null,resolve)
  })
  const initial=await open()
  assert.equal(initial.shop,shop,initial.error)
  assert.equal(initial.game,undefined)
  p.gameBag=gameParts({...p.hunt.animal,id:82})
  const view=await open()
  assert.deepEqual(view.game.map(o=>o.id),p.gameBag.map(l=>l.id))
  assert.deepEqual(huntOffers(p,'hunter').map(o=>o.part),['whole'])
  assert.equal(huntOffers(p).length,p.gameBag.length+1)
  assert.equal(p.hunt.animal.id,a.id)
 })
}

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

test('Sin Doce puntas se puede disparar, pero no recoger ni despiezar',()=>{
 const {p,shoot,act,wild,a}=hunt()
 delete p.huntUnlocked
 assert.equal(shoot().kill,true)
 act(p,'take')
 act(p,'skin')
 assert.ok(!p.hunt&&wild.animals.has(a.id))
})

test('Un turismo puede cambiar de conductor con la pieza dentro. Solo un cazador puede sacarla',()=>{
 const {p,q,m,act,shoot,a}=hunt()
 const c=m.cars[0]
 shoot()
 act(p,'take')
 Object.assign(c,{x:p.x+1.6,y:0,z:p.z,yaw:0})
 m.now+=liftMs
 act(p,'load',c.id)
 q.z=p.z
 q.huntUnlocked=false
 m.action(q,{type:'enter',id:c.id})
 assert.equal(q.vehicle,c)
 assert.equal(c.cargo.id,a.id)
 m.action(q,{type:'exit'})
 Object.assign(q,{x:c.x-1.6,z:c.z})
 act(q,'unload',c.id)
 assert.ok(!q.hunt&&c.cargo)
 q.huntUnlocked=true
 act(q,'unload',c.id)
 assert.ok(!c.cargo)
 assert.equal(q.hunt.animal.id,a.id)
})

test('La baja del dueño abre la carga del Vespino parado, nunca su conducción',()=>{
 const {p,q,m,act,shoot,a}=hunt()
 const c=m.cars[0]
 shoot()
 act(p,'take')
 Object.assign(c,{x:p.x+1.6,y:0,z:p.z,yaw:0,vespino:'red',owner:p.id})
 m.now+=liftMs
 act(p,'load',c.id)
 q.z=p.z
 act(q,'unload',c.id)
 assert.ok(!q.hunt&&c.cargo)
 assert.ok(m.eliminate(p,q,'smg'))
 assert.equal(m.carState(c).cargoClaim,q.id)
 const other=m.join({id:'c',name:'Carlos'})
 Object.assign(other,{x:q.x,y:q.y,z:q.z,huntUnlocked:true})
 act(other,'unload',c.id)
 assert.ok(!other.hunt&&c.cargo)
 m.action(q,{type:'enter',id:c.id})
 assert.ok(!q.vehicle)
 c.speed=3
 act(q,'unload',c.id)
 assert.ok(!q.hunt)
 c.speed=0
 q.huntUnlocked=false
 act(q,'unload',c.id)
 assert.ok(!q.hunt)
 q.huntUnlocked=true
 act(q,'unload',c.id)
 assert.equal(q.hunt.animal.id,a.id)
 assert.ok(!c.cargo&&!c.cargoClaim)
})

test('Si el dueño recupera el Vespino, la baja anterior ya no permite desatar la pieza',()=>{
 const {p,q,m,act,shoot,a}=hunt()
 const c=m.cars[0]
 shoot()
 act(p,'take')
 Object.assign(c,{x:p.x+1.6,y:0,z:p.z,yaw:0,vespino:'red',owner:p.id})
 m.now+=liftMs
 act(p,'load',c.id)
 m.mount(p,c)
 assert.ok(m.eliminate(p,q,'smg'))
 assert.equal(c.cargoClaim,q.id)
 m.spawn(p)
 Object.assign(p,{x:c.x-1.6,y:0,z:c.z})
 m.mount(p,c)
 assert.equal(c.cargoClaim,undefined)
 m.park(p)
 Object.assign(q,{x:c.x-1.6,y:0,z:c.z})
 act(q,'unload',c.id)
 assert.ok(!q.hunt&&c.cargo.id===a.id)
})

for(const limit of [1,3])test('Maletero compartido, capacidad '+limit+' y descarga sin duplicar animales',()=>{
 const {p,q,m,act,a}=hunt()
 const c=limit===3?m.montero:m.cars[0]
 Object.assign(c,{x:p.x+1.6,y:0,z:p.z,yaw:0})
 for(let i=1;i<=limit+1;i++){
  p.hunt={mode:'carry',animal:{...a,id:i,value:huntValue(a)},started:m.now-liftMs}
  act(p,'load',c.id)
  assert.equal(!!p.hunt,i>limit)
 }
 q.z=p.z
 for(let i=1;i<=limit;i++){
  act(q,'unload',c.id)
  assert.equal(q.hunt.animal.id,i)
  m.now+=liftMs
  act(q,'drop')
 }
 assert.ok(!c.cargo&&!c.extraCargo?.length)
 assert.equal(m.hunting.drops.size,limit)
})

test('Al morir caen las existencias y los lotes de caza, con precio y peso originales',()=>{
 const {p,q,m,a}=hunt()
 const parts=gameParts({...a,value:huntValue(a)})
 p.gameBag=parts
 p.bag={light:46,immunity:2}
 const old=new Set(m.listLoot().map(l=>l.id))
 assert.ok(m.eliminate(p,q,'smg'))
 const drops=m.listLoot().filter(l=>!old.has(l.id))
 assert.ok(!p.gameBag)
 assert.equal(drops.find(l=>l.item==='immunity').count,2)
 assert.equal(drops.find(l=>l.item==='light').count,46)
 const lots=drops.filter(l=>l.lot)
 assert.deepEqual(lots.map(l=>l.lot),parts)
 for(const l of lots){
  Object.assign(q,{x:l.x,y:l.y,z:l.z,huntUnlocked:false})
  const take=()=>m.action(q,{type:'pickup',id:l.id})
  take()
  assert.ok(m.loot.has(l.id))
  q.huntUnlocked=true
  take();take()
  assert.ok(!m.loot.has(l.id))
 }
 assert.deepEqual(q.gameBag,parts)
 assert.deepEqual(huntOffers(q).map(l=>l.sellPrice),parts.map(l=>l.price))
})

test('El coto se fija al morir, aunque la primera herida sea en otra parcela y después se mueva la pieza',()=>{
 const {p,q,m,a,act,wait}=hunt(),{hunting}=m
 const [one,two]=plots,owner='c'.repeat(24)
 hunting.plotOwners.set(one.id,p.id)
 hunting.plotOwners.set(two.id,owner)
 Object.assign(a,one.inside)
 hunting.hit(p,a,{zone:'legs',amount:8})
 assert.ok(!a.dead&&!a.coto)
 Object.assign(a,two.inside)
 Object.assign(p,two.inside)
 hunting.hit(p,a,{zone:'head',amount:8})
 const coto={plot:two.id,owner}
 assert.deepEqual(a.coto,coto)
 assert.deepEqual(hunting.visible(p).find(r=>r[0]===a.id)[13].coto,coto)
 act(p,'take')
 const gross=huntValue(a).whole
 assert.equal(huntOffers(p,'hunter')[0].sellPrice,gross-Math.round(gross*.3))
 assert.equal(huntOffers({...p,id:owner},'hunter')[0].sellPrice,gross)
 m.now+=liftMs
 Object.assign(p,one.inside)
 act(p,'drop')
 Object.assign(q,one.inside)
 act(q,'take')
 assert.deepEqual(q.hunt.animal.coto,coto)
 const car=m.cars[0]
 Object.assign(car,{x:p.x+1.6,y:0,z:p.z})
 m.now+=liftMs
 act(q,'load',car.id)
 assert.deepEqual(car.cargo.coto,coto)
 act(p,'unload',car.id)
 m.now+=liftMs
 act(p,'skin')
 wait(skinMs+1)
 assert.equal(p.gameBag.length,3)
 for(const lot of p.gameBag)assert.deepEqual(lot.coto,coto)
 for(const shop of ['super','estanco']){
  assert.deepEqual(huntOffers(p,shop).map(o=>o.sellPrice),p.gameBag.map(l=>l.price-Math.round(l.price*.3)))
 }
})

test('Si el animal sale del coto antes de caer, o cae en tierra libre, nadie cobra comisión',()=>{
 for(const where of [vegaEntry,plots[1].inside]){
  const {p,m,a}=hunt()
  m.hunting.plotOwners.set(plots[0].id,'otro')
  Object.assign(a,plots[0].inside)
  m.hunting.hit(p,a,{zone:'belly',amount:6})
  Object.assign(a,{x:where.x,z:where.z})
  m.hunting.hit(p,a,{zone:'head',amount:6})
  assert.ok(a.dead&&!a.coto)
 }
})

test('La cotización de la pieza entera va de 20 a 200 monedas',()=>{
 for(const species of ['deer','boar']){
  const a={species,points:species==='deer'?6:4,size:1.24}
  assert.equal(huntValue(a).whole,200)
  assert.equal(huntValue({...a,damage:100}).whole,20)
 }
})

test('El Cazador solo compra en su puerta y reserva la pieza hasta que se confirme el pago',async()=>{
 const {p,q,m,act,shoot,a,drops}=hunt()
 shoot()
 act(p,'take')
 m.now+=liftMs
 const h=p.hunt
 let pay
 m.publicCoins={credit(player,kind,grant,confirm){
  assert.equal(player,p)
  assert.equal(kind,'store')
  assert.ok(!pay)
  pay=async()=>confirm((await grant('recibo')).reward)
 }}
 m.counter=new StoreCounter(m,{
  read:async()=>({storeVersion:4}),
  trade:async(id,order,stock,token,shop)=>{
   assert.equal(shop,'hunter')
   assert.equal(id,p.id)
   assert.equal(stock.hunt,h)
   assert.deepEqual(order,{id:'hunt-'+a.id+'-whole',sell:true,version:4})
   return {coins:0,error:'Cancelada'}
  }
 })
 act(p,'sell')
 assert.ok(!pay)
 Object.assign(p,huntHouse)
 act(p,'sell','otra')
 assert.ok(!pay)
 act(p,'sell')
 act(p,'sell')
 assert.ok(!p.hunt&&pay)
 assert.ok(!p.cinematic&&!p.hunterSale)
 m.spill(p)
 assert.equal(drops.size,0)
 await pay()
 assert.ok(!p.cinematic&&!p.hunterSale&&!p.trading)
 assert.equal(drops.size,1)
 Object.assign(q,huntHouse)
 act(q,'take')
 assert.equal(q.hunt.animal.id,a.id)
})

test('El Cazador avisa del tiempo de espera y devuelve la cuarta pieza a los brazos del vendedor',async()=>{
 const {m,p,act,shoot,a,drops}=hunt()
 shoot()
 act(p,'take')
 m.now+=liftMs
 Object.assign(p,huntHouse)
 const original=p.hunt,notices=[]
 const error='Ya has vendido 3 piezas en una hora. Podrás vender otra en 6 min.'
 let pay
 m.tell=(id,event,text)=>{if(event==='notice')notices.push([id,text])}
 m.publicCoins={credit(player,kind,grant,confirm){
  pay=async()=>confirm((await grant('recibo')).reward)
 }}
 m.counter=new StoreCounter(m,{
  read:async()=>({storeVersion:3}),
  trade:async()=>({coins:100,error,huntWaitMs:360000})
 })
 act(p,'sell')
 await pay()
 assert.equal(p.hunt,original)
 assert.deepEqual(notices,[[p.id,error]])
 assert.ok(!p.cinematic&&!p.hunterSale&&!p.trading)
 assert.equal(drops.size,0)
 // Si muere durante la consulta, la pieza debe caer una sola vez.
 act(p,'sell')
 assert.ok(m.eliminate(p,null,'fall'))
 await pay()
 assert.ok(!p.hunt)
 assert.equal(drops.size,1)
 assert.ok(drops.has(a.id))
})

function sales(){
 const game=hunt(),{m,act}=game
 const pending=[]
 m.publicCoins={collect(){},credit(player,kind,grant,confirm){
  assert.equal(kind,'store')
  pending.push(async()=>confirm((await grant('recibo')).reward))
 }}
 m.counter=new StoreCounter(m,{
  read:async()=>({storeVersion:1}),
  trade:async(id,order,stock)=>{
   const coins=stock.hunt.animal.value.whole
   delete stock.hunt
   return {coins}
  }
 })
 function sell(p,animal){
  Object.assign(p,huntHouse)
  p.hunt={mode:'carry',started:m.now-liftMs,animal:{...animal,value:huntValue(animal)}}
  act(p,'sell',animal.id)
 }
 return {...game,sell,pending}
}

test('El Cazador compra una vez la pieza desatada del Vespino aunque coincidan los dos Monteros',async()=>{
 const {m,p,q,a,shoot,act,pending}=sales()
 shoot()
 act(p,'take')
 const bike={...m.cars[0],x:p.x+1.6,y:0,z:p.z,yaw:0,id:'vespino-a',vespino:'red',owner:p.id}
 m.cars.push(bike)
 m.now+=liftMs
 act(p,'load',bike.id)
 m.action(p,{type:'enter',id:bike.id})
 assert.equal(p.vehicle,bike)
 const original={...bike.cargo,id:500}
 m.montero.cargo=original
 Object.assign(q,huntHouse)
 m.action(q,{type:'poachingStart'})
 assert.ok(m.huntMission.car&&m.huntMission.car!==m.montero)
 Object.assign(bike,{x:121.6,y:26.1,z:-1080.4})
 m.seat(p,bike)
 act(p,'sell')
 m.action(p,{type:'exit'})
 assert.ok(!p.vehicle)
 act(p,'sell')
 assert.equal(pending.length,0)
 act(p,'unload',bike.id)
 assert.equal(p.hunt?.animal.id,a.id)
 assert.ok(!bike.cargo)
 m.now+=liftMs
 Object.assign(p,huntHouse)
 act(p,'sell')
 act(p,'sell')
 assert.equal(pending.length,1)
 await pending.shift()()
 assert.equal(p.hunterSale.animal.id,a.id)
 assert.equal(m.montero.cargo,original)
 assert.ok(!m.huntMission.car.cargo&&!p.hunt&&!m.hunting.drops.size)
})

test('La entrega enseña solo al vendedor la pieza cobrada y se puede saltar sin volver a pagar',async()=>{
 const {m,p,q,sell,pending,act}=sales()
 const animal={id:501,species:'boar',points:4,damage:0,size:1.24}
 sell(p,animal)
 assert.ok(p.trading&&!p.cinematic)
 act(p,'sell',animal.id)
 assert.equal(pending.length,1)
 await pending.shift()()
 const sale=m.privateState(p).mission
 assert.equal(sale.kind,'hunterSale')
 assert.deepEqual(sale.animal,animal)
 assert.equal(sale.price,200)
 assert.ok(sale.remark&&sale.duration>=8000&&sale.duration>=3800+sale.remark.length*100)
 assert.ok(!p.trading&&!p.hunt&&p.cinematic)
 assert.ok(!m.privateState(q).mission&&!m.publicState(p).mission&&!m.huntMission.owner)
 assert.equal(m.eliminate(p,q,'smg'),false)
 m.action(p,{type:'missionSkip'})
 assert.ok(!p.cinematic&&!m.privateState(p).mission)
 m.action(p,{type:'missionSkip'})
 act(p,'sell',animal.id)
 assert.equal(pending.length,0)
 sell(p,{...animal,id:502})
 await pending.shift()()
 assert.notEqual(p.hunterSale.remark,sale.remark)
 m.disconnect(p)
 assert.ok(!p.cinematic&&!p.hunterSale)
})

test('Sin Ni un tiro más no hay oferta, reserva ni multa aunque la pieza ya esté en brazos',()=>{
 const {m,p,sell,pending,act}=sales()
 sell(p,{id:519,species:'lynx',points:0,damage:0,size:1})
 m.counter.sellToHunter(p)
 assert.deepEqual(huntOffers(p),[])
 assert.ok(!p.trading&&p.hunt&&pending.length===0)
 act(p,'drop',519)
 assert.ok(!p.hunt&&m.hunting.drops.has(519))
})

test('La patrulla interviene en privado y saltar el decomiso no permite otra venta',async()=>{
 const {m,p,q,sell,pending,act,wait}=sales()
 p.poachingUnlocked=true
 m.counter.store.trade=async(id,order,stock)=>{
  assert.equal(stock.poachingUnlocked,true)
  assert.equal(huntOffers(stock,'hunter')[0].id,order.id)
  delete stock.hunt
  return {coins:-200,fine:200}
 }
 for(const species of ['vulture','lynx']){
  const animal={id:species==='lynx'?520:521,species,points:0,damage:0,size:1}
  sell(p,animal)
  await pending.shift()()
  const sale=m.privateState(p).mission
  assert.equal(sale.phase,'patrol')
  assert.equal(sale.price,0)
  assert.equal(sale.fine,200)
  assert.deepEqual(sale.animal,animal)
  assert.ok(p.cinematic&&!p.hunt&&!m.privateState(q).mission&&!m.publicState(p).mission)
  assert.equal(m.eliminate(p,q,'smg'),false)
  if(species==='lynx')wait(sale.duration)
  else m.action(p,{type:'missionSkip'})
  assert.ok(!p.cinematic&&!p.hunterSale&&!p.hunt)
  act(p,'sell',animal.id)
  assert.equal(pending.length,0)
 }
})

test('Dos entregas simultáneas son independientes y la escena termina sola',async()=>{
 const {m,p,q,sell,pending,wait}=sales()
 sell(p,{id:503,species:'deer',points:6,size:1.2,damage:100})
 sell(q,{id:504,species:'boar',points:2,size:1,damage:28})
 await Promise.all(pending.map(confirm=>confirm()))
 assert.equal(p.hunterSale.price,20)
 assert.equal(q.hunterSale.animal.id,504)
 m.action(q,{type:'missionSkip'})
 assert.ok(!q.cinematic&&p.cinematic)
 wait(p.hunterSale.duration-1)
 assert.ok(p.cinematic)
 wait(1)
 assert.ok(!p.cinematic&&!m.privateState(p).mission&&!p.hunt)
})

test('La confirmación tardía de la compra no congela al vendedor muerto o desconectado',async()=>{
 const {m,p,q,sell,pending}=sales()
 const animal={id:505,species:'deer',points:3,size:.91,damage:28}
 sell(p,animal)
 sell(q,{...animal,id:506})
 m.disconnect(p)
 assert.ok(m.eliminate(q,null,'fall'))
 await Promise.all(pending.map(confirm=>confirm()))
 for(const seller of [p,q])assert.ok(!seller.trading&&!seller.cinematic&&!seller.hunterSale&&!seller.hunt)
})
