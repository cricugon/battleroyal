export const cereals={
 barley:{name:'Cebada',seed:25,minutes:60,grain:85},
 oats:{name:'Avena',seed:34,minutes:100,grain:125},
 wheat:{name:'Trigo',seed:48,minutes:150,grain:175}
}
export const fertilizers={
 pig:{name:'Purín de cerdo',cost:10,bonus:0},
 poultry:{name:'Gallinaza',cost:18,bonus:15}
}
export const PASS_MS=10000
const perHa=(plot,rate)=>Math.round(plot.area*rate/10000)
export const cropStage=(f,now)=>f.stage==='fed'&&now>=f.readyAt?'harvestable':f.stage??'fallow'
export function cropChoices(plot,f,now){
 const cereal=cereals[f.cereal]
 if(f.since+PASS_MS>now)return []
 switch(cropStage(f,now)){
  case 'fallow':return [{action:'plow',label:'Labrar con el tractor',amount:0,field:{stage:'plowed'}}]
  case 'plowed':return Object.entries(cereals).map(([id,c])=>({
   action:'sow',choice:id,label:'Sembrar '+c.name.toLowerCase(),amount:-perHa(plot,c.seed),
   hint:c.minutes+' min · Cosecha desde '+perHa(plot,c.grain)+' monedas',field:{stage:'sown',cereal:id}
  }))
  case 'sown':return Object.entries(fertilizers).map(([id,a])=>({
   action:'feed',choice:id,label:a.name,amount:-perHa(plot,a.cost),
   hint:'Cosecha de '+perHa(plot,cereal.grain+a.bonus)+' monedas',
   field:{stage:'fed',cereal:f.cereal,fertilizer:id,readyAt:now+cereal.minutes*60000}
  }))
  case 'harvestable':return [{action:'harvest',label:'Cosechar y vender '+cereal.name.toLowerCase(),
   amount:perHa(plot,cereal.grain+fertilizers[f.fertilizer].bonus),field:{}}]
  default:return []
 }
}
