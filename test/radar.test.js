import test from 'node:test'
import assert from 'node:assert/strict'
import {createRadar} from '../online/radar.js'
import {createSignals} from '../online/signals.js'

const player=(id,x=10)=>({id,x,z:-900,connected:true,dead:false})
const me=player('yo',0)
const state=(...others)=>({me,players:[me,...others]})
function visible(radar,now){
 const marks=[]
 radar.each(now,({x,z,shot,ally,echato},alpha)=>{
  assert.ok(alpha>0&&alpha<=1)
  marks.push({x,z,shot,ally,alpha,...(echato&&{echato})})
 })
 return marks
}

test('El barrido toma una posición cada 5 s del servidor y se desvanece en 2 s incluso en reposo',()=>{
 const radar=createRadar(),rival=player('rival')
 // El primer barrido corresponde al instante local 1400. El primer estado llega 50 ms tarde.
 radar.sync({...state(rival),serverTime:124000},400)
 radar.sync(state(rival),1399)
 assert.deepEqual(visible(radar,1399),[])
 rival.x=18
 radar.sync(state(rival),1450)
 const [start]=visible(radar,1450)
 assert.equal(start.shot,false)
 rival.x=26
 radar.sync(state(rival),1600)
 const [late]=visible(radar,2900)
 assert.equal(late.x,18)
 assert.ok(late.alpha<start.alpha)
 assert.equal(visible(radar,3399).length,1)
 assert.deepEqual(visible(radar,3400),[])
 radar.sync(state(rival),6399)
 assert.deepEqual(visible(radar,6399),[])
 radar.sync(state(rival),6400)
 assert.equal(visible(radar,6400)[0].x,26)
})

test('Echato se sigue en directo incluso lejos, sin caducar ni duplicarse al disparar',()=>{
 const radar=createRadar(),echato={...player('bot:echato',7),name:'Echato',bot:true}
 const far={x:250,z:-870}
 const mark=({x,z})=>({x,z,echato:true,shot:false,ally:undefined,alpha:1})
 radar.sync({...state(),echatoRadar:far,serverTime:10001},0)
 assert.deepEqual(visible(radar,0),[mark(far)])
 const revision=radar.revision
 radar.sync({...state(),echatoRadar:{...far}},50)
 assert.equal(radar.revision,revision)
 assert.deepEqual(visible(radar,4200),[mark(far)])
 assert.equal(radar.sweep(4200),Infinity)
 const near={x:echato.x,z:echato.z}
 radar.sync({...state(),echato,echatoRadar:near},4300)
 assert.ok(radar.revision>revision)
 assert.deepEqual(visible(radar,4300),[mark(near)])
 const rival=player('a',12)
 radar.sync({...state(rival),echato,echatoRadar:near},5000)
 radar.shot(echato,5100)
 assert.deepEqual(visible(radar,5100).map(p=>p.x),[12,7])
 assert.deepEqual(visible(radar,7900),[mark(near)])
})

test('Echato desaparece al morir, reaparece en su posición nueva y nunca aparece en duelos',()=>{
 const radar=createRadar(),data={...state(),echatoRadar:{x:0,z:-910}}
 radar.sync({...data,serverTime:14000},0)
 assert.equal(visible(radar,0).length,1)
 const revision=radar.revision
 radar.sync({...state(),echato:{...player('bot:echato'),bot:true,dead:true}},50)
 assert.ok(radar.revision>revision)
 assert.deepEqual(visible(radar,50),[])
 radar.sync({...state(),echatoRadar:{x:-220,z:-950}},1500)
 assert.deepEqual(visible(radar,1500).map(p=>p.x),[-220])
 radar.sync({...data,me:{...me,dead:true}},1600)
 assert.deepEqual(visible(radar,1600),[])
 radar.sync({...data,me:{...me,team:'red'},serverTime:18000},2000)
 assert.deepEqual(visible(radar,2000),[])
})

test('Los dos mapas pintan a Echato en violeta con centro oscuro y el minimapa indica el rumbo si queda fuera',t=>{
 const original=globalThis.matchMedia
 t.after(()=>original?globalThis.matchMedia=original:delete globalThis.matchMedia)
 for(const coarse of [false,true]){
  globalThis.matchMedia=()=>({matches:coarse})
  const radar=createRadar(),fills=[],turns=[],positions=[]
  const g={
   save(){},restore(){},translate(...xy){positions.push(xy)},rotate(angle){turns.push(angle)},
   beginPath(){},moveTo(){},lineTo(){},closePath(){},arc(){},stroke(){},fill(){fills.push(this.fillStyle)},
   clearRect(){fills.length=turns.length=positions.length=0}
  }
  const canvas={getContext:()=>g}
  const mini=createSignals(canvas,radar),big=createSignals(canvas,radar,([x,z])=>[500+x,1000+z],1)
  const view={...me,centre:208,scale:2,yaw:0}
  radar.sync({...state(),echatoRadar:{x:14,z:-900},serverTime:12300},0)
  mini(0,view)
  assert.deepEqual(positions,[[236,208]])
  assert.deepEqual(fills,['#c881ff','#271038'])
  radar.sync({...state(),echatoRadar:{x:200,z:-900}},100)
  mini(100,{...view,yaw:Math.PI/2})
  assert.deepEqual(turns,[Math.PI/2])
  assert.deepEqual(fills,['#c881ff'])
  assert.ok(positions[0][1]>375&&positions[0][1]<416)
  fills.length=positions.length=0
  big(100)
  assert.deepEqual(positions,[[700,100]])
  assert.deepEqual(fills,['#c881ff','#271038'])
  radar.sync(state(),200)
  big(200)
  assert.deepEqual(fills,[])
 }
})

test('Solo aparecen rivales reales vivos y conectados y se retiran al morir o salir',()=>{
 const radar=createRadar(),a=player('a'),b=player('b',22),c=player('c',33)
 const dead={...player('caído'),dead:true},offline={...player('ausente'),connected:false}
 const npc=player('peatón')
 const data={...state(a,b,c,dead,offline),crowd:[npc]}
 radar.sync({...data,serverTime:14900},0)
 radar.sync(data,100)
 for(const p of [me,dead,offline,npc])radar.shot(p,120)
 assert.deepEqual(visible(radar,120).map(p=>p.x).sort((a,b)=>a-b),[10,22,33])
 radar.shot(a,150)
 radar.sync(state({...a,dead:true},{...b,connected:false}),200)
 assert.deepEqual(visible(radar,200),[])
 radar.sync(state(a,b,c),250)
 assert.deepEqual(visible(radar,250),[])
})

test('El disparo marca al instante el origen y la ráfaga renueva una única señal por tirador',()=>{
 const radar=createRadar(),rival=player('rival')
 radar.sync({...state(rival),serverTime:14900},0)
 radar.sync(state(rival),100)
 const fire={id:rival.id,x:15,z:-905,endX:150,endZ:-1000}
 radar.shot(fire,500)
 const first=visible(radar,500)
 assert.equal(first.length,1)
 assert.equal(first[0].shot,true)
 assert.equal(first[0].x,15)
 assert.equal(first[0].z,-905)
 radar.shot({...fire,x:17},700)
 radar.sync(state(rival),800)
 assert.deepEqual(visible(radar,800).map(p=>p.x),[17])
 assert.equal(visible(radar,2500).length,1)
 assert.deepEqual(visible(radar,2700),[])
})

test('Al reconectar se limpian las marcas y se ajusta el siguiente barrido al reloj recibido',()=>{
 const radar=createRadar(),data=state(player('a'),player('b',22))
 radar.sync({...data,serverTime:14900},0)
 radar.sync(data,100)
 radar.shot(data.players[1],150)
 radar.sync({...data,serverTime:15400},300)
 assert.deepEqual(visible(radar,300),[])
 radar.sync(data,4899)
 assert.deepEqual(visible(radar,4899),[])
 radar.sync(data,4900)
 assert.equal(visible(radar,4900).length,2)
})

test('Un disparo justo antes del barrido no duplica al tirador y el radar se limpia al caer',()=>{
 const radar=createRadar(),rival=player('rival'),data=state(rival)
 radar.sync({...data,serverTime:14000},0)
 radar.shot(rival,100)
 rival.x=16
 radar.sync(data,1000)
 assert.deepEqual(visible(radar,1100).map(m=>[m.x,m.shot]),[[10,true]])
 assert.deepEqual(visible(radar,2100).map(m=>[m.x,m.shot]),[[16,false]])
 radar.sync({...data,me:{...me,dead:true}},2200)
 assert.deepEqual(visible(radar,2200),[])
 radar.sync(data,2300)
 assert.deepEqual(visible(radar,2300),[])
})

test('Sin UAV, el duelo mantiene aliados y disparos pero nunca hace barridos',()=>{
 for(const team of ['blue','red']){
  const radar=createRadar(),self={...me,team}
  const ally={...player('aliado',36),team},rival={...player('rival',54),team:team==='red'?'blue':'red'}
  const data={me:self,players:[self,ally,rival]}
  radar.sync({...data,serverTime:14900},0)
  radar.shot(ally,50)
  const allyMark=()=>({x:ally.x,z:ally.z,shot:false,ally:true,alpha:1})
  assert.deepEqual(visible(radar,50),[allyMark()])
  radar.sync(data,100)
  assert.deepEqual(visible(radar,100),[allyMark()])
  radar.shot(ally,120)
  radar.shot(rival,140)
  ally.x=42;ally.z=-860;rival.x=73
  radar.sync(data,150)
  const marks=visible(radar,150)
  assert.equal(marks.length,2)
  assert.deepEqual(marks.find(m=>m.ally),allyMark())
  assert.equal(marks.find(m=>m.shot).x,54)
  assert.deepEqual(visible(radar,3100),[allyMark()])
  radar.sync(data,5100)
  radar.sync(data,10100)
  assert.deepEqual(visible(radar,10100),[allyMark()])
  assert.equal(radar.sweep(10100),Infinity)
 }
})

test('Un UAV da doce barridos al equipo, separados por 5 s con ecos de 2 s',()=>{
 const radar=createRadar(),rival={...player('otro'),team:'red'}
 const tick=ms=>{
  const self={...me,team:'blue',uav:Math.max(0,60000-ms)}
  radar.sync({me:self,players:[self,rival]},ms)
 }
 for(let t=0;t<60000;t+=5000){
  tick(t)
  assert.equal(radar.sweep(t),0)
  const x=rival.x++
  tick(t+100)
  assert.equal(visible(radar,t+100)[0].x,x)
  assert.equal(visible(radar,t+2000).length,0)
 }
 tick(60000)
 assert.equal(radar.sweep(60000),Infinity)
 assert.deepEqual(visible(radar,60000),[])
 radar.shot(rival,60500)
 tick(61000)
 assert.equal(visible(radar,61000)[0].shot,true)
 tick(65000)
 assert.deepEqual(visible(radar,65000),[])
})

test('El mapa diferencia ataque aliado, enemigo y selección, y limpia la zona al impactar',()=>{
 const radar=createRadar(),self={...me,team:'red',uav:0}
 const data={me:self,players:[self]}
 const strikes=[{team:'red',x:10,remaining:50},{team:'blue',x:11,remaining:200}]
 radar.sync({...data,serverTime:15000,support:{strikes}},0)
 const zones=()=>{
  const all=[]
  radar.areas((s,preview,ally)=>all.push([s.x,preview,ally]))
  return all
 }
 radar.target({x:12})
 assert.deepEqual(zones(),[[10,false,true],[11,false,false],[12,true,undefined]])
 radar.target(null)
 radar.sync({...data,support:{strikes:strikes.map(s=>({...s,remaining:s.remaining-50}))}},50)
 assert.deepEqual(zones(),[[11,false,false]])
 radar.sync({...data,support:{strikes:[]}},250)
 assert.deepEqual(zones(),[])
})

test('Los compañeros dejan de marcarse al morir, desconectarse o abandonar la partida',()=>{
 const radar=createRadar(),self={...me,team:'red'},ally={...player('aliado'),team:'red'}
 const data={me:self,players:[self,ally],serverTime:15000}
 radar.sync(data,0)
 assert.equal(radar.sweep(0),Infinity)
 const revision=radar.revision
 radar.sync({me:self,players:[self,ally]},50)
 assert.equal(radar.revision,revision)
 let time=100
 for(const other of [{...ally,dead:true},{...ally,connected:false},null]){
  radar.sync({me:self,players:other?[self,other]:[self]},time)
  assert.deepEqual(visible(radar,time),[])
  time+=50
  radar.sync({me:self,players:[self,ally]},time)
  assert.equal(visible(radar,time).length,1)
  time+=50
 }
 radar.sync({me:{...self,dead:true},players:[self,ally]},time)
 assert.deepEqual(visible(radar,time),[])
})
