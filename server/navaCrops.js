import {ObjectId} from 'mongodb'
import {navaPlotAt} from '../shared/nava.js'
import {cropChoices} from '../shared/navaCrops.js'
import {ledger} from './wallet.js'

// El mismo documento contiene título, cultivo y saldo. Una venta se lleva la
// revisión exacta de la siembra. No se puede cosechar en las dos cuentas.
export async function setupSecano(users,match,clock=Date.now){
 const state={}
 const projection={name:1,navaOwned:1,navaFields:1}
 const rows=users.find({'navaOwned.0':{$exists:true}},{projection})
 for await(const row of rows)for(const plot of row.navaOwned)state[plot]={...row.navaFields[plot],owner:row.name}
 function publish(plot,field){
  state[plot]=field
  match.emit('navaField',{plot,field})
 }
 match.navaChanged=(plot,owner,field)=>publish(plot,{...field,owner})
 const stale={error:'Ha cambiado la parcela. Vuelve a abrir la ficha.'}
 async function work(p,q){
  const plot=navaPlotAt(p.x,p.z)
  const valid=()=>p.connected&&!p.dead&&!p.vehicle&&!p.cinematic&&!p.trading&&!p.jump&&!p.vault&&!p.hunt&&
   !match.missionFor(p)&&p.navaUnlocked&&p.navaOwned?.includes(plot.id)&&navaPlotAt(p.x,p.z)===plot
  if(!plot||plot.id!==q.plot||!valid())return {error:'Entra a pie en tu parcela para trabajar.'}
  const id=p.id,key=plot.id,path='navaFields.'+key,now=clock()
  if(!q.action)return {field:state[key],now}
  if(!Number.isSafeInteger(q.rev))return stale
  const filter={_id:new ObjectId(id),navaOwned:key,[path+'.rev']:q.rev}
  const result=await match.publicCoins.board([id],async()=>{
   if(!valid())return {receipt:stale}
   const row=await users.findOne(filter,{projection:{[path]:1,coins:1,name:1}})
   if(!row)return {receipt:stale}
   const choice=cropChoices(plot,row.navaFields[key],now).find(c=>c.action===q.action&&c.choice===q.choice)
   if(!choice)return {receipt:{error:'Esa labor no está disponible todavía.'}}
   const {amount,label,action}=choice
   const field={...choice.field,rev:q.rev+1,since:now,tool:action}
   if(amount<0&&(row.coins??0)<-amount)return {receipt:{error:'No tienes monedas para esta labor.'}}
   if(!valid())return {receipt:stale}
   const money=amount?{coins:{$add:['$coins',amount]},...ledger('La Nava · '+key+' · '+label,amount,now)}:{}
   const updated=await users.findOneAndUpdate({...filter,...(amount<0&&{coins:{$gte:-amount}})},
    [{$set:{[path]:{$literal:field},...money}}],{projection:{coins:1},returnDocument:'after'})
   if(!updated)return {receipt:stale}
   publish(key,{...field,owner:row.name})
   return {coins:{[id]:updated.coins},receipt:{field:state[key],amount,label,now}}
  })
  if(!result.receipt.error&&['sow','harvest'].includes(q.action))match.publicCoins.work?.(p,q.action,20)
  return result.receipt
 }
 return {work,state}
}
