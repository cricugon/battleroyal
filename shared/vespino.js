// El taller está en la era de Cubillico, junto al tractor que se presta para la Nava.
export const bikeShopSpot={x:251.65,z:-882.35}
export const atBikeShop=p=>Math.hypot(p.x-bikeShopSpot.x,p.z-bikeShopSpot.z)<=2
export const canSeeBikeShop=p=>!!(p.hasVespino&&p.vegaOwned?.length&&!p.team&&!p.bot)
export const bikeColors={
 red:{name:'Rojo',hex:0xd3291e,price:35},
 blue:{name:'Azul',hex:0x1762ab,price:35},
 black:{name:'Negro',hex:0x22242c,price:35},
 cream:{name:'Marfil',hex:0xffeac3,price:35},
 mint:{name:'Verde agua',hex:0x49b9a2,price:35},
 orange:{name:'Naranja',hex:0xf16a20,price:35},
 yellow:{name:'Amarillo',hex:0xffc72b,price:35},
 plum:{name:'Berenjena',hex:0x773f82,price:35}
}
export const bikeParts={
 carb:{name:'Carburador',description:'Ganas 15 km/h de punta y un 10 % de aceleración.',price:145,category:'motor'},
 plug:{name:'Bujía de alto rendimiento',description:'Da un 15 % más de aceleración al salir.',price:45,category:'motor'},
 variator:{name:'Variador deportivo',description:'Ganas 25 km/h de punta y un 10 % de aceleración.',price:195,category:'motor'},
 tyres:{name:'Neumáticos de carretera',description:'Mejor agarre al girar y al frenar.',price:95,category:'handling'},
 shocks:{name:'Amortiguadores traseros',description:'Un 15 % más de manejo en las curvas.',price:115,category:'handling'},
 brakes:{name:'Zapatas de freno',description:'Un 25 % más de frenada.',price:65,category:'handling'},
 seat:{name:'Asiento clásico',description:'Tapizado marrón para darle un aire de época.',price:55,category:'style'},
 screen:{name:'Cúpula corta',description:'Un pequeño parabrisas transparente sobre el faro.',price:70,category:'style'},
 rims:{name:'Llantas de aleación',description:'Un toque deportivo en las dos ruedas.',price:85,category:'style'}
}
export function bikeStats(parts=[]){
 const has=id=>parts.includes(id)
 const carb=has('carb'),variator=has('variator'),tyres=has('tyres')
 return {speed:50+15*carb+25*variator,accel:(100+10*carb+15*has('plug')+10*variator)/100,
  handling:(100+20*tyres+15*has('shocks'))/100,braking:(100+10*tyres+25*has('brakes'))/100}
}

export function normalizeBike(vespino,raw){
 const color=Object.hasOwn(bikeColors,vespino)?vespino:'red'
 const owned=(list,key)=>Array.isArray(list)&&list.includes(key)
 const colors=Object.keys(bikeColors).filter(id=>id===color||owned(raw?.colors,id))
 const parts=Object.keys(bikeParts).filter(id=>owned(raw?.parts,id))
 const installed=parts.filter(id=>owned(raw?.installed,id))
 return {rev:Number.isSafeInteger(raw?.rev)?raw.rev:0,color,colors,parts,installed}
}

export function bikeOrder(previous,{action,item,rev}){
 const garage=normalizeBike(previous.color,previous)
 if(garage.rev!==rev)return {error:'Tu Vespino ha cambiado. Revisa el taller.'}
 const paint=action==='paint'
 const catalog=paint?bikeColors:bikeParts
 if(typeof item!=='string'||!Object.hasOwn(catalog,item)||!['paint','install','remove'].includes(action))
  return {error:'Elige una pieza o un color del taller.'}
 const {price,name}=catalog[item]
 const owned=paint?garage.colors:garage.parts
 const equipped=paint?garage.color===item:garage.installed.includes(item)
 const remove=action==='remove'
 if(equipped!==remove)return {error:remove?'Esa pieza no está montada.':'Ya lo llevas puesto.'}
 const amount=owned.includes(item)?0:-price
 if(amount)owned.push(item)
 if(paint)garage.color=item
 else if(remove)garage.installed=garage.installed.filter(id=>id!==item)
 else garage.installed.push(item)
 garage.rev++
 return {garage,amount,label:(paint?'Pintura · ':remove?'Quitar · ':'Montar · ')+name}
}
