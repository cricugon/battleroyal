import {randomUUID} from 'node:crypto'
import {isDeepStrictEqual} from 'node:util'
import {ObjectId} from 'mongodb'
import {stakes} from '../shared/boardTable.js'
import {annotate,ledger} from './wallet.js'

const invalid='La apuesta no es válida.'
const resolved='El bote ya está resuelto.'
const interrupted='Se ha cancelado la partida. Se devuelven las apuestas.'
const noFunds='No todos los jugadores tienen saldo disponible para esa apuesta.'
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/
const objectId=id=>ObjectId.createFromHexString(id)
const statusError=error=>({coins:{},error})
const participants=round=>({_id:{$in:round.players.map(objectId)}})
const recorded=round=>round.expulsion??round.winner
const table=round=>round.game==='brisca'?'Bar Nuevo · Brisca':round.game==='domino'?'Bar Nuevo · Dominó':'Bar Nuevo'

// null devuelve las apuestas. En una expulsión la mesa decide quién cobra
// y en qué orden se reparten las monedas sobrantes al recibir el último golpe.
function validResult(round,result){
 if(result===null)return true
 if(round.state==='reserving')return false
 if(typeof result==='string')return round.players.includes(result)
 const {offender,recipients}=result??{}
 return round.players.includes(offender)&&Array.isArray(recipients)&&
  recipients.length>0&&recipients.length<round.players.length&&
  new Set(recipients).size===recipients.length&&
  recipients.every(id=>id!==offender&&round.players.includes(id))
}

function payment(round){
 const recipients=round.expulsion?.recipients??(round.winner?[round.winner]:null)
 if(!recipients)return round.stake
 const pot=round.stake*round.players.length,share=Math.floor(pot/recipients.length)
 // Las monedas son enteras. Las sobrantes van en el orden guardado, sin
 // perder saldo ni cambiar quién recibe una de más si se reinicia la sala.
 return {$switch:{branches:recipients.map((id,i)=>({
  case:{$eq:['$_id',objectId(id)]},then:share+(i<pot%recipients.length?1:0)
 })),default:0}}
}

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

 async function settle(round,result,error){
  if(round.state==='reserving'||round.state==='playing'){
   const decision={state:'closing',winner:result?.offender?null:result,
    ...(result?.offender&&{expulsion:result}),...(error&&{error})}
   round=await pots.findOneAndUpdate({_id:round._id,state:round.state},
    {$set:decision},{returnDocument:'after'})??await pots.findOne({_id:round._id})
  }
  if(round.state==='closing'){
   // Cada cuenta solo se abona si aún retiene su parte. Si MongoDB se
   // interrumpe a mitad del lote, la siguiente pasada procesa las restantes.
   const amount=payment(round)
   const label=round.expulsion?'Reparto del bote':round.winner?'Bote':'Apuesta devuelta'
   await users.updateMany({...participants(round),boardHold:round._id},[
    {$set:{coins:{$add:['$coins',amount]},...ledger(table(round)+' · '+label,amount)}},{$unset:'boardHold'}
   ])
   await pots.updateOne({_id:round._id,state:'closing'},{$set:{state:'closed',settledAt:new Date()}})
  }
  const conflict=!isDeepStrictEqual(recorded(round),result)?resolved:null
  return balances(round,round.error||conflict)
 }

 async function boardStart(id,players,stake,game){
  if(typeof id!=='string'||!uuid.test(id)||!Array.isArray(players)||players.length<2||players.length>4||
   players.some(p=>typeof p!=='string'||!/^[a-f0-9]{24}$/.test(p))||new Set(players).size!==players.length||
   !stake||!stakes.includes(stake))return statusError(invalid)
  const round=await pots.findOneAndUpdate({_id:id},{$setOnInsert:{
   players,stake,owner,state:'reserving',createdAt:new Date(),
   ...((game==='brisca'||game==='domino')&&{game})
  }},{upsert:true,returnDocument:'after'})
  if(round.stake!==stake||round.players.join()!==players.join())return statusError(invalid)
  if(round.state==='playing')return balances(round)
  if(round.state==='closing')await settle(round,recorded(round))
  if(round.state!=='reserving')return balances(round,round.error||'Esta partida ya se ha cerrado.')
  const filter=participants(round)
  await users.updateMany({...filter,boardHold:null,coins:{$gte:stake}},
   annotate({$inc:{coins:-stake},$set:{boardHold:id}},table(round)+' · Apuesta'))
  const held=await users.countDocuments({...filter,boardHold:id})
  if(held!==players.length)return settle(round,null,noFunds)
  const started=await pots.updateOne({_id:id,state:'reserving'},{$set:{state:'playing'}})
  if(!started.matchedCount)return balances(round,'La partida ya no está disponible.')
  return balances(round)
 }

 async function boardFinish(id,result){
  if(typeof id!=='string'||!uuid.test(id))return statusError(invalid)
  const round=await pots.findOne({_id:id})
  if(!round||!validResult(round,result))return statusError(invalid)
  return settle(round,result)
 }

 // Una sola mesa por sala. La cola también protege frente a peticiones
 // simultáneas de cancelar y pagar una misma ronda.
 let tail=Promise.resolve()
 function enqueue(operation){
  const task=tail.then(operation)
  tail=task.catch(()=>{})
  return task
 }

 async function finish(id,decision){
  if(!pending.has(id))pending.set(id,decision)
  const original=pending.get(id)
  const result=await boardFinish(id,original)
  pending.delete(id)
  if(!result.error&&!isDeepStrictEqual(original,decision))return {...result,error:resolved}
  return result
 }

 // Al arrancar o cerrar la sala no se reanudan partidas. Si se grabó el
 // reparto, se respeta incluso si no llegó la respuesta al servidor anterior.
 async function recoverBoards(shutdown){
  if(!shutdown)await pots.createIndex({settledAt:1},{expireAfterSeconds:30*86400})
  // En un despliegue, la instancia que se retira no cancela partidas
  // que hayan empezado en la sala nueva durante su cierre.
  for await(const round of pots.find({state:{$ne:'closed'},...(shutdown&&{owner})})){
   const queued=pending.get(round._id)
   const result=round.state==='closing'?recorded(round):validResult(round,queued)?queued:null
   await settle(round,result,result===null?interrupted:null)
  }
  pending.clear()
 }

 return {
  boardStart:(id,players,stake,game)=>enqueue(()=>boardStart(id,players,stake,game)),
  boardFinish:(id,result)=>{
   const decision=Array.isArray(result?.recipients)?
    {offender:result.offender,recipients:[...result.recipients]}:result
   return enqueue(()=>finish(id,decision))
  },
  recoverBoards:()=>enqueue(()=>recoverBoards(false)),
  closeBoards:()=>enqueue(()=>recoverBoards(true)),
  retryBoards:async queue=>{
   for(const [id,decision] of pending){
    const round=await pots.findOne({_id:id})
    if(round)await queue(round.players,()=>enqueue(()=>finish(id,decision)))
    else pending.delete(id)
   }
  }
 }
}
