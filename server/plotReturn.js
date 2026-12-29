import {ObjectId} from 'mongodb'
import {plots,plotLimit} from '../shared/vega.js'
import {advanceFarm,crops} from '../shared/farming.js'
import {annotate} from './wallet.js'

// Transición del antiguo máximo de tres a dos. Después de resolver las
// reservas del tablón, fijar una única fecha para valorar los cultivos.
export async function preparePlotReturns(users,clock=Date.now){
 if(plotLimit!==2)return
 const filter={vegaPlots:{$size:3},vegaReturn:{$exists:false}}
 for await(const row of users.find(filter,{projection:{vegaPlots:1,farms:1,farmVersion:1}})){
  const plots=row.vegaPlots
  const revisions=Object.fromEntries(plots.map(id=>[id,row.farms?.[id]?.rev??0]))
  await users.updateOne({...filter,_id:row._id,vegaPlots:plots,farmVersion:row.farmVersion??null},
   {$set:{vegaReturn:{pending:true,plots,openedAt:clock(),revisions}}})
 }
}

export function pendingPlots(account){
 const ids=account.vegaReturn?.plots
 if(account.vegaReturn?.pending!==true||!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3)return
 if(account.vegaPlots?.length===3&&ids.every(id=>account.vegaPlots.includes(id)&&plots.some(p=>p.id===id)))return ids
}

function quote(account,id,now){
 const plot=plots.find(p=>p.id===id)
 const farm=account.farms?.[id]
 const seeds={}
 if(farm){
  // Mientras espera para elegir, el jugador no puede entrar a regar.
  // Valorar la siembra al abrir el aviso, aunque responda días después.
  const {openedAt,revisions}=account.vegaReturn
  const unchanged=revisions?.[id]===farm.rev&&Number.isFinite(openedAt)
  advanceFarm(plot,farm,unchanged?openedAt:now)
  for(const cell of Object.values(farm.cells)){
   if(cell.type==='crop'&&Object.hasOwn(crops,cell.crop))seeds[cell.crop]=(seeds[cell.crop]??0)+1
  }
 }
 return {id,area:plot.area,price:plot.price,seeds,rev:farm?.rev??0}
}

const pending=id=>({_id:new ObjectId(id),'vegaReturn.pending':true})
const projection={vegaReturn:1,vegaPlots:1,farms:1,farmVersion:1,irrigation:1}
export async function returnOffer(users,id){
 const account=await users.findOne(pending(id),{projection})
 const ids=account&&pendingPlots(account)
 if(!ids)return
 const now=Date.now()
 return {plots:ids.map(key=>quote(account,key,now))}
}

export async function returnPlot(users,match,id,request){
 const {plot,rev}=request??{}
 if(!plots.some(p=>p.id===plot)||!Number.isSafeInteger(rev)||rev<0)return
 const account=await users.findOne(pending(id),{projection})
 const ids=account&&pendingPlots(account)
 if(!ids?.includes(plot))return
 const now=Date.now(),farm=account.farms?.[plot]
 const offer=quote(account,plot,now)
 if(rev!==offer.rev||farm?.furniture?.length)return

 // El cobro, la tierra y las semillas se confirman juntos. Una segunda
 // pestaña, una reventa o una cosecha concurrente invalidan la elección.
 const {price,seeds}=offer
 const inc={coins:price,farmVersion:1}
 for(const [crop,count] of Object.entries(seeds))inc['farmStock.seeds.'+crop]=count
 const unset={['farms.'+plot]:1,['vegaSales.'+plot]:1}
 if(account.irrigation?.plot===plot)unset.irrigation=1
 const filter={...pending(id),'vegaReturn.plots':ids,vegaPlots:account.vegaPlots,
  farmVersion:account.farmVersion??null,['farms.'+plot+'.rev']:farm?.rev??null}
 const update={
  $pull:{vegaPlots:plot},$inc:inc,$unset:unset,
  $set:{vegaReturn:{pending:false,plot,price,seeds,at:now}}
 }
 const paid=await users.findOneAndUpdate(filter,annotate(update,'Vega · Devolución de huerta '+plot,price,now),
  {returnDocument:'after',projection:{coins:1}})
 if(!paid)return
 const owners=match.hunting?.plotOwners
 if(owners?.get(plot)===id)owners.delete(plot)
 const player=match.players.get(id)
 if(player?.vegaOwned)player.vegaOwned=player.vegaOwned.filter(key=>key!==plot)
 match.emit('plotMarket',{plot,owner:null})
 return {plot,price,seeds,coins:paid.coins}
}
