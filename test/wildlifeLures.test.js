import test from 'node:test'
import assert from 'node:assert/strict'
import {createWildlife,huntValue} from '../shared/wildlife.js'
import {specialGame,speciesName,gameParts} from '../shared/hunting.js'
import {canMoveVega,groves,plots,vegaEntry,vegaHeight} from '../shared/vega.js'
import {huntTowerFootprint,huntTowers} from '../shared/huntTowers.js'
import {HUNT_DEER} from '../shared/huntTutorial.js'
import {dayAt} from '../shared/farming.js'

const point={x:huntTowers[0].x-20,z:huntTowers[0].z}
const bait={...point,id:1,species:'boar',at:0}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const living=w=>Array.from(w.animals.values()).filter(a=>!a.dead)
const major=w=>living(w).filter(a=>a.species==='deer'||a.species==='boar')
const lynx=w=>living(w).filter(a=>a.species==='lynx')

test('El cebo mejora talla y trofeo. Solo el dueño esperando arriba y cerca obtiene la tercera oportunidad',()=>{
 const tower=huntTowers[0],top={...tower,id:bait.id,deck:tower.y}
 function draw(species,p,rolls){
  const queue=[]
  const w=createWildlife(()=>queue.shift()??.5)
  const {arrival}=w.lure({...bait,species})
  queue.push(...rolls)
  w.tick(arrival,.025,[p])
  const a=major(w).find(a=>dist(a,bait)<2)
  return [a.points,a.size]
 }
 for(const [species,low,medium,high] of [['deer',0,3,6],['boar',1,3,4]]){
  const pair=[0,.5,0,.5,.999,.999]
  for(const p of [{...point,id:1},{...top,id:2},{...top,dead:true},
   {...top,deck:null,y:vegaHeight(top.x,top.z)},{...huntTowers[1],id:1,deck:huntTowers[1].y}]){
   assert.deepEqual(draw(species,p,pair),[medium,1.03])
  }
  assert.deepEqual(draw(species,top,[0,.5,.999,0,.5,.999]),[high,1.24])
  assert.deepEqual(draw(species,top,[0,0,0,0,0,0]),[low,.82])
 }
})

test('Manzanas y maíz · un 10 % de especiales por cebo, con y sin torreta, sin mejorar los turnos naturales',()=>{
 const tower=huntTowers[0],top={...tower,id:bait.id,deck:tower.y}
 for(const species of ['deer','boar'])for(const players of [[],[top]]){
  for(const roll of [0,.099999,.1,.999999]){
   let n=.5
   const w=createWildlife(()=>n)
   const l=w.lure({...bait,species})
   n=roll
   w.tick(l.arrival,.025,players)
   const a=major(w).find(a=>dist(a,l)<2)
   assert.equal(specialGame(a),roll<.1)
   assert.ok(major(w).every(other=>other===a||!specialGame(other)))
   if(roll>=.1){
    assert.ok(a.size<=1.24&&huntValue(a).whole<=200)
    continue
   }
   assert.equal(a.points,species==='deer'?12:8)
   assert.equal(a.size,1.52)
   assert.match(speciesName(a),/ especial$/)
   n=.7
   w.tick(l.arrival+1000,.025,players)
   assert.ok(a.head>.8&&specialGame(a))
   w.hit(a,'head',5,l.arrival+1100)
   assert.ok(a.dead&&!w.lures.size)
   assert.equal(huntValue(a).whole,1000)
   assert.equal(huntValue({...a,eaten:true}).whole,0)
   for(const damage of [0,28,100]){
    const value=huntValue({...a,damage})
    const total=gameParts({...a,value}).reduce((sum,p)=>sum+p.price,0)
    assert.ok(damage?value.whole<total&&total<1000:total<value.whole)
   }
  }
 }
})

test('El cebo suma una pieza, respeta los dos turnos y no altera la reserva de la misión',()=>{
 for(const species of ['deer','boar']){
  const w=createWildlife(()=>.5),players=[vegaEntry]
  w.tick(0,.1,players)
  w.tick(100000,.1,players)
  const normal=major(w)
  assert.equal(normal.length,2)
  const input={...bait,species,at:100000}
  const placed=w.lure(input)
  assert.deepEqual(placed,{...input,arrival:190000})
  assert.equal(w.lure(input),false)
  assert.equal(w.lures.size,1)
  w.tick(placed.arrival+1000,.1,players)
  assert.equal(major(w).length,3)
  const extra=major(w).find(a=>!normal.includes(a))
  assert.equal(extra.species,species)
  assert.ok(dist(extra,bait)<1.3&&extra.head>.8)
  const lesson=w.reserveDeer({...HUNT_DEER},[{...vegaEntry,connected:true}])
  assert.ok(lesson.locked&&w.animals.get(extra.id)===extra)
  w.releaseDeer(lesson)
  assert.ok(normal.every(a=>w.animals.get(a.id)===a))
  const price=huntValue(extra)
  w.hit(extra,'head',5,192000)
  assert.deepEqual(huntValue(extra),price)
  assert.ok(extra.dead&&!w.lures.size)
  w.tick(292000,.1,players)
  assert.ok(w.animals.has(extra.id))
  assert.equal(major(w).length,2)
  w.tick(500000,.1,players)
  assert.equal(w.animals.has(extra.id),false)
  assert.equal(major(w).length,2)
 }
})

test('El animal llega al paso en 60–120 s, come 20–30 s y se aleja incluso si se vacía la Vega',()=>{
 for(const n of [0,.5,.999999]){
  const w=createWildlife(()=>n)
  const l=w.lure(bait)
  assert.ok(l.arrival>=60000&&l.arrival<=120000)
  w.tick(0,.1,[])
  assert.equal(w.animals.size,0)
  w.tick(l.arrival-10000,.1,[])
  const [a]=living(w),d=dist(a,l)
  assert.ok(d>5&&a.speed>0&&a.state==='walk')
  w.tick(l.arrival-5000,.1,[])
  assert.ok(dist(a,l)<d&&a.state==='walk')
  w.tick(l.arrival,.1,[])
  assert.equal(a.state,'graze')
  assert.equal(a.speed,0)
  w.tick(l.arrival+19999,.1,[])
  assert.ok(a.head>.8&&Math.abs(dist(a,l)-.705*a.size)<1e-6&&w.lures.get(l.id)===l)
  for(let t=20000;t<=34000;t+=100)w.tick(l.arrival+t,.1,[])
  assert.equal(w.lures.size,0)
  assert.ok(dist(a,l)>2&&a.state==='walk')
  for(let t=34100;t<=100000;t+=100)w.tick(l.arrival+t,.1,[])
  assert.equal(w.animals.size,0)
 }
})

test('Las rutas de entrada y salida evitan las torres, cercas, río y troncos',()=>{
 let seed=3
 const points=[
  ...huntTowers.flatMap(t=>[{x:t.x-20,z:t.z},{x:t.x-3,z:t.z+3}]),
  ...plots.map(p=>({x:p.x+9,z:p.gate.z})),
  ...groves.map(g=>({x:g.x+6,z:g.gateZ})),vegaEntry
 ]
 for(const pos of points){
  const w=createWildlife(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296))
  const l=w.lure({...bait,...pos,species:'deer'})
  assert.ok(l,JSON.stringify(pos))
  let prev
  for(let t=0;t<=l.arrival+100000;t+=100){
   w.tick(t,.1,[])
   const [a]=living(w)
   if(!a)continue
   assert.ok(canMoveVega(prev??a,a.x,a.z),JSON.stringify({pos,prev,a}))
   assert.equal(huntTowerFootprint(a.x,a.z),false)
   assert.equal(a.y,vegaHeight(a.x,a.z)+1.17*(a.leap||0))
   prev={x:a.x,z:a.z}
  }
  assert.ok(prev&&!w.animals.size&&!w.lures.size)
 }
})

test('Una posición inválida o dentro de una cabaña no acepta cebo ni consume su identificador',()=>{
 const w=createWildlife(()=>0)
 const plot=plots[1],home={x:plot.x+20,z:plot.gate.z}
 const cabins={[plot.id]:[home]}
 for(const invalid of [{x:NaN},{species:'vulture'},{at:Infinity},{x:0,z:0},home,huntTowers[0],groves[0].trees[0]]){
  assert.equal(w.lure({...bait,...invalid},cabins),false)
 }
 assert.equal(w.lures.size,0)
 const l=w.lure({...bait,x:home.x,z:home.z-9},cabins)
 assert.ok(l)
 for(let t=0;t<=l.arrival;t+=100){
  w.tick(t,.1,[])
  const [a]=living(w)
  if(a)assert.ok(Math.abs(a.x-home.x)>4.75||Math.abs(a.z-home.z)>4.35)
 }
})

test('Un disparo o una herida interrumpe el reclamo al llegar o al comer, sin duplicar la presa',()=>{
 for(const when of [-5000,1000])for(const hit of [false,true]){
  const w=createWildlife(()=>.5)
  const l=w.lure(bait),now=l.arrival+when
  w.tick(now,.1,[])
  const [a]=living(w)
  if(hit){
   w.hit(a,'legs',4,now)
   assert.ok(a.damage>0&&a.hp>0&&a.hp<100)
  }else w.noise(l.x,l.z,now)
  assert.equal(w.lures.size,0)
  assert.equal(a.state,'run')
  for(let t=100;t<=2500;t+=100)w.tick(now+t,.1,[])
  assert.ok(a.state==='run'&&a.speed>0&&dist(a,l)>3)
  w.tick(l.arrival+200000,.1,[])
  assert.equal(w.animals.size,0)
 }
})

test('Si el disparo viene por la senda de entrada, la pieza huye del tirador y deja libre el cebo',()=>{
 const w=createWildlife(()=>.5),l=w.lure(bait),now=l.arrival+1000
 w.tick(now,.1,[])
 const [a]=living(w)
 const shooter={x:a.x-12*Math.sin(a.yaw),z:a.z-12*Math.cos(a.yaw)}
 w.hit(a,'legs',4,now)
 w.noise(shooter.x,shooter.z,now)
 const next=w.lure({...bait,at:now})
 assert.ok(next)
 for(let t=100;t<=1800;t+=100)w.tick(now+t,.1,[])
 assert.ok(dist(a,shooter)>12)
 w.tick(now+30000,.1,[])
 assert.equal(w.lures.get(bait.id),next)
})

test('El reclamo del lince comparte reserva, máximo diario y espera tras la muerte con los normales',()=>{
 const w=createWildlife(()=>.5),at=Date.parse('2026-07-14T10:00:00+02:00')
 const input={...bait,species:'lynx',at}
 let show
 Object.assign(w.lynxQuota,{day:dayAt(at),count:6})
 assert.equal(w.lure(input),false)
 w.lynxQuota.count=5
 w.lynxQuota.reserve=(now,next,ok)=>{assert.equal(next.count,6);show=ok}
 const l=w.lure(input)
 assert.ok(l)
 assert.equal(w.lynxBlock(at),'pending')
 assert.equal(w.lure({...input,id:2}),false)
 w.tick(l.arrival,.1,[vegaEntry])
 assert.equal(lynx(w).length,0)
 assert.equal(w.lynxBlock(l.arrival),'active')
 assert.equal(w.lure({...input,id:2}),false)
 show()
 w.tick(l.arrival+1000,.1,[vegaEntry])
 const [cat]=lynx(w)
 assert.ok(cat&&cat.head>.8)
 assert.equal(w.lynxQuota.count,6)
 const death=l.arrival+2000
 w.hit(cat,'head',2,death)
 assert.equal(w.lynxQuota.nextAt,death+3600000)
 assert.equal(w.lures.size,0)
 assert.equal(w.lure({...input,at:death+3600001}),false)
 w.lynxQuota.count=1
 assert.equal(w.lynxBlock(death+3599999),'hour')
 assert.equal(w.lure({...input,at:death+3599999}),false)
 assert.equal(w.lynxBlock(death+3600000),undefined)
 assert.ok(w.lure({...input,at:death+3600000}))
})

test('Si falla la reserva no se muestra el lince ni se bloquea el turno normal',()=>{
 const w=createWildlife(()=>.5)
 let retry
 w.lynxQuota.reserve=(now,next,show,abort)=>{retry=abort}
 const l=w.lure({...bait,species:'lynx'})
 w.tick(l.arrival,.1,[vegaEntry])
 retry()
 assert.equal(w.lynxQuota.count,0)
 assert.equal(w.lures.size,0)
 assert.equal(lynx(w).length,0)
 delete w.lynxQuota.reserve
 w.tick(l.arrival+10000,.1,[vegaEntry])
 assert.equal(lynx(w).length,1)
 assert.equal(w.lynxQuota.count,1)
 assert.equal(w.lure({...bait,species:'lynx',at:l.arrival+3700000}),false)
})
