import {CAPACITY,ITEMS,load} from './catalog.js'

// El precio es por lote. El tendero compra dos lotes del mismo producto
// por lo que cobra por uno. Solo admite reservas sueltas de la mochila.
function consumable(item,price=1){
 const {name,info,pack:count=1,type}=ITEMS[item]
 const group=type==='ammo'?'ammo':type==='special'?'special':'care'
 return {id:item,item,group,name,info,price,count,
  ...(group!=='special'&&{sellCount:2*count,sellPrice:1})}
}
export const OFFERS=[
 ...['light','heavy','shells','precision','bandage','medkit','vest','plate'].map(id=>consumable(id)),
 consumable('recovery',2),consumable('immunity',3)
]

// Arma, nuevo cargador, nueva óptica y precio de cada accesorio.
const variants=new Map()
const magnification=n=>String(n).replace('.',',')+'×'
for(const [weapon,mag,zoom,magPrice,scopePrice] of [
 ['pistol',18,2,36,42],['smg',45,2.5,60,54],['rifle',45,3,78,72],
 ['marksman',22,4,72,84],['shotgun',9,1.75,48,36],['sniper',8,7,90,96]
]){
 const gun=ITEMS[weapon]
 const magazine=weapon+'-mag',scope=weapon+'-scope'
 OFFERS.push(
  {id:magazine,weapon,group:'upgrade',upgrade:'mag',count:1,price:magPrice,
   name:'Cargador ampliado · '+gun.name,info:'De '+gun.mag+' a '+mag+' disparos por cargador'},
  {id:scope,weapon,group:'upgrade',upgrade:'scope',count:1,price:scopePrice,
   name:'Mira '+magnification(zoom)+' · '+gun.name,info:'De '+magnification(gun.zoom)+' a '+magnification(zoom)+' de aumento'}
 )
 // Las cuatro combinaciones se construyen una sola vez. No se toca la
 // definición común del arma, ni cambia el número de balas ya cargadas.
 const scoped={...gun,zoom,info:gun.info.replace(/Mira \d+×/,'Mira '+magnification(zoom))}
 variants.set(weapon,{magazine,scope,options:[gun,{...gun,mag},scoped,{...scoped,mag}]})
}
// Las compras anteriores siguen equipadas hasta que se quiten expresamente.
export function activeUpgrades(user){
 const owned=user?.storeUpgrades??[],disabled=user?.disabledUpgrades
 return disabled?.length?owned.filter(id=>!disabled.includes(id)):owned
}

export function gunSpec(id,upgrades){
 const v=variants.get(id)
 if(!v||!upgrades?.length)return ITEMS[id]
 return v.options[(upgrades.includes(v.magazine)?1:0)+(upgrades.includes(v.scope)?2:0)]
}

export function stockError(p,offer,sell){
 if(sell){
  if(!offer.sellCount)return 'El tendero no compra este artículo.'
  if((p.bag?.[offer.item]??0)<offer.sellCount)return 'Necesitas '+offer.sellCount+' unidades en la mochila.'
 }else if(!offer.upgrade){
  if(!p.bag)return 'Solo disponible en Todos contra todos.'
  if((p.weight??load(p))+offer.count*ITEMS[offer.item].weight>CAPACITY+.0001)return 'No hay espacio suficiente en la mochila.'
 }
 return null
}

export function tradeError(p,offer,sell=false){
 if(!offer)return 'Artículo desconocido.'
 const problem=stockError(p,offer,sell)
 if(problem||sell)return problem
 if(offer.upgrade&&p.storeUpgrades?.includes(offer.id))return 'Ya tienes esta mejora.'
 if((p.coins??p.wallet??0)<offer.price)return 'No tienes suficientes monedas.'
 return null
}
