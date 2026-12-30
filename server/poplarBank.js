import {ObjectId} from 'mongodb'
import {REGROW,poplars,woodTrees,treeLimit,felled} from '../shared/poplar.js'
import {woodStock} from '../shared/woodStore.js'
import {GOAL} from '../shared/woodLesson.js'

// Antes no se guardaba el límite. Un tocón de aquella versión conserva
// su hora de caída, incluso si aún tiene un abono pendiente.
const legacyLimit=5

// Un documento por árbol y una secuencia por tronco que no vuelve a cero
// al rebrotar. Conservar ahí el último abono pendiente permite reanudarlo
// tras un reinicio también en MongoDB sin transacciones entre colecciones.
export async function setupPoplars(db,match){
 const trees=db.collection('poplars'),users=db.collection('users')
 const pending=new Map(),state=match.wood.trees
 function show(row,chainsaw=false){
  const {_id:id,at,yaw,seq}=row
  if(!woodTrees[id]||state[id]?.seq>=seq)return
  const limit=treeLimit(woodTrees[id])
  const hits=row.hits>=(row.limit??legacyLimit)?limit:row.hits
  // Los chopos conservan su formato anterior. En la senda, cada árbol
  // lleva su propio umbral de caída en el evento y al volver a entrar.
  state[id]={hits,at,yaw,seq,...(!poplars[id]&&{limit})}
  match.emit('poplar',{id,...state[id],...(chainsaw&&{chainsaw:true})})
 }
 async function deliver(row){
  const {_id:id,seq,payment}=row
  if(!payment)return
  const path='woodHits.'+id,_id=new ObjectId(payment.user)
  const update={$set:{[path]:seq},$inc:{'wood.logs':payment.amount??1,'wood.rev':1}}
  if(payment.gift)update.$set['wood.bench']=true
  const opts={projection:{wood:1},returnDocument:'after'}
  const result=await users.findOneAndUpdate({_id,$or:[{[path]:null},{[path]:{$lt:seq}}]},update,opts)
  const saved=result??await users.findOne({_id},{projection:opts.projection})
  const p=match.players.get(payment.user),wood=woodStock(saved?.wood)
  if(p&&wood.rev>=(p.wood?.rev??0))p.wood=wood
  // El recibo nuevo de la última leña cuenta una vez con ambas herramientas.
  // En la lección de Axel aún no está habilitada la tala por libre.
  if(result&&p?.woodDone&&!p.woodRun&&row.hits===row.limit)match.publicCoins?.work?.(p,'chop')
  await trees.updateOne({_id:id,seq},{$unset:{payment:1}})
  return wood
 }
 async function cut(id,user,at,yaw,gift,chainsaw=false){
  const ready=at-REGROW,limit=treeLimit(woodTrees[id])
  const filter={_id:id,payment:null,$or:[
   {limit:null,hits:{$lt:legacyLimit}},{limit,hits:{$lt:limit}},{at:{$lte:ready}}]}
  const regrown={$gte:['$hits',{$ifNull:['$limit',legacyLimit]}]}
  // El mismo cambio que derriba el árbol calcula la leña que aún queda.
  // Si alguien ha dado otro hachazo, su madera ya está descontada.
  const previous={$cond:[regrown,0,{$ifNull:['$hits',0]}]}
  const payment={user,gift}
  if(chainsaw)payment.amount={$subtract:[limit,previous]}
  const changes=[{$set:{at,yaw,limit,payment,seq:{$add:[{$ifNull:['$seq',0]},1]},
   hits:chainsaw?limit:{$add:[previous,1]}}}]
  let row
  for(let n=0;n<2;n++){
   try{
    row=await trees.findOneAndUpdate(filter,changes,{upsert:true,returnDocument:'after'})
    break
   }catch(error){
    if(error.code!==11000)throw error
    const prior=await trees.findOne({_id:id})
    if(!prior)return
    show(prior)
    await deliver(prior)
    if(felled(state[id],at))return
   }
  }
  if(!row)return
  show(row,chainsaw)
  const wood=await deliver(row)
  return chainsaw?{wood,amount:row.payment.amount}:wood
 }
 // Un árbol de práctica no tiene documento en la chopera pública. El
 // recibo y la madera se guardan juntos en la cuenta, igual que la mesa.
 async function practice(user,token,gift){
  const _id=new ObjectId(user),projection={wood:1}
  const update={$inc:{'wood.logs':1,'wood.rev':1},$push:{woodPracticeHits:{$each:[token],$slice:-GOAL}}}
  if(gift)update.$set={'wood.bench':true}
  const saved=await users.findOneAndUpdate({_id,woodPracticeHits:{$ne:token}},update,{projection,returnDocument:'after'})
   ??await users.findOne({_id,woodPracticeHits:token},{projection})
  if(!saved)return
  const wood=woodStock(saved.wood),p=match.players.get(user)
  if(p&&wood.rev>=(p.wood?.rev??0))p.wood=wood
  return wood
 }
 function enqueue(key,work){
  const task=(pending.get(key)??Promise.resolve()).catch(()=>{}).then(work)
   .finally(()=>{if(pending.get(key)===task)pending.delete(key)})
  pending.set(key,task)
  return task
 }
 for await(const row of trees.find({})){
  if(!woodTrees[row._id])continue
  show(row)
  await deliver(row)
 }
 return {
  hit(id,user,at,yaw,gift){
   if(!Number.isInteger(id)||!woodTrees[id]||gift&&!poplars[id])return
   return enqueue(id,()=>cut(id,user,at,yaw,gift))
  },
  saw(id,user,at,yaw){
   if(!Number.isInteger(id)||!woodTrees[id])return
   return enqueue(id,()=>cut(id,user,at,yaw,false,true))
  },
  practiceHit(user,token,gift){
   return enqueue(user,()=>practice(user,token,gift))
  },
  async flush(){await Promise.allSettled([...pending.values()])}
 }
}
