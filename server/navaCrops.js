import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {workPlotAt,canFarmNava} from '../shared/nava.js'
import {furrows} from '../shared/navaRows.js'
import {cropChoices,PASS_MS} from '../shared/navaCrops.js'
import {atJulesShop,normalizeGear,shopOrder} from '../shared/navaShop.js'
import {annotate} from './wallet.js'
import {setupTractorMarket} from './tractorMarket.js'
import {farmAccess,rentTerms} from './rents.js'
import {reserveRent,settleRent} from './rentPayments.js'

const locked='Completa «Por el surco» con Jules en Todos contra todos.'
const stale='La parcela o el equipo han cambiado. Vuelve a abrir la ficha.'
const busy='El tractor aún está trabajando. Espera a que termine la pasada.'
const outside='Acércate a pie a tu parcela o a su acceso junto al camino.'
const reject=error=>({receipt:{error}})

// La parcela y su cosecha cambian de manos juntas. La maquinaria, las
// existencias y el saldo pertenecen siempre a la cuenta del agricultor.
export async function setupSecano(users,match,clock=Date.now,onCredit){
 const state={},market=await setupTractorMarket(users,match,clock)
 const projection={name:1,navaFields:1,leases:1}
 const rows=users.find({$or:[{'navaOwned.0':{$exists:true}},{'navaRented.0':{$exists:true}}]},{projection})
 function publicField(account,plot){
  const lease=account.leases?.[plot]
  return {...account.navaFields[plot],owner:lease?.ownerName??account.name,...(lease&&{tenant:account.name})}
 }
 for await(const row of rows)for(const key of Object.keys(row.navaFields??{}))state[key]=publicField(row,key)
 function publish(plot,field){
  state[plot]=field
  match.emit('navaField',{plot,field})
 }
 match.navaChanged=(plot,owner,field)=>publish(plot,{...field,owner})

 async function request(p,q,plot,run){
  if(!p.navaUnlocked)return {error:locked}
  const key=plot?.id,id=p.id
  const valid=()=>p.connected&&!match.duel&&!p.bot&&!p.team&&!p.dead&&!p.copilot&&
   (run?p.farmWork===run&&p.vehicle===run.car&&run.saving:!p.vehicle)&&
   !p.cinematic&&!p.trading&&!p.jump&&!p.vy&&!p.vault&&!p.crossing&&!p.hunt&&!p.swing&&!p.kartTrial&&
   !match.missionFor(p)&&(!match.players||match.players.get(id)===p)&&p.navaUnlocked&&
   (plot?canFarmNava(p,key)&&workPlotAt(p.x,p.z)===plot:atJulesShop(p))
  const denied=plot?outside:'Acércate a Jules a pie y sin encargos activos.'
  if(!valid())return {error:denied}
  const identity={_id:new ObjectId(id),'missions.nava.runs':{$gt:0}}
  if(!plot&&q.action==='buyUsed')return market.buy(identity,q,valid)
  const fields={name:1,navaGear:1,coins:1,navaWorkUntil:1,navaOp:1}
  if(!plot)Object.assign(fields,{tractorListings:1,tractorOrder:1})
  const path='navaFields.'+key
  if(plot){
   Object.assign(identity,farmAccess(key))
   fields['leases.'+key]=1
   fields[path]=1
  }
  const token=randomUUID()
  let operation
  const result=await match.publicCoins.board([id],async()=>{
   if(!operation&&!valid())return reject(denied)
   const row=await users.findOne(identity,{projection:fields})
   if(!row)return reject(plot?stale:locked)
   const now=clock()
   function reply(account,detail={}){
    const gear=normalizeGear(account.navaGear),coins=account.coins??0
    const receipt={gear,coins,now,...detail}
    if(plot){
     receipt.field=publicField(account,key)
     Object.assign(receipt,rentTerms(account.leases?.[key]))
     const pause=p.farmPaused?.[key]
     if(pause&&pause.rev===receipt.field.rev){
      receipt.paused={action:pause.action,choice:pause.choice,percent:Math.floor(100*pause.done/furrows(plot).total)}
     }
    }
    return {coins:{[id]:coins},receipt}
   }
   function done(account){
    const snapshot=reply(account,operation)
    if(plot)publish(key,snapshot.receipt.field)
    return snapshot
   }
   // Una respuesta perdida tras escribir no debe volver a cobrar, gastar
   // semillas ni dejar al resto de jugadores con una parcela desactualizada.
   if(row.navaOp===token)return done(row)
   if(!valid())return reject(denied)
   if(q.action===undefined)return reply(row)
   const gear=normalizeGear(row.navaGear)
   const filter={...identity,'navaGear.rev':row.navaGear?.rev??null}
   const update={$set:{navaOp:token}}
   let plan
   if(plot){
    const field=row.navaFields[key]
    if(!Number.isSafeInteger(q.rev)||field.rev!==q.rev||gear.rev!==q.gearRev)return reply(row,{error:stale})
    filter[path+'.rev']=field.rev
    // Una parcela que madura mientras se reparte el abono aún admite esa labor.
    plan=cropChoices(plot,field,run?.action==='feed'?run.began:now,gear).find(c=>c.action===q.action&&c.choice===q.choice)
    if(!plan)return reply(row,{error:'Esa labor no está disponible todavía.'})
    if(plan.error)return reply(row,{error:plan.error})
    if((run||q.hire===true)&&!plan.manual)return reply(row,{error:stale})
    const next={...plan.field,rev:field.rev+1,since:now,tool:plan.action}
    if(field.fees&&!['plow','sell'].includes(plan.action))next.fees=field.fees
    if(plan.action==='sell'){
     next.buyerAt={x:p.x,z:p.z,yaw:Number.isFinite(p.yaw)?p.yaw:0}
    }else if(plan.action!=='feed'||plan.choice!=='none'){
     // La misma máquina no puede estar en dos parcelas durante una pasada,
     // aunque el dueño cambie de parcela, venda la finca o se reconecte.
     if(row.navaWorkUntil>now)return reply(row,{error:busy})
     if(plan.manual&&q.hire===true){
      plan.amount=-plan.hireCost
      plan.label='Jules · '+plan.label
      next.fees=(next.fees??0)+plan.hireCost
      next.passMs=PASS_MS
      next.hired=true
     }else if(plan.manual&&!run){
      // Montarse no gasta existencias. La última franja vuelve a validar
      // la misma revisión de la parcela, maquinaria y reservas al guardar.
      const error=match.fieldWork.start(p,plot,plan,field.rev,now,active=>request(p,q,plot,active))
      return reply(row,error?{error}:{manual:true})
     }
     filter.navaWorkUntil=row.navaWorkUntil??null
     update.$set.navaWorkUntil=now+next.passMs
     if(next.passMs&&p.z>=plot.z+plot.depth)next.rowZ=plot.z+plot.depth-7
     else if(next.hired){
      // Que Jules cruce por delante, con sitio para ver el apero completo.
      const north=p.z-plot.z,south=plot.depth-north
      const forward=north<10||south>=10&&Math.cos(p.yaw)<0
      next.rowZ=p.z+(forward?1:-1)*Math.min(21,(forward?south:north)-3)
     }else if(next.passMs)next.rowZ=p.z<plot.z+10?p.z+7:p.z-7
    }
    update.$set[path]=next
   }else{
    if(q.rev!==gear.rev)return reply(row,{error:stale})
    if(row.tractorOrder)return reply(row,{error:'Hay una compra de tractor en curso.'})
    filter.tractorOrder={$exists:false}
    plan=['sell','list','unlist'].includes(q.action)?market.order(row,gear,q,filter,update):shopOrder(gear,q)
    if(plan.error)return reply(row,{error:plan.error})
   }
   if(plan.gear)update.$set.navaGear=plan.gear
   const {amount,label}=plan
   if(amount){
    if(amount<0&&(row.coins??0)<-amount)return reply(row,{error:'No tienes monedas suficientes para esta compra.'})
    if(!Number.isSafeInteger((row.coins??0)+amount))return reply(row,{error:'Revisa tu saldo antes de continuar.'})
    filter.coins=amount<0?{$gte:-amount}:{$lte:Number.MAX_SAFE_INTEGER-amount}
    update.$inc={coins:amount}
    annotate(update,(plot?'La Nava · '+key:'Jules')+' · '+label,amount,now)
   }
   const lease=plot&&row.leases?.[key]
   const commission=lease?.percent&&plan.action==='sell'?Math.round(amount*lease.percent/100):0
   if(commission){
    update.$inc.coins-=commission
    reserveRent(update,lease.owner,commission,key)
    update.$push.walletPending={$each:[update.$push.walletPending,
     {label:'Rento · '+key+' · Comisión de cosecha',amount:-commission,at:now}]}
   }
   operation={amount,label,...(commission&&{amount:amount-commission,commission})}
   const updated=await users.findOneAndUpdate(filter,update,{projection:fields,returnDocument:'after'})
   if(!updated)return reject(stale)
   return done(updated)
  })
  // La venta ya está confirmada. Si el abono se interrumpe, el siguiente
  // ciclo de liquidación lo recupera desde el acumulado del agricultor.
  if(result.receipt.commission)await settleRent(users,id,onCredit)
   .catch(error=>console.error('Comisión de secano pendiente',error.name))
  if(plot&&q.action&&!result.receipt.error&&!result.receipt.manual){
   const {field}=result.receipt
   if(!run&&field.passMs&&valid())p.farmPass={plot:key,until:field.since+field.passMs}
   if(['sow','harvest'].includes(q.action))match.publicCoins.work?.(p,q.action,20)
  }
  return result.receipt
 }
 function work(p,q){
  const plot=workPlotAt(p.x,p.z)
  if(!plot||plot.id!==q.plot)return {error:outside}
  return request(p,q,plot)
 }
 async function shop(p,q){
  const result=await request(p,q)
  if(result.gear)result.listings=await market.listings(p.id)
  return result
 }
 return {work,shop,state,retrySales:market.retrySales}
}
