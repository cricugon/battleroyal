import {cropChoices,cropStage,passMs,cereals,fertilizers,yieldQuote} from './shared/navaCrops.js'
import {tractors,supplies} from './shared/navaShop.js'
import {navigate} from './gamepadMenu.js'
import {atEntry} from './shared/vegaTravel.js'

function option(body,title,detail,click){
 const button=document.createElement('button')
 const strong=document.createElement('strong'),small=document.createElement('span')
 strong.textContent=title
 small.textContent=detail
 button.append(strong,small)
 button.onclick=click
 body.append(button)
 return button
}
export function destinations(body,p,travel){
 body.className='navaOptions'
 if(atEntry(p)){
  option(body,'Robledo','Volver al camino del cementerio',()=>travel('town'))
  option(body,'La Nava','Entrar por el extremo de la Vega',()=>travel('navaEnd'))
 }else{
  option(body,'La Nava','Secanos de Jules · Camino de las veinte parcelas',()=>travel('nava'))
  option(body,'La Vega','Viaje directo · Sin pasar por la Nava',()=>travel('vega'))
 }
}

const labels={fallow:'Tierra por labrar',plowed:'Tierra labrada',sown:'Siembra sin abonar',fed:'Cereal creciendo',harvestable:'Cereal maduro',harvested:'Grano recogido'}
const numbers=new Intl.NumberFormat('es-ES',{useGrouping:'always',maximumFractionDigits:4})
const num=n=>numbers.format(n)
const ha=area=>num(area/10000)+' ha'
function remaining(ms){
 const minutes=Math.ceil(ms/60000)
 return (minutes>=60?Math.floor(minutes/60)+' h ':'')+(minutes%60?minutes%60+' min':'')
}
const commission=(rent,gross)=>Math.round(gross*(rent?.percent??0)/100)
function outcome(plot,crop,feed,fees,rent){
 const quote=yieldQuote(plot,crop,feed)
 const share=commission(rent,quote.gross)
 return 'Venta '+num(quote.gross)+(share?' · Rento −'+num(share):'')+' · '+(rent?'Margen ':'Beneficio ')+num(quote.net-fees-share)
}

export function workSecano(plot,p,{panel,request,finish,status,message,now,travel}){
 const body=panel('Parcela '+plot.id,'La Nava · '+ha(plot.area))
 body.className='navaOptions navaWork'
 const alive=()=>body.isConnected&&body.closest('dialog[open]')
 function offerReturn(){
  if(travel)option(body,'Volver a Robledo','Viaje directo al camino del cementerio',async()=>{
   if(body.inert||!alive())return
   body.inert=true
   try{await travel('town')}finally{body.inert=false}
  }).dataset.action='return'
 }
 let gear,f,timer,coins,paused,rent
 body.onkeydown=e=>{
  const key={ArrowDown:'down',ArrowUp:'up'}[e.key]
  if(key){e.preventDefault();navigate(body.closest('dialog'),key)}
 }
 function paint(){
  if(!alive())return
  clearTimeout(timer)
  const time=now(),stage=cropStage(f,time),model=tractors[gear.selected],fees=f.fees??0
  const h=document.createElement('h3')
  h.textContent=[cereals[f.cereal]?.name,labels[stage]].filter(Boolean).join(' · ')
  const equipment=document.createElement('div')
  equipment.className='navaRig'
  equipment.textContent=model?model.name+' · '+model.hp+' CV · '+(model.manual?'Manual'+(model.radio?' con radio':''):'Automático · '+model.passMs/1000+' s'):'Sin tractor en propiedad'
  body.replaceChildren(h,equipment)
  if(fees)equipment.textContent+=' · Jornales del cultivo '+num(fees)
  if(rent){
   const terms=document.createElement('div')
   terms.className='navaRig'
   terms.textContent='Rento de '+rent.owner+' · '+rent.percent+' % de la venta'+(rent.daily?' · Cuota aparte de '+num(rent.daily)+' al día':'')
   body.append(terms)
  }
  const left=f.since+passMs(f)-time
  if(left>0){
   status((f.tool==='sell'?'Jules está recogiendo el grano':f.hired?'Jules está trabajando':'Tractor trabajando')+' · '+Math.ceil(left/1000)+' s')
   timer=setTimeout(paint,Math.min(1000,left+30))
   return
  }
  const choices=cropChoices(plot,f,time,gear)
  if(stage==='sown'||stage==='fed'){
   const clock=document.createElement('p')
   clock.className='navaTime'
   body.append(clock)
   const countdown=()=>{
    if(!alive()||!clock.isConnected)return
    const ms=f.readyAt-now()
    if(ms<=0)return paint()
    clock.textContent='Para la cosecha · '+remaining(ms)
    timer=setTimeout(countdown,Math.min(ms+40,30000))
   }
   if(f.readyAt)countdown()
   else clock.textContent='Elige cómo continuar para iniciar el crecimiento.'
  }
  if(stage==='harvestable'||stage==='harvested'||stage==='fed'){
   const result=document.createElement('p')
   result.textContent=(fertilizers[f.fertilizer]?.name||'Sin abono')+' · '+outcome(plot,f.cereal,f.fertilizer,fees,rent)
   result.className='navaIncome'
   body.append(result)
  }
  if(!choices.length){
   offerReturn()
   status('El cultivo sigue creciendo aunque estés desconectado.')
   return
  }
  for(const c of choices){
   const id=c.choice,product=supplies[id]
   let title=c.label,detail
   if(c.action==='plow')detail='Arado de vertedera · Prepara la tierra para la siembra.'
   if(c.action==='sow')detail=cereals[id].minutes/60+' h · '+outcome(plot,id,'pig',fees,rent)+' con purín'
   if(c.action==='feed'){
    const none=id==='none'
    detail=(none?'Mitad del margen antes de jornales':id==='pig'?'Cuba de purín':'Esparcidor')+' · '+outcome(plot,f.cereal,id,fees,rent)
   }
   if(c.action==='harvest')detail='Segadora · Guarda el grano aquí hasta que decidas vender.'
   if(c.action==='sell'){
    const share=commission(rent,c.amount)
    title='Vender a Jules · +'+num(c.amount-share)+' monedas'
    detail=share?'Jules recoge el grano aquí. Del total, '+num(share)+' monedas van al dueño.':'Jules viene aquí a por la cosecha. Después podrás volver a labrar.'
   }
   if(product){
    const have=gear.stock[id]||0
    detail+='\nReservas para '+ha(have)+' · Necesitas '+ha(plot.area)
    if(!c.error)detail+=' · Ya pagado'
   }
   if(c.error)detail+='\nFalta · '+c.required.join(' · ')
   const resume=paused?.action===c.action&&paused.choice===id
   const manual=(resume?'Continuar al '+paused.percent+' %':'Conducir')+' · '+title
   const btn=option(body,c.manual?manual:title,detail,()=>submit(c))
   btn.dataset.action=c.action
   if(id)btn.dataset.choice=id
   btn.disabled=!!c.error
   if(c.manual&&!c.error){
    const short=coins<c.hireCost
    const hire=option(body,'Contratar a Jules · '+num(c.hireCost)+' monedas',
     short?'Te faltan '+num(c.hireCost-coins)+' monedas':title+' · Usa tu equipo',()=>confirmHire(c))
    hire.dataset.hire=c.action
    if(id)hire.dataset.choice=id
    hire.disabled=short
   }
  }
  offerReturn()
  const blocked=choices.every(c=>c.error)
  status(blocked?'Compra lo que te falta a Jules en el 21 de Cubillico.':
   stage==='sown'&&f.readyAt?'Puedes abonar hasta que madure. Si eliges «Dejar sin abono», ya no podrás abonar este cultivo.':
   stage==='sown'?'Elige abono o deja la parcela sin abonar para que empiece a crecer el cereal.':
   stage==='harvested'?'El precio es por toda la cosecha. No necesitas transportarla.':
   stage==='plowed'?'El beneficio descuenta la semilla, el purín y los jornales ya pagados.':
   model?.manual?'Conduce por las flechas o paga a Jules para que haga solo esta labor.':
   'Tu tractor hace la labor automáticamente y sin jornal.')
 }
 function confirmHire(c){
  clearTimeout(timer)
  const h=document.createElement('h3'),summary=document.createElement('p')
  h.textContent='Contratar a Jules · '+c.label
  const fees=(f.fees??0)+c.hireCost
  summary.className='navaIncome'
  summary.textContent='Saldo '+num(coins)+' − '+num(c.hireCost)+' = '+num(coins-c.hireCost)+' monedas'
  body.replaceChildren(h,summary)
  const crop=c.action==='sow'?c.choice:f.cereal
  if(crop){
   const estimate=document.createElement('p')
   const feed=c.action==='sow'?'pig':c.action==='feed'?c.choice:f.fertilizer
   estimate.textContent=outcome(plot,crop,feed,fees,rent)+(c.action==='sow'?' con purín':'')+' · Ya se descuentan '+num(fees)+' en jornales'
   body.append(estimate)
  }
  option(body,'Pagar '+num(c.hireCost)+' monedas','Jules hace esta labor con tu tractor y tus aperos.',()=>submit(c,true)).dataset.pay=c.action
  const back=option(body,'Volver','Elegir otra opción',paint)
  back.focus()
  status('El jornal cubre toda la parcela. Si le encargas todas las labores, te quedará menos de la mitad del beneficio.')
 }
 async function submit(c,hire=false){
  if(body.inert||!alive()||c.error)return
  clearTimeout(timer)
  body.inert=true
  status(c.action==='sell'?'Llamando a Jules…':'Confirmando la labor…')
  try{
   const r=await request({type:'navaField',plot:plot.id,action:c.action,choice:c.choice,hire,rev:f.rev,gearRev:gear.rev})
   if(!alive())return
   if(r.field)f=p.navaFields[plot.id]=r.field
   if(r.gear)gear=r.gear
   if(r.coins!=null)coins=r.coins
   if(r.field)paused=r.paused
   if(r.error){paint();status(r.error,true);return}
   finish()
   message(c.action==='sell'?'Jules te ha pagado '+num(r.amount)+' monedas'+(r.commission?' · Rento del dueño '+num(r.commission):''):
    r.manual?'Recorre las flechas de la parcela':hire?'Jules · '+c.label+' · −'+num(-r.amount)+' monedas':
    c.label+(c.field.passMs?' · '+c.field.passMs/1000+' s':''))
  }catch{if(alive())status('Abre de nuevo la parcela para confirmar la labor.',true)}
  finally{body.inert=false}
 }
 status('Consultando tu tractor, aperos y existencias…')
 request({type:'navaField',plot:plot.id}).then(r=>{
  if(!alive())return
  if(r.error||!r.field||!r.gear)return status(r.error||'No se pudo consultar la parcela.',true)
  gear=r.gear
  rent=r.rent
  coins=r.coins
  paused=r.paused
  f=p.navaFields[plot.id]=r.field
  paint()
 }).catch(()=>{if(alive())status('No se pudo consultar tu equipo. Vuelve a abrir la parcela.',true)})
}
