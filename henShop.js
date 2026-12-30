import {HEN_PRICE,HEN_LIMIT,FEED_PRICE} from './shared/henCare.js'
import {furniture} from './shared/furniture.js'
import {plots} from './shared/vega.js'
import {birdWait} from './shared/birdSales.js'
import {describe} from './shared/birds.js'
import {henArt} from './henArt.js'

const money=n=>n.toLocaleString('es-ES')+' monedas'
export function henShop(body,p,{request,active,status,leave,now}){
 body.className='henShop'
 let choice=0,amount=1
 body.innerHTML=`
 <div class="hsBanner">${henArt}<div><small>Axel · Parque de Angelón</small>
 <h3>Gallina ponedora</h3>
 <p>${money(HEN_PRICE)} por gallina. Elige a qué gallinero te las llevo.</p></div></div>
 <div class="hsStock"></div>
 <div class="hsOther"><button data-sell-bird hidden></button><button data-repeat>Repetir la lección</button></div>`
 const stock=body.querySelector('.hsStock'),sell=body.querySelector('[data-sell-bird]')
 const first=p.birdGear?.birds?.[0]
 if(first){
  const wait=birdWait(p,now())
  sell.hidden=false
  sell.disabled=!!wait
  sell.textContent=wait||'Vender a Axel · '+describe(first)+' · '+money(first.price)
  sell.onclick=()=>leave({type:'birdAct',op:'sell',id:first.id})
 }
 body.querySelector('[data-repeat]').onclick=()=>leave({type:'hensStart'})
 function paint(r){
  const {coops,coins,feed}=r
  if(!coops.length){
   const {level,cost}=furniture.coop
   stock.textContent='Coloca un gallinero en tu huerta antes de comprar. Puedes fabricarlo en la mesa desde el nivel '+level+' con '+cost+' de leña.'
   return
  }
  stock.innerHTML=`<label>Destino<select aria-label="Gallinero de destino"></select></label>
   <div class="hsCare"></div>
   <div class="hsAmount"><button data-less aria-label="Una menos">−</button><strong></strong>
   <button data-more aria-label="Una más">+</button><button data-max>Máx.</button>
   <button data-buy class="vgPrimary"></button></div>
   <p>En Súper M y el estanco tienes pienso a ${FEED_PRICE} monedas la ración. Echa una por gallina y renueva el agua a diario.</p>`
  const el=sel=>stock.querySelector(sel)
  const select=el('select'),less=el('[data-less]'),more=el('[data-more]'),max=el('[data-max]'),buy=el('[data-buy]')
  for(const [i,c] of coops.entries()){
   const t=plots.find(t=>t.id===c.plot)
   select.add(new Option(c.plot+' · Fila '+(Math.floor(c.cell/t.cols)+1)+', columna '+(c.cell%t.cols+1)+' · '+c.count+'/'+HEN_LIMIT,i))
  }
  choice=Math.min(choice,coops.length-1)
  select.selectedIndex=choice
  let limit
  function adjust(n){
   const c=coops[choice]
   limit=Math.min(HEN_LIMIT-c.count,Math.floor(coins/HEN_PRICE))
   amount=Math.min(Math.max(1,n),Math.max(1,limit))
   less.disabled=amount<=1
   more.disabled=max.disabled=amount>=limit
   buy.disabled=limit<1
   buy.textContent=limit<1?(c.count>=HEN_LIMIT?'Gallinero lleno':'Faltan monedas'):'Comprar · '+money(amount*HEN_PRICE)
   el('strong').textContent=String(amount)
   const tasks=c.mask===3?'Cuidados al día':c.missed?'Sin atender · '+c.missed+'/4 días completos':'Cuidados pendientes'
   el('.hsCare').textContent=(c.count?tasks+' · ':'')+c.eggs+' en el nido · Pienso en reserva × '+feed
  }
  select.onchange=()=>{choice=select.selectedIndex;adjust(1)}
  more.onclick=()=>adjust(amount+1)
  less.onclick=()=>adjust(amount-1)
  max.onclick=()=>adjust(limit)
  buy.onclick=()=>{
   const {plot,cell,rev}=coops[choice]
   transact({action:'buy',plot,cell,rev,woodRev:r.woodRev,quantity:amount})
  }
  adjust(amount)
 }
 async function transact(q){
  for(const button of body.querySelectorAll('button,select'))button.disabled=true
  status(q.action==='buy'?'Preparando las gallinas…':'Consultando tus gallineros…')
  let result
  try{result=await request({type:'hens',...q})}catch{}
  if(!active())return
  body.querySelector('[data-repeat]').disabled=false
  sell.disabled=!!birdWait(p,now())
  if(!result?.coops){
   stock.textContent='Vuelve a hablar con Axel para revisar tus gallineros.'
   return status(result?.error||'No se pudo confirmar la operación.',true)
  }
  amount=1
  paint(result)
  const bought=q.action==='buy'?(q.quantity===1?'Ya tienes una más':'Ya tienes '+q.quantity+' más')+' en '+q.plot+'. ':''
  status(result.error||bought+'Saldo · '+money(result.coins),!!result.error)
 }
 transact({action:'info'})
}
