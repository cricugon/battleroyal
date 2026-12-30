import {CAPACITY,EXPANDED_CAPACITY,ITEMS,load,bagCapacity} from './catalog.js'

export const STORES={
 super:{name:'Súper M',address:'Calle Huertas, 16',point:22,seller:'Tendero',initial:'M'},
 estanco:{name:'Estanco',address:'Calle Mayor, 9',point:23,seller:'Estanquero',initial:'T'}
}

// El precio es por lote. El tendero compra dos lotes del mismo producto
// por lo que cobra por uno. Solo admite reservas sueltas de la mochila.
function consumable(item,price=1,shop){
 const {name,info,pack:count=1,type}=ITEMS[item]
 const group=type==='ammo'?'ammo':type==='special'?'special':'care'
 return {id:item,item,group,name,info,price,count,...(shop&&{shop}),
  ...(group!=='special'&&{sellCount:2*count,sellPrice:1})}
}
export const OFFERS=[
 ...['light','heavy','shells','precision','bandage','medkit','vest','plate'].map(id=>consumable(id)),
 consumable('recovery',2),consumable('immunity',3,'super'),
 consumable('cigarette',1,'estanco'),consumable('cigar',2,'estanco'),
 {id:'bigBag',item:'pack',group:'pack',name:'Mochila ampliada',price:500,count:1,
  info:'Aumenta la capacidad de '+CAPACITY+' a '+EXPANDED_CAPACITY+' kg.'}
]

// La mochila se equipa para toda la cuenta. Solo los accesorios de armas
// llevan un tipo de mejora que se pueda quitar desde el vestuario.
export const isUpgrade=offer=>!!offer.upgrade||offer.id==='bigBag'
export const ownsUpgrade=(p,o)=>o.id==='bigBag'?p.bigBag:o.upgrade&&p.storeUpgrades?.includes(o.id)

// Arma, nuevo cargador, nueva óptica y precios por tienda.
const variants=new Map()
const magnification=n=>String(n).replace('.',',')+'×'
for(const [weapon,mag,zoom,magPrice,scopePrice,reloadPrice,gripPrice] of [
 ['pistol',18,2,36,42,42,36],['smg',45,2.5,60,54,54,60],['rifle',45,3,78,72,72,78],
 ['marksman',22,4,72,84,78,72],['shotgun',9,1.75,48,36,48,42],['sniper',8,7,90,96,96,90]
]){
 const gun=ITEMS[weapon]
 const magazine=weapon+'-mag',scope=weapon+'-scope',reload=weapon+'-reload',grip=weapon+'-grip'
 OFFERS.push(
  {id:magazine,weapon,shop:'super',group:'upgrade',upgrade:'mag',count:1,price:magPrice,
   name:'Cargador ampliado · '+gun.name,info:'De '+gun.mag+' a '+mag+' disparos'},
  {id:scope,weapon,shop:'super',group:'upgrade',upgrade:'scope',count:1,price:scopePrice,
   name:'Mira '+magnification(zoom)+' · '+gun.name,info:'De '+magnification(gun.zoom)+' a '+magnification(zoom)+' de aumento'},
  {id:reload,weapon,shop:'estanco',group:'upgrade',upgrade:'reload',count:1,price:reloadPrice,
   name:'Recarga rápida · '+gun.name,info:'−20 % de tiempo al recargar'},
  {id:grip,weapon,shop:'estanco',group:'upgrade',upgrade:'grip',count:1,price:gripPrice,
   name:'Empuñadura estable · '+gun.name,info:'−25 % de retroceso'+(gun.pellets?' y dispersión':'')}
 )
 // Cada combinación conserva su identidad para el HUD. La definición de
 // serie se comparte y nunca se altera al equipar un accesorio.
 const scoped={...gun,zoom,info:gun.info.replace(/Mira \d+×/,'Mira '+magnification(zoom))}
 const options=[gun,{...gun,mag},scoped,{...scoped,mag}]
 options.push(...options.map(spec=>({...spec,reload:Math.round(gun.reload*.8)})))
 options.push(...options.map(spec=>({...spec,kick:.75,...(gun.recoil&&{recoil:gun.recoil*.75})})))
 variants.set(weapon,{magazine,scope,reload,grip,options})
}
const shops=new Map(Object.keys(STORES).map(shop=>[shop,OFFERS.filter(o=>!o.shop||o.shop===shop)]))
export function offersFor(shop='super'){
 return shops.get(shop)??[]
}
// Las compras anteriores siguen equipadas hasta que se quiten expresamente.
export function activeUpgrades(user){
 const owned=user?.storeUpgrades??[],disabled=user?.disabledUpgrades
 return disabled?.length?owned.filter(id=>!disabled.includes(id)):owned
}

export function gunSpec(id,upgrades){
 const v=variants.get(id)
 if(!v||!upgrades?.length)return ITEMS[id]
 return v.options[(upgrades.includes(v.magazine)?1:0)+(upgrades.includes(v.scope)?2:0)+
  (upgrades.includes(v.reload)?4:0)+(upgrades.includes(v.grip)?8:0)]
}

export function stockError(p,offer,sell){
 if(sell){
  if(!offer.sellCount)return 'El tendero no compra este artículo.'
  if((p.bag?.[offer.item]??0)<offer.sellCount)return 'Necesitas '+offer.sellCount+' unidades en la mochila.'
 }else if(!isUpgrade(offer)){
  if(!p.bag)return 'Solo disponible en Todos contra todos.'
  if((p.weight??load(p))+offer.count*ITEMS[offer.item].weight>bagCapacity(p)+.0001)return 'No hay espacio suficiente en la mochila.'
 }
 return null
}

export function tradeError(p,offer,sell=false){
 if(!offer)return 'Artículo desconocido.'
 const problem=stockError(p,offer,sell)
 if(problem||sell)return problem
 if(ownsUpgrade(p,offer))return 'Ya tienes esta mejora.'
 if((p.coins??p.wallet??0)<offer.price)return 'No tienes suficientes monedas.'
 return null
}
