export const PEN_PRICE=3000
export const PIG_PRICE=500
export const PIG_LIMIT=20
export const PIG_AREA=2000 // m² de cobertura de purín por animal y día
export const CARE_DONE=15

// Una fecha por animal (máximo 20). Comprar un lote no rejuvenece a los
// anteriores ni vuelve a producir por los que ya comieron ese mismo día.
export function newPigFarm(id,day){
 return {id,day,rev:0,mask:0,attended:0,lastCare:[]}
}

// El día del alta o del último cuidado no cuenta como ausencia. Al empezar
// la jornada se cuentan solo días completos, aunque haya cambiado la hora.
export function dailyFarm(raw,today){
 const day=Math.max(today,raw.day),age=day-raw.day
 const lastCare=raw.lastCare.filter(last=>day-last-1<=3)
 const farm={...raw,lastCare,day,rev:raw.rev+age}
 if(age)farm.mask=farm.attended=0
 const lost=raw.lastCare.length-lastCare.length
 const missed=Math.max(0,day-1-Math.min(...lastCare))
 return {farm,lost,missed}
}

export function buyPigs(farm,quantity){
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity+farm.lastCare.length>PIG_LIMIT)
  return {error:'Elige cuántos gorrinos comprar. En el corral caben 20 en total.'}
 const lastCare=farm.lastCare.concat(Array(quantity).fill(farm.day))
 return {farm:{...farm,lastCare,mask:0,rev:farm.rev+1},cost:quantity*PIG_PRICE}
}

export function careForPigs(farm,index){
 if(!farm.lastCare.length)return {error:'No quedan gorrinos en tu corral. Habla con Josua para comprar más.'}
 if(!Number.isInteger(index)||index<0||index>=4)return {error:'Elige una tarea del corral.'}
 const bit=1<<index
 if(farm.mask&bit)return {error:'Ya has hecho esa tarea hoy.'}
 const next={...farm,mask:farm.mask|bit,rev:farm.rev+1}
 if(next.mask!==CARE_DONE)return {farm:next,produced:0}
 next.lastCare=farm.lastCare.map(()=>farm.day)
 next.attended=farm.lastCare.length
 return {farm:next,produced:(next.attended-farm.attended)*PIG_AREA}
}
