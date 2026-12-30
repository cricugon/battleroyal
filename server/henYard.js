import {isDeepStrictEqual} from 'node:util'
import {setupHenFarm,henSnapshot} from './henFarm.js'
import {madridDay} from './publicRewards.js'
import {plots,plotAt,cellSize} from '../shared/vega.js'
import {cabinLocations} from '../shared/cabin.js'
import {publicBirds} from '../shared/aviary.js'
import {coopAt,stationAt} from '../shared/henVisit.js'
import {atAxel,onFoot} from '../shared/birds.js'
import {HEN_AREA} from '../shared/henCare.js'
import {freeze} from './missions.js'

// Una sola lista pública para las colisiones, la lluvia y los modelos de cada
// huerta. Ni el valor de los huevos ni las reservas del dueño salen al plano.
export async function setupHenYard(db,match){
 const users=db.collection('users'),farm=setupHenFarm(db,match)
 const cabins=match.wood?.cabins??{}
 function publish(id,buildings,notify=true){
  const prev=cabins[id]??[]
  if(isDeepStrictEqual(prev,buildings))return
  if(buildings.length)cabins[id]=buildings
  else delete cabins[id]
  if(notify)match.emit('cabins',{plot:id,buildings})
 }
 function arrange(id,field,notify=true){
  const plot=plots.find(t=>t.id===id)
  if(plot)publish(id,cabinLocations(plot,field,cellSize),notify)
 }
 // Solo cambia el expositor abierto. Los gallineros conservan su estado
 // diario y la ficha privada del ave nunca se difunde a la sala.
 function display({plot,cell,inside}){
  if(!cabins[plot])return
  publish(plot,cabins[plot].map(b=>b.kind==='aviary'&&b.cell===cell?{...b,birds:publicBirds(inside)}:b))
 }
 function update(coops){
  for(const id of new Set(coops.map(c=>c.plot))){
   if(!cabins[id])continue
   const byCell=new Map(coops.filter(c=>c.plot===id).map(c=>[c.cell,c]))
   publish(id,cabins[id].map(b=>{
    const row=byCell.get(b.cell)
    if(!row||b.kind!=='coop')return b
    return {...b,count:row.count,mask:row.mask,eggs:row.eggs}
   }))
  }
 }
 if(match.wood){
  const projection={vegaPlots:1}
  for(const plot of plots)projection['farms.'+plot.id+'.furniture']=1
  for await(const row of users.find({'vegaPlots.0':{$exists:true}},{projection})){
   for(const id of row.vegaPlots??[])arrange(id,row.farms?.[id],false)
  }
 }

 // Al entrar al servidor y al cambiar el día en Madrid se revisan también
 // las aves de vecinos ausentes. Leer solo los corrales, nunca los almacenes.
 let day,pending
 async function rollover(today){
  await Promise.all(Object.entries(cabins).map(async([id,list])=>{
   const coops=list.filter(b=>b.kind==='coop')
   if(!coops.length)return
   const projection=Object.fromEntries(coops.map(b=>['woodStorage.'+id+'.'+b.cell+'.hens',1]))
   const row=await users.findOne({vegaPlots:id},{projection})
   if(cabins[id]!==list)return // Ya llegó un cambio de plano o de cuidados.
   update(coops.map(b=>({plot:id,cell:b.cell,...henSnapshot(row?.woodStorage?.[id]?.[b.cell]?.hens,match.now)})))
  }))
  day=today
 }
 function refresh(){
  const today=madridDay(match.now)
  if(day!==today)return pending??=rollover(today).finally(()=>{pending=null})
 }
 await refresh()

 async function request(p,q){
  const allowed=()=>p.connected&&!p.cinematic&&onFoot(p)&&!p.trading&&!p.swing&&!p.kartTrial&&
   !match.missionFor(p)&&!match.birds?.pending.has(p.id)&&!match.wood?.busy.has(p.id)
  if(!allowed()||!p.vegaOwned?.length)return {error:'Necesitas una huerta de la Vega y estar a pie.'}
  let station
  const result=await farm.request(p,q,center=>{
   if(!allowed())return false
   if(q.action==='buy')return atAxel(p)
   const id=plotAt(p.x,p.z)?.id
   if(q.action==='info')return atAxel(p)||p.vegaOwned.includes(id)&&!!coopAt(cabins[id],p)
   if(!center||id!==q.plot||!p.vegaOwned.includes(id)||!(q.index>=0)||stationAt(center,p)!==q.index)return false
   station=center
   return true
  })
  if(result.coops)update(result.coops)
  if(!result.error&&q.action==='care'){
   if(result.produced)match.publicCoins.work(p,'hens',result.produced/HEN_AREA)
   if(station&&allowed()&&match.players.get(p.id)===p){
    p.henChore={center:station,since:match.now,index:q.index,eggs:result.collected}
    freeze(p)
   }
  }
  return result
 }
 return {request,refresh,arrange,display}
}
