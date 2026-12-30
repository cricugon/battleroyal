import {dailyFarm} from './pigCare.js'

export const HEN_PRICE=1000,HEN_LIMIT=20,FEED_PRICE=2
export const HEN_AREA=2000 // m² de gallinaza por gallina y día
export const EGG_MIN=5,EGG_MAX=10

export function henStock(raw){
 return {feed:raw?.feed??0,eggs:raw?.eggs??0,value:raw?.value??0}
}

// Se cuentan días completos de Madrid igual que en los corrales de Josua.
// Los huevos puestos siguen en el nido hasta que el dueño los recoge.
export function dailyCoop(raw,today){
 const result=dailyFarm(raw??{day:today,rev:0,mask:0,attended:0,lastCare:[],eggs:0,value:0},today)
 if(result.farm.day!==raw?.day)result.farm.fed=0
 return result
}

export function buyHens(farm,quantity){
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity+farm.lastCare.length>HEN_LIMIT)
  return {error:'Elige cuántas gallinas comprar. Caben '+HEN_LIMIT+' por gallinero.'}
 const lastCare=farm.lastCare.concat(Array(quantity).fill(farm.day))
 // Si llegan más después de repartir el pienso, solo faltan esas raciones.
 return {farm:{...farm,lastCare,mask:0,rev:farm.rev+1},cost:quantity*HEN_PRICE}
}

export function careForHens(farm,index,feed=0,random=Math.random){
 if(!Number.isInteger(index)||index<0||index>2)return {error:'Elige una tarea del gallinero.'}
 const count=farm.lastCare.length,next={...farm,rev:farm.rev+1}
 if(index===2){
  if(!farm.eggs)return {error:'Todavía no hay huevos en el nido.'}
  next.eggs=next.value=0
  return {farm:next,collected:farm.eggs,value:farm.value}
 }
 if(!count)return {error:'No quedan gallinas. Habla con Axel para comprar más.'}
 const bit=1<<index
 if(farm.mask&bit)return {error:'Ya has hecho esa tarea hoy.'}
 const used=index===0?count-farm.fed:0
 if(used>feed)return {error:'Necesitas '+used+(used===1?' ración':' raciones')+' de pienso. Lo venden en Súper M y en el estanco.'}
 if(index===0)next.fed=count
 next.mask|=bit
 if(next.mask!==3)return {farm:next,used}
 const laying=count-farm.attended
 next.lastCare=farm.lastCare.map(()=>farm.day)
 next.attended=count
 next.eggs+=laying
 for(let i=0;i<laying;i++)next.value+=EGG_MIN+Math.floor(random()*(EGG_MAX-EGG_MIN+1))
 return {farm:next,used,produced:laying*HEN_AREA}
}
