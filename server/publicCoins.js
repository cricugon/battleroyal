import {randomUUID} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {HiddenCoins} from './hiddenCoins.js'
import {birdGear} from '../shared/tackle.js'

// Las monedas públicas van directamente al saldo de la cuenta. Nunca son
// objetos de la mochila ni forman parte del botín que se deja al morir.
export class PublicCoins{
 constructor(store,match){
  this.store=store
  this.match=match
  this.hidden=new HiddenCoins(match.now)
  this.pending=new Map()
  this.savingHunts=new Set()
  this.savingWood=new Set()
  this.savingBuilder=new Set()
  this.savingNava=new Set()
 }
 connect(p,now){
  delete p.coinReward
  delete p.cotoNotice
  this.credit(p,'daily',()=>this.store.daily(p.id,now))
 }
 async seenCoto(p,total){
  const notice=p?.cotoNotice
  if(!notice||notice.total!==total)return
  await this.store.seenCoto(p.id,total)
  if(p.cotoNotice===notice)delete p.cotoNotice
 }
 kill(p,victim,now){
  if(p.id===victim.id||p.team||!p.connected)return
  if(victim.bot){
   // Cada baja tiene su propio recibo, aunque el bot conserve el mismo id.
   if(victim.id==='bot:echato')this.credit(p,'echato',token=>this.store.echato(p.id,now,token))
  }else if(victim.connected)this.credit(p,'kill',()=>this.store.kill(p.id,victim.id,now))
 }
 collect(active,now){
  const p=this.hidden.collect(active,now)
  if(p)this.credit(p,'secret',token=>this.store.secret(p.id,now,token))
 }
 // Solo lo llaman las acciones ya confirmadas por la simulación o la
 // tienda. Una entrega puede terminar de guardarse con el jugador fuera.
 work(p,kind,count=1){
  if(!p||p.bot||p.team||this.match.duel||!this.store.work)return
  this.credit(p,'work',token=>this.store.work(p.id,token,kind,count),reward=>{
   const current=this.match.players.get(p.id)
   if(!current)return
   if(reward===undefined)return this.match.notice(current,'No se ha podido confirmar la experiencia del trabajo.')
   if(!reward)return
   if(reward.level>(current.level??1)){
    current.level=reward.level
    this.match.rosterVersion++
   }
   this.match.tell(p.id,'workXp',reward)
  })
 }
 fine(p,run,confirm){
  const now=this.match.now
  // Al reintentar desde el menú después de un corte de red, usar el
  // mismo recibo que en los reintentos internos de la cola.
  const receipt='feria-'+run.started+'-'+run.carId
  this.credit(p,'fine',()=>this.store.fine(p.id,now,receipt),confirm)
 }
 mission(p,elapsed,kind,detail=false,confirm){
  const huntLesson=kind==='hunt'||kind==='poaching'||kind==='ambush'
  if(huntLesson){
   if(this.match.duel||p.team||p.bot||this.savingHunts.has(p.id))return confirm?.({error:'locked'})
   if(kind!=='hunt'&&!p.huntUnlocked||kind==='ambush'&&!p.poachingUnlocked)return confirm?.({error:'locked'})
   if(p[kind+'Unlocked'])return confirm?.({error:'completed'})
   this.savingHunts.add(p.id)
  }
  if(kind==='birds'&&(this.match.duel||p.team||p.bot||!p.crayfishDone))return confirm?.({error:'locked'})
  if(kind==='builder'){
   if(p.builderDone)return confirm?.({error:'completed'})
   if(this.match.duel||p.team||p.bot||!p.homePlot||p.homePlot!==detail||this.savingBuilder.has(p.id))return confirm?.({error:'locked'})
   this.savingBuilder.add(p.id)
  }
  if(kind==='wood'&&(this.match.duel||p.team||p.bot||!p.birdsDone))return confirm?.({error:'locked'})
  if(kind==='hens'&&p.hensDone)return confirm?.({error:'completed'})
  if(kind==='hens'&&(this.match.duel||p.team||p.bot||!p.woodDone||!p.vegaOwned?.length)){
   this.match.notice(p,'Necesitas haber completado «Más madera» y conservar una huerta de la Vega.')
   return confirm?.({error:'locked'})
  }
  if(kind==='nava'){
   if(this.match.duel||p.team||p.bot||!p.vegaVisited||this.savingNava.has(p.id))return confirm?.({error:'locked'})
   if(p.navaUnlocked)return confirm?.({error:'completed'})
   this.savingNava.add(p.id)
  }
  const now=this.match.now
  // El jugador puede volver a entrar con otro objeto antes de confirmar la entrega.
  if(kind==='wood'||kind==='hens')this.savingWood.add(p.id)
  this.credit(p,'mission',token=>this.store[kind](p.id,now,token,elapsed,detail),reward=>{
   const current=this.match.players.get(p.id)
   if(current&&reward&&!reward.error&&current.level!==reward.level){
    current.level=reward.level
    this.match.rosterVersion++
   }
   if(current&&kind==='fiesta'&&current.wineDone&&reward&&!reward.error)current.corderoEligible=true
   if(current&&kind==='crayfish'&&reward&&(!reward.error||reward.error==='completed'))current.crayfishDone=true
   if(kind==='birds'&&reward&&(!reward.error||reward.error==='completed')){
    for(const player of new Set([p,current]))if(player){
     player.birdsDone=true
     player.birdGear??=birdGear()
    }
   }
   if(kind==='nava'){
    this.savingNava.delete(p.id)
    if(reward&&(!reward.error||reward.error==='completed')){
     p.navaUnlocked=true
     if(current)current.navaUnlocked=true
    }
   }
   if(kind==='wood'||kind==='hens'||kind==='builder'){
    const saving=kind==='builder'?this.savingBuilder:this.savingWood
    saving.delete(p.id)
    if(reward&&(!reward.error||reward.error==='completed')){
     p[kind+'Done']=true
     if(current)current[kind+'Done']=true
    }
   }
   if(current&&kind==='kart'){
    delete current.savingKart
    if(reward&&(!reward.error||reward.error==='completed'))current.kartDone=true
   }
   if(current&&kind==='fishing'){
    delete current.savingFish
    if(reward&&(!reward.error||reward.error==='completed'))current.fishingDone=true
   }
   if(huntLesson){
    this.savingHunts.delete(p.id)
    if(reward&&(!reward.error||reward.error==='completed')){
     p[kind+'Unlocked']=true
     if(current)current[kind+'Unlocked']=true
    }
   }
   if(confirm)return confirm(reward)
   const result=reward??{error:true,coins:0,xp:0,elapsed}
   this.match.tell(p.id,'missionResult',kind==='mowing'?result:{...result,kind})
  })
 }
 birdAction(p,kind,bird,confirm){
  if(this.match.duel||p.team||p.bot||p.dead||p.connected===false||!p.birdsDone){
   return confirm?.({error:'No puedes hacer eso ahora.'})
  }
  this.credit(p,'store',token=>this.store.birdAction(p.id,token,kind,bird),result=>{
   if(!result)return confirm?.({error:'No se pudo confirmar la operación. Revisa las jaulas y tu saldo.'})
   const current=this.match.players.get(p.id)
   for(const player of new Set([p,current]))if(player){
    player.birdGear=result.gear
    player.birdSellAt=result.birdSellAt
    player.wallet=result.wallet
   }
   confirm?.(result)
  })
 }
 housing(p,elapsed,flat,pay,confirm){
  this.investor(p,'housing',elapsed,[flat,pay],confirm)
 }
 sphinx(p,elapsed,pay,confirm){
  if(p.team||p.bot||this.match.duel)return confirm?.({error:'locked'})
  this.investor(p,'sphinx',elapsed,[pay],confirm)
 }
 // Las dos decisiones del Inversor van en la cola de la cuenta. El gasto
 // se detalla en la misión y no suma ingresos al historial de la partida.
 investor(p,kind,elapsed,choice,confirm){
  const now=this.match.now
  this.credit(p,kind,async token=>{
   const {wineEligible,huntEligible,...reward}=await this.store[kind](p.id,now,token,elapsed,...choice)
   return {coins:reward.wallet??p.wallet,day:p.dailyStreak,reward,wineEligible,huntEligible}
  },reward=>{
   const current=this.match.players.get(p.id)
   if(current&&reward){
    if(reward.wallet!=null)current.wallet=reward.wallet
    if(reward.level!=null&&current.level!==reward.level){
     current.level=reward.level
     this.match.rosterVersion++
    }
    if(kind==='housing'&&(reward.paid||reward.error==='reserved')){
     current.housingReserved=true
     if(reward.paid)current.housingReservation={at:now,flat:reward.flat,mode:'public'}
    }
    if(kind==='sphinx'&&(reward.paid||reward.error==='completed'))current.sphinxPaid=true
   }
   confirm?.(reward)
  })
 }
 wine(p,elapsed,confirm){
  const now=this.match.now
  this.credit(p,'mission',token=>this.store.wine(p.id,now,token,elapsed),
   reward=>confirm(reward&&{...reward,kind:'wine',wallet:p.wallet}))
 }
 // Una apuesta ocupa el mismo turno en todas las cuentas de la mesa.
 // Esperar los pedidos previos y dejar detrás los abonos que lleguen
 // mientras responde MongoDB, sin contar el bote como premio de misión.
 board(players,operation){
  const ids=[...players]
  const task=Promise.all(ids.map(id=>this.pending.get(id))).then(async()=>{
   for(let attempt=0;;attempt++){
    try{
     const result=await operation()
     for(const id of ids){
      const current=this.match.players.get(id)
      if(current&&result.coins?.[id]!=null)current.wallet=result.coins[id]
     }
     return result
    }catch(error){
     if(attempt===2)throw error
     await wait(250*(attempt+1))
    }
   }
  })
  const done=task.catch(()=>{}).finally(()=>{
   for(const id of ids)if(this.pending.get(id)===done)this.pending.delete(id)
  })
  for(const id of ids)this.pending.set(id,done)
  return task
 }
 // Una cola por cuenta mantiene el orden incluso al salir y volver. La
 // simulación sigue avanzando mientras MongoDB confirma cada abono.
 credit(p,kind,grant,confirm){
  if(p.bot)return
  const id=randomUUID()
  const receipt=kind!=='work'&&this.match.history?.publicReceipt(p,kind)
  const previous=this.pending.get(p.id)
  const save=async()=>{
   if(previous)await previous
   let result
   for(let attempt=0;;attempt++){
    try{
     result=await grant(id)
     // Si se perdió la respuesta tras escribir, el mismo recibo confirma
     // el abono previo. No se repite el incremento en la base de datos.
     if(attempt&&kind==='echato'&&!result.amount)result={...result,amount:1}
     if(attempt&&kind==='mission'&&!result.amount&&!result.reward.error)result={...result,amount:result.reward.coins}
     break
    }catch(error){
     if(attempt===2){
      console.error('Error al guardar una operación de Todos contra todos',kind,error.name)
      if(confirm)confirm()
      else this.match.notice(p,'No se ha podido confirmar el abono de monedas')
      return
     }
     await wait(250*(attempt+1))
    }
   }
   if(kind==='work')return confirm(result.reward)
   const {coins,day,amount}=result
   p.wallet=coins
   p.dailyStreak=day
   if(kind==='daily'&&result.coto)p.cotoNotice=result.coto
   if(result.wineEligible||result.huntEligible){
    // Mostrar los halos al confirmar el último requisito sin salir de la sala.
    const current=this.match.players.get(p.id)
    if(current&&result.wineEligible&&!current.wineDone)current.wineEligible=true
    if(current&&result.huntEligible)current.huntEligible=true
   }
   if(amount){
    if(!confirm){
     p.coinReward={id,kind,amount}
     p.rewardUntil=this.match.now+6000
    }
    receipt?.(amount)
   }
   confirm?.(result.reward)
  }
  const task=save().finally(()=>{
   if(this.pending.get(p.id)===task)this.pending.delete(p.id)
  })
  this.pending.set(p.id,task)
 }
 async flush(){while(this.pending.size)await Promise.all(this.pending.values())}
}
