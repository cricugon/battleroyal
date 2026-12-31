import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {plots} from '../shared/vega.js'
import {navaPlots} from '../shared/nava.js'
import {advanceFarm,crops,needed} from '../shared/farming.js'
import {cereals,yieldQuote} from '../shared/navaCrops.js'
import {annotate} from './wallet.js'
import {reserveRent,settleRent,payPendingRents} from './rentPayments.js'

const day=86400000
const changed='El rento ha cambiado. Actualiza el tablón antes de continuar.'
const short='No tienes saldo para indemnizar al arrendatario. El rento sigue vigente.'
const entries=new Map()
for(const [zone,parcels,owned,fields] of [['vega',plots,'vegaPlots','farms'],['nava',navaPlots,'navaOwned','navaFields']]){
 for(const parcel of parcels){
  const key=parcel.id
  entries.set(key,{zone,key,parcel,owned,fields,land:fields+'.'+key,offer:'rentOffers.'+key,lease:'leases.'+key,
   leased:zone+'Leased',rented:zone+'Rented',sale:zone+'Sales.'+key})
 }
}

export function compensation(parcel,field,now){
 if(field.cells){
  advanceFarm(parcel,field,now)
  let amount=0
  for(const cell of Object.values(field.cells)){
   if(cell.type!=='crop')continue
   const c=crops[cell.crop]
   amount+=c.price+Math.round(c.sell*c.yield*Math.min(1,cell.growth/needed(cell)))
  }
  return amount
 }
 if(!field.cereal)return 0
 const {seed,gross}=yieldQuote(parcel,field.cereal,field.fertilizer)
 const ms=cereals[field.cereal].minutes*60000
 const progress=field.stage==='harvested'?1:Math.max(0,Math.min(1,1-((field.readyAt??now+ms)-now)/ms))
 return seed+Math.round(gross*progress)
}

export function farmAccess(key){
 const {owned,lease,offer}=entries.get(key)
 return {$or:[{[owned]:key,[offer]:null},{[lease+'.id']:{$exists:true},[lease+'.closing']:null}]}
}
export const rentTerms=r=>r?{rent:{owner:r.ownerName,percent:r.percent,daily:r.daily}}:{}

// El título y el coto nunca se mueven. Solo se traslada el cultivo, para que
// cada labor consuma semillas, agua y maquinaria del agricultor en una escritura.
// La entrega pendiente y la devolución bloqueada son recuperables tras un corte.
export function setupRents(users,match,onCredit,clock=Date.now){
 function membership(id,group,key,add){
  const p=match.players.get(id)
  if(!p)return
  const keys=new Set(p[group])
  if(add)keys.add(key)
  else keys.delete(key)
  p[group]=[...keys]
 }
 function notice(id,message){
  const p=match.players.get(id)
  if(p)match.notice(p,message)
 }
 function publish(t,owner,field,tenant){
  if(t.zone==='nava'&&field)match.navaChanged?.(t.key,owner,{...field,...(tenant&&{tenant})})
  match.emit(t.zone==='nava'?'navaMarket':'plotMarket',{plot:t.key,owner})
 }
 async function catalogue(id,zone,data){
  if(!data.owners)return data
  const rents={},me=new ObjectId(id)
  let mine
  const rows=users.find({[zone+'Leased.0']:{$exists:true}},{projection:{rentOffers:1}})
  for await(const row of rows)for(const [key,ad] of Object.entries(row.rentOffers??{})){
   const t=entries.get(key)
   if(t.zone!==zone)continue
   const view=rents[key]={id:ad.id,percent:ad.percent,daily:ad.daily}
   if(!ad.tenant)continue
   view.tenant=ad.tenantName
   view.mine=ad.tenant===id
   const landlord=me.equals(row._id)
   if(!landlord&&!view.mine)continue
   // Solo consultar los cultivos del propietario (máximo dos). Un vecino
   // con muchos rentos obtiene todos sus vencimientos en una sola lectura.
   if(view.mine)mine??=await users.findOne({_id:me},{projection:{leases:1}})
   const farmer=landlord?await users.findOne({_id:new ObjectId(ad.tenant)},
    {projection:{[t.lease]:1,[t.land]:1}}):mine
   const lease=farmer?.leases?.[key]
   if(lease?.id!==ad.id)continue
   view.nextAt=lease.nextAt
   view.missed=lease.missed
   if(landlord)view.compensation=compensation(t.parcel,farmer[t.fields][key],clock())
  }
  return {...data,rents}
 }

 async function list(id,t,{percent,daily=0}){
  if(!Number.isInteger(percent)||percent<0||percent>100||!Number.isInteger(daily)||daily<0||daily>t.parcel.price||!percent&&!daily){
   return 'Elige una comisión del 0 al 100 % y una cuota de 0 a '+t.parcel.price+' monedas. Al menos una debe ser positiva.'
  }
  const {key,land,offer,fields,leased}=t
  const filter={_id:new ObjectId(id),[t.owned]:key,[offer]:null,[t.sale]:null,'vegaReturn.pending':{$ne:true}}
  const row=await users.findOne(filter,{projection:{[land]:1,name:1}})
  if(!row)return 'Solo puedes anunciar una finca tuya que esté libre y sin anuncio de venta.'
  const field=row[fields]?.[key]
  if(!field)return changed
  if(field.furniture?.length)return 'Recoge los muebles antes de poner la huerta a rento.'
  if(compensation(t.parcel,field,clock()))return 'Recoge la cosecha antes de ofrecer la parcela a rento.'
  if(field.water)return 'Cierra la reguera antes de poner la huerta a rento.'
  filter[land+'.rev']=field.rev
  const result=await users.updateOne(filter,{$set:{[offer]:{id:randomUUID(),percent,daily}},
   $addToSet:{[leased]:key},$inc:{[land+'.rev']:1}})
  if(!result.matchedCount)return changed
  membership(id,leased,key,true)
  publish(t,row.name,{...field,rev:field.rev+1})
 }

 async function withdraw(id,t,listing){
  const {key,offer,leased}=t
  const row=await users.findOneAndUpdate({_id:new ObjectId(id),[offer+'.id']:listing,[offer+'.tenant']:null},
   {$unset:{[offer]:1},$pull:{[leased]:key}},{projection:{name:1}})
  if(!row)return changed
  membership(id,leased,key,false)
  publish(t,row.name)
 }

 async function deliver(row,t){
  const {key,land,offer,lease,rented}=t,ad=row.rentOffers[key],owner=String(row._id)
  const {id,tenant,percent,daily,firstAt,delivery}=ad
  const record={id,owner,ownerName:row.name,percent,daily,nextAt:firstAt,missed:false}
  const _id=new ObjectId(tenant),last='rentEnded.'+key
  const before=await users.findOne({_id},{projection:{[last]:1}})
  if(!before||before.rentEnded?.[key]===id||!await users.findOne({_id:row._id,[offer+'.id']:id,
    [offer+'.delivery']:{$exists:true}},{projection:{_id:1}}))return changed
  const write=await users.updateOne({_id,[lease]:null,[land]:null,[last]:before.rentEnded?.[key]??null},
   {$set:{[lease]:record,[land]:delivery},$addToSet:{[rented]:key},$inc:{farmVersion:1}})
  if(!write.matchedCount&&!await users.findOne({_id,[lease+'.id']:id},{projection:{_id:1}}))return changed
  const ack=await users.updateOne({_id:row._id,[offer+'.id']:id,[offer+'.delivery']:{$exists:true}},
   {$unset:{[offer+'.delivery']:1},$pull:{rentDeliveries:key}})
  if(!ack.matchedCount)return
  membership(tenant,rented,key,true)
  publish(t,row.name,delivery,ad.tenantName)
  notice(owner,ad.tenantName+' ha tomado a rento tu parcela '+key+'.')
 }

 async function take(id,t,listing){
  const {key,offer,land,fields}=t
  const renter=await users.findOne({_id:new ObjectId(id),...(t.zone==='nava'&&{'missions.nava.runs':{$gt:0}})},{projection:{name:1}})
  if(!renter)return changed
  const filter={[t.owned]:key,[offer+'.id']:listing,[offer+'.tenant']:null,_id:{$ne:renter._id},[t.sale]:null}
  const source=await users.findOne(filter,{projection:{[land]:1}})
  if(!source)return changed
  const field=source[fields][key]
  filter[land+'.rev']=field.rev
  if(field.cells)advanceFarm(t.parcel,field,clock())
  field.rev++
  const row=await users.findOneAndUpdate(filter,{$set:{[offer+'.tenant']:id,[offer+'.tenantName']:renter.name,
   [offer+'.firstAt']:clock()+day,[offer+'.delivery']:field},$unset:{[land]:1},$inc:{farmVersion:1},
   $addToSet:{rentDeliveries:key}},{projection:{name:1,[offer]:1},returnDocument:'after'})
  if(!row)return changed
  return deliver(row,t)
 }

 // Primero se inmoviliza la revisión exacta del cultivo del arrendatario.
 // El dueño solo lo recibe junto con el débito. Un rechazo por saldo deja
 // constancia de ese intento para que un reintento tardío no vuelva a cobrar.
 async function finish(row,t){
  const {key,lease,land,fields,offer,rented}=t,tenant=String(row._id)
  const {id,owner,closing}=row.leases[key],{reason,cost,attempt}=closing
  const locked={_id:row._id,[lease+'.id']:id,[lease+'.closing.attempt']:attempt}
  const returned={_id:new ObjectId(owner),[offer+'.id']:id,[offer+'.tenant']:tenant,[offer+'.delivery']:null}
  const pending={...returned,[offer+'.returned']:null,[offer+'.denied']:{$not:{$gte:attempt}}}
  const field={...row[fields][key]}
  if(field.cells){
   advanceFarm(t.parcel,field,clock())
   field.water=null
  }
  field.rev++
  const give={$set:{[land]:field,[offer+'.returned']:attempt,[offer+'.reason']:reason,[offer+'.cost']:cost},
   $inc:{farmVersion:1},$addToSet:{rentReturns:key}}
  if(cost){
   give.$inc.coins=-cost
   annotate(give,'Rento · '+key+' · Indemnización',-cost,clock())
   reserveRent(give,tenant,cost,key,'cancel')
  }
  const ok=await users.updateOne({...pending,...(cost&&{coins:{$gte:cost}})},give)
  if(!ok.matchedCount){
   if(cost)await users.updateOne(pending,{$set:{[offer+'.denied']:attempt}})
   if(!await users.findOne({...returned,[offer+'.returned']:attempt},{projection:{_id:1}})){
    await users.updateOne(locked,{$unset:{[lease+'.closing']:1}})
    return cost?short:changed
   }
  }
  if(cost){
   onCredit?.(owner)
   await settleRent(users,owner,onCredit)
  }
  await users.updateOne(locked,[{$set:{
   [land]:'$$REMOVE',[lease]:'$$REMOVE',['rentEnded.'+key]:id,
   [rented]:{$filter:{input:'$'+rented,cond:{$ne:['$$this',key]}}},
   farmVersion:{$add:[{$ifNull:['$farmVersion',0]},1]},
   irrigation:{$cond:[{$eq:['$irrigation.plot',key]},'$$REMOVE','$irrigation']}
  }}])
  await acknowledge(t,owner,{id,tenant,returned:attempt,reason,cost})
 }
 async function acknowledge(t,owner,{id,tenant,returned,reason,cost}){
  const {key,lease,offer,leased,rented}=t
  if(await users.findOne({_id:new ObjectId(tenant),[lease+'.id']:id},{projection:{_id:1}}))return
  const ack=await users.findOneAndUpdate({_id:new ObjectId(owner),[offer+'.id']:id,[offer+'.returned']:returned},
   {$unset:{[offer]:1},$pull:{[leased]:key,rentReturns:key}},{projection:{[t.land]:1,name:1}})
  if(!ack)return
  membership(owner,leased,key,false)
  membership(tenant,rented,key,false)
  publish(t,ack.name,ack[t.fields][key])
  const why=reason==='default'?'segundo descubierto consecutivo':reason==='leave'?'renuncia del arrendatario':'cancelación del propietario'
  const msg='Fin del rento de '+key+' por '+why+'.'
  notice(owner,msg+' Recuperas la parcela con sus cultivos.')
  notice(tenant,msg+(cost?' Recibes '+cost+' monedas de indemnización.':' Los cultivos quedan para el dueño.'))
 }

 async function end(t,row,reason,limit=0){
  const {key,lease,land,fields}=t,record=row.leases[key],field=row[fields][key]
  const cost=reason==='cancel'?compensation(t.parcel,field,clock()):0
  if(cost>limit)return 'La indemnización ha cambiado a '+cost+' monedas. Revisa el importe y confirma de nuevo.'
  const attempt=(record.attempt??0)+1
  const filter={_id:row._id,[lease+'.id']:record.id,[lease+'.closing']:null,[lease+'.attempt']:record.attempt??null,
   [lease+'.nextAt']:record.nextAt,[land+'.rev']:field.rev}
  if(reason==='default')filter.coins=row.coins??null
  const locked=await users.findOneAndUpdate(filter,{$set:{[lease+'.closing']:{reason,cost,attempt},[lease+'.attempt']:attempt}},
   {projection:{[lease]:1,[land]:1,irrigation:1},returnDocument:'after'})
  if(!locked)return changed
  return finish(locked,t)
 }

 async function close(id,t,q){
  const {offer,lease,land}=t,cancel=q.action==='cancel'
  if(cancel&&(!Number.isSafeInteger(q.compensation)||q.compensation<0))return 'Confirma la indemnización actual.'
  const owner=await users.findOne({[t.owned]:t.key,[offer+'.id']:q.listing,[offer+'.delivery']:null,[offer+'.returned']:null},
   {projection:{[offer]:1}})
  const tenant=owner?.rentOffers[t.key].tenant
  if(!tenant||id!==(cancel?String(owner._id):tenant))return changed
  const _id=new ObjectId(tenant)
  // Si acaba de vencer la cuota, resolverla antes de admitir una renuncia.
  await due(_id)
  const row=await users.findOne({_id,[lease+'.id']:q.listing},{projection:{[lease]:1,[land]:1}})
  if(!row||row.leases[t.key].daily&&row.leases[t.key].nextAt<=clock())return changed
  return end(t,row,q.action,q.compensation)
 }

 async function charge(row,t){
  const {lease,key}=t,{daily,id,owner,nextAt,missed}=row.leases[key],tenant=String(row._id)
  const low=(row.coins??0)<daily
  if(low&&missed)return end(t,row,'default')
  const update={$set:{[lease+'.nextAt']:nextAt+day,[lease+'.missed']:low},$inc:{coins:-daily}}
  annotate(update,'Rento · '+key+' · Cuota diaria'+(low?' en descubierto':''),-daily,nextAt)
  reserveRent(update,owner,daily,key,'daily')
  const paid=await users.updateOne({_id:row._id,coins:row.coins??null,[lease+'.id']:id,[lease+'.nextAt']:nextAt,
   [lease+'.closing']:null},update)
  if(!paid.matchedCount)return changed
  onCredit?.(tenant)
  await settleRent(users,tenant,onCredit)
  if(low)notice(tenant,'Rento de '+key+' en descubierto. Si vuelve a faltar saldo mañana, perderás el rento y los cultivos.')
 }

 // Resolver los vencimientos de cada cuenta por orden, incluso sin sesión.
 // No hay temporizadores por parcela ni consultas en el bucle de movimiento.
 async function due(_id){
  for(;;){
   const row=await users.findOne({_id},{projection:{leases:1,coins:1}})
   const next=Object.entries(row?.leases??{}).filter(([,r])=>r.closing||r.daily&&r.nextAt<=clock())
    .sort((a,b)=>a[1].nextAt-b[1].nextAt)[0]
   if(!next)return
   const [key,r]=next,t=entries.get(key)
   if(r.closing||r.missed&&(row.coins??0)<r.daily){
    const full=await users.findOne({_id,[t.lease+'.id']:r.id,[t.lease+'.nextAt']:r.nextAt},
     {projection:{[t.lease]:1,[t.land]:1,irrigation:1,coins:1}})
    if(!full)continue
    if(full.leases[key].closing){
     if(await finish(full,t))return
    }else if(await charge(full,t))return
   }else if(await charge(row,t))return
  }
 }

 async function sweep(){
  await payPendingRents(users,onCredit)
  const pending={$or:[{'rentDeliveries.0':{$exists:true}},{'rentReturns.0':{$exists:true}}]}
  for await(const row of users.find(pending,{projection:{name:1,rentDeliveries:1,rentReturns:1,rentOffers:1}})){
   for(const key of row.rentDeliveries??[])await deliver(row,entries.get(key))
   for(const key of row.rentReturns??[])await acknowledge(entries.get(key),String(row._id),row.rentOffers[key])
  }
  for await(const row of users.find({$or:[{'vegaRented.0':{$exists:true}},{'navaRented.0':{$exists:true}}]},
   {projection:{leases:1}})){
   if(Object.values(row.leases??{}).some(r=>r.closing||r.daily&&r.nextAt<=clock()))await due(row._id)
  }
 }

 async function request(id,q){
  const t=entries.get(q.plot)
  if(!t)return changed
  if(q.action==='list')return list(id,t,q)
  if(typeof q.listing!=='string'||q.listing.length!==36)return changed
  if(q.action==='withdraw')return withdraw(id,t,q.listing)
  if(q.action==='take')return take(id,t,q.listing)
  if(q.action==='leave'||q.action==='cancel')return close(id,t,q)
  return changed
 }
 return {request,catalogue,sweep}
}
