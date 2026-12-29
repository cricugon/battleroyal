import {ObjectId} from 'mongodb'
import {legacyEntries} from './walletLegacy.js'

const pageSize=10
const projection={coins:1,createdAt:1,walletPending:1,walletPosted:1,walletOpening:1,walletImported:1}
const queue={'walletPending.0':{$exists:true}}
const sum=key=>({$sum:{$cond:[key,1,0]}})
const positive={$gt:['$amount',0]},negative={$lt:['$amount',0]}
const totals={
 _id:null,all:{$sum:1},incomeCount:sum(positive),expenseCount:sum(negative),
 income:{$sum:{$cond:[positive,'$amount',0]}},
 expense:{$sum:{$cond:[negative,{$multiply:['$amount',-1]},0]}}
}

// La simulación solo añade al final de walletPending. Mover un prefijo a
// otra colección evita que el documento de cuenta crezca con cada partida.
// Si el proceso cae tras copiar, el mismo número de asiento se reutiliza.
export async function setupWallet(app,db,auth){
 const users=db.collection('users'),entries=db.collection('walletEntries')
 const [{since}]=await Promise.all([
  db.collection('serverSettings').findOneAndUpdate({_id:'walletHistory'},
   {$setOnInsert:{since:Date.now()}},{upsert:true,returnDocument:'after'}),
  entries.createIndex({userId:1,seq:-1},{unique:true}),
  db.collection('boardPots').createIndex({players:1,_id:1}),
  users.createIndex({'walletPending.0':1},{sparse:true})
 ])
 const tasks=new Map()
 async function save(userId,rows){
  if(!rows.length)return
  await entries.bulkWrite(rows.map(({seq,...row})=>({updateOne:{
   // Al reanudar una importación parcial, un recibo antiguo puede haber
   // caducado. Reconstruir cada posición del lote antes de confirmarlo.
   filter:{userId,seq},update:seq<0?{$set:row}:{$setOnInsert:row},upsert:true
  }})),{ordered:false})
 }

 async function recover(user){
  const {_id}=user,userId=String(_id)
  if(user.walletImported!=null)return user.walletImported
  if(user.createdAt>=since)return 0
  // No mezclar recibos nuevos con el historial anterior a la instalación.
  // Los movimientos antiguos no permiten deducir el saldo de ese instante.
  const before=Math.min(since,user.walletPending?.[0]?.at??since)
  const rows=await legacyEntries(db,userId,before)
  rows.sort((a,b)=>b.at-a.at)
  await save(userId,rows.map(({label,amount,at},i)=>({seq:-1-i,label,amount,at,balance:null,legacy:true})))
  await users.updateOne({_id,walletImported:null},{$set:{walletImported:rows.length}})
  return rows.length
 }

 async function post(_id){
  const user=await users.findOne({_id},{projection})
  if(!user)return
  const userId=String(_id),balance=user.coins??0
  const pending=user.walletPending??[],base=user.walletPosted??0,through=base+pending.length
  const imported=await recover(user)
  // Se conoce el saldo al final de este prefijo. Retroceder desde él
  // conserva el orden real aun con horas iguales, multas y saldos negativos.
  let running=balance
  const rows=[]
  for(let i=pending.length-1;i>=0;i--){
   const {at,label,amount}=pending[i]
   rows.push({seq:base+i+1,at,label,amount,balance:running})
   running-=amount
  }
  const opening=user.walletOpening??running
  if(rows.length){
   await save(userId,rows)
   // Otra sala puede haber archivado ya el lote o añadido más movimientos.
   // Recortar únicamente si seguimos en el mismo número de asiento.
   await users.updateOne({_id,walletPosted:user.walletPosted??null},[{$set:{
    walletPosted:through,walletOpening:opening,
    walletPending:{$cond:[{$eq:[{$size:'$walletPending'},rows.length]},'$$REMOVE',
     {$slice:['$walletPending',rows.length,{$size:'$walletPending'}]}]}
   }}])
  }
  return {balance,through,opening,imported,partial:!!(imported||opening||user.createdAt<since)}
 }

 function archive(_id){
  const key=String(_id)
  if(!tasks.has(key))tasks.set(key,post(_id).finally(()=>tasks.delete(key)))
  return tasks.get(key)
 }

 // Rescatar los recibos de las cuentas antiguas aunque tarden en volver
 // a abrir la partida. Tanto la recuperación como el archivado se reanudan
 // tras un reinicio sin depender de un proceso en memoria.
 let importing=true
 async function flush(){
  for await(const {_id} of users.find(queue,{projection:{_id:1}}))await archive(_id)
  if(importing){
   const old=await users.find({walletImported:null,$or:[{createdAt:{$lt:new Date(since)}},{createdAt:null}]},
    {projection:{_id:1}}).limit(20).toArray()
   for(const {_id} of old)await archive(_id)
   if(old.length<20)importing=false
  }
 }

 app.get('/api/wallet',async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  if(!user)return res.status(401).json({error:'Inicia sesión para ver tu extracto.'})
  const {filter='all',page:raw='1'}=req.query
  if(!['all','income','expense'].includes(filter)||typeof raw!=='string'||!/^[1-9]\d{0,8}$/.test(raw)){
   return res.status(400).json({error:'Filtro o página no válidos.'})
  }
  const userId=user.id,_id=new ObjectId(userId)
  // Si el archivado periódico ya estaba leyendo la cuenta, actualizar
  // la instantánea para incluir también lo cobrado durante esa lectura.
  if(tasks.has(userId))await tasks.get(userId)
  const snapshot=await archive(_id)
  if(!snapshot)return res.status(401).json({error:'Vuelve a iniciar sesión.'})
  const {balance,through,opening,imported,partial}=snapshot
  const query={userId,seq:{$gte:-imported,$lte:through}}
  const stats=await entries.aggregate([{$match:query},{$group:totals}]).next()
  const total=stats?.[filter==='all'?'all':filter+'Count']??0
  const pages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(Number(raw),pages)
  if(filter!=='all')query.amount=filter==='income'?{$gt:0}:{$lt:0}
  const items=await entries.find(query,{projection:{_id:0,id:'$seq',label:1,at:1,amount:1,balance:1,legacy:1}})
   .sort({seq:-1}).skip((page-1)*pageSize).limit(pageSize).toArray()
  res.json({userId,balance,opening,partial,since,income:stats?.income??0,expense:stats?.expense??0,
   total,page,pages,pageSize,items})
 })
 return {flush}
}
