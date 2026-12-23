import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import express from 'express'
import {MongoClient} from 'mongodb'
import {setupAuth} from '../server/auth.js'
import {setupPublicRewards} from '../server/publicRewards.js'
import {setupSoloMissions,verifyMowing} from '../server/soloMissions.js'
import {soloRewards} from '../solo/missionRewards.js'
import {INTRO_MS,OUTRO_MS,HALF,MOWER,DUMP,cells} from '../shared/mowing.js'

function route({intro=INTRO_MS,outro=OUTRO_MS}={}){
 let last=MOWER,time=intro
 const path=[]
 function visit(point){
  time+=Math.ceil(Math.hypot(point.x-last.x,point.z-last.z)*250)+50
  path.push([time,point.x,point.z])
  last=point
 }
 for(const [i,p] of cells.entries()){
  if(i===HALF)visit(DUMP)
  visit(p)
 }
 return {path,elapsed:time+outro}
}

test('El recorrido exige dos escenas completas, todas las zonas, una descarga y tiempo suficiente',()=>{
 const {path,elapsed}=route()
 assert.ok(verifyMowing(path,elapsed,elapsed))
 assert.ok(!verifyMowing(path,elapsed,8000))
 assert.ok(!verifyMowing(path,elapsed-1000,elapsed))
 assert.ok(!verifyMowing(path.slice(1),elapsed,elapsed))
 assert.ok(!verifyMowing(path.toSpliced(HALF,1),elapsed,elapsed))
 assert.ok(!verifyMowing(path.toSpliced(1,1,path[0]),elapsed,elapsed))
 assert.ok(!verifyMowing(path.toSpliced(0,1,[INTRO_MS,...path[0].slice(1)]),elapsed,elapsed))
 assert.ok(!verifyMowing(path.toSpliced(0,1,[0,NaN,null]),elapsed,elapsed))
})

test('Individual acepta omitir una o ambas escenas y sigue comprobando el recorrido y la descarga',()=>{
 for(const skipped of [{intro:0},{outro:1750},{intro:3800,outro:0}]){
  const {path,elapsed}=route(skipped)
  assert.ok(verifyMowing(path,elapsed,elapsed,skipped))
  assert.ok(!verifyMowing(path,elapsed,elapsed))
  assert.ok(!verifyMowing(path,elapsed,elapsed-5000,skipped))
  assert.ok(!verifyMowing(path.toSpliced(HALF,1),elapsed,elapsed,skipped))
  assert.ok(!verifyMowing(path.slice(1),elapsed,elapsed,skipped))
 }
 const {path,elapsed}=route()
 for(const bad of [{intro:-1},{intro:INTRO_MS+1},{outro:'0'},{outro:-1},[],null]){
  assert.ok(!verifyMowing(path,elapsed,elapsed,bad))
 }
})

test('Un invitado recibe el premio local cada vez y XP solo en su primera vuelta',async()=>{
 const first=await soloRewards(null).finish(220000)
 assert.ok(first.guest&&first.first)
 assert.equal(first.balance,6)
 assert.equal(first.xp,80)
 const repeat=await soloRewards(null).finish(195000)
 assert.ok(!repeat.first)
 assert.equal(repeat.xp,0)
 assert.equal(repeat.balance,12)
 assert.equal(repeat.best,195000)
})

const uri=process.env.MONGO_TEST_URI
test('Individual verifica la sesión y el trayecto y comparte el premio con Todos contra todos',{
 skip:!uri&&'Requiere MongoDB de prueba.',timeout:20000
},async t=>{
 const client=new MongoClient(uri),db=client.db('solo_mowing_'+randomUUID().replaceAll('-',''))
 t.after(async()=>{try{await db.dropDatabase()}finally{await client.close()}})
 const app=express(),auth=await setupAuth(app,db),rewards=setupPublicRewards(db)
 let now=Date.now()
 setupSoloMissions(app,auth,rewards,()=>now)
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 const post=(route,data,cookie='')=>fetch(url+route,{method:'POST',
  headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const endpoint='/api/missions/mowing'
 assert.equal((await post(endpoint,{action:'start'})).status,401)
 const reg=await post('/api/register',{name:'Segador',password:randomUUID()})
 assert.equal(reg.status,201)
 const {user}=await reg.json(),cookie=reg.headers.get('set-cookie').split(';')[0]
 const send=data=>post(endpoint,data,cookie)
 const {token}=await (await send({action:'start'})).json()
 const skipped={intro:2960,outro:550}
 const {path,elapsed}=route(skipped)
 const finish={token,path,elapsed,skipped,coins:900,xp:900}
 assert.equal((await send(finish)).status,400)
 now+=elapsed
 assert.equal((await send({...finish,token:'incorrecto'})).status,409)
 assert.equal((await send({...finish,path:path.slice(1)})).status,400)
 const paid=await (await send(finish)).json()
 assert.deepEqual(paid,{coins:6,xp:80,runs:1,first:true,level:2,best:elapsed,elapsed})
 assert.deepEqual(await (await send(finish)).json(),paid)
 const second=await rewards.mowing(user.id,now+elapsed,randomUUID(),elapsed)
 assert.equal(second.coins,12)
 assert.equal(second.reward.xp,0)
 assert.equal(second.reward.runs,2)
})
