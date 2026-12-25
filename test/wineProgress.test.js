import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {MongoClient,ObjectId} from 'mongodb'
import express from 'express'
import {setupAuth} from '../server/auth.js'
import {setupHistory} from '../server/history.js'
import {setupPanelStats} from '../server/panelStats.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {wineProgress} from '../server/wineProgress.js'
import {MAX_XP} from '../shared/levels.js'

const uri=process.env.MONGO_TEST_URI
const integration={skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000}
const now=Date.now()

async function fixture(t){
 const client=new MongoClient(uri)
 const db=client.db('wine_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{
  try{await db.dropDatabase()}finally{await client.close()}
 })
 return {db,users:db.collection('users'),...setupPublicRewards(db)}
}

test('El vino exige las cuatro misiones públicas distintas y cuenta la oferta rechazada',()=>{
 const missions={mowing:{runs:2},housing:{runs:1},forage:{runs:3},fiesta:{runs:1}}
 assert.deepEqual(wineProgress({missions}),{wineEligible:true,wineDone:false,barAccess:false})
 for(const kind of Object.keys(missions)){
  assert.equal(wineProgress({missions:{...missions,[kind]:{runs:0}},solo:{[kind]:{runs:1}}}).wineEligible,false)
 }
 assert.deepEqual(wineProgress({missions,barUnlockedAt:now}),{wineEligible:true,wineDone:false,barAccess:false})
 assert.deepEqual(wineProgress({missions:{...missions,wine:{runs:1}}}),
  {wineEligible:false,wineDone:true,barAccess:true})
})

test('El bar abre con la entrega, ignora los permisos prematuros y persiste tras volver a la sala',integration,async t=>{
 const {db,users,mowing,forage,fiesta,housing,wine,cordero}=await fixture(t)
 const app=express(),auth=await setupAuth(app,db)
 await setupHistory(app,db,auth)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port+'/api/'
 const registration=await fetch(url+'register',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({name:'Vecino',password:randomUUID()})})
 const {user:{id}}=await registration.json()
 const headers={cookie:registration.headers.get('set-cookie').split(';')[0]}
 const join=()=>auth.identify({headers},{forMatch:true})
 const history=async()=> (await (await fetch(url+'history/missions',{headers})).json()).missions
 await mowing(id,now,randomUUID(),55000)
 await forage(id,now,randomUUID(),80000)
 await fiesta(id,now,randomUUID(),280000)
 assert.equal((await history()).wine,undefined)
 assert.equal((await history()).cordero,undefined)
 assert.equal((await cordero(id,now,randomUUID(),100000)).reward.error,'locked')
 assert.equal((await join()).wineEligible,false)
 assert.equal((await wine(id,now,randomUUID(),55000)).reward.error,'locked')
 const decline=await housing(id,now,randomUUID(),24000,'bajo A',false)
 assert.ok(decline.wineEligible)
 assert.equal((await join()).wineEligible,true)
 assert.equal((await history()).wine.barAccess,false)
 const account={_id:new ObjectId(id)}
 assert.equal((await users.findOne(account)).barUnlockedAt,undefined)
 // Una versión previa concedía acceso tras la segunda negativa.
 await users.updateOne(account,{$set:{barUnlockedAt:now+1}})
 assert.equal((await join()).barAccess,false)
 assert.equal((await join()).wineEligible,true)
 assert.deepEqual((await history()).wine,{runs:0,best:null,bestAt:null,recent:[],barAccess:false})
 const {detail}=setupPanelStats(db)
 assert.equal((await detail(id)).missions.public.wine.barUnlockedAt,null)
 const token=randomUUID(),elapsed=310000,at=now+elapsed
 const first=await wine(id,at,token,elapsed)
 assert.equal(first.reward.coins,20)
 assert.equal(first.reward.xp,80)
 assert.equal(first.coins,56)
 const again=await wine(id,at+10,token,elapsed)
 assert.equal(again.amount,0)
 assert.deepEqual(again.reward,first.reward)
 assert.equal((await users.findOne(account)).barUnlockedAt,at)
 const next=await join()
 assert.ok(next.barAccess&&next.wineDone&&!next.wineEligible&&next.corderoEligible)
 const stats=await history()
 assert.deepEqual(stats.wine,{runs:1,best:elapsed,bestAt:at,recent:[{at,elapsed,coins:20,xp:80}],barAccess:true})
 const report=await detail(id)
 assert.equal(report.missions.public.wine.runs,1)
 assert.equal(report.missions.public.wine.barUnlockedAt,at)
 assert.equal(report.missions.solo.wine.runs,0)
 assert.equal(report.player.missions,5)
 const receipt=randomUUID()
 const results=await Promise.all([true,true].map(fined=>cordero(id,at+1,receipt,210000,fined)))
 assert.equal(results.reduce((sum,r)=>sum+r.amount,0),10)
 assert.ok(results.every(r=>r.coins===66&&r.reward.xp===80&&r.reward.fined))
 const clean=await cordero(id,at+2,randomUUID(),195000,false)
 assert.equal(clean.coins,86)
 assert.equal(clean.reward.xp,0)
 const meal=(await history()).cordero
 assert.equal(meal.runs,2)
 assert.equal(meal.best,195000)
 assert.deepEqual(meal.recent.map(r=>[r.coins,r.fined]),[[20,false],[10,true]])
 assert.deepEqual((await detail(id)).missions.public.cordero.recent,meal.recent)
 assert.equal(JSON.stringify(meal).includes(receipt),false)
 assert.ok(!JSON.stringify({next,report,stats}).includes(token))
 // Una entrega previa sigue dando acceso incluso sin fecha de apertura.
 await users.updateOne(account,{$unset:{barUnlockedAt:1}})
 assert.equal((await join()).barAccess,true)
 assert.equal((await detail(id)).missions.public.wine.barUnlockedAt,at)
})

test('Con el piso reservado la entrega abre el bar una vez sin repetir el pago ni superar el límite de XP',integration,async t=>{
 const {users,housing,wine}=await fixture(t)
 const _id=new ObjectId(),id=_id.toHexString()
 const missions={mowing:{runs:1},forage:{runs:1},fiesta:{runs:1}}
 await users.insertOne({_id,missions,xp:MAX_XP-88,coins:103})
 const reservation=await housing(id,now,randomUUID(),16000,'bajo A',true)
 assert.ok(reservation.paid&&reservation.wineEligible)
 const results=await Promise.all(Array.from({length:6},()=>wine(id,now+1,randomUUID(),90000)))
 assert.equal(results.filter(r=>r.amount===20&&r.reward.xp===8).length,1)
 assert.equal(results.filter(r=>r.reward.error==='completed'&&!r.amount).length,5)
 const user=await users.findOne({_id})
 assert.equal(user.barUnlockedAt,now+1)
 assert.equal(user.coins,23)
 assert.equal(user.xp,MAX_XP)
 assert.equal(user.missions.wine.runs,1)
 assert.equal(user.missions.wine.receipts.length,1)
})
