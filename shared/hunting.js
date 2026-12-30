import {missionVehicle} from './carDamage.js'
import {canDriveMontero} from './montero.js'

export const skinMs=4400,liftMs=680
export const huntSaleLimit=3
export const huntSaleNote='Máximo '+huntSaleLimit+' animales por hora entre todos los compradores'
export const huntProgress=(h,now)=>Math.min(1,Math.max(0,(now-h.started)/(h.mode==='skin'?skinMs:liftMs)))
const names={deer:'Ciervo',boar:'Jabalí',vulture:'Buitre',lynx:'Lince',partridge:'Perdiz',pigeon:'Paloma torcaz',rabbit:'Conejo'}
// La talla del trofeo viaja con la pieza, incluso en el maletero y en la ficha.
export const specialTrophies={deer:12,boar:8}
export const specialGame=a=>a.points>0&&a.points===specialTrophies[a.species]
export const speciesName=a=>specialGame(a)?names[a.species]+' especial':names[a.species]
const smallWeights={partridge:.45,pigeon:.5,rabbit:1.35}
const weights={...smallWeights,deer:120,boar:80,lynx:11,vulture:8.5}
export const smallGame=a=>Object.hasOwn(smallWeights,a?.species)
// Peso de la pieza entera, en kg. La talla se aplica como en la mochila.
// Ni las heridas ni el tipo de montaje cambian el peso de la captura.
export const animalWeight=a=>Math.round(weights[a.species]*a.size*100)/100
export const smallGameSize=lot=>lot.weight/smallWeights[lot.species]
export function smallGameLot(a){
 if(!smallGame(a)||!a.value||a.value.eaten)return
 const weight=animalWeight(a)
 return {id:'hunt-'+a.id+'-small',part:'small',species:a.species,name:speciesName(a),
  ...(a.catchInfo&&{catchInfo:a.catchInfo}),
  price:a.value.whole,weight,detail:'Caza menor · '+weight.toLocaleString('es-ES')+' kg · '+condition(a)}
}
export const illegalPrices={vulture:400,lynx:600}
export const illegalGame=a=>Object.hasOwn(illegalPrices,a?.species)
export const poachingLocked=(p,a)=>illegalGame(a)&&!p.poachingUnlocked
export const poachingNotice='Completa «Ni un tiro más» con el Cazador para recoger buitres y linces'
export const huntFine=200,huntRisk=30
export const huntWarning=huntRisk+' % de riesgo de decomiso y multa de '+huntFine+' monedas'
export const condition=a=>{
 const end=a.species==='partridge'||a.species==='pigeon'?'a':'o'
 return (a.damage===0?'Intact':a.damage<45?'Herid':'Muy dañad')+end
}
// El derecho sigue a la pieza. Cada venta se liquida en monedas enteras.
export const huntShare=(price,coto,userId)=>coto&&coto.owner!==userId?Math.round(price*.30):0
export function trophyName(a){
 if(smallGame(a))return 'Caza menor · '+animalWeight(a).toLocaleString('es-ES')+' kg'
 if(illegalGame(a))return 'Caza ilegal · Solo pieza entera'
 return a.species==='deer'?(a.points?'Cuernas · '+a.points+' puntas por asta':'Sin cuernas'):'Colmillos · talla '+a.points
}
export function gameParts(a){
 if(illegalGame(a)||smallGame(a)||a.value?.eaten)return []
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
 const lots=(p.gameBag??[]).filter(lot=>!illegalGame(lot)&&(shop!=='hunter'||lot.part==='small'))
 if((!shop||shop==='hunter')&&p.hunt?.mode==='carry'){
  const a=p.hunt.animal
  if(!a.value.eaten&&!poachingLocked(p,a))lots.unshift({id:'hunt-'+a.id+'-whole',part:'whole',name:speciesName(a)+' entero',
   price:a.value.whole,...(illegalGame(a)?{illegal:true}:{coto:a.coto}),
   detail:condition(a)+' · '+(illegalGame(a)?'Ilegal · '+huntWarning:trophyName(a))})
 }
 return lots.map(lot=>{
  const fee=huntShare(lot.price,lot.coto,p.id)
  return {id:lot.id,name:lot.name,group:'hunt',hunt:true,part:lot.part,
   sellPrice:lot.price-fee,...(lot.illegal&&{illegal:true}),...(fee&&{fee,coto:lot.coto}),sellCount:1,
   info:lot.detail??('Mochila · '+lot.weight.toLocaleString('es-ES')+' kg')}
 })
}

export const gameCount=c=>(c.cargo?1:0)+(c.extraCargo?.length||0)
export const cargoLimit=c=>c.montero?3:1
// En un Montero compartido se puede sacar el ciervo aunque se cargase
// primero un lince. Si toda la carga está bloqueada, se muestra el aviso.
export function cargoPiece(c,p){
 if(!poachingLocked(p,c.cargo))return c.cargo
 return c.extraCargo?.find(a=>!poachingLocked(p,a))??c.cargo
}
export function cargoVehicle(cars,p,loaded,viewer=p){
 let best,range=3.9,locked,lockedRange=3.9
 for(const c of cars){
  if(c.woodTruck||c.destroyed||c.driver!=null||Math.abs(c.speed??0)>.05||missionVehicle(c))continue
  if(loaded?!c.cargo:gameCount(c)>=cargoLimit(c))continue
  if(c.vespino&&c.owner!==p.id&&!(loaded&&c.cargoClaim===p.id))continue
  if(c.montero?c.expiresAt!=null||!canDriveMontero(c,p):p.huntPermit)continue
  const d=Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z)
  if(loaded&&poachingLocked(viewer,cargoPiece(c,viewer))){
   if(d<lockedRange){locked=c;lockedRange=d}
   continue
  }
  if(d<range){best=c;range=d}
 }
 return best??locked
}
