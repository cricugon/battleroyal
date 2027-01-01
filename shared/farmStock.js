import {tools,crops} from './farming.js'
import {HEN_LIMIT,FEED_PRICE,EGG_MIN,EGG_MAX} from './henCare.js'

// Las cuentas anteriores pueden no tener aún almacén o solo tener aperos.
export function farmStock(stock){
 return {tools:{...stock?.tools},seeds:{...stock?.seeds},produce:{...stock?.produce}}
}

export const farmSizes=[1,5,10]
export const feedSizes=[...farmSizes,HEN_LIMIT]
export const feedOffer={id:'henFeed',item:'feed',group:'hens',farm:true,sell:false,price:FEED_PRICE,
 name:'Pienso para gallinas',info:'Una ración por gallina al día. El agua del bebedero es gratis.'}

// Al recogerlos ya se conoce el valor de cada huevo. La oferta suma los
// importes de todas las recogidas sin volver a sortearlos en la tienda.
export function eggOffer(p){
 const {eggs,value}=p?.henStock??{}
 if(!p?.hensDone||!Number.isSafeInteger(eggs)||eggs<1||!Number.isSafeInteger(value)||
  value<eggs*EGG_MIN||value>eggs*EGG_MAX)return
 return {id:'henEggs',item:'eggs',group:'hens',farm:true,sell:true,price:value,count:eggs,
  name:eggs===1?'Huevo de corral':'Huevos de corral × '+eggs,
  info:'Se vende el lote entero. Cada huevo vale entre '+EGG_MIN+' y '+EGG_MAX+' monedas.'}
}
// Las dos herramientas de tala se usan fuera de las parcelas.
export const axeOffer={id:'tool-axe',item:'axe',name:'Hacha',price:25,group:'tools',farm:true,sell:false,
 info:'Corta leña en la Vega sin necesidad de tener huerta.'}
export const chainsawOffer={id:'tool-chainsaw',item:'chainsaw',name:'Motosierra',price:1500,group:'tools',farm:true,sell:false,
 info:'Tala un chopo de una vez y recoge toda la leña que quede. Elige la herramienta en la mochila.'}
export const pickaxeOffer={id:'tool-pickaxe',item:'pickaxe',name:'Pico de cantera',price:25,group:'tools',farm:true,sell:false,
 info:'Saca piedra en la cantera de la N-322 hacia Alcaraz, a la derecha antes de El Horcajo.'}
export const farmOffers=[
 axeOffer,chainsawOffer,pickaxeOffer,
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
