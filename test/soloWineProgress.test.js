import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {recordSoloCordero,soloCorderoEligible,readSoloCordero,recordSoloMowing,recordSoloForage,recordSoloFiesta,recordSoloWine,readSoloWine,soloWineProgress} from '../solo/missionStats.js'
import {WineRun,leaveWine} from '../shared/wineRun.js'
import {dialogue,lineAt,START} from '../shared/wine.js'
import {barPoint,barLocal,barUnlocked} from '../shared/barNuevo.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'

const locked={wineEligible:false,wineDone:false,barAccess:false}
const ready={wineEligible:true,wineDone:false,barAccess:false}
const done={wineEligible:false,wineDone:true,barAccess:true}

test('Individual · el rumor del piso y la despedida de Echato no dan por hecha una visita o un premio',()=>{
 const film=(phase,index=0)=>dialogue[phase].map(row=>{
  const line=lineAt({phase,index,individual:true},row.start)
  assert.ok(line.end-line.start>=line.text.length/10+2,line.text)
  return line.text
 }).join(' ')
 assert.match(film('mini'),/Dicen que cien/)
 assert.doesNotMatch(film('housingWrong',2),/te pidió|te ha visto/)
 assert.doesNotMatch(film('outro'),/monedas|cinco minutos/)
})

test('Individual · salir a medias cierra la cortina y el intento siguiente exige ambas visitas',()=>{
 const p={...START,...ready}
 const run=new WineRun(0,true)
 const skip=()=>{run.skip();return run.step(p,run.since+1)}
 assert.equal(skip(),'shops')
 assert.equal(run.talk(Object.assign(p,estancoPoint(0,-1.62)),2),'estanco')
 assert.equal(skip(),'shops')
 assert.ok(!barUnlocked(p))
 assert.equal(run.talk(Object.assign(p,storePoint(.1,-2.89)),4),'super')
 assert.equal(skip(),'bar')
 assert.ok(barUnlocked(p))
 Object.assign(p,barPoint(0,.1))
 const outside=leaveWine(p,()=>true)
 assert.ok(barLocal(outside).z>1&&!barUnlocked(p))
 const next=new WineRun(100,true)
 next.skip()
 assert.equal(next.step(p,101),'shops')
 assert.ok(!next.super&&!next.estanco&&!barUnlocked(p))
})

test('Individual · el vino requiere las tres previas locales y se entrega una sola vez por cuenta o invitado',t=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)
 }})
 t.after(()=>{
  if(old)Object.defineProperty(globalThis,'localStorage',old)
  else delete globalThis.localStorage
 })
 const accounts=[null,randomUUID(),randomUUID()]
 const previous=[recordSoloMowing,recordSoloForage,recordSoloFiesta]
 for(const [i,account] of accounts.entries()){
  assert.deepEqual(soloWineProgress(account),locked)
  for(const [j,finish] of previous.entries())if(i!==j)finish(account,1000,1234)
  assert.deepEqual(soloWineProgress(account),locked)
  assert.equal(recordSoloWine(account,1000,1234),null)
  previous[i](account,1000,1234)
  assert.deepEqual(soloWineProgress(account),ready)
  assert.equal(soloCorderoEligible(account),false)
  assert.equal(recordSoloCordero(account,500,1234),null)
  assert.deepEqual(recordSoloWine(account,80000,100000),
   {kind:'wine',individual:true,first:true,runs:1,best:80000,elapsed:80000})
  assert.deepEqual(soloWineProgress(account),done)
  assert.equal(recordSoloWine(account,30000,200000),null)
  assert.deepEqual(readSoloWine(account),
   {runs:1,best:80000,bestAt:100000,recent:[{at:100000,elapsed:80000}]})
 }
 assert.equal(storage.size,12)
 for(const entry of storage.values())assert.deepEqual(Object.keys(JSON.parse(entry)).sort(),['best','bestAt','recent','runs'])
 for(const account of accounts){
  assert.ok(soloCorderoEligible(account))
  assert.deepEqual(recordSoloCordero(account,190000,300000),
   {kind:'cordero',individual:true,first:true,runs:1,best:190000,elapsed:190000})
  assert.equal(recordSoloCordero(account,160000,510000).runs,2)
  assert.equal(readSoloCordero(account).best,160000)
 }
 assert.deepEqual(soloWineProgress(undefined),done)
 assert.deepEqual(soloWineProgress(randomUUID()),locked)
})
