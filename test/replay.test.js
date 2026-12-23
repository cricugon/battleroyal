import test from 'node:test'
import assert from 'node:assert/strict'
import {KillReplay,ReplayTransition,followFall} from '../online/replay.js'
import {fallSeconds} from '../shared/fall.js'

const start=10000,impact=start+4000,begin=impact+50
const feed={killerId:'a',killer:'Alba',victimId:'b',victim:'Bruno',weapon:'rifle'}
const me={id:'b',dead:true,by:'Alba',respawn:4950}
function players(t,dead=false){
 const base={x:(t-start)/1000,y:12,jump:0,pitch:0,armor:0,shield:0,connected:true}
 // El tirador mira hacia +Z y cruza repetidamente el límite de ±π.
 const yaw=Math.floor(t/50)%2?3.12:-3.12
 return Object.freeze([
  Object.freeze({...base,id:'a',name:'Alba',z:-900,yaw,weapon:'rifle',dead:false}),
  Object.freeze({...base,id:'b',name:'Bruno',z:-884,yaw:0,weapon:dead?null:'pistol',dead})
 ])
}
function shot(t,kill){
 return Object.freeze({id:'a',weapon:'rifle',x:(t-start)/1000,y:13.62,z:-900,
  endX:(t-start)/1000,endY:13.62,endZ:kill?-884.316:-780,hit:kill,kill})
}
function recorded({duration=4000,event=feed,fatal=shot(impact,true)}={}){
 const replay=new KillReplay()
 for(let t=impact-duration;t<impact;t+=50){
  replay.state(players(t),t)
  if(t===start+300||t===start+2300)replay.shot(shot(t,false),t)
 }
 // Match.damage publica la baja antes de que Match.fire emita la trayectoria.
 if(event)replay.feed(event,me.id,impact)
 if(fatal)replay.shot(fatal,impact+1)
 return replay
}

test('La cámara de Echato solo recorre su última vida aunque salga del alcance al morir la víctima',()=>{
 const r=new KillReplay(),id='bot:echato'
 for(let t=impact-2500;t<impact;t+=50){
  const [shooter,victim]=players(t)
  const old=t<impact-1000
  const bot={...shooter,id,name:'Echato',bot:true,aim:1,dead:old&&t>=impact-1500,z:old?-990:-900}
  r.state([victim,bot],t)
  if(t===impact-2000)r.shot({...shot(t,false),id,bot:true},t)
 }
 const fatal={...shot(impact,true),id,bot:true}
 r.feed({...feed,killerId:id,killer:'Echato'},me.id,impact)
 r.shot(fatal,impact+1)
 assert.ok(r.begin({...me,by:'Echato'},[players(impact,true)[1]],begin))
 const first=r.frame(begin)
 assert.equal(first.view.name,'Echato')
 assert.equal(first.view.aim,1)
 assert.equal(first.view.x,3)
 assert.equal(first.view.z,-900)
 const final=r.frame(begin+2000)
 assert.equal(final.progress,1)
 assert.deepEqual(final.shots,[fatal])
 assert.equal(final.players.find(p=>p.id===me.id).dead,true)
})

test('Un disparo que destruye el coche reproduce el arma y la puntería, un choque sin tirador no',()=>{
 const r=new KillReplay(),id='bot:echato'
 for(let t=impact-1200;t<impact;t+=50){
  const [shooter,victim]=players(t)
  r.state([{...shooter,id,name:'Echato',bot:true},{...victim,vehicle:'car1'}],t)
 }
 r.feed({...feed,killerId:id,killer:'Echato',weapon:'explosion'},me.id,impact)
 const fatal={...shot(impact,true),id,bot:true,endY:12.9}
 r.shot(fatal,impact+1)
 const driver={...me,by:'Echato',wreck:'car1'}
 assert.ok(r.begin(driver,players(impact,true),begin))
 assert.equal(r.weapon,'rifle')
 const final=r.frame(begin+2000)
 assert.equal(final.view.id,id)
 assert.ok(final.view.pitch<0)
 assert.equal(final.players.find(p=>p.id===me.id).vehicle,'car1')
 assert.deepEqual(final.shots,[fatal])
 const crash=recorded({event:{...feed,weapon:'explosion',killerId:null},fatal:null})
 assert.equal(crash.begin({...driver,by:null},players(impact,true),begin),false)
})

test('El atropello se reconstruye desde el coche del conductor sin inventar ningún disparo',()=>{
 const replay=new KillReplay()
 const drive=(t,dead=false)=>players(t,dead).map(p=>p.id==='a'?
  {...p,vehicle:'car1',weapon:null,z:-886-(impact-t)*.01,speed:10,steer:0}:p)
 for(let t=start;t<impact;t+=50)replay.state(drive(t),t)
 replay.feed({...feed,weapon:'vehicle'},me.id,impact)
 assert.ok(replay.begin(me,drive(impact,true),begin))
 const frame=replay.frame(begin)
 assert.equal(frame.view.vehicle,'car1')
 assert.equal(frame.view.z,-916)
 assert.equal(replay.weapon,'vehicle')
 const final=replay.frame(begin+4600)
 assert.equal(final.view.z,-886)
 assert.equal(final.players.find(p=>p.id===me.id).dead,true)
 assert.deepEqual(final.shots,[])
})

test('El fundido deja ver el impacto y acompaña la reaparición sin esperar a la animación',()=>{
 const layer={},cut=new ReplayTransition(layer)
 cut.reveal(true)
 assert.equal(layer.className,'')
 cut.begin()
 assert.equal(layer.className,'covered')
 cut.drawn(true)
 assert.equal(layer.className,'opening')
 assert.equal(cut.finish(100,160),false)
 assert.equal(layer.className,'opening')
 assert.equal(cut.finish(350,150),false)
 assert.equal(layer.className,'closing')
 cut.reveal(true)
 assert.equal(layer.className,'covered')
 cut.drawn(false)
 assert.equal(layer.className,'returning')
 layer.onanimationend({target:layer,animationName:'replayReturn'})
 cut.reveal(true)
 assert.equal(layer.className,'')
})

test('Una repetición corta o saltada vuelve a la cuenta atrás y después al jugador',()=>{
 for(const skip of [true,false]){
  const layer={},cut=new ReplayTransition(layer)
  cut.begin()
  cut.drawn(true)
  if(!skip){
   assert.equal(cut.finish(fallSeconds*1000+100,2000),false)
   assert.equal(layer.className,'closing')
   assert.equal(cut.finish(fallSeconds*1000+300,1800),true)
  }
  cut.reveal(false)
  cut.drawn(false)
  assert.equal(layer.className,'returning')
  layer.onanimationend({target:layer,animationName:'replayReturn'})
  assert.equal(layer.className,'')
  cut.reveal(true)
  cut.drawn(false)
  assert.equal(layer.className,'returning')
 }
})

test('Pausa, desconexión y fin del duelo cancelan también las transiciones pendientes',()=>{
 const layer={},cut=new ReplayTransition(layer)
 for(const phase of ['covered','opening','closing','returning']){
  cut.begin()
  if(phase!=='covered')cut.drawn(true)
  if(phase==='closing')cut.finish(420,110)
  if(phase==='returning'){cut.reveal(false);cut.drawn(false)}
  cut.reset()
  cut.reveal(true)
  cut.drawn(false)
  assert.equal(layer.className,'')
 }
 // Una animación antigua no puede borrar el rótulo de la siguiente baja.
 cut.begin()
 cut.drawn(true)
 layer.onanimationend({target:layer,animationName:'replayReturn'})
 assert.equal(layer.className,'opening')
})

test('La repetición toma los últimos tres segundos del tirador y muestra una sola vez el disparo mortal',()=>{
 const r=recorded()
 assert.equal(r.frame(impact),null)
 assert.equal(r.begin(me,players(impact,true),begin),true)
 const first=r.frame(begin)
 assert.equal(first.view.id,feed.killerId)
 assert.ok(Math.abs(first.view.x-1)<.12)
 assert.equal(first.players.find(p=>p.id===me.id).dead,false)
 assert.equal(first.progress,0)
 assert.equal(first.shots.length,0)

 // Las posiciones y disparos nuevos de la partida en vivo no pertenecen a la repetición.
 const shots=[]
 let progress=0
 for(let dt=17;dt<5000;dt+=17){
  if(dt===170){
   r.state(players(begin+dt,true),begin+dt)
   r.shot(shot(begin+dt,false),begin+dt)
  }
  const frame=r.frame(begin+dt)
  assert.ok(frame.progress>=progress&&frame.progress<=1)
  progress=frame.progress
  assert.ok(Math.cos(frame.view.yaw)<-.98,'La cámara debe seguir el arco corto al cruzar ±π')
  if(dt>2900&&dt<3000){
   assert.ok(frame.view.x>2&&frame.view.x<3.8,'Los tres segundos deben pasar a cámara lenta')
   assert.equal(frame.players.find(p=>p.id===me.id).dead,false)
  }
  shots.push(...frame.shots)
 }
 const last=r.frame(begin+5000)
 assert.equal(last.progress,1)
 assert.equal(last.players.find(p=>p.id===me.id).dead,true)
 assert.deepEqual(shots,[shot(start+2300,false),shot(impact,true)])
 assert.deepEqual(last.shots,[])
 r.reset()
 assert.equal(r.frame(begin+5100),null)
 assert.equal(r.begin(me,players(impact,true),begin+5100),false)
})

test('El golpe cuerpo a cuerpo llega a la víctima al empezar la caída incluso sin historial',()=>{
 for(const weapon of ['knife','fists']){
  const replay=new KillReplay()
  const [shooter,victim]=players(impact,true)
  const left=weapon==='fists',fallHit={zone:'torso',knife:!left}
  const attacker={...shooter,weapon:left?null:weapon}
  const target={...victim,z:-898.8,fallHit}
  const fatal={...shot(impact,true),weapon,left,endZ:target.z,endY:13.3}
  if(left)replay.state([attacker,{...target,dead:false,fallHit:undefined}],impact-70)
  replay.feed({...feed,weapon},me.id,impact)
  replay.shot(fatal,impact)
  assert.ok(replay.begin(me,[attacker,target],begin))
  const at=begin-replay.frame(begin).after
  const wind=replay.frame(at-100)
  assert.ok(wind.view.melee.age>0&&wind.view.melee.age<.16)
  assert.equal(wind.view.weapon,weapon)
  assert.equal(wind.view.melee.left,left)
  assert.equal(wind.players[1].dead,false)
  assert.deepEqual(wind.shots,[])
  const hit=replay.frame(at+.01)
  assert.ok(Math.abs(hit.view.melee.age-.16)<.0001)
  assert.ok(hit.view.melee.kill)
  assert.deepEqual(hit.shots,[fatal])
  assert.ok(hit.players[1].dead&&hit.players[1].fallProgress<.001)
  const fall=replay.frame(at+200)
  assert.ok(fall.players[1].fallProgress>0)
  assert.deepEqual(fall.players[1].fallHit,fallHit)
  assert.deepEqual(fall.shots,[])
  assert.equal(replay.frame(at+1100).view.melee,undefined)
 }
})

test('La repetición respeta la altura del tirador y de la víctima al cambiar de postura',()=>{
 const r=new KillReplay()
 for(let t=impact-1200;t<impact;t+=50){
  const [shooter,victim]=players(t)
  r.state([{...shooter,posture:Math.min(2,(t-impact+1200)/200)},victim],t)
 }
 r.feed(feed,me.id,impact)
 r.shot({...shot(impact,true),y:12.36,endY:12.36,posture:2},impact)
 const [shooter,victim]=players(impact,true)
 assert.ok(r.begin(me,[shooter,{...victim,posture:1}],begin))
 const mid=r.frame(begin+220)
 assert.ok(mid.view.posture>.7&&mid.view.posture<.8)
 const final=r.frame(begin+2500)
 assert.equal(final.view.posture,2)
 assert.equal(final.view.y,12)
 assert.equal(final.players.find(p=>p.id===victim.id).posture,1)
})

test('El impacto reproduce la caída entera antes del fundido, incluso si se pierden fotogramas',()=>{
 const fallHit=Object.freeze({zone:'legs',angle:-1.4,side:.42,power:.83})
 for(const respawn of [4950,2300]){
  const r=recorded(),layer={},cut=new ReplayTransition(layer)
  const [shooter,victim]=players(impact,true)
  const target=Object.freeze({...victim,fallHit})
  assert.ok(r.begin({...me,respawn},[shooter,target],begin))
  cut.begin();cut.drawn(true)
  const before=r.frame(begin)
  assert.equal(before.players[1].fallHit,undefined)
  assert.equal(before.players[1].fallProgress,undefined)
  const end=begin-before.after
  for(const fraction of [.02,.55,1.02]){
   const now=end+fallSeconds*1000*fraction
   const frame=r.frame(now),body=frame.players[1]
   assert.equal(body.dead,true)
   assert.deepEqual(body.fallHit,fallHit)
   assert.ok(Math.abs(body.fallProgress-Math.min(1,fraction))<.00001)
   assert.equal(frame.view.fallProgress,undefined)
   assert.equal(cut.finish(frame.after,respawn-(now-begin)),false)
   assert.equal(layer.className,'opening')
  }
  assert.ok(end+fallSeconds*1000+180<begin+respawn)
  assert.equal(target.fallProgress,undefined)
 }
})

test('La mira acompaña la caída tras el retroceso sin alterar el disparo ni mover al tirador',()=>{
 const [shooter,body]=players(impact,true)
 const view=Object.freeze({...shooter,weapon:'sniper',aim:1})
 const follow=fallProgress=>followFall(view,{...body,fallProgress})
 assert.equal(follow(0),view)
 assert.equal(follow(.11),view)
 const mid=follow(.5),end=follow(1)
 assert.equal(mid.aim,0)
 assert.ok(end.pitch<mid.pitch&&mid.pitch<view.pitch)
 assert.ok(Math.abs(end.pitch-Math.atan2(.12-1.62,16))<1e-9)
 assert.deepEqual(end,{...view,pitch:end.pitch,aim:0})
 assert.deepEqual(followFall(view,{...body,y:body.y+.5,jump:.5,fallProgress:1}),end)
 const car={...view,vehicle:'car1'}
 assert.equal(followFall(car,{...body,fallProgress:1}),car)
})

test('La repetición interpola el apoyo y libera las manos si el tirador dispara justo al caer',()=>{
 const r=new KillReplay()
 for(let t=impact-1200;t<impact;t+=50){
  const [shooter,victim]=players(t)
  const vault=(t-impact+800)/800
  const pose=vault<0?shooter:{...shooter,vault,ledge:1-2*vault,gap:.8-1.6*vault}
  r.state([pose,victim],t)
 }
 r.feed(feed,me.id,impact)
 r.shot(shot(impact,true),impact)
 assert.ok(r.begin(me,players(impact,true),begin))
 const {view}=r.frame(begin+775/.68)
 assert.ok(Math.abs(view.vault-375/800)<.001)
 assert.ok(Math.abs(view.gap-.05)<.001)
 assert.ok(Math.abs(view.ledge-.0625)<.001)
 const last=r.frame(begin+2000)
 assert.equal(last.view.vault,null)
 assert.equal(last.view.jump,0)
 assert.equal(last.shots.length,1)
})

test('Solo se reproduce una baja propia por disparo identificable, con muestras y tiempo suficientes',()=>{
 for(const [cause,options,respawn=me.respawn] of [
  ['perros',{event:{...feed,weapon:'dogs'}}],
  ['ataque aéreo',{event:{...feed,weapon:'airstrike'}}],
  ['sin aviso de baja',{event:null}],
  ['otra víctima',{event:{...feed,victimId:'otro'}}],
  ['sin disparo mortal',{fatal:null}],
  ['disparo de otra persona',{fatal:{...shot(impact,true),id:'otro'}}],
  ['historial demasiado breve',{duration:150}],
  ['reaparición inminente',{},500]
 ]){
  const r=recorded(options)
  assert.equal(r.begin({...me,respawn},players(impact,true),begin),false,cause)
  assert.equal(r.frame(begin),null,cause)
 }
})

test('El disparo final usa la trayectoria exacta y conserva la altura del tirador y la mira',()=>{
 const r=new KillReplay()
 for(let t=start;t<impact;t+=50){
  const [shooter,victim]=players(t)
  r.state([{...shooter,aim:1},victim],t,{crowd:[t]})
 }
 const fatal={...shot(impact,true),endX:5,endY:12.9}
 r.feed(feed,me.id,impact)
 r.shot(fatal,impact)
 assert.ok(r.begin(me,players(impact,true),begin))
 const frame=r.frame(begin+4600)
 assert.equal(frame.view.aim,1)
 assert.equal(frame.view.weapon,'rifle')
 assert.ok(Math.abs(frame.view.y+1.62-fatal.y)<1e-9)
 assert.equal(frame.view.yaw,Math.atan2(fatal.x-fatal.endX,fatal.z-fatal.endZ))
 assert.equal(frame.view.pitch,Math.atan2(fatal.endY-fatal.y,Math.hypot(fatal.endX-fatal.x,fatal.endZ-fatal.z)))
 assert.deepEqual(frame.extras.crowd,[impact-50])
 assert.deepEqual(r.frame(begin+4700).shots,[])
})

test('La cámara no cruza una reaparición, un teletransporte ni una pérdida de conexión',()=>{
 for(const reason of ['spawn','jump','gap']){
  const r=new KillReplay()
  for(let t=start;t<impact;t+=50){
   const [shooter,victim]=players(t)
   if(t<impact-250){
    if(reason==='gap'&&t>impact-1000)continue
    r.state([{...shooter,dead:reason==='spawn',z:reason==='jump'?-750:shooter.z},victim],t)
   }else r.state([shooter,victim],t)
  }
  r.feed(feed,me.id,impact)
  r.shot(shot(impact,true),impact)
  assert.equal(r.begin(me,players(impact,true),begin),false,reason)
 }
})

test('Si llega tarde la muerte, se acorta el inicio y se mantiene la cámara lenta',()=>{
 const r=recorded()
 assert.ok(r.begin({...me,respawn:2300},players(impact,true),begin))
 const first=r.frame(begin)
 const second=r.frame(begin+1000)
 assert.ok(first.view.x>2.6)
 assert.ok(Math.abs((second.view.x-first.view.x)-.68)<.01)
 assert.equal(r.frame(begin+1900).progress,1)
})
