import {CAPACITY,ITEMS} from './catalog.js'
import {fishWeight} from './fish.js'

export const practiceWeight=p=>Math.round((fishWeight(p)+(p.bag?.bait??0)*ITEMS.bait.weight)*100)/100

export const tackleOffers=[
 {id:'fishingRod',item:'fishingRod',group:'fish',tackle:true,name:'Caña de pescar',price:25,count:1,
  info:'Se equipa al pescar y no se estropea. Necesitas cebo para lanzar.'},
 {id:'bait',item:'bait',group:'fish',tackle:true,name:'Cebo de pesca',price:1,count:ITEMS.bait.pack,
  info:'Un cebo por lance, aunque no pique ningún pez.'}
]

export function tackleError(data,offer){
 if(!data.fishingDone)return 'Completa «El negocio del sedal» en el parque de Angelón.'
 if(offer.id==='fishingRod'&&data.fishingRod)return 'Ya tienes la caña de pescar.'
 if(offer.id==='bait'&&data.weight+offer.count*ITEMS.bait.weight>CAPACITY+.0001)return 'No hay espacio suficiente en la mochila.'
 if(!data.soloPractice&&data.coins<offer.price)return 'No tienes suficientes monedas.'
 return null
}

export function missingTackle(p){
 if(!p.fishingRod)return 'Necesitas una caña de pescar.'
 if(!(p.bag?.bait>0))return 'No te queda cebo.'
}
