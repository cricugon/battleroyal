import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {stakes} from '../shared/boardTable.js'

const invalid='La apuesta no es válida.'
const interrupted='Se ha cancelado la partida. Se devuelven las apuestas.'
const noFunds='No todos los jugadores tienen saldo disponible para esa apuesta.'
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const objectId=id=>ObjectId.createFromHexString(id)
const statusError=error=>({coins:{},error})
const participants=round=>({_id:{$in:round.players.map(objectId)}})

// MongoDB también se ejecuta en modo independiente en Docker. Primero se
// registra el bote, luego se descuenta cada aportación junto con su marca.
// La sala no reparte hasta comprobar que están todas. La decisión final
// queda guardada ANTES de liberar las marcas y nunca se cambia al reintentar.
export function setupBoardBank(db){
 const options={writeConcern:{w:'majority',j:true}}
 const pots=db.collection('boardPots',options),users=db.collection('users',options)
 const pending=new Map(),owner=randomUUID()

 async function balances(round,error){
  const rows=await users.find(participants(round),{projection:{coins:1}}).toArray()
  const coins=Object.fromEntries(rows.map(row=>[row._id.toHexString(),row.coins??0]))
  return error?{coins,error}:{coins}
 }

 async function settle(round,winner,error){
  if(round.state==='reserving'||round.state==='playing'){
   const decision={state:'closing',winner,...(error&&{error})}
   round=await pots.findOneAndUpdate({_id:round._id,state:round.state},
    {$set:decision},{returnDocument:'after'})??await pots.findOne({_id:round._id})
  }
  if(round.state==='closing'){
   const prize=round.stake*round.players.length
   const amount=round.winner?{$cond:[{$eq:['$_id',objectId(round.winner)]},prize,0]}:round.stake
   // Cada cuenta solo se abona si aún retiene su parte. Si MongoDB se
   // interrumpe a mitad del lote, la siguiente pasada procesa las restantes.
   await users.updateMany({...participants(round),boardHold:round._id},[
    {$set:{coins:{$add:['$coins',amount]}}},{$unset:'boardHold'}
   ])
   await pots.updateOne({_id:round._id,state:'closing'},{$set:{state:'closed',settledAt:new Date()}})
  }
  const conflict=round.winner!==winner?'El bote ya está resuelto.':null
  return balances(round,round.error||conflict)
 }

 async function boardStart(id,players,stake){
  if(typeof id!=='string'||!uuid.test(id)||!Array.isArray(players)||players.length<2||players.length>4||
   players.some(p=>typeof p!=='string'||!/^[a-f0-9]{24}$/.test(p))||new Set(players).size!==players.length||
   !stake||!stakes.includes(stake))return statusError(invalid)
  const round=await pots.findOneAndUpdate({_id:id},{$setOnInsert:{
   players,stake,owner,state:'reserving',createdAt:new Date()
  }},{upsert:true,returnDocument:'after'})
  if(round.stake!==stake||round.players.join()!==players.join())return statusError(invalid)
  if(round.state==='playing')return balances(round)
  if(round.state==='closing')await settle(round,round.winner)
  if(round.state!=='reserving')return balances(round,round.error||'Esta partida ya se ha cerrado.')
  const filter=participants(round)
  await users.updateMany({...filter,boardHold:null,coins:{$gte:stake}},{$inc:{coins:-stake},$set:{boardHold:id}})
  const held=await users.countDocuments({...filter,boardHold:id})
  if(held!==players.length)return settle(round,null,noFunds)
  const started=await pots.updateOne({_id:id,state:'reserving'},{$set:{state:'playing'}})
  if(!started.matchedCount)return balances(round,'La partida ya no está disponible.')
  return balances(round)
 }

 async function boardFinish(id,winner){
  if(typeof id!=='string'||!uuid.test(id))return statusError(invalid)
  const round=await pots.findOne({_id:id})
  if(!round||winner!==null&&(!round.players.includes(winner)||round.state==='reserving'))return statusError(invalid)
  return settle(round,winner)
 }

 // Una sola mesa por sala. La cola también protege frente a peticiones
 // simultáneas de cancelar y pagar una misma ronda.
 let tail=Promise.resolve()
 function enqueue(operation){
  const task=tail.then(operation)
  tail=task.catch(()=>{})
  return task
 }

 async function finish(id,winner){
  if(!pending.has(id))pending.set(id,winner)
  const result=await boardFinish(id,pending.get(id))
  pending.delete(id)
  return result
 }

 // Al arrancar o cerrar la sala no se reanudan partidas. Si se grabó el
 // ganador, se respeta incluso si no llegó la respuesta al servidor anterior.
 async function recoverBoards(shutdown){
  if(!shutdown)await pots.createIndex({settledAt:1},{expireAfterSeconds:30*86400})
  // En un despliegue, la instancia que se retira no cancela partidas
  // que hayan empezado en la sala nueva durante su cierre.
  for await(const round of pots.find({state:{$ne:'closed'},...(shutdown&&{owner})})){
   const winner=round.state==='closing'?round.winner:
    round.state==='playing'&&round.players.includes(pending.get(round._id))?pending.get(round._id):null
   await settle(round,winner,winner===null?interrupted:null)
  }
  pending.clear()
 }

 return {
  boardStart:(id,players,stake)=>enqueue(()=>boardStart(id,players,stake)),
  boardFinish:(id,winner)=>enqueue(()=>finish(id,winner)),
  recoverBoards:()=>enqueue(()=>recoverBoards(false)),
  closeBoards:()=>enqueue(()=>recoverBoards(true)),
  retryBoards:async queue=>{
   for(const [id,winner] of pending){
    const round=await pots.findOne({_id:id})
    if(round)await queue(round.players,()=>enqueue(()=>finish(id,winner)))
    else pending.delete(id)
   }
  }
 }
}
