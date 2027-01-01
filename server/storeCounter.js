import {counterAt,shopAt} from '../shared/shops.js'
import {load} from '../shared/catalog.js'
import {still} from '../shared/motion.js'
import {resetStance} from '../shared/stance.js'
import {huntOffers,smallGame} from '../shared/hunting.js'
import {taxidermyPrice} from '../shared/taxidermy.js'
import {taxidermyDuration} from '../shared/taxidermyScene.js'
import {woodStock} from '../shared/woodStore.js'
import {fishOffers} from '../shared/fish.js'
import {hunterRemark} from '../shared/hunterRemarks.js'
import {patrolLines} from '../shared/huntTutorial.js'
import {atHunter} from '../shared/montero.js'

const unavailable='Acércate al mostrador de la tienda.'
const eligible=p=>p?.connected&&!p.dead&&!p.team&&!p.bot&&!p.vehicle&&!p.cinematic&&!p.smoke&&!p.vault&&!p.jump&&p.hunt?.mode!=='skin'&&counterAt(p)

// Un turno independiente por tienda. La reserva se adquiere antes de la primera
// espera de Mongo. Una operación ya aceptada termina aunque se cierre el menú.
export class StoreCounter{
 constructor(match,store){
  this.match=match
  this.store=store
  this.desks={super:{owner:null},estanco:{owner:null}}
 }
 busy(p){
  const shop=shopAt(p)
  return !!shop&&(!!this.desks[shop].owner||this.match.wine?.run?.phase===shop)
 }
 beginTrade(p){
  p.trading=true
  p.input=still()
  p.vx=p.vz=p.reloadAt=0
 }
 endTrade(p,result){
  p.trading=false
  // Un guardado desde otra pestaña pudo llegar mientras se procesaba el pedido.
  if(p.pendingDisabled){
   if(result)result.disabledUpgrades=p.pendingDisabled
   else this.match.setUpgrades(p,p.storeUpgrades,p.pendingDisabled)
   delete p.pendingDisabled
  }
  if(result?.fishingRod)p.fishingRod=true
  if(result?.pickaxe){
   p.pickaxe=true
   const current=this.match.players.get(p.id)
   if(current)current.pickaxe=true
  }
  if(result?.bigBag){
   p.bigBag=true
   const current=this.match.players.get(p.id)
   if(current)current.bigBag=true
  }
  if(result?.traps)p.traps=result.traps
  if(result?.henStock){
   p.henStock=result.henStock
   const current=this.match.players.get(p.id)
   if(current)current.henStock=result.henStock
  }
  for(const tool of ['axe','chainsaw'])if(result?.farmStock?.tools?.[tool]===true){
   p[tool]=true
   const current=this.match.players.get(p.id)
   if(current)current[tool]=true
  }
  if(result?.birdGear){
   p.birdGear=result.birdGear
   const current=this.match.players.get(p.id)
   if(current&&current!==p){
    current.birdGear=result.birdGear
    current.wallet=result.coins
   }
  }
  if(result)this.match.setUpgrades(p,result.storeUpgrades,result.disabledUpgrades)
  if(p.spillAfterTrade){
   delete p.spillAfterTrade
   this.match.spill(p)
  }
  if(p.afterInventoryTrade){
   p.afterInventoryTrade()
   delete p.afterInventoryTrade
  }else if(this.match.players.get(p.id)===p)this.match.inventory?.save(p)
 }
 trade(p,order,token,shop,stock=p){
  const origin={x:p.x,y:p.y,z:p.z}
  return this.store.trade(p.id,order,stock,token,shop,lot=>this.match.addLoot(origin,'game',1,0,false,lot),
   (kind,count)=>this.match.publicCoins?.work?.(p,kind,count))
 }
 sellSmall(p,id){
  const m=this.match
  const lot=huntOffers(p,'hunter').find(o=>o.id===id&&o.part==='small')
  if(!lot||p.trading||!m.publicCoins||!atHunter(p))return
  this.beginTrade(p)
  m.publicCoins.credit(p,'store',async token=>{
   const state=await this.store.read(p.id)
   const order={id,sell:true,version:state.storeVersion}
   const reward=await this.trade(p,order,token,'hunter')
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   this.endTrade(p,result)
   m.notice(p,!result?'Revisa el saldo y la mochila.':result.error||lot.name+' · +'+lot.sellPrice+' monedas')
  })
 }
 sellToHunter(p){
  const m=this.match
  const [whole]=huntOffers(p,'hunter')
  if(whole?.part!=='whole'||!m.publicCoins||p.trading)return
  // Reservar solo la pieza ofrecida. Si el vendedor muere mientras se
  // confirma el abono, no debe caer una segunda copia con la mochila.
  const stock={id:p.id,huntUnlocked:p.huntUnlocked,poachingUnlocked:p.poachingUnlocked,hunt:p.hunt,bag:{}}
  const origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  const {animal}=p.hunt,life=p.life
  this.beginTrade(p)
  delete p.hunt
  m.publicCoins.credit(p,'store',async token=>{
   const state=await this.store.read(p.id)
   const order={id:whole.id,sell:true,version:state.storeVersion}
   const reward=await this.trade(p,order,token,'hunter',stock)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   this.endTrade(p)
   if(result&&!result.error){
    if(!p.connected||m.players.get(p.id)!==p)return
    const price=result.fine?0:whole.sellPrice
    if(p.dead||p.life!==life||!atHunter(p)||p.cinematic||m.missionFor(p)){
     m.notice(p,result.fine?'Pieza decomisada · −'+result.fine+' monedas':'El Cazador · +'+price+' monedas')
     return
    }
    // Entrega privada, independiente del dueño y del progreso de «Doce puntas».
    const {id,species,size,points,damage}=animal
    const remark=result.fine?null:hunterRemark(animal,p.lastHunterRemark,Math.random,p.id)
    const duration=result.fine?patrolLines[species].at(-1)[1]*1000+1800:Math.max(8000,4100+remark.length*100)
    if(remark)p.lastHunterRemark=remark
    resetStance(p)
    p.cinematic=true
    p.hunterSale={kind:'hunterSale',phase:result.fine?'patrol':'sale',since:m.now,duration,price,remark,
     ...(result.fine&&{fine:result.fine}),
     ...(whole.fee&&{fee:whole.fee,coto:whole.coto}),
     animal:{id,species,size,points,damage}}
    return
   }
   if(stock.hunt&&result?.huntWaitMs&&p.connected&&!p.dead&&p.life===life&&m.players.get(p.id)===p&&!p.hunt){
    p.hunt=stock.hunt
    m.notice(p,result.error)
    return
   }
   if(stock.hunt)m.hunting.release(stock.hunt.animal,origin)
   m.notice(p,stock.hunt?'Venta cancelada. La pieza queda en la puerta.':'Comprueba el saldo de la venta.')
  })
 }
 taxidermyScene(p,phase,details){
  resetStance(p)
  p.cinematic=true
  p.input=still()
  p.vx=p.vz=p.reloadAt=0
  p.hunterSale={kind:'hunterSale',phase,since:this.match.now,...details}
  p.hunterSale.duration=taxidermyDuration(p.hunterSale)
 }
 introduceTaxidermy(p){
  if(!this.match.publicCoins||p.taxidermySeen||!p.poachingUnlocked)return
  this.taxidermyScene(p,'taxidermyIntro',p.hunt?{animal:p.hunt.animal}:{})
 }
 orderTrophy(p,id,mount){
  const m=this.match,h=p.hunt,bag=p.gameBag,life=p.life
  if(!m.publicCoins||!p.poachingUnlocked||p.trading)return
  const slot=h?-1:bag?.findIndex(b=>b.part==='small'&&smallGame(b)&&b.id===id)
  const lot=h?.mode==='carry'?h.animal:bag?.[slot]
  if(!lot||lot.id!==id||!taxidermyPrice(lot,mount))return m.notice(p,'Elige una pieza entera y su montaje.')
  // El cierre de una pestaña solo puede guardar la mochila después de la
  // confirmación. Si se reinicia el proceso durante el encargo, MongoDB
  // contiene o bien la captura original o bien el trofeo, nunca ambos.
  m.inventory.save(p)
  const pending=m.inventory.pending.get(p.id),stamp=p.carriedAt
  const origin={x:p.x,y:p.y,z:p.z,yaw:p.yaw}
  this.beginTrade(p)
  if(h)delete p.hunt
  else bag.splice(slot,1)
  let token
  const submit=()=>m.publicCoins.credit(p,'store',async receipt=>{
   await pending
   const reward=await this.store.orderTrophy(p.id,token??=receipt,lot,mount,stamp)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   if(!result){
    // Si tampoco se pudo leer el recibo, resolver la misma reserva antes
    // de desbloquear la mochila o de devolver una pieza ya transformada.
    m.notice(p,'Comprobando el encargo con el Cazador…')
    setTimeout(submit,3000).unref()
    return
   }
   if(result.error){
    if(!p.dead&&p.life===life){
     if(h)p.hunt=h
     else bag.splice(slot,0,lot)
    }else if(h)m.hunting.release(lot,origin)
    else m.addLoot(origin,'game',1,0,false,lot)
    this.endTrade(p)
    return m.notice(p,result.error)
   }
   const {trophy,price}=result
   const current=m.players.get(p.id)
   if(current&&!(current.wood?.rev>result.wood.rev))current.wood=woodStock(result.wood)
   this.endTrade(p)
   if(!p.connected||current!==p)return
   if(p.dead||p.life!==life||!atHunter(p)||p.cinematic||m.missionFor(p)){
    return m.notice(p,trophy.name+' · −'+price+' monedas')
   }
   const {species,size,points}=trophy
   const animal={id:lot.id,species,size,points,damage:lot.damage??0,value:{whole:lot.value?.whole??lot.price}}
   this.taxidermyScene(p,'taxidermy',{price,trophy,animal,mount})
  })
  submit()
 }
 finishSale(p,interrupted=false){
  if(!p.hunterSale)return
  const intro=p.hunterSale.phase==='taxidermyIntro'
  p.cinematic=false
  delete p.hunterSale
  if(!intro||interrupted)return
  const m=this.match
  this.beginTrade(p)
  m.publicCoins.credit(p,'store',async()=>{
   const reward=await this.store.learnTaxidermy(p.id)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   this.endTrade(p)
   if(!result||result.error)return m.notice(p,result?.error||'Vuelve a hablar con el Cazador.')
   p.taxidermySeen=true
   const current=m.players.get(p.id)
   if(current?.ambushUnlocked)current.taxidermySeen=true
   m.notice(p,'Taxidermia disponible · Trae una pieza entera al Cazador')
  })
 }
 close(p,notice){
  if(p?.hunterSale)this.finishSale(p,true)
  const desk=Object.values(this.desks).find(d=>d.owner===p)
  if(!p||!desk)return
  desk.owner=null
  if(notice)this.match.tell(p.id,'storeClosed',notice)
 }
 step(){
  for(const [shop,{owner:p,until}] of Object.entries(this.desks)){
   if(!p||p.trading)continue
   if(eligible(p)!==shop)this.close(p,unavailable)
   else if(this.match.now>=until)this.close(p,'El tendero ha quedado libre por inactividad.')
  }
 }
 request(p,command,order,reply){
  if(command==='close'){this.close(p);return}
  if(typeof reply!=='function')return
  const shop=eligible(p),desk=this.desks[shop]
  const reject=error=>reply({error,closed:desk?.owner!==p})
  if(command!=='open'&&command!=='trade'||!desk)return reject(unavailable)
  if(this.match.wine?.run?.phase===shop||desk.owner&&desk.owner!==p)return reject('Tendero ocupado')
  if(p.trading)return reject('Espera a que termine el pedido.')
  if(command==='trade'&&desk.owner!==p)return reject('Vuelve a hablar con el tendero.')
  if(!desk.owner)this.close(p)
  desk.owner=p
  this.beginTrade(p)
  // Serializar respecto al bono diario y a los abonos pendientes de misiones.
  // El comercio no se cuenta como premio de la partida.
  this.match.publicCoins.credit(p,'store',async token=>{
   const reward=command==='open'?await this.store.read(p.id,p):await this.trade(p,order,token,shop)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   this.endTrade(p,result)
   if(!result){
    this.close(p)
    return reject('No se pudo confirmar la operación. Revisa tu saldo.')
   }
   if(desk.owner!==p)return reject('El mostrador se ha cerrado.')
   desk.until=this.match.now+90000
   const game=huntOffers(p,shop),fish=fishOffers(p)
   reply({...result,shop,bag:{...p.bag},weight:load(p),
    ...(p.fishingDone&&{fishingDone:true,fishingRod:!!p.fishingRod,bait:p.bag.bait??0}),
    ...(p.crayfishDone&&{crayfishDone:true,traps:p.traps??0,liver:p.bag.liver??0}),
    ...(p.birdsDone&&{birdsDone:true,birdGear:p.birdGear}),
    ...(p.woodDone&&{woodDone:true}),
    ...(p.hensDone&&{hensDone:true,henStock:p.henStock}),
    ...(p.huntUnlocked&&{huntUnlocked:true}),
    ...(p.ambushUnlocked&&{ambushUnlocked:true}),
    ...(game.length&&{game}),...(fish.length&&{fish})})
  })
 }
}
