import {groves,frontage} from './vega.js'
import {treeHits,HITS_PER_TREE} from './poplar.js'
import {axeOffer} from './farmStock.js'

export const TITLE='Más madera'
export const GOAL=20
// Las cuentas anteriores a la motosierra solo tenían hacha. No hace falta
// guardar una preferencia para poder usar la primera herramienta comprada.
export function cuttingTool(p){
 if(p.chainsaw&&(!p.axe||p.woodTool==='chainsaw'))return 'chainsaw'
 return p.axe?'axe':null
}
export function freeChopError(p){
 if(p.woodSaving)return 'Guardando la misión de Axel…'
 if(!p.woodDone)return 'Completa «Más madera» con Axel en el parque de Angelón.'
 if(!cuttingTool(p))return 'Compra el hacha o la motosierra en Súper M o el estanco · Huerta → Herramientas.'
 if(p.woodToolPending)return 'Cambiando de herramienta…'
}
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const entrance=g=>({x:frontage,y:0,z:g.gateZ})
export function destination(trees,now,from,needed=GOAL){
 let best,score=-Infinity
 for(const grove of groves){
  let count=0
  for(const tree of grove.trees){
   count+=HITS_PER_TREE-treeHits(trees[tree.id],now)
  }
  const point=entrance(grove)
  const value=Math.min(count,needed)*2000-gap(from,point)
  if(value>score){best=point;score=value}
 }
 return best
}

export function script(rows){
 let time=0
 return rows.map(([speaker,text])=>{
  const start=time
  time+=text.length+24
  return [start/10,time/10,speaker,text]
 })
}
export const scenes={
 intro:script([
  ['Axel','¡Chis, chis! Hoy te llamo desde aquí abajo. ¿Sabes qué le falta a mi padre?'],
  ['Tú','¿Un árbol sin niños?'],
  ['Axel','Un leñero. Cada vez que abre el portón se le escapa un tronco cuesta abajo.'],
  ['Axel','Llévame a las choperas de la Vega en el Ribera. Yo pongo el hacha y tú el brazo.']
 ]),
 lesson:script([
  ['Axel','¿Ves los chopos entre las huertas? Para venir aquí a por leña no hace falta tener tierra.'],
  ['Axel','Te presto mi hacha. Ponte cerca del tronco, míralo y dale un golpe.'],
  ['Axel','Cada golpe te da una madera. Al décimo cae el chopo. Tarda un día en volver a crecer.'],
  ['Axel','Con la madera puedes hacer herramientas y muebles. Junta veinte, que te voy a enseñar una cosa.']
 ]),
 gift:script([
  ['Axel','¡Ya tienes las veinte! Y yo tengo un regalo para ti.'],
  ['Tú','¿La mesa entera? ¿Dónde quieres que meta yo eso?'],
  ['Axel','¡En el inventario! Abre la mesa de trabajo y fabrica un leñero. Te lo quedas tú.'],
  ['Axel','En una casilla de tu huerta puedes ponerlo y guardar leña. Si no tienes tierra, guárdalo para luego.']
 ]),
 made:script([
  ['Axel','¡Mira qué apañao! Ahí no se te escapa ni un palo.'],
  ['Axel','Con cincuenta maderas puedes hacer un cobertizo de tres por seis casillas. Caben veinte mochilas.'],
  ['Axel','Solo el dueño puede sacar o meter cosas. Anda, llévame de vuelta al parque.']
 ]),
 outro:script([
  ['Tú','Oye, ¿y el leñero de tu padre?'],
  ['Axel','Ese lo voy a hacer yo. Ahora que sé que las medidas están bien…'],
  ['Tú','¡Conque el mío era de prueba!'],
  ['Axel','¡Y te ha salío de lujo! Anda, devuélveme el hacha, que ahora me toca a mí.'],
  ['Tú','¿Y si quiero volver a por leña por mi cuenta?'],
  ['Axel','¡Acuérdate de que tienes que comprarte un hacha! En Súper M o en el estanco la tienes por '+axeOffer.price+' monedas.']
 ])
}
export const filmMs=phase=>Math.round((scenes[phase]?.at(-1)?.[1]??0)*1000)
const road={
 travel:script([
  ['Axel','Tira por Huertas, como si fuéramos al cementerio. En el cruce, a la derecha.'],
  ['Axel','A mi padre le dije que iba a por leña. No le dije que íbamos a ir en coche.']
 ]),
 drive:script([
  ['Axel','Mira a la izquierda. Cuando se acaben las vallas de las huertas verás los chopos.'],
  ['Axel','Para junto a la entrada y bajamos. El coche se queda en el camino.']
 ]),
 return:script([
  ['Axel','En casa me mandaron una vez a por cuatro palos. Volví con cuatro jaulas.'],
  ['Tú','¿Y qué dijeron?'],
  ['Axel','Que por lo menos hubiese traído los pájaros.']
 ]),
 home:script([
  ['Axel','Un día mi padre siguió un tronco hasta la plaza. Cuando llegó, ya estaban dos sentaos encima.'],
  ['Axel','Me dejas junto al parque, donde cogimos el coche.']
 ])
}
export function woodAside(m,now,p,lines=road){
 if(p.vehicle!==m.carId)return
 const age=(now-(m.rideAt??m.since))/1000-1.6
 const row=lines[m.phase]?.find(([a,b])=>age>=a&&age<b)
 if(row)return {speaker:row[2],text:row[3],age:(age-row[0])*1000}
}
