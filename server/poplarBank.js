import {ObjectId} from 'mongodb'
import {REGROW,poplars,felled} from '../shared/poplar.js'
import {woodStock} from '../shared/woodStore.js'

// Un documento por árbol y una secuencia por tronco que no vuelve a cero
// al rebrotar. Conservar ahí el último abono pendiente permite reanudarlo
// tras un reinicio también en MongoDB sin transacciones entre colecciones.
export async function setupPoplars(db,match){
 const trees=db.collection('poplars'),users=db.collection('users')
 const pending=new Map(),state=match.wood.trees
 function show(row){
  const {_id:id,hits,at,yaw,seq}=row
  if(!poplars[id]||state[id]?.seq>=seq)return
  state[id]={hits,at,yaw,seq}
  match.emit('poplar',{id,...state[id]})
 }
 async function deliver(row){
  const {_id:id,seq,payment}=row
  if(!payment)return
  const path='woodHits.'+id,_id=new ObjectId(payment.user)
  const update={$set:{[path]:seq},$inc:{'wood.logs':1,'wood.rev':1}}
  if(payment.gift)update.$set['wood.bench']=true
  const opts={projection:{wood:1},returnDocument:'after'}
  const result=await users.findOneAndUpdate({_id,$or:[{[path]:null},{[path]:{$lt:seq}}]},update,opts)
  const saved=result??await users.findOne({_id},{projection:opts.projection})
  const p=match.players.get(payment.user),wood=woodStock(saved?.wood)
  if(p&&wood.rev>=(p.wood?.rev??0))p.wood=wood
  await trees.updateOne({_id:id,seq},{$unset:{payment:1}})
  return wood
 }
 async function cut(id,user,at,yaw,gift){
  const ready=at-REGROW
  const filter={_id:id,payment:null,$or:[{hits:{$lt:5}},{at:{$lte:ready}}]}
  const changes=[{$set:{at,yaw,payment:{user,gift},seq:{$add:[{$ifNull:['$seq',0]},1]},
   hits:{$cond:[{$eq:['$hits',5]},1,{$add:[{$ifNull:['$hits',0]},1]}]}}}]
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
    if(felled(prior,at))return
   }
  }
  if(!row)return
  show(row)
  return deliver(row)
 }
 for await(const row of trees.find({})){
  if(!poplars[row._id])continue
  show(row)
  await deliver(row)
 }
 return {
  hit(id,user,at,yaw,gift){
   if(!Number.isInteger(id)||!poplars[id])return
   const task=(pending.get(id)??Promise.resolve()).catch(()=>{}).then(()=>cut(id,user,at,yaw,gift))
    .finally(()=>{if(pending.get(id)===task)pending.delete(id)})
   pending.set(id,task)
   return task
  },
  async flush(){await Promise.allSettled([...pending.values()])}
 }
}
