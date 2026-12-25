import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Match} from '../dist/match.mjs'
import {seats,standPoint,barMenu} from '../shared/barMenu.js'
import {barPatrol,barPoint,barPassage,insideBar} from '../shared/barNuevo.js'
import {decodeFrame,describeRoom,encodeFrame} from '../shared/stateFrames.js'
import {START} from '../shared/wine.js'
import {estancoPoint} from '../shared/estanco.js'
import {storePoint} from '../shared/superM.js'
import {ITEMS} from '../shared/catalog.js'

function room(duel=false){
 const calls=[],notices=[]
 const m=new Match({now:100000,crowd:false,duel,publicRewards:duel?undefined:{},
  tell(id,event,text){if(event==='notice')notices.push({id,text})}})
 const store={async barOrder(id,item,token){
  calls.push({id,item,token})
  const {wallet}=m.players.get(id),price=barMenu[item].price
  return wallet<price?{coins:wallet,error:'Saldo insuficiente'}:{coins:wallet-price}
 }}
 m.counter={store,step(){},busy(){return false},close(){}}
 function join(id,wineDone=true){
  const p=m.join({id,name:id,wineDone,wineEligible:!wineDone},'pc',duel?'blue':undefined)
  return Object.assign(p,standPoint(),{hp:48,wallet:12,dailyStreak:4,shieldUntil:0})
 }
 const p=join('Ana'),q=join('Luis')
 const sit=(player,seat)=>m.action(player,{type:'barSit',seat})
 const action=(type,data)=>m.action(p,{type,...data})
 const order=(item,request=randomUUID())=>action('barOrder',{item,request})
 const tick=()=>m.step(.025,m.now+25)
 return {m,p,q,join,sit,action,order,tick,store,calls,notices}
}

test('El pasillo sigue abierto con la patrulla y las tres sillas son obstáculos al caminar',()=>{
 const p={...standPoint(),barAccess:true,barGuards:true}
 const free=spot=>barPassage(p,spot.x,spot.z,.328)
 assert.ok(free(standPoint()))
 for(const seat of seats)assert.equal(free(seat),false)
 for(let i=1;i<=70;i++)assert.ok(free(barPoint(.19,-i/10)))
 for(const z of barPatrol){
  const spot=barPoint(-.48,z)
  p.barGuards=true
  assert.equal(free(spot),false)
  p.barGuards=false
  assert.ok(free(spot))
 }
})

test('La primera mesa tiene tres sillas exclusivas y exige entrar con permiso a pie',()=>{
 const {m,p,q,join,sit,action}=room()
 const guest=join('Sin entrega',false)
 sit(guest,0)
 assert.equal(guest.barSeat,undefined)
 for(const seat of [-1,3,'0',.5,null,undefined])sit(p,seat)
 assert.equal(p.barSeat,undefined)
 for(const pos of [barPoint(0,1.3),barPoint(0,-6),{...standPoint(),jump:1}]){
  Object.assign(p,pos)
  sit(p,0)
  assert.equal(p.barSeat,undefined)
 }
 p.jump=0
 sit(p,0)
 sit(p,1)
 sit(q,0)
 assert.equal(q.barSeat,undefined)
 sit(q,1)
 const r=join('Rosa')
 sit(r,2)
 for(const [seat,player] of [p,q,r].entries()){
  assert.equal(m.publicState(player).barSeat,seat)
  assert.equal(m.privateState(player).barSeat,seat)
  assert.ok(insideBar(player))
  for(const field of ['x','y','z','yaw','pitch'])assert.equal(player[field],seats[seat][field])
 }
 action('barStand')
 assert.ok(insideBar(p)&&p.barSeat==null)
 assert.equal(p.x,standPoint().x)
 assert.equal(p.z,standPoint().z)
 const fourth=join('Pedro')
 sit(fourth,0)
 assert.equal(fourth.barSeat,0)
 const duel=room(true)
 duel.p.barAccess=true
 duel.sit(duel.p,0)
 assert.equal(duel.p.barSeat,undefined)
})

test('Sentado se puede mirar, sin andar, disparar, saltar ni usar la mochila',()=>{
 const {m,p,q,sit,action,tick}=room()
 p.weapons[0]={id:'pistol',mag:5}
 p.bag.cigarette=1
 p.vx=2
 sit(p,0)
 m.input(p,{yaw:1,pitch:-.42,forward:1,right:1,firing:true,aim:true,run:true})
 for(const type of ['fire','jump','prone','reload','holster','use','drop','enter','equip']){
  action(type,{yaw:2,pitch:.6,item:'cigarette',slot:1})
 }
 for(let i=0;i<30;i++)tick()
 assert.equal(p.x,seats[0].x)
 assert.equal(p.z,seats[0].z)
 assert.equal(p.yaw,1)
 assert.equal(p.pitch,-.42)
 assert.equal(m.publicState(p).yaw,1)
 assert.equal(m.publicState(p).pitch,-.42)
 assert.ok(!p.jump&&!p.reloadAt&&!p.holstered&&!p.input.firing&&!p.input.aim&&!p.smoke)
 assert.equal(p.weapons[0].mag,5)
 assert.equal(p.bag.cigarette,1)
 assert.equal(m.publicState(p).weapon,null)
 assert.equal(m.damage(p,q,'knife'),false)
})

test('Solo se cobra una vez por recibo, se sirve un solo pedido y la espera es privada',async()=>{
 const {m,p,q,sit,action,order,calls}=room()
 const request=randomUUID()
 order('ensaladilla',request)
 sit(p,0)
 order('__proto__')
 order('beer','')
 order('wine',12)
 assert.equal(calls.length,0)
 order('ensaladilla',request)
 order('ensaladilla',request)
 order('wine')
 action('barStand')
 action('barEat')
 assert.equal(m.privateState(p).barSeat,0)
 assert.equal(m.privateState(p).barPending,true)
 assert.equal(m.publicState(p).barPending,undefined)
 assert.equal(p.hp,48)
 await m.publicCoins.flush()
 assert.equal(calls.length,1)
 assert.equal(p.wallet,11)
 assert.equal(p.dailyStreak,4)
 assert.equal(m.privateState(p).barPending,undefined)
 assert.equal(m.privateState(p).barSeat,0)
 assert.equal(m.privateState(p).barItem,'ensaladilla')
 assert.equal(m.publicState(p).barItem,'ensaladilla')
 assert.equal(m.publicState(p,false,false).barSeat,undefined)
 assert.equal(m.publicState(p,false,false).barItem,undefined)
 // También el valor cero debe sobrevivir a la compresión y a sus deltas.
 const signatures=[],bases=[]
 function frame(player){
  const state=describeRoom({players:[m.publicState(p),m.publicState(q)]})
  return decodeFrame(bases,encodeFrame(signatures,state,m.privateState(player)))
 }
 assert.equal(frame(p).me.barSeat,0)
 assert.equal(frame(q).players[0].barItem,'ensaladilla')
 order('beer')
 action('barStand')
 action('barEat')
 assert.equal(p.hp,48)
 assert.equal(frame(q).players[0].barItem,undefined)
 sit(p,2)
 assert.equal(frame(p).me.barItem,'ensaladilla')
 action('barEat',{item:'magra'})
 action('barEat')
 assert.equal(p.hp,68)
 assert.equal(frame(q).players[0].barItem,undefined)
 order('ensaladilla',request.replaceAll('-',''))
 await m.publicCoins.flush()
 assert.equal(calls.length,1)
 assert.equal(p.wallet,11)
 assert.equal(p.barItem,undefined)
})

test('La bebida respeta los límites de salud y blindaje y un pedido sin saldo no da consumición',async()=>{
 const {m,p,sit,action,order,notices}=room()
 sit(p,1)
 p.wallet=1
 order('wine')
 await m.publicCoins.flush()
 assert.ok(!p.barPending&&!p.barItem)
 assert.equal(notices.at(-1).text,'Saldo insuficiente')
 p.hp=3
 p.armor=ITEMS.plate.value-2
 order('beer')
 await m.publicCoins.flush()
 action('barEat')
 assert.equal(p.wallet,0)
 assert.equal(p.hp,1)
 assert.equal(p.armor,ITEMS.plate.value)
 assert.ok(p.plate)
})

test('Un corte durante el cobro libera la silla y conserva el pedido para la misma persona',async()=>{
 const {m,p,q,sit,order,store}=room()
 let complete
 store.barOrder=()=>new Promise(resolve=>{complete=resolve})
 sit(p,0)
 order('coffee')
 m.disconnect(p)
 sit(q,0)
 assert.equal(q.barSeat,0)
 complete({coins:11})
 await m.publicCoins.flush()
 assert.equal(m.publicState(p).barItem,undefined)
 assert.equal(m.publicState(q).barItem,undefined)
 const back=m.join({id:p.id,name:p.name,wineDone:true})
 sit(back,1)
 assert.equal(m.publicState(back).barItem,'coffee')
 assert.equal(back.wallet,11)
 m.leave(back,true)
 assert.equal(back.barSeat,undefined)
})

test('Una operación en cola se cancela al salir antes de iniciar el cobro',async()=>{
 const {m,p,sit,order,calls}=room()
 let release
 m.publicCoins.credit(p,'daily',()=>new Promise(resolve=>{release=resolve}))
 sit(p,0)
 order('wine')
 m.disconnect(p)
 release({coins:13,day:5})
 await m.publicCoins.flush()
 assert.equal(calls.length,0)
 assert.equal(p.wallet,13)
 assert.equal(p.dailyStreak,5)
 assert.ok(!p.barPending&&!p.barItem)
})

test('Un recibo antiguo no vuelve a servir y los reintentos de un cobro incierto usan un único recibo',async()=>{
 const {m,p,sit,order,store}=room()
 sit(p,0)
 store.barOrder=async()=>({coins:12,repeated:true})
 order('ensaladilla')
 await m.publicCoins.flush()
 assert.ok(!p.barItem&&!p.barPending)
 assert.equal(p.wallet,12)
 const requests=[]
 store.barOrder=async(id,item,token)=>{
  requests.push(token)
  if(requests.length===1)throw new Error('Respuesta perdida después del cargo')
  return {coins:11,repeated:true}
 }
 const token=randomUUID().replaceAll('-','')
 order('coffee',token)
 await m.publicCoins.flush()
 assert.deepEqual(requests,[token,token])
 assert.equal(p.wallet,11)
 assert.equal(m.privateState(p).barItem,'coffee')
})

test('Los guardias aparecen cerca del bar mientras dura el encargo. Cancelar sentado libera mesa y salida',()=>{
 const {m,p,q,join,sit,tick}=room()
 const owner=join('Recadero',false)
 const act=type=>m.action(owner,{type})
 const skip=()=>{act('missionSkip');tick()}
 assert.equal(m.privateState(p).barGuards,undefined)
 Object.assign(owner,START)
 act('wineStart')
 skip()
 assert.equal(p.barGuards,true)
 assert.equal(owner.barGuards,false)
 assert.equal(m.privateState(p).barGuards,true)
 assert.equal(m.privateState(owner).barGuards,undefined)
 assert.equal(m.publicState(p).barGuards,undefined)
 for(const point of [estancoPoint(0,-1.7),storePoint(0,-3)]){
  Object.assign(owner,point)
  act('wineTalk')
  skip()
 }
 Object.assign(owner,barPoint(0,-1))
 tick()
 skip()
 assert.ok(owner.barTrapped)
 Object.assign(owner,standPoint())
 sit(owner,0)
 assert.equal(owner.barSeat,0)
 act('missionCancel')
 assert.ok(!insideBar(owner)&&owner.barSeat==null&&!owner.barAccess)
 assert.equal(m.privateState(q).barGuards,undefined)
 tick()
 assert.equal(q.barGuards,false)
 sit(q,0)
 assert.equal(q.barSeat,0)
})
