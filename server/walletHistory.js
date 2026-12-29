import {ObjectId} from 'mongodb'
import {legacyEntries,extraLegacyEntries} from './walletLegacy.js'
import {madridDay} from './publicRewards.js'

const pageSize=10
const projection={coins:1,createdAt:1,walletPending:1,walletPosted:1,walletOpening:1,walletImported:1,walletExtra:1}
const itemFields={_id:0,id:'$seq',label:1,at:1,amount:1,balance:1,legacy:1}
const madridHour=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',hourCycle:'h23'})
const periods=['all','today','week','month','year','legacy']

// Días naturales, incluido hoy. En Madrid el cambio de hora ocurre
// después de las 00:00 UTC, cuando aún rige el desfase de medianoche.
export function periodStart(period,now){
 const day=madridDay(now),back=period==='week'?6:period==='month'?29:0
 const utc=period==='year'?Date.UTC(new Date(day*86400000).getUTCFullYear(),0,1):(day-back)*86400000
 return utc-Number(madridHour.format(utc))*3600000
}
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
export async function setupWallet(app,db,auth,clock=Date.now){
 const users=db.collection('users'),entries=db.collection('walletEntries')
 const [{since}]=await Promise.all([
  db.collection('serverSettings').findOneAndUpdate({_id:'walletHistory'},
   {$setOnInsert:{since:Date.now()}},{upsert:true,returnDocument:'after'}),
  entries.createIndex({userId:1,seq:-1},{unique:true}),
  entries.createIndex({userId:1,at:-1,seq:-1}),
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
  if(user.walletExtra!=null)return user.walletImported+user.walletExtra
  if(user.createdAt>=since)return 0
  // No mezclar recibos nuevos con el historial anterior a la instalación.
  // Los movimientos antiguos no permiten deducir el saldo de ese instante.
  const before=Math.min(since,user.walletPending?.[0]?.at??since)
  const append=(rows,start)=>save(userId,rows.sort((a,b)=>b.at-a.at)
   .map(({label,amount,at},i)=>({seq:-1-start-i,label,amount,at,balance:null,legacy:true})))
  // Ampliar sin sustituir el primer lote. Algunos de aquellos recibos
  // pueden haber caducado ya en sus colecciones de origen.
  let old
  if(user.walletImported==null){
   old=await legacyEntries(db,userId,before)
   await append(old,0)
   await users.updateOne({_id,walletImported:null},{$set:{walletImported:old.length}})
  }else{
   old=await entries.find({userId,seq:{$gte:-user.walletImported,$lt:0}},
    {projection:{at:1,label:1,amount:1,_id:0}}).toArray()
  }
  const imported=user.walletImported??old.length
  const extra=await extraLegacyEntries(db,userId,before,old)
  await append(extra,imported)
  await users.updateOne({_id,walletImported:imported,walletExtra:null},{$set:{walletExtra:extra.length}})
  return imported+extra.length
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
   const old=await users.find({walletExtra:null,$or:[{createdAt:{$lt:new Date(since)}},{createdAt:null}]},
    {projection:{_id:1}}).limit(20).toArray()
   for(const {_id} of old)await archive(_id)
   if(old.length<20)importing=false
  }
 }

 app.get('/api/wallet',async(req,res)=>{
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  if(!user)return res.status(401).json({error:'Inicia sesión para ver tu extracto.'})
  const {filter='all',page:raw='1',period='all'}=req.query
  if(!['all','income','expense'].includes(filter)||!periods.includes(period)||typeof raw!=='string'||!/^[1-9]\d{0,8}$/.test(raw)){
   return res.status(400).json({error:'Filtro, periodo o página no válidos.'})
  }
  const userId=user.id,_id=new ObjectId(userId)
  // Si el archivado periódico ya estaba leyendo la cuenta, actualizar
  // la instantánea para incluir también lo cobrado durante esa lectura.
  if(tasks.has(userId))await tasks.get(userId)
  const snapshot=await archive(_id)
  if(!snapshot)return res.status(401).json({error:'Vuelve a iniciar sesión.'})
  const {balance,through,opening,imported,partial}=snapshot
  const query={userId,seq:{$gte:-imported,$lte:period==='legacy'?-1:through}}
  if(period!=='all'&&period!=='legacy')query.at={$gte:periodStart(period,clock())}
  const current={$gt:['$seq',0]}
  const live=sum(filter==='all'?current:{$and:[current,filter==='income'?positive:negative]})
  const stats=await entries.aggregate([{$match:query},{$group:{...totals,live}}]).next()
  const total=stats?.[filter==='all'?'all':filter+'Count']??0
  const pages=Math.max(1,Math.ceil(total/pageSize)),page=Math.min(Number(raw),pages)
  if(filter!=='all')query.amount=filter==='income'?{$gt:0}:{$lt:0}
  // Los saldos se encadenan por orden de asiento. Solo los recuperados
  // (sin saldo) se intercalan por fecha entre los dos lotes históricos.
  const offset=(page-1)*pageSize,count=stats?.live??0
  const read=(seq,sort,start,n)=>entries.find({...query,seq},{projection:itemFields}).sort(sort).skip(start).limit(n).toArray()
  const items=offset<count?await read({$gt:0,$lte:through},{seq:-1},offset,pageSize):[]
  if(items.length<pageSize&&total>count){
   items.push(...await read({$gte:-imported,$lt:0},{at:-1,seq:-1},Math.max(0,offset-count),pageSize-items.length))
  }
  res.json({userId,balance,opening,partial,since,recovered:imported,income:stats?.income??0,expense:stats?.expense??0,
   total,page,pages,pageSize,items})
 })
 return {flush}
}
