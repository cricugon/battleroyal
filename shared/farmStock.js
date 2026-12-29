import {tools,crops} from './farming.js'

// Las cuentas anteriores pueden no tener aún almacén o solo tener aperos.
export function farmStock(stock){
 return {tools:{...stock?.tools},seeds:{...stock?.seeds},produce:{...stock?.produce}}
}

export const farmSizes=[1,5,10]
// Las dos herramientas de tala se usan fuera de las parcelas.
export const axeOffer={id:'tool-axe',item:'axe',name:'Hacha',price:25,group:'tools',farm:true,sell:false,
 info:'Corta leña en la Vega sin necesidad de tener huerta.'}
export const chainsawOffer={id:'tool-chainsaw',item:'chainsaw',name:'Motosierra',price:1500,group:'tools',farm:true,sell:false,
 info:'Tala un chopo de una vez y recoge toda la leña que quede. Elige la herramienta en la mochila.'}
export const farmOffers=[
 axeOffer,chainsawOffer,
 ...Object.entries(tools).map(([item,o])=>({
  ...o,id:'tool-'+item,item,group:'tools',farm:true,sell:false
 })),
 ...Object.entries(crops).map(([item,c])=>({
  id:'seed-'+item,item,group:'seeds',farm:true,sell:false,price:c.price,name:c.name,
  info:c.days+' días de riego · '+(c.harvests===1?'Una cosecha':c.harvests+' cosechas, cada '+c.regrow+' días tras la primera')
 })),
 ...Object.entries(crops).map(([item,c])=>({
  id:'produce-'+item,item,group:'produce',farm:true,sell:true,price:c.sell,name:c.name,
  info:'El tendero paga '+c.sell+' monedas por unidad.'
 }))
]

export function farmTradeError(stock,coins,offer,count){
 if(offer.group==='tools'&&stock?.tools?.[offer.item])return 'Ya tienes esta herramienta.'
 if(offer.sell){
  if((stock?.produce?.[offer.item]??0)<count)return 'No tienes suficiente cosecha para vender ese lote.'
 }else if(coins<offer.price*count)return 'No tienes suficientes monedas.'
 return null
}
