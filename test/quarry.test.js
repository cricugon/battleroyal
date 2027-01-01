import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import {RIVER_GATE,RIVER_PARK} from '../shared/river.js'
import {quarry,stoneCart,atRock} from '../shared/quarry.js'
import {southX,HORCAJO} from '../shared/povedilla.js'
import {inBounds} from '../shared/perimeter.js'
import {CHOP_MS,HIT_MS} from '../shared/poplar.js'
import {pickaxeOffer} from '../shared/farmStock.js'
import {setupStore} from '../server/store.js'
import {roadChoice} from '../roadChoice.js'

const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Match} from './server/match.js'
  export {quarryBank} from './server/quarry.js'
  export {blocked,ground,meshHeight} from './world.js'
  export {carInBounds,exitPoint,nearCar,drive} from './shared/driving.js'
  export {canMove,installObstacles} from './shared/physics.js'
  export {quarryHighway} from './riverRoute.js'
  export {createCrayfishView} from './crayfishView.js'
  export {Scene,PerspectiveCamera} from 'three'
  export {quarryYard,quarryEffects} from './quarryModel.js'
  export {createAxeView} from './poplarView.js'
 `},platform:'node',bundle:true,format:'cjs',external:['mongodb'],loader:{'.glb':'empty'},write:false
})
new Function('module','require','Path2D',outputFiles[0].text)(bundle,createRequire(import.meta.url),class {moveTo(){}lineTo(){}closePath(){}})
const {Match,quarryBank,blocked,ground,meshHeight,carInBounds,canMove,drive,installObstacles,exitPoint,nearCar,quarryHighway}=bundle.exports
const {createCrayfishView,Scene,PerspectiveCamera,quarryYard,quarryEffects,createAxeView}=bundle.exports
installObstacles()
const id='c'.repeat(24)
function game(pickaxe=true,duel=false){
 const m=new Match({now:100000,crowd:false,duel})
 const user={id,name:'Carmen',pickaxe,stone:30000}
 const p=m.join(user,'desktop',duel?'red':undefined)
 const car=Object.assign(m.cars[0],RIVER_GATE)
 const act=type=>m.action(p,{type})
 const tick=async ms=>{
  m.input(p,{yaw:p.yaw,pitch:0,right:0,forward:0})
  m.step(.025,m.now+ms)
  await m.quarry?.pending.get(id)
 }
 if(m.quarry)m.quarry.credit=async(who,amount)=>{
  assert.equal(who,id)
  assert.ok(amount>=2&&amount<=4)
  return {stone:user.stone+=amount}
 }
 m.mount(p,car)
 return {m,p,user,car,act,tick}
}
function walk({p,m,car}){
 Object.assign(car,{x:-504,z:264,y:quarry.y,yaw:-Math.PI/2})
 m.seat(p,car)
 m.park(p)
 Object.assign(p,quarry)
}

test('Cantera · desvío de la derecha, arcén abierto y explanada transitable antes de El Horcajo',()=>{
 assert.ok(quarry.z<HORCAJO.z&&quarry.x<southX(quarry.z))
 assert.ok(!inBounds(quarry.x,quarry.z)&&!inBounds(quarry.x,quarry.z,0,true,'quarry'))
 assert.ok(!inBounds(HORCAJO.x,HORCAJO.z,0,false,'quarry')&&!inBounds(RIVER_PARK.x,RIVER_PARK.z,0,false,'quarry'))
 assert.equal(ground(quarry.x,quarry.z),quarry.y)
 assert.equal(meshHeight(quarry.x,quarry.z),quarry.y)
 assert.ok(blocked(-517,264)&&blocked(stoneCart.x,stoneCart.z))
 for(const harinaRoute of ['river','quarry']){
  const car={id:'a',car:true,...quarry,x:-505,yaw:-Math.PI/2,harinaRoute,speed:0}
  const door=exitPoint(car,[car])
  assert.ok(door&&canMove(car,door.x,door.z))
  assert.equal(nearCar([car],{...door,id:3,harinaRoute}),car)
  for(let i=1;i<quarryHighway.length;i++){
   const [x,z]=quarryHighway[i-1],[u,v]=quarryHighway[i],steps=Math.ceil(Math.hypot(u-x,v-z))
   let prev=ground(x,z)
   for(let j=1;j<=steps;j++){
    const a=x+(u-x)*j/steps,b=z+(v-z)*j/steps,y=ground(a,b),where=a+','+b
    assert.ok(carInBounds(car,a,b,false)&&!blocked(a,b,2.4),where)
    assert.ok(Math.abs(y-prev)<.13,where)
    prev=y
   }
  }
  for(let x=-505;x>=quarry.x;x-=.5)assert.ok(canMove(car,x,264))
  assert.ok(atRock({...quarry}))
 }
})

test('Cantera · el conductor entra por el desvío que dibuja el radar y regresa al carril',()=>{
 const highway=quarryHighway.slice(-5)
 const path=[[southX(215),215],[southX(254),254],...highway.slice(-4)]
 for(const reverse of [false,true]){
  const course=reverse?[...path].reverse():path
  const [x,z]=course[0],car={id:'a',car:true,x,y:ground(x,z),z,yaw:reverse?Math.PI/2:.24,speed:0,steer:0,harinaRoute:'quarry'}
  const distance=([u,v])=>Math.hypot(u-car.x,v-car.z)
  let target=1
  for(let time=0;time<40;time+=.04){
   if(distance(course[target])<4&&++target===course.length)break
   const [u,v]=course[target],angle=Math.atan2(u-car.x,v-car.z)-car.yaw
   const right=-Math.atan(4.872*Math.sin(angle)/distance(course[target]))*(1+(car.speed/10)**2)/.59
   drive(car,{forward:1,right,brake:car.speed>5},.04,[car])
   assert.ok(car.speed>0,'Obstáculo en '+car.x+','+car.z)
  }
  assert.equal(target,course.length)
 }
})

test('Cantera · sin misión previa, sin abrir el río, sin pico prestado ni botín de piedra',async()=>{
 const g=game(false),{m,p,user,car,act,tick}=g
 act('riverTravel')
 assert.ok(!p.riverTrip)
 act('quarryTravel')
 assert.ok(p.riverTrip?.quarry&&car.harinaRoute==='quarry'&&p.harinaRoute==='quarry')
 act('quarryMine')
 assert.ok(!p.swing)
 walk(g)
 act('quarryMine')
 assert.ok(!p.swing)
 p.pickaxe=user.pickaxe=true
 p.bag={heavy:500}
 p.yaw=-Math.PI/2
 act('quarryMine')
 assert.ok(!p.swing)
 p.yaw=quarry.yaw
 act('quarryMine')
 assert.equal(m.privateState(p).swing.pickaxe,true)
 assert.equal(m.privateState(p).pickaxe,true)
 await tick(HIT_MS-1)
 assert.equal(p.stone,30000)
 await tick(1)
 const one=p.stone
 assert.ok(one>=30002&&one<=30004)
 for(let i=0;i<5;i++)act('quarryMine')
 await tick(CHOP_MS-HIT_MS)
 assert.equal(p.stone,one)
 await tick(HIT_MS)
 assert.ok(p.stone>one&&m.privateState(p).stone===user.stone)
 assert.equal(p.bag.stone,undefined)
 act('quarryStop')
 await tick(CHOP_MS)
 const saved=p.stone
 act('quarryMine')
 p.x+=3
 await tick(HIT_MS)
 assert.ok(!p.swing&&p.stone===saved)
 Object.assign(p,quarry)
 act('quarryMine')
 assert.ok(p.swing)
 m.eliminate(p)
 await tick(CHOP_MS)
 assert.ok(!p.riverTrip&&!p.swing&&!car.riverOwner&&p.stone===saved&&p.pickaxe)
 m.disconnect(p)
 const again=m.join(user)
 assert.equal(m.privateState(again).stone,saved)
 assert.ok(m.privateState(again).pickaxe)
 const duel=game(true,true)
 duel.act('quarryTravel')
 assert.ok(!duel.p.riverTrip&&!duel.p.pickaxe&&!duel.p.stone)
})

test('Cantera · el último golpe se guarda una vez y el remolque se conserva al volver a entrar',async()=>{
 const g=game(),{m,p,user,act,tick}=g
 act('quarryTravel')
 walk(g)
 let writes=0,resolve
 m.quarry.credit=quarryBank({
  async findOneAndUpdate(filter,update){
   assert.equal(filter.pickaxe,true)
   writes++
   Object.assign(user,update.$set)
   user.stone+=update.$inc.stone
   await new Promise(done=>resolve=done)
   throw Error('Se perdió la respuesta después de guardar')
  },
  async findOne(filter){return filter.stoneStrike===user.stoneStrike?user:null}
 })
 act('quarryMine')
 const hit=tick(HIT_MS)
 m.disconnect(p)
 const again=m.join(user)
 resolve()
 await hit
 assert.equal(writes,1)
 assert.equal(again.stone,user.stone)
 assert.ok(again.riverTrip?.quarry&&again.harinaRoute==='quarry'&&!again.swing)
 act('missionCancel')
 assert.ok(!again.harinaRoute&&!again.riverTrip)
})

test('Pico · compra única de 25 monedas en ambas tiendas, sin huerta ni misión, saldo protegido',async()=>{
 for(const shop of ['super','estanco']){
  const p={id,bag:{}},user={coins:25}
  const users={findOne:async()=>user,findOneAndUpdate:async(filter,update)=>{
   assert.deepEqual(filter.pickaxe,{$ne:true})
   assert.deepEqual(filter.coins,{$gte:25})
   if(user.pickaxe||user.coins<25)return null
   Object.assign(user,update.$set)
   user.coins+=update.$inc.coins
   user.storeVersion=1
   return user
  }}
  const store=setupStore({collection:()=>users})
  const order={id:pickaxeOffer.id,version:0,count:1,sell:false}
  const trade=(buyer=p,params={})=>store.trade(id,{...order,...params},buyer,undefined,shop)
  assert.ok((await trade(null)).error)
  assert.ok((await trade({...p,team:'red'})).error)
  assert.ok((await trade(p,{count:5})).error)
  assert.ok((await trade(p,{sell:true})).error)
  const result=await trade()
  assert.ok(result.pickaxe&&p.pickaxe&&user.pickaxe)
  assert.equal(result.coins,0)
  user.coins=100
  assert.ok((await trade(p,{version:1})).error)
  assert.equal(user.coins,100)
  assert.deepEqual(p.bag,{})
 }
})

test('Cantera · el botón de acción permite empezar y parar, el remolque se llena y el pico se anima',()=>{
 const scene=new Scene(),view=createCrayfishView(scene)
 const p={...RIVER_GATE,vehicle:'car1',quarryAccess:true}
 const paint=(m=null)=>view.paint(p,m,null,true,1000)
 assert.equal(paint().action,'quarryTravel')
 p.crayfishDone=p.fishingDone=true
 assert.equal(paint().action,'roadChoice')
 Object.assign(p,quarry,{vehicle:null,stone:0})
 const m={kind:'river',phase:'free',quarry:true,carId:'car1'}
 assert.match(paint(m).line,/Compra el pico/)
 p.pickaxe=true
 assert.equal(paint(m).action,'quarryMine')
 p.swing={pickaxe:true,since:0}
 assert.equal(paint(m).action,'quarryStop')
 scene.add(quarryYard())
 const effects=quarryEffects(scene),cart=scene.getObjectByName('Remolque de piedra')
 assert.equal(cart.children.filter(c=>c.visible).length,1)
 effects.load(999999)
 assert.ok(cart.children.every(c=>c.visible))
 effects.strike(quarry.z,1000)
 effects.update(1100)
 effects.update(2500)
 const eye=new PerspectiveCamera(),pose=createAxeView(eye)
 eye.position.set(p.x,p.y+1.6,p.z)
 eye.rotation.y=p.yaw
 for(const aspect of [.52,1.77]){
  eye.aspect=aspect
  for(const t of [0,.28,.5,.75,1]){
   pose(t,p)
   const pick=eye.getObjectByName('Pico de cantera')
   assert.ok(pick.visible&&pick.position.toArray().every(Number.isFinite))
  }
 }
 pose(null,p)
 assert.ok(!eye.getObjectByName('Pico de cantera').parent.visible)
})

test('N-322 · teclado y pulsación en el menú dan acceso a la cantera sin cambiar el destino del río',t=>{
 const element=()=>({dataset:{},children:{},querySelector(key){return this.children[key]??={}},focus(){},click(){this.onclick()}})
 const buttons=[element(),element(),element()]
 const dialog={...element(),setAttribute(){},querySelectorAll(){return buttons},close(){this.open=false},showModal(){this.open=true}}
 t.after(()=>delete globalThis.document)
 globalThis.document={createElement:()=>dialog,body:{append(){}}}
 const p={...RIVER_GATE,vehicle:'car1',quarryAccess:true,crayfishDone:true},routes=[]
 const menu=roadChoice(p,()=>{},()=>{},route=>routes.push(route))
 menu.open()
 dialog.onkeydown({code:'Digit1',stopPropagation(){}})
 menu.open()
 buttons[0].click()
 menu.open()
 buttons[1].click()
 assert.deepEqual(routes,['quarry','quarry','river'])
})
