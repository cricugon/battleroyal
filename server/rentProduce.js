import {crops} from '../shared/farming.js'
import {farmSizes} from '../shared/farmStock.js'
import {reserveRent} from './rentPayments.js'

// El título puede cambiar de manos antes de ir a la tienda. Agrupar por
// parcela, dueño y porcentaje de la recogida conserva las condiciones sin
// acumular una entrada por casilla. Los frutos propios no llevan marca.
export function recordHarvest(update,plot,crop,lease){
 if(!lease?.percent)return
 const lot=[plot,lease.owner,lease.percent].join('_')
 update.$inc['rentProduce.'+crop+'.'+lot]=crops[crop].yield
}

// Los traslados y las ventas consumen los lotes de rento en el mismo orden,
// seguidos de la cosecha propia. Nunca se cobran unidades guardadas en otro sitio.
function takeLots(lots,count,consume){
 for(const [lot,stock] of Object.entries(lots)){
  const taken=Math.min(count,stock)
  consume(lot,taken)
  if(stock===taken)delete lots[lot]
  else lots[lot]-=taken
  count-=taken
  if(!count)break
 }
}

export function moveProduceLots(from,to,crop,count){
 const lots=from.rentProduce?.[crop]
 if(!lots)return
 takeLots(lots,count,(lot,n)=>{
  const target=(to.rentProduce??={})[crop]??={}
  target[lot]=(target[lot]??0)+n
 })
 if(!Object.keys(lots).length)delete from.rentProduce[crop]
}

function quote(account,crop,count){
 const lots={...account.rentProduce?.[crop]},rest={},payments=[]
 let fee=0
 takeLots(lots,count,(lot,n)=>{
  const [plot,owner,percent]=lot.split('_'),key=plot+'_'+owner
  // Arrastrar las centésimas entre ventas evita ganar o perder monedas
  // por vender de una en una en vez de en lotes de cinco o diez.
  const cents=n*crops[crop].sell*Number(percent)+(rest[key]??account.rentFractions?.[key]??0)
  const amount=Math.round(cents/100)
  rest[key]=cents-100*amount
  if(amount)payments.push({plot,owner,amount})
  fee+=amount
 })
 return {lots,rest,payments,fee}
}

// El mostrador recibe importes, nunca identificadores privados de vecinos.
export function produceFees(account){
 const fees={}
 for(const crop of Object.keys(account.rentProduce??{})){
  const count=account.farmStock?.produce?.[crop]??0
  for(const size of farmSizes)if(size<=count){
   const {fee}=quote(account,crop,size)
   if(fee)(fees[crop]??={})[size]=fee
  }
 }
 return Object.keys(fees).length?{rentFees:fees}:{}
}

// La revisión evita que un traslado al cobertizo o una cosecha simultánea
// cambien la procedencia entre la lectura del lote y la venta.
export async function reserveProduceSale(users,filter,update,receipt,crop){
 const path='rentProduce.'+crop
 const account=await users.findOne(filter,{projection:{farmVersion:1,[path]:1,rentFractions:1}})
 if(!account)return false
 filter.farmVersion=account.farmVersion??null
 if(!account.rentProduce?.[crop])return true
 const {lots,rest,payments,fee}=quote(account,crop,receipt.count)
 if(Object.keys(lots).length)(update.$set??={})[path]=lots
 else (update.$unset??={})[path]=1
 for(const [key,cents] of Object.entries(rest)){
  if(cents)(update.$set??={})['rentFractions.'+key]=cents
  else (update.$unset??={})['rentFractions.'+key]=1
 }
 if(fee){
  receipt.rentFee=fee
  receipt.delta-=fee
  update.$inc.coins-=fee
  const entries=[update.$push.walletPending]
  for(const {plot,owner,amount} of payments){
   reserveRent(update,owner,amount,plot)
   entries.push({at:receipt.at,label:'Rento · '+plot+' · Comisión de cosecha',amount:-amount})
  }
  update.$push.walletPending={$each:entries}
 }
 return true
}
