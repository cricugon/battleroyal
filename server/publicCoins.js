import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {HiddenCoins} from './hiddenCoins.js'

// Las monedas públicas van directamente al saldo de la cuenta. Nunca son
// objetos de la mochila ni forman parte del botín que se deja al morir.
export class PublicCoins{
 constructor(store,match){
  this.store=store
  this.match=match
  this.hidden=new HiddenCoins()
  this.pending=new Map()
 }
 connect(p,now){
  delete p.coinReward
  this.credit(p,'daily',()=>this.store.daily(p.id,now))
 }
 kill(p,victim,now){
  if(p.id===victim.id||!p.connected||!victim.connected)return
  this.credit(p,'kill',()=>this.store.kill(p.id,victim.id,now))
 }
 collect(active,now){
  const p=this.hidden.collect(active)
  if(p)this.credit(p,'secret',token=>this.store.secret(p.id,now,token))
 }
 // Una cola por cuenta mantiene el orden incluso al salir y volver. La
 // simulación sigue avanzando mientras MongoDB confirma cada abono.
 credit(p,kind,grant){
  const id=randomUUID()
  const receipt=this.match.history?.publicReceipt(p,kind)
  const previous=this.pending.get(p.id)
  const save=async()=>{
   if(previous)await previous
   let result
   for(let attempt=0;;attempt++){
    try{
     result=await grant(id)
     break
    }catch(error){
     if(attempt===2){
      console.error('Error al guardar monedas de Todos contra todos',kind,error.name)
      this.match.notice(p,'No se ha podido confirmar el abono de monedas')
      return
     }
     await wait(250*(attempt+1))
    }
   }
   const {coins,day,amount}=result
   p.wallet=coins
   p.dailyStreak=day
   if(amount){
    p.coinReward={id,kind,amount}
    p.rewardUntil=this.match.now+6000
    receipt?.(amount)
   }
  }
  const task=save().finally(()=>{
   if(this.pending.get(p.id)===task)this.pending.delete(p.id)
  })
  this.pending.set(p.id,task)
 }
 flush(){return Promise.all(this.pending.values())}
}
