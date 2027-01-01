import {ObjectId} from 'mongodb'
import {canRepeatMission,MISSION_XP} from '../shared/missionRules.js'
import {levelForXp,MAX_XP,unlockedRewards} from '../shared/levels.js'
import {workUnits,XP_UNIT} from '../shared/workXp.js'
import {addSkin} from './rewards.js'
import {FLATS,PRICE} from '../shared/housing.js'
import {PRICE as sphinxPrice,available as sphinxAvailable} from '../shared/sphinx.js'
import {PRICE as finePrice,REWARD as fiestaReward} from '../shared/fiesta.js'
import {REWARD as wineReward} from '../shared/wineInfo.js'
import {REWARD as flourReward} from '../shared/harinaStory.js'
import {birdGear} from '../shared/tackle.js'
import {PEN_PRICE,newPigFarm} from '../shared/pigCare.js'
import {pigPens} from '../shared/pigBarn.js'
import {boleaPlots} from '../shared/boleaPlots.js'
import {setupBirdBank} from './birdBank.js'
import {annotate,ledger,missionLabel,walletText} from './wallet.js'
import {progressFields,knowsVega,wineProgress,wineRequirements,corderoEligible,huntEligible,huntRequirements,poachingDone} from './wineProgress.js'

const dailyCoins=[1,1,2,1,1,1,4]
const madrid=new Intl.DateTimeFormat('es-ES',{
 timeZone:'Europe/Madrid',year:'numeric',month:'numeric',day:'numeric'
})

// Compare local calendar dates even on days with 23 or 25 hours.
export function madridDay(now){
 const parts=Object.fromEntries(madrid.formatToParts(now).map(p=>[p.type,p.value]))
 return Date.UTC(parts.year,parts.month-1,parts.day)/86400000
}

// Las cuentas anteriores solo guardaban el tiempo del récord y los últimos
// 32 recibos. Un empate posterior no debe cambiar la fecha del récord.
export function missionBestAt(mission){
 if(mission?.best==null)return null
 if(mission.bestAt!==undefined)return mission.bestAt
 return mission.receipts?.find(r=>r.reward.elapsed===mission.best)?.at??null
}
export {missionBestAt as mowingBestAt}

export function setupPublicRewards(db){
 const users=db.collection('users')
 const projection={coins:1,'publicDaily.day':1}
 const missionFields={...projection,...progressFields}

 // The eligibility check, receipt and balance change share one atomic write
 // with the same account used for purchases and duel rewards.
 async function grant(id,filter,update,isDaily=false){
  const _id=ObjectId.createFromHexString(id)
  const fields=isDaily?{...projection,cotoIncome:1,cotoSeen:1}:projection
  const updated=filter&&await users.findOneAndUpdate({_id,...filter},update,
   {projection:fields,returnDocument:'after'})
  const user=updated??await users.findOne({_id},{projection:fields})
  if(!user)throw new Error('Cuenta de jugador no disponible.')
  const day=user.publicDaily?.day??0
  const amount=isDaily?dailyCoins[day-1]:1
  const income=isDaily?(user.cotoIncome??0)-(user.cotoSeen??0):0
  return {coins:user.coins??0,day,amount:updated?amount:0,
   ...(income>0&&{coto:{total:user.cotoIncome,amount:income}})}
 }

 async function daily(id,now){
  const date=madridDay(now)
  const filter={$or:[{'publicDaily.date':{$exists:false}},{'publicDaily.date':{$lt:date}}]}
  const next={$add:[{$mod:['$publicDaily.day',dailyCoins.length]},1]}
  const day={$cond:[{$eq:['$publicDaily.date',date-1]},next,1]}
  const amount={$arrayElemAt:[dailyCoins,{$subtract:['$publicDaily.day',1]}]}
  return grant(id,filter,[
   {$set:{publicDaily:{date,day}}},
   {$set:{coins:{$add:[{$ifNull:['$coins',0]},amount]},...ledger(walletText.daily,amount,now)}}
  ],true)
 }

 async function kill(id,victimId,now){
  const victim=ObjectId.createFromHexString(victimId)
  if(victim.equals(id))return grant(id,null)
  const cutoff=now-3600000
  const filter={publicKills:{$not:{$elemMatch:{victim,at:{$gt:cutoff}}}}}
  const recent={$filter:{input:{$ifNull:['$publicKills',[]]},cond:{$gt:['$$this.at',cutoff]}}}
  return grant(id,filter,[{$set:{
   publicKills:{$concatArrays:[recent,[{victim,at:now}]]},
   coins:{$add:[{$ifNull:['$coins',0]},1]},...ledger(walletText.kill,1,now)
  }}])
 }

 // Los recibos de Echato y de los escondites son independientes de la
 // ventana de una hora entre dos cuentas. Cada recibo solo suma una vez.
 async function singleCoin(field,id,now,token){
  if(typeof token!=='string'||!token)throw new TypeError('Recibo de moneda inválido.')
  return grant(id,{[field+'.token']:{$ne:token}},annotate({
   $inc:{coins:1},
   $push:{[field]:{$each:[{token,at:now}],$slice:-32}}
  },field==='publicSecrets'?walletText.secret:walletText.echato,1,now))
 }

 // Comparar también la fracción evita que dos labores simultáneas se
 // pisen aun cuando ninguna de las dos llegue a sumar un punto entero.
 async function work(id,token,kind,count){
  const units=workUnits(kind,count)
  if(!units||typeof token!=='string'||!token)throw new TypeError('Recibo de trabajo inválido.')
  const _id=ObjectId.createFromHexString(id)
  const projection={xp:1,workFraction:1,workReceipts:{$elemMatch:{token}}}
  for(let n=0;n<6;n++){
   const current=await users.findOne({_id},{projection})
   if(!current)break
   const saved=current.workReceipts?.[0]
   if(saved)return {reward:saved.reward}
   const before=current.xp??0,part=current.workFraction??0
   const earned=Math.min(units,(MAX_XP-before)*XP_UNIT-part)
   if(earned<=0)return {reward:null}
   const total=before+Math.floor((part+earned)/XP_UNIT)
   const reward={kind,units:earned,from:levelForXp(before),level:levelForXp(total)}
   const update=unlockedRewards(reward).filter(r=>r.field==='skin').map(r=>addSkin(r.id))
   update.push({$set:{
    xp:total,workFraction:(part+earned)%XP_UNIT,
    workReceipts:{$slice:[{$concatArrays:[{$ifNull:['$workReceipts',[]]},{$literal:[{token,reward}]}]},-16]}
   }})
   const result=await users.updateOne({_id,xp:current.xp??null,workFraction:current.workFraction??null,
    'workReceipts.token':{$ne:token}},update)
   if(result.matchedCount)return {reward}
  }
  throw new Error('No se pudo confirmar la experiencia de trabajo.')
 }

 // El servidor decide el premio. Monedas, experiencia, desbloqueos y recibo
 // se escriben juntos para que una respuesta perdida no duplique la misión.
 async function missionReward(kind,coins,id,now,token,elapsed,decision,plot){
  if(typeof token!=='string'||!token)throw new TypeError('Recibo de misión inválido.')
  const _id=ObjectId.createFromHexString(id)
  const path='missions.'+kind
  const fields={...missionFields,xp:1,[path]:1,...(decision&&{'housingReservation.flat':1}),
   ...(kind==='pigs'&&{navaOwned:1,'pigFarm.id':1}),
   ...(kind==='hens'&&{vegaPlots:1}),
   ...(kind==='builder'&&{'boleaLots.plot':1}),
   ...(kind==='nava'&&{vegaVisited:1,vegaPlots:1}),
   ...(kind==='sphinx'&&{'housingReservation.at':1,'housingReservation.mode':1,sphinxPaid:1})}
  delete fields[path+'.runs'] // Esta misión se lee entera, incluidas las repeticiones.
  const result=(user,reward,amount)=>{
   const eligible={
    ...(wineProgress(user).wineEligible&&{wineEligible:true}),
    ...(huntEligible(user)&&{huntEligible:true})
   }
   return decision?{...reward,wallet:user.coins??0,...eligible}:
    {coins:user.coins??0,day:user.publicDaily?.day??0,amount,reward,...eligible}
  }
  for(let n=0;n<5;n++){
   const current=await users.findOne({_id},{projection:fields})
   if(!current)break
   const mission=current.missions?.[kind],receipts=mission?.receipts??[]
   const saved=receipts.find(r=>r.token===token)
   if(saved)return result(current,saved.reward,0)
   const filter={_id,xp:current.xp??null,[path+'.runs']:mission?.runs??null}
   if(kind==='crayfish'){
    if(!current.missions?.fishing?.runs)return result(current,{error:'locked'},0)
    filter['missions.fishing.runs']={$gt:0}
   }
   if(kind==='birds'){
    if(!(current.missions?.crayfish?.runs>0))return result(current,{error:'locked'},0)
    filter['missions.crayfish.runs']={$gt:0}
   }
   if(kind==='nava'&&!knowsVega(current))return result(current,{error:'locked'},0)
   if(kind==='pigs'){
    if(current.pigFarm||mission?.runs)return result(current,{error:'completed'},0)
    if(!current.navaOwned?.length)return result(current,{error:'locked'},0)
    filter['navaOwned.0']={$exists:true}
    filter['pigFarm.id']={$exists:false}
   }
   if(kind==='wood'){
    if(!(current.missions?.birds?.runs>0))return result(current,{error:'locked'},0)
    filter['missions.birds.runs']={$gt:0}
   }
   if(kind==='hens'){
    if(!current.missions?.wood?.runs||!current.vegaPlots?.length)return result(current,{error:'locked'},0)
    filter['missions.wood.runs']={$gt:0}
    filter['vegaPlots.0']={$exists:true}
   }
   if(mission?.runs&&!canRepeatMission(kind))return result(current,{error:'completed'},0)
   if(kind==='builder'){
    // El anuncio puede venderse mientras se muestra la cantera. Exigir
    // la misma escritura en la operación que concede experiencia.
    if(!boleaPlots.some(p=>p.id===plot)||!current.boleaLots?.some(lot=>lot.plot===plot))return result(current,{error:'locked'},0)
    filter['boleaLots.plot']=plot
   }
   if(kind==='hunt'){
    if(!huntEligible(current))return result(current,{error:'locked'},0)
    Object.assign(filter,huntRequirements)
   }
   if(kind==='poaching'){
    // Las cuentas con «Doce puntas» ya registrado conservan el acceso.
    if(!(current.missions?.hunt?.runs>0))return result(current,{error:'locked'},0)
    filter['missions.hunt.runs']={$gt:0}
   }
   if(kind==='ambush'){
    if(!poachingDone(current))return result(current,{error:'locked'},0)
    filter['missions.hunt.runs']={$gt:0}
    filter['missions.poaching.runs']={$gt:0}
   }
   if(kind==='cordero'){
    if(!corderoEligible(current))return result(current,{error:'locked'},0)
    filter['missions.fiesta.runs']={$gt:0}
    filter['missions.wine.runs']={$gt:0}
   }
   if(kind==='wine'){
    const {wineDone,wineEligible}=wineProgress(current)
    if(wineDone)return result(current,{error:'completed'},0)
    if(!wineEligible)return result(current,{error:'locked'},0)
    Object.assign(filter,wineRequirements)
   }
   if(kind==='housing'){
    if(current.housingReservation)return result(current,{error:'reserved',flat:current.housingReservation.flat})
    filter.housingReservation=null
   }
   if(kind==='sphinx'){
    const {at,flat,mode}=current.housingReservation??{}
    if(current.sphinxPaid)return result(current,{error:'completed',flat})
    if(!sphinxAvailable(current.housingReservation,current.sphinxPaid,now))return result(current,{error:'locked'})
    // El piso y la fecha proceden de la reserva de esta cuenta. La segunda
    // operación nunca la sustituye ni reabre la primera misión.
    filter['housingReservation.flat']=flat
    filter['housingReservation.at']=at
    filter['housingReservation.mode']=mode??null
    filter.sphinxPaid={$ne:true}
    decision={...decision,flat}
   }
   // Rechazar también completa la misión. Verificar el saldo en la misma
   // escritura que registra el pago por si se ha usado la tienda.
   if(decision?.paid){
    const cost=-coins
    if((current.coins??0)<cost)return result(current,{error:'funds'})
    filter.coins={$gte:cost}
   }
   const first=!mission,before=current.xp??0
   const total=Math.min(MAX_XP,before+(first?MISSION_XP:0))
   const level=levelForXp(total),runs=(mission?.runs??0)+1,best=Math.min(mission?.best??elapsed,elapsed)
   const bestAt=mission?.best==null||elapsed<mission.best?now:missionBestAt(mission)
   const reward={coins,xp:total-before,first,level,runs,best,elapsed,...decision,
    ...(kind==='cordero'&&{fined:coins===10})}
   const update=unlockedRewards({from:levelForXp(before),level}).filter(r=>r.field==='skin').map(r=>addSkin(r.id))
   // Conservar un historial acotado y repetir el cálculo si se ha abonado
   // otra misión o un duelo mientras se consultaba el nivel.
   update.push({$set:{
    coins:{$add:[{$ifNull:['$coins',0]},coins]},xp:total,...ledger(missionLabel(kind),coins,now),
    ...(kind==='wine'&&{barUnlockedAt:now}),
    ...(kind==='housing'&&decision.paid&&{housingReservation:{$literal:{flat:decision.flat,at:now,mode:'public',token}}}),
    ...(kind==='sphinx'&&decision.paid&&{sphinxPaid:true}),
    ...(kind==='birds'&&{birdGear:{$ifNull:['$birdGear',birdGear()]}}),
    ...(kind==='pigs'&&{pigFarm:{$literal:newPigFarm(decision.pen,madridDay(now))}}),
    [path]:{$literal:{runs,best,bestAt,receipts:[...receipts.slice(-31),{token,at:now,reward}]}}
   }})
   const user=await users.findOneAndUpdate(filter,update,{projection:missionFields,returnDocument:'after'})
   if(user)return result(user,reward,coins)
  }
  throw new Error('No se pudo confirmar la misión')
 }

 async function housing(id,now,token,elapsed,flat,pay){
  if(!FLATS.includes(flat)||typeof pay!=='boolean')throw new TypeError('Recibo de vivienda inválido.')
  return missionReward('housing',pay?-PRICE:0,id,now,token,elapsed,{kind:'housing',paid:pay,flat})
 }

 async function sphinx(id,now,token,elapsed,pay){
  if(typeof pay!=='boolean'||!Number.isFinite(now))throw new TypeError('Recibo de la esfinge inválido.')
  return missionReward('sphinx',pay?-sphinxPrice:0,id,now,token,elapsed,{kind:'sphinx',paid:pay})
 }

 // El índice exclusivo del corral se valida en la misma escritura que
 // la misión, el cargo y la experiencia. Un rechazo no completa la visita.
 function pigs(id,now,token,elapsed,pen){
  if(!pigPens.some(t=>t.id===pen))throw new TypeError('Corral no disponible.')
  return missionReward('pigs',-PEN_PRICE,id,now,token,elapsed,{kind:'pigs',paid:true,pen})
 }

 // Gasto independiente del premio. Un mismo recibo confirma el pago
 // incluso si se corta la conexión después de actualizar el saldo.
 async function fine(id,now,token){
  if(typeof token!=='string'||!token)throw new TypeError('Recibo de multa inválido.')
  const _id=ObjectId.createFromHexString(id)
  const updated=await users.findOneAndUpdate({_id,coins:{$gte:finePrice},'fiestaFines.token':{$ne:token}},
   annotate({$inc:{coins:-finePrice},$push:{fiestaFines:{$each:[{token,at:now}],$slice:-32}}},
    walletText.fine,-finePrice,now),
   {projection,returnDocument:'after'})
  const user=updated??await users.findOne({_id},{projection:{...projection,fiestaFines:1}})
  if(!user)throw new Error('Cuenta de jugador no disponible.')
  const paid=!!updated||!!user.fiestaFines?.some(r=>r.token===token)
  return {coins:user.coins??0,day:user.publicDaily?.day??0,reward:paid?{paid:true}:{error:'funds'}}
 }
 return {daily,kill,housing,sphinx,pigs,fine,work,
  birdAction:setupBirdBank(users),
  seenCoto:(id,total)=>users.updateOne({_id:new ObjectId(id),cotoIncome:{$gte:total}},{$max:{cotoSeen:total}}),
  wine:(id,now,token,elapsed)=>missionReward('wine',wineReward,id,now,token,elapsed),
  fiesta:(id,now,token,elapsed)=>missionReward('fiesta',fiestaReward,id,now,token,elapsed),
  harina:(id,now,token,elapsed)=>missionReward('harina',flourReward,id,now,token,elapsed),
  kart:(id,now,token,elapsed)=>missionReward('kart',0,id,now,token,elapsed),
  crayfish:(id,now,token,elapsed)=>missionReward('crayfish',0,id,now,token,elapsed),
  birds:(id,now,token,elapsed)=>missionReward('birds',0,id,now,token,elapsed),
  wood:(id,now,token,elapsed)=>missionReward('wood',0,id,now,token,elapsed),
  hens:(id,now,token,elapsed)=>missionReward('hens',0,id,now,token,elapsed),
  builder:(id,now,token,elapsed,plot)=>missionReward('builder',0,id,now,token,elapsed,null,plot),
  navaCompleted:async id=>{
   const user=await users.findOne({_id:ObjectId.createFromHexString(id)},{projection:{'missions.nava.runs':1}})
   if(!user)throw new Error('Cuenta de jugador no disponible.')
   return user.missions?.nava?.runs>0
  },
  nava:(id,now,token,elapsed)=>missionReward('nava',20,id,now,token,elapsed),
  fishing:(id,now,token,elapsed)=>missionReward('fishing',0,id,now,token,elapsed),
  hunt:(id,now,token,elapsed)=>missionReward('hunt',0,id,now,token,elapsed),
  poaching:(id,now,token,elapsed)=>missionReward('poaching',0,id,now,token,elapsed),
  ambush:(id,now,token,elapsed)=>missionReward('ambush',0,id,now,token,elapsed),
  cordero:(id,now,token,elapsed,fined)=>missionReward('cordero',fined?10:20,id,now,token,elapsed),
  mowing:(id,now,token,elapsed)=>missionReward('mowing',6,id,now,token,elapsed),
  forage:(id,now,token,elapsed)=>missionReward('forage',10,id,now,token,elapsed),
  secret:(id,now,token)=>singleCoin('publicSecrets',id,now,token),
  echato:(id,now,token)=>singleCoin('publicEchato',id,now,token)
 }
}
