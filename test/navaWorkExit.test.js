import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../dist/match.mjs'
import {setupSecano} from '../server/navaCrops.js'
import {navaPlots,navaPlotAt,navaRoadZ,navaWorkExit,navaHeight,workPlotAt} from '../shared/nava.js'

function setup(plot,rented=false){
 const m=new Match({now:100000,crowd:false,publicRewards:{}})
 const p=m.join({id:'c'.repeat(24),name:'Carlos',navaUnlocked:true,
  [rented?'navaRented':'navaOwned']:[plot.id]})
 const [x,z]=plot.center
 Object.assign(p,{x,z,y:navaHeight(x,z)})
 return {m,p}
}

function checkExit(p,plot){
 const {x,z,y}=navaWorkExit(plot)
 assert.deepEqual([p.x,p.z,p.y],[x,z,y])
 assert.equal(navaPlotAt(x,z),undefined)
 assert.equal(workPlotAt(x,z),plot)
 assert.equal(workPlotAt(x+6,z),undefined)
 assert.equal(x,plot.gate.x)
 assert.ok(navaRoadZ(x)-z>=3&&navaRoadZ(x)-z<6)
}

test('La Nava · al confirmar el último surco se sale al camino en las veinte parcelas, también a rento',async()=>{
 for(const [i,t] of navaPlots.entries()){
  const {m,p}=setup(t,i%2)
  const plan={action:'plow',field:{model:'sierra'}}
  assert.ifError(m.fieldWork.start(p,t,plan,0,m.now,async()=>({})))
  const {car,grid:g}=p.farmWork
  for(let col=0;col<g.cols;col++)for(let row=0;row<g.rows;row++){
   const x=g.x+col*g.dx,z=g.z+(col%2?row:g.rows-1-row)*g.dz
   Object.assign(car,{x,z,y:navaHeight(x,z),speed:3})
   m.seat(p,car)
   await m.fieldWork.step(p)
  }
  assert.ok(!p.farmWork&&!p.vehicle&&!m.cars.includes(car))
  checkExit(p,t)
 }
})

test('La Nava · bajar a mitad de labor o fallar el guardado no mueve al agricultor al camino',async()=>{
 const t=navaPlots[3],{m,p}=setup(t)
 const plan={action:'plow',field:{model:'vega'}}
 for(const save of [false,true]){
  assert.ifError(m.fieldWork.start(p,t,plan,0,m.now,async()=>({error:'Sin guardar'})))
  if(save){
   p.farmWork.saving=true
   await m.fieldWork.complete(p,p.farmWork)
  }else m.park(p,true)
  assert.equal(navaPlotAt(p.x,p.z),t)
 }
})

test('La Nava · el automático y Jules esperan al fin de su pasada y permiten encadenar la siguiente',async()=>{
 for(const [plot,model,ms] of [[navaPlots[2],'nava',6000],[navaPlots[13],'vega',10000]]){
  const {m,p}=setup(plot)
  const row={name:p.name,coins:1000,navaFields:{[plot.id]:{rev:0}},
   navaGear:{tractors:[model],tools:['plow','sow'],stock:{barley:plot.area}}}
  const users={createIndex(){},find:()=>[],findOne:()=>row,findOneAndUpdate(_,update){
   row.navaFields[plot.id]=update.$set['navaFields.'+plot.id]
   return row
  }}
  const farm=await setupSecano(users,m,()=>m.now)
  const request={plot:plot.id,gearRev:0,hire:model==='vega'}
  const result=await farm.work(p,{...request,action:'plow',rev:0})
  assert.ifError(result.error)
  assert.equal(m.privateState(p).farmPass.until,m.now+ms)
  m.step(.025,m.now+ms-1)
  assert.deepEqual([p.x,p.z],plot.center)
  m.step(.025,m.now+1)
  assert.ok(!p.farmPass)
  checkExit(p,plot)
  const next=await farm.work(p,{...request,action:'sow',choice:'barley',rev:1})
  assert.ifError(next.error)
  assert.equal(navaPlotAt(p.x,next.field.rowZ),plot)
  m.step(.025,m.now+ms)
  checkExit(p,plot)
  row.navaFields[plot.id]={stage:'harvested',rev:3,cereal:'barley'}
  Object.assign(p,{x:plot.center[0],z:plot.center[1]})
  const sale=await farm.work(p,{plot:plot.id,action:'sell',rev:3,gearRev:0})
  assert.ifError(sale.error)
  m.step(.025,m.now+sale.field.passMs)
  checkExit(p,plot)
 }
})

test('La Nava · si la salida está ocupada se busca hueco y si te vas no te arrastra el tractor',()=>{
 const t=navaPlots[19],{m,p}=setup(t)
 const other=m.join({id:'a'.repeat(24),name:'Ana'})
 Object.assign(other,navaWorkExit(t))
 p.farmPass={plot:t.id,until:m.now}
 m.step(.025,m.now+25)
 checkExit(other,t)
 assert.equal(workPlotAt(p.x,p.z),t)
 assert.ok(Math.hypot(p.x-other.x,p.z-other.z)>.8)
 Object.assign(m.cars[0],navaWorkExit(t))
 assert.ok(m.carAt(other.x,other.z))
 Object.assign(other,navaWorkExit(navaPlots[2]))
 Object.assign(p,{x:t.center[0],z:t.center[1],farmPass:{plot:t.id,until:m.now}})
 m.step(.025,m.now+25)
 assert.equal(workPlotAt(p.x,p.z),t)
 assert.ok(!m.carAt(p.x,p.z))
 Object.assign(p,navaWorkExit(navaPlots[4]))
 p.farmPass={plot:t.id,until:m.now+5000}
 m.step(.025,m.now+5000)
 assert.ok(!p.farmPass)
 checkExit(p,navaPlots[4])
})
