import express from 'express'
import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {atMechanic} from '../shared/kartLesson.js'
import {defaults,kartPart,kartStats} from '../shared/kartParts.js'
import {driveHz,resetKart} from '../shared/kartDrive.js'
import {lapStart,replayLap} from './kartReplay.js'
import {annotate} from './wallet.js'

const fields={name:1,kart:1,coins:1,'missions.kart.runs':1}
const locked='Completa «A ras de suelo» en el taller de El Cubillo.'
const changed='Vuelve a elegir la pieza. El saldo o el montaje han cambiado.'
const noRun='Vuelve a la meta para iniciar otra tanda.'
const circuit='plaza-zapateros-v1'
function profile(u){
 return {unlocked:!!u.missions?.kart?.runs,coins:u.coins??0,version:u.kart?.version??0,
  equipped:{...defaults,...u.kart?.equipped},owned:u.kart?.owned??[]}
}
export function kartAccount(users){
 const read=id=>users.findOne({_id:new ObjectId(id)},{projection:fields})
 async function trade(userId,order){
  const piece=kartPart(order?.id),u=await read(userId),state=profile(u)
  if(!state.unlocked)return {...state,error:locked}
  if(!piece||order.version!==state.version)return {...state,error:changed}
  const cost=state.owned.includes(piece.id)?0:piece.price
  if(state.coins<cost)return {...state,error:'No tienes suficientes monedas.'}
  if(state.equipped[piece.slot]===piece.id)return state
  const filter={_id:u._id,'missions.kart.runs':{$gt:0},'kart.version':u.kart?.version??null}
  const update={$set:{['kart.equipped.'+piece.slot]:piece.id},$inc:{'kart.version':1}}
  if(cost){
   filter.coins={$gte:cost}
   filter['kart.owned']={$ne:piece.id}
   update.$inc.coins=-cost
   annotate(update,'Taller de karts · '+piece.name)
   update.$addToSet={'kart.owned':piece.id}
  }
  const saved=await users.findOneAndUpdate(filter,update,{returnDocument:'after',projection:fields})
  return saved?profile(saved):{...profile(await read(userId)),error:changed}
 }
 return {read,trade}
}

// Se guarda cada paso de meta, no solo el récord. El servidor reconstruye
// la vuelta a 60 Hz a partir de los mandos. Nunca acepta un tiempo del cliente.
export function kartSessions(laps,clock=Date.now){
 const running=new Map()
 function start(u){
  const state=profile(u)
  if(!state.unlocked)return {error:locked}
  const now=clock()
  for(const [id,race] of running)if(now-race.seen>1800000)running.delete(id)
  const session=randomUUID()
  running.set(String(u._id),{session,seen:now,start:now,k:resetKart(),stats:kartStats(state.equipped),
   equipped:state.equipped,name:u.name})
  return {session,equipped:state.equipped}
 }
 async function lap(id,q){
  const {session,seq,inputs,path}=q
  const run=running.get(id),now=clock()
  if(!run||session!==run.session||now-run.seen>1800000)return {error:noRun}
  if(run.last&&seq===run.last.seq)return run.last
  if(run.pending)return seq===run.pending.seq?run.pending.promise:{error:'Guardando la vuelta anterior.',retry:300}
  if(!Number.isSafeInteger(seq)||seq<1||typeof inputs!=='string'||inputs.length>96000)return {error:noRun}
  const start=lapStart(run,q)
  if(!start)return {error:noRun}
  const bytes=Buffer.from(inputs,'base64')
  if(bytes.length%2||!bytes.length)return {error:noRun}
  const early=Math.ceil((start.ticks+bytes.length/2)*1000/driveHz-(now-run.start))
  if(early>600)return {error:'Esperando al reloj del circuito.',retry:Math.min(early,5000)}
  const k=replayLap(start,run.stats,bytes,path)
  if(!k)return {error:'No se pudo comprobar el recorrido de esta vuelta.'}
  // Dos peticiones de la misma vuelta comparten el guardado y su recibo.
  // Incluso si la escritura llegó antes de un corte, el identificador de
  // tanda y vuelta impide que el reintento añada una segunda marca.
  async function save(){
   const player=new ObjectId(id),ms=k.lastMs
   const doc={_id:session+'-'+seq,circuit,player,name:run.name,ms,at:now,equipped:run.equipped}
   await laps.updateOne({_id:doc._id},{$setOnInsert:doc},{upsert:true})
   const best=await laps.findOne({circuit,player},{sort:{ms:1,at:1}})
   const receipt={seq,ms,best:best.ms,record:best._id===doc._id}
   run.k=k
   run.seen=clock()
   return run.last=receipt
  }
  const promise=save().catch(()=>({error:'No se pudo confirmar el guardado.',retry:1000}))
   .finally(()=>{run.pending=null})
  run.pending={seq,promise}
  return promise
 }
 // Conservar la tanda mientras se juega, sin alterar su cronómetro.
 function presence(id,{session,seq,active}){
  const run=running.get(id)
  if(!run||session!==run.session||clock()-run.seen>1800000||typeof active!=='boolean'||
   !Number.isSafeInteger(seq)||seq<=(run.presenceSeq??0))return false
  run.presenceSeq=seq
  if(active)run.seen=clock()
  return true
 }
 return {start,lap,presence}
}
export async function kartTimes(laps,id,view,page){
 const player=new ObjectId(id),skip=page*10
 const projection={_id:0,name:1,ms:1,at:1,equipped:1,player:1}
 const query=view==='mine'?{circuit,player}:{circuit}
 const rows=await (view==='best'
  ?laps.aggregate([{$match:query},{$sort:{ms:1,at:1}},{$group:{_id:'$player',best:{$first:'$$ROOT'}}},
   {$replaceRoot:{newRoot:'$best'}},{$sort:{ms:1,at:1}},{$skip:skip},{$limit:11},{$project:projection}])
  :laps.find(query,{projection}).sort(view==='mine'?{at:-1}:{ms:1,at:1}).skip(skip).limit(11)).toArray()
 const personal=await laps.findOne({circuit,player},{sort:{ms:1,at:1},projection:{ms:1}})
 return {best:personal?.ms,more:rows.length>10,rows:rows.slice(0,10).map(({player,...row})=>({...row,me:player.equals(id)}))}
}

export async function setupKart(app,db,auth,match,clients,online){
 const account=kartAccount(db.collection('users')),laps=db.collection('kartLaps')
 await laps.createIndex({ms:1,at:1})
 await laps.createIndex({player:1,ms:1,at:1})
 await laps.createIndex({player:1,at:-1})
 // El trazado anterior guardaba las vueltas sin identificar el circuito.
 // Si otro servidor antiguo aún escribe, sus marcas quedan fuera de las
 // tablas nuevas y el próximo arranque las retira sin tocar las actuales.
 await laps.deleteMany({circuit:{$exists:false},player:{$type:'objectId'},ms:{$gt:0},bot:{$ne:true}})
 const racing=kartSessions(laps)
 app.post('/api/kart',express.json({limit:'192kb'}),async(req,res)=>{
  res.set('Cache-Control','no-store')
  const q=req.body??{}
  const user=await auth.identify(req,{forRoster:q.op==='start'||q.op==='presence'})
  if(!user)return res.status(401).json({error:'Vuelve a iniciar sesión.'})
  const {id}=user
  const report=(session,active)=>online?.heartbeat({user,headers:req.headers,key:auth.sessionKey(req),networkTag:auth.networkTag?.(req),
   mode:'Contrarreloj',session,now:Date.now(),ttl:active?35000:0})
  switch(q.op){
   case 'profile':return res.json(profile(await account.read(id)))
   case 'times':{
    const page=Number.isSafeInteger(q.page)&&q.page>=0&&q.page<=100000?q.page:0
    return res.json(await kartTimes(laps,id,q.view,page))
   }
   case 'start':{
    if(clients.has(id))return res.json({error:'Sal de tu partida antes de empezar la tanda.'})
    const trial=racing.start(await account.read(id))
    if(trial.session)report(trial.session,true)
    return res.json(trial)
   }
   case 'presence':
    if(racing.presence(id,q))report(q.session,q.active)
    return res.json({})
   case 'lap':
    if(clients.has(id))return res.json({error:noRun})
    return res.json(await racing.lap(id,q))
   case 'part':{
    const result=await match.publicCoins.board([id],async()=>{
     const p=match.players.get(id)
     if(!p?.connected||!atMechanic(p)||p.kartTrial||p.cinematic||p.team)return {receipt:{error:'Acércate al mecánico en El Cubillo.'}}
     const receipt=await account.trade(id,q)
     return {receipt,coins:{[id]:receipt.coins}}
    })
    return res.json(result.receipt)
   }
   default:return res.status(400).json({error:'Acción desconocida.'})
  }
 })
}
