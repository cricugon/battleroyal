import {CAPACITY,ITEMS} from './catalog.js'
import {fishWeight} from './fish.js'

export const MAX_TRAPS=3
export function practiceWeight(p){
 const kg=fishWeight(p)+(p.bag?.bait??0)*ITEMS.bait.weight+
  (p.bag?.liver??0)*ITEMS.liver.weight+(p.bag?.crayfish??0)*ITEMS.crayfish.weight
 return Math.round(kg*100)/100
}

export const tackleOffers=[
 {id:'fishingRod',item:'fishingRod',group:'fish',tackle:true,name:'Caña de pescar',price:25,count:1,
  info:'Se equipa al pescar y no se estropea. Necesitas cebo para lanzar.'},
 {id:'bait',item:'bait',group:'fish',tackle:true,name:'Cebo de pesca',price:1,count:ITEMS.bait.pack,
  info:'Un cebo por lance, aunque no pique ningún pez.'},
 {id:'trap',item:'trap',group:'fish',tackle:true,river:true,name:'Cangrejera',price:25,count:1,
  info:'Red permanente. Deja hasta tres a la vez, una en cada puesto del río.'},
 {id:'liver',item:'liver',group:'fish',tackle:true,river:true,name:ITEMS.liver.name,price:1,count:ITEMS.liver.pack,
  info:ITEMS.liver.info}
]

// El lote son todas las capturas de la mochila. El servidor calcula tanto
// el número de cangrejos como el importe a pagar en el momento de la venta.
export function crayfishOffer(p){
 const n=p?.bag?.crayfish
 if(!p?.crayfishDone||p.team||!Number.isSafeInteger(n)||n<1)return
 return {id:'crayfish',item:'crayfish',group:'fish',river:true,name:ITEMS.crayfish.name,
  sellCount:n,sellPrice:n,info:'Vende toda la captura por 1 moneda por cangrejo.'}
}

export function tackleError(data,offer){
 if(offer.river&&!data.crayfishDone)return 'Completa «El rey del río» con Nico.'
 if(!offer.river&&!data.fishingDone)return 'Completa «El negocio del sedal» en el parque de Angelón.'
 if(offer.id==='trap'&&data.traps>=MAX_TRAPS)return 'Ya tienes las tres cangrejeras.'
 if(offer.id==='fishingRod'&&data.fishingRod)return 'Ya tienes la caña de pescar.'
 if(ITEMS[offer.id]?.type==='bait'&&data.weight+offer.count*ITEMS[offer.id].weight>CAPACITY+.0001)return 'No hay espacio suficiente en la mochila.'
 if(!data.soloPractice&&data.coins<offer.price)return 'No tienes suficientes monedas.'
 return null
}

export function missingTackle(p){
 if(!p.fishingRod)return 'Necesitas una caña de pescar.'
 if(!(p.bag?.bait>0))return 'No te queda cebo.'
}
