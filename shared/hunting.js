import {missionVehicle} from './carDamage.js'
import {canDriveMontero} from './montero.js'

export const skinMs=4400,liftMs=680
export const huntSaleLimit=3
export const huntSaleNote='Máximo '+huntSaleLimit+' animales por hora entre todos los compradores'
export const huntProgress=(h,now)=>Math.min(1,Math.max(0,(now-h.started)/(h.mode==='skin'?skinMs:liftMs)))
export const speciesName=a=>a.species==='deer'?'Ciervo':'Jabalí'
export const condition=a=>a.damage===0?'Intacto':a.damage<45?'Herido':'Muy dañado'
// El derecho sigue a la pieza. Cada venta se liquida en monedas enteras.
export const huntShare=(price,coto,userId)=>coto&&coto.owner!==userId?Math.round(price*.30):0
export function trophyName(a){
 return a.species==='deer'?(a.points?'Cuernas · '+a.points+' puntas por asta':'Sin cuernas'):'Colmillos · talla '+a.points
}
export function gameParts(a){
 const {id,value}=a,kind=speciesName(a).toLowerCase()
 return [
  ['hide','Piel de '+kind,.6],
  ['trophy',trophyName(a)+' de '+kind,a.species==='deer'?.75:.18],
  ['meat','Carne de '+kind,2.4*a.size]
 ].filter(([key])=>value[key]>0).map(([key,name,kg])=>({
  id:'hunt-'+id+'-'+key,part:key,name,price:value[key],weight:Math.round(kg*100)/100,
  ...(a.coto&&{coto:a.coto})
 }))
}

// La mochila muestra todo. El catálogo y el cobro se limitan al comprador.
export function huntOffers(p,shop){
 if(!p?.huntUnlocked||p.huntPermit)return []
 const lots=shop==='hunter'?[]:p.gameBag?.slice()??[]
 if((!shop||shop==='hunter')&&p.hunt?.mode==='carry'){
  const a=p.hunt.animal
  lots.unshift({id:'hunt-'+a.id+'-whole',part:'whole',name:speciesName(a)+' entero',
   price:a.value.whole,coto:a.coto,detail:condition(a)+' · '+trophyName(a)})
 }
 return lots.map(lot=>{
  const fee=huntShare(lot.price,lot.coto,p.id)
  return {id:lot.id,name:lot.name,group:'hunt',hunt:true,part:lot.part,
   sellPrice:lot.price-fee,...(fee&&{fee,coto:lot.coto}),sellCount:1,
   info:lot.detail??('Mochila · '+lot.weight.toLocaleString('es-ES')+' kg')}
 })
}

export const gameCount=c=>(c.cargo?1:0)+(c.extraCargo?.length||0)
export const cargoLimit=c=>c.montero?3:1
export function cargoVehicle(cars,p,loaded){
 let best,range=3.9
 for(const c of cars){
  if(c.destroyed||c.driver!=null||Math.abs(c.speed??0)>.05||missionVehicle(c))continue
  if(loaded?!c.cargo:gameCount(c)>=cargoLimit(c))continue
  if(c.vespino&&c.owner!==p.id&&!(loaded&&c.cargoClaim===p.id))continue
  if(c.montero&&!canDriveMontero(c,p)||p.huntPermit&&!c.montero)continue
  const d=Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z)
  if(d<range){best=c;range=d}
 }
 return best
}
