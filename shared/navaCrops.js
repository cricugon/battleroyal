import {cereals,fertilizers,tractors,tools,supplies,supplyCost,normalizeGear} from './navaShop.js'
export {cereals,fertilizers}

export const PASS_MS=10000
// Jornal por hectárea. El arado se contrata antes de elegir cereal.
const wages={barley:140,oats:175,wheat:210}
export const passMs=f=>f?.passMs??PASS_MS
export function cropStage(f,now){
 if((f.stage==='fed'||f.stage==='sown')&&now>=f.readyAt)return 'harvestable'
 return f.stage??'fallow'
}

// Sin abono se recupera el coste de siembra y la mitad del margen que
// dejaría el purín. Nunca se reduce a la mitad el importe bruto de venta.
export function yieldQuote(plot,cereal,fertilizer='none'){
 const c=cereals[cereal],a=fertilizers[fertilizer],area=plot.area
 const seed=supplyCost(c.seed,area),cost=a?supplyCost(a.cost,area):0
 const withPig=Math.round(c.grain*area/10000)-seed-supplyCost(fertilizers.pig.cost,area)
 const gross=a?Math.round((c.grain+a.bonus)*area/10000):seed+Math.round(withPig/2)
 return {seed,cost,gross,net:gross-seed-cost}
}

export function cropChoices(plot,f,now,inventory){
 if(f.since+passMs(f)>now)return []
 const gear=normalizeGear(inventory)
 const model=gear.selected
 const cereal=cereals[f.cereal]
 function work(action,tool,label,field,choice){
  const task={action,label,amount:0,field:{...field,model,passMs:tractors[model]?.passMs??PASS_MS}}
  if(tractors[model]?.manual){
   task.manual=true
   const rate=action==='plow'?125:wages[action==='sow'?choice:f.cereal]+(action==='feed'?20:0)
   task.hireCost=supplyCost(rate,plot.area)
  }
  if(choice)task.choice=choice
  const required=task.required=[]
  if(!model)required.push('tractor')
  if(!gear.tools.includes(tool))required.push(tools[tool].name)
  const stock=gear.stock[choice]??0
  if(choice&&stock<plot.area)required.push(supplies[choice].name+' para '+(plot.area-stock).toLocaleString('es-ES')+' m²')
  if(required.length)task.error='Te falta '+required.join(' · ')+'. Pásate por casa de Jules en Cubillico.'
  else if(choice){
   task.gear={...gear,rev:gear.rev+1,stock:{...gear.stock,[choice]:stock-plot.area}}
  }
  return task
 }
 switch(cropStage(f,now)){
  case 'fallow':return [work('plow','plow','Labrar con el tractor',{stage:'plowed'})]
  case 'plowed':return Object.entries(cereals).map(([id,c])=>
   work('sow','sow','Sembrar '+c.name.toLowerCase(),{stage:'sown',cereal:id,readyAt:now+c.minutes*60000},id))
  case 'sown':{
   // Antes de la tienda el reloj se ponía en marcha al abonar. Conservar
   // las siembras antiguas y permitirles iniciar el plazo también sin abono.
   const base={stage:'fed',cereal:f.cereal,readyAt:f.readyAt??now+cereal.minutes*60000}
   const choices=Object.entries(fertilizers).map(([id,a])=>
    work('feed',a.tool,a.name,{...base,fertilizer:id},id))
   choices.push({action:'feed',choice:'none',label:'Dejar sin abono',amount:0,field:{...base,fertilizer:'none',passMs:0}})
   return choices
  }
  case 'harvestable':return [work('harvest','harvest','Cosechar '+cereal.name.toLowerCase(),
   {stage:'harvested',cereal:f.cereal,fertilizer:f.fertilizer??'none'})]
  case 'harvested':return [{action:'sell',label:'Vender '+cereal.name.toLowerCase()+' a Jules',
   amount:yieldQuote(plot,f.cereal,f.fertilizer).gross,field:{passMs:PASS_MS}}]
  default:return []
 }
}
