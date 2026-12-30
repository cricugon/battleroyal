import {julesStart} from './julesYard.js'

export const atJulesShop=p=>Math.hypot(p.x-julesStart.x,p.z-julesStart.z)<=2
const manualWork='Conduces tú o contratas a Jules por labor en tu parcela. Usará tus aperos y productos.'
export const tractors={
 sierra:{name:'Sierra 76',hp:76,manual:true,passMs:0,price:1500,description:'Puesto abierto y arco de seguridad. '+manualWork},
 vega:{name:'Vega 105',hp:105,manual:true,radio:true,passMs:0,price:2840,description:'Cabina acristalada con radio. '+manualWork},
 nava:{name:'Nava 145',hp:145,manual:false,passMs:6000,price:10000,description:'Cabina panorámica y ruedas dobles. Hace solo la labor que elijas.'}
}
export const tools={
 plow:{name:'Arado de vertedera',price:1045,description:'Abre los surcos. Hace falta antes de cada siembra.'},
 sow:{name:'Sembradora',price:1285,description:'Dosifica cebada, avena o trigo por toda la finca.'},
 tank:{name:'Cuba de purín',price:1375,description:'Reparte el purín de cerdo una vez sembrado el cereal.'},
 spreader:{name:'Esparcidor',price:1195,description:'Distribuye la gallinaza. Con ella se obtiene la mayor cosecha.'},
 harvest:{name:'Segadora de cereal',price:1495,description:'Corta y recoge el grano maduro. Jules te lo compra en la finca.'}
}

// El reloj del juego transcurre en tiempo real. El plazo comienza al sembrar.
// «grain» es el ingreso bruto por hectárea con purín.
export const cereals={
 barley:{name:'Cebada',seed:103,minutes:18*60,grain:1211},
 oats:{name:'Avena',seed:197,minutes:21*60,grain:1543},
 wheat:{name:'Trigo',seed:293,minutes:24*60,grain:1875}
}
export const fertilizers={
 pig:{name:'Purín de cerdo',cost:100,bonus:0,tool:'tank'},
 poultry:{name:'Gallinaza',cost:150,bonus:94,tool:'spreader'}
}
export const supplies={}
for(const [id,c] of Object.entries(cereals)){
 supplies[id]={name:c.name,price:c.seed,description:'Semilla para la sembradora. Madura en '+c.minutes/60+' h.'}
}
for(const [id,a] of Object.entries(fertilizers)){
 supplies[id]={name:a.name,price:a.cost,description:'Se aplica con '+tools[a.tool].name.toLowerCase()+' antes de que madure el cereal.'}
}

// Se guardan metros cuadrados de cobertura, suficientes para las parcelas
// irregulares sin tener que comprar hectáreas completas o arrastrar decimales.
export const supplyCost=(price,area)=>Math.ceil(price*area/10000)
export const stockLimit=200000
export const orderLimit=40000
export function normalizeGear(raw){
 const owned=(list,catalog)=>Object.keys(catalog).filter(id=>Array.isArray(list)&&list.includes(id))
 const models=owned(raw?.tractors,tractors),stock={}
 for(const id of Object.keys(supplies)){
  const area=raw?.stock?.[id]
  if(Number.isSafeInteger(area)&&area>0)stock[id]=area
 }
 return {rev:Number.isSafeInteger(raw?.rev)?raw.rev:0,tractors:models,tools:owned(raw?.tools,tools),
  selected:models.includes(raw?.selected)?raw.selected:models[0]??null,stock}
}

export function shopOrder(previous,q){
 const gear=normalizeGear(previous)
 const {action,item,area}=q
 if(typeof item!=='string')return {error:'Elige un artículo de Jules.'}
 let cost=0,label
 if(action==='select'){
  if(!gear.tractors.includes(item))return {error:'Primero tienes que comprar ese tractor.'}
  if(gear.selected===item)return {error:'Ese tractor ya está seleccionado.'}
  gear.selected=item
  label='Elegir '+tractors[item].name
 }else if(action!=='buy')return {error:'Elige una operación de la tienda.'}
 else if(Object.hasOwn(supplies,item)){
  if(!Number.isSafeInteger(area)||area<1||area>orderLimit)return {error:'Elige una superficie válida de hasta 4 ha.'}
  const quantity=(gear.stock[item]??0)+area
  if(quantity>stockLimit)return {error:'Puedes guardar hasta 20 ha de cada producto.'}
  gear.stock[item]=quantity
  cost=supplyCost(supplies[item].price,area)
  label=supplies[item].name+' · '+area+' m²'
 }else{
  const model=Object.hasOwn(tractors,item)
  if(!model&&!Object.hasOwn(tools,item))return {error:'Jules no vende ese artículo.'}
  const list=model?gear.tractors:gear.tools
  if(list.includes(item))return {error:'Ya tienes esa máquina.'}
  const product=(model?tractors:tools)[item]
  list.push(item)
  if(model)gear.selected=item
  cost=product.price
  label=product.name
 }
 gear.rev++
 return {gear,amount:cost?-cost:0,label}
}
