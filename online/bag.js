import {silhouettes} from './weaponPaths.js'
import {skinIcon} from './skinIcon.js'
import {ITEMS,bagCapacity,pickupPlan,rate,KNIFE_SLOT,baitRequirement} from '../shared/catalog.js'
import {gunSpec} from '../shared/store.js'
import {huntOffers} from '../shared/hunting.js'
import {baitError} from '../shared/huntBait.js'
import {fishOffers} from '../shared/fish.js'
import {cageIcon,birdPortrait} from '../birdIcon.js'
import {birdRelease} from '../birdRelease.js'
import {describe as birdLabel} from '../shared/birds.js'
import {furniture,furniturePrice} from '../shared/furniture.js'
import {illustration} from './woodArt.js'
import {axeOffer,chainsawOffer} from '../shared/farmStock.js'
import {cuttingTool} from '../shared/woodLesson.js'
import {navigate} from '../gamepadMenu.js'

const icons={
 trophies:'<path d="M5 8v-5m0 4L2 4m3 1 3-3M19 8v-5m0 4 3-3m-3 1-3-3M5 8l5 4m9-4-5 4M8 11l1 7 3 3 3-3 1-7-4-2z"/><path d="M10 15h1m2 0h1"/>',
 boarBait:'<path d="M5 19Q2 13 9 5Q15 0 19 5T17 15Q10 22 5 19Zm3-10 7 7M11 5l8 7M6 13l5 5M7 17 18 5M3 9q0 11 7 12Q18 19 21 13"/>',
 deerBait:'<path d="M12 8C1 2 2 17 8 21c2 1 3-.5 4-.5s3 1.5 5 .5C22 17 23 3 12 8Zm0 0c0-4-1-5-3-6m4 4c0-3 3-4 6-4-1 3-3 4-6 4ZM7 11q-1 1-1 3"/>',
 lynxBait:'<path d="M3 22 16 8m-9 9Q4 6 19 2l2 1-2 8-4 1 2 1q-3 5-10 4Z"/>',
 axe:'<path d="m3 20 11-14 2 2L5 22zM11 4l2-2 5 4 4 1q-1 6-6 8l-1-5zM15 12q4-1 5-5"/>',
 pickaxe:'<path d="m3 20 11-13 2 2L5 22zM4 3q7-2 13 4 6 6 4 13l-6-10-2-2z"/>',
 stone:'<path d="M2 16 6 8l7-5 7 6 2 8-7 4-9-1zM6 8l8 3 6-2m-6 2 1 10M2 16l7-1 5-4"/>',
 chainsaw:'<g transform="rotate(-25 12 12)" stroke-width="1.5"><path d="M4 10h7l1 2v5H4zM4 11H2l-1 5h3m2-6V7h4v3m2 2V8M6.5 13v1m2-1v1M12 12h8a2 2 0 0 1 0 4h-8m3-4v-1m3 1v-1m-3 5v1m3-1v1"/><path d="M15 14h5" stroke-width=".8"/></g>',
 eggs:'<path d="M12 2C7 2 4 11 4 14a8 8 0 1 0 16 0c0-3-3-12-8-12Zm-2 5q-2 2-2 5"/>',
 feed:'<path d="m8 3 2 4c-9 10-7 14 2 14s11-4 2-14l2-4-4 1Zm0 4h8m-4 12V9m0 8-3-3m3 1 3-3"/>',
 logs:'<circle cx="6" cy="17" r="3.5"/><circle cx="13" cy="17" r="3.5"/><circle cx="9.5" cy="11" r="3.5"/><path d="M4 14l3-2m0-4 7-5q6-2 6 4m-5 13 6-5q4-6-3-7l-6 5"/>',
 fishingRod:'<path d="M2 22l6-8 1.8 1.4-6 7Zm7-7.5Q15 3 21 3v10m-9-3-1.6-1m5.4-2.6-1.2-1.5M13 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm8-5v4a2 2 0 0 1-4 0v-2l1.5 1"/>',
 bait:'<path d="M14 4a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 0 1 3.4 0ZM12.3 6v3m0 5v3a4.5 4.5 0 0 0 9 0v-4l-3 3M5 19c-6-4 0-11 5-7 5 4 11-2 7-5-3-2-4 4-1 3M3.3 15l1 0m3-4-.4 1.1"/>',
 trap:'<path d="M5 8 12 2l7 6M4 8v11m16 0V8M4 13q8 4 16 0M4 19q8 4 16 0M9 10v10m6-10v10"/><ellipse cx="12" cy="8" rx="8" ry="2"/>',
 liver:'<path d="M11 6C7 6 3 8 2 15q0 7 6 4l5-4q9-2 9-6 0-3-7-3ZM12 6q-2 4 1 9M6 13l1-2"/>',
 crayfish:'<path d="M9 10q3-5 6 0l-1 8 2 3H8l2-3Zm1 4h4m-4 3h4M9 12 5 8C1 8 1 4 4 2l1 3 2-2q2 3-2 5m10 4 4-4c4 0 4-4 1-6l-1 3-2-2q-2 3 2 5M9 14l-4-1-2 2m12-1 4-1 2 2M9 16l-4 2m10-2 4 2M11 7l-1-4m3 4 1-4"/>',
 fish:'<path d="M7 12Q14 2 22 12Q14 22 7 12L2 16V8Z M16 8Q13 12 16 16M11 8l2-3 3 2"/><circle fill="currentColor" stroke="none" cx="18" cy="11.5" r="1"/>',
 fists:'<path fill="currentColor" stroke="none" d="M3 9V5a1.8 1.8 0 0 1 3.6 0v3.5H7.7V3a1.8 1.8 0 0 1 3.6 0v5.5h1.1V3.8a1.8 1.8 0 0 1 3.6 0V10h1V6a1.8 1.8 0 0 1 3.6 0v6.8L17 18v4H6v-4l-3.8-5.8a1.8 1.8 0 0 1 1.6-2.7h7.6c.2 2-1.6 3.1-3.8 3.1H6.1l1 1.2h1.8c1.6 0 3 1 3.4 2.8h1.3c-.2-1.6-1-2.8-2.3-3.6 1.2-.8 1.6-1.8 1.6-3H16v1.4H3Z"/>',
 knife:'<path fill="currentColor" stroke="none" d="m1 20 7-7-1.7-1.7 1.5-1.6 1.7 1.6L22.8 1c-.6 5-3 9-6.2 11.6l-3.5 2.8 1.5 1.6-1.6 1.5-2.7-2.7-7 7Z"/>',
 pack:'<path d="M9 5V3h6v2M5 10c0-7 14-7 14 0v11H5zM8 21v-7h8v7M8 10h8M3 13v6m18-6v6"/>',
 sales:'<path d="M3 3h9l10 10-9 9L3 12Z"/><circle cx="8" cy="8" r="1.5"/>',
 cross:'<path d="m6 6 12 12M6 18 18 6"/>',
 drop:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 heart:'<path d="M12 21 3.8 12C-1 6 7 0 12 6c5-6 13 0 8.2 6Z" fill="currentColor" stroke="none"/>',
 shield:'<path d="M12 2c2 2 5 3 9 3v5c0 5-4 9-9 12-5-3-9-7-9-12V5c4 0 7-1 9-3Z" fill="currentColor" stroke="none"/>',
 empty:'<path d="m4 8 8-4 8 4v9l-8 4-8-4ZM4 8l8 4 8-4m-8 4v9M8 6l8 4"/>',
 ground:'<path d="M4 17h4l2 2h4l2-2h4M5 17l3-6h8l3 6M12 3v5m-3-3 3 3 3-3"/>',
 plate:'<path d="M12 2 4 5v7c0 4 5 9 8 10 3-1 8-6 8-10V5ZM8 9l4-2 4 2m-8 4 4-2 4 2"/>',
 vest:'<path d="M8 3H5v4l-2 4 2 10h14l2-10-2-4V3h-3c0 5-8 5-8 0ZM6 13h12M6 17h12m-9-4v4m6-4v4"/>',
 medkit:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M9 6V3h6v3m-3 4v7m-3.5-3.5h7"/>',
 recovery:'<path d="M12 2 3 5v6c0 5 5 9 9 11 4-2 9-6 9-11V5zM8 11h8m-4-4v8" stroke-width="2"/>',
 cigarette:'<path d="M2 14h17v4H2zm5 0v4m15-4v4M17 11c0-3-4-2-4-6m8 6c1-5-5-4-4-9"/>',
 cigar:'<g transform="rotate(-18,12,12)"><path d="M4 10h16v6H4a3 3 0 0 1 0-6Zm3 0v6m4-6v6m12-6v6M20 7c1-3-4-2-3-6"/><path d="M8 11h2v4H8z" fill="currentColor"/></g>',
 immunity:'<path d="M12 2 3 5v6c0 5 5 9 9 11 4-2 9-6 9-11V5z"/><path d="m14 5-7 8h4l-1 5 7-9h-4z" fill="currentColor" stroke="none"/>',
 bandage:'<g transform="rotate(-45,12,12)"><rect x="1" y="8" width="22" height="8" rx="4"/><path d="M9 8v8m6-8v8m-9-5v.1M6 13v.1M18 11v.1M18 13v.1"/></g>',
 light:'<path d="M4 21V8L6 4l2 4v13Zm8 0V8l2-4 2 4v13ZM4 10h4m4 0h4M3 18h6m2 0h6"/>',
 heavy:'<path d="M4 21V11l1-2V6l2-4 2 4v3l1 2v10Zm10 0V11l1-2V6l2-4 2 4v3l1 2v10ZM4 18h6m4 0h6"/>',
 shells:'<path d="M4 5h6v16H4zm10 0h6v16h-6zM3 17h8m2 0h8M3 21h8m2 0h8"/>',
 precision:'<path d="M8 21V12l2-3V6l2-5 2 5v3l2 3v9Zm0-3h8m-6-9h4"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
}
export {icon as itemIcon}

export const cotoNote=lot=>lot.fee?'Coto '+lot.coto.plot+' · 30 % descontado (−'+lot.fee+')':''
export const pickupRequirement=(item,me={})=>ITEMS[item]?.type==='lure'?baitRequirement(me,item):item==='crayfish'||item==='liver'?'Completa «El rey del río»':
 item==='fish'||item==='bait'?'Completa «El negocio del sedal»':'Completa «Doce puntas»'
function icon(id,skin){
 if(skin)return skinIcon(id,skin)
 const gun=Object.hasOwn(silhouettes,id)&&silhouettes[id]
 if(gun)return '<svg class="bg-weapon" viewBox="0 0 '+(id==='pistol'?98:144)+' 42" aria-hidden="true"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="'+gun+'"/></svg>'
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(Object.hasOwn(icons,id)?icons[id]:icons.empty)+'</svg>'
}
const number=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
export const reachText=def=>number.format(def.range)+' m'
// Both HUDs use the same trigger for guns, bare hands and the knife.
export function attackControls(id,def=ITEMS[id]){
 const melee=def.type==='melee'
 const trigger=document.getElementById('trigger')
 trigger.setAttribute('aria-label',melee?id==='knife'?'Atacar con cuchillo':'Dar un puñetazo':'Disparar')
 trigger.innerHTML=melee?icon(id):'◎'
 document.getElementById('gun').classList.toggle('melee',melee)
 const zoom=document.getElementById('zoom')
 zoom.hidden=melee
 zoom.setAttribute('aria-label',melee?'Apuntar':'Apuntar · '+number.format(def.zoom)+'×')
 document.getElementById('reload').hidden=melee
 const bars=document.getElementById('bars')
 bars.innerHTML='<i></i>'.repeat(def.mag||0)
 // Hasta 45 segmentos en los cargadores ampliados, también en móvil.
 bars.style.gap=def.mag>30?'1px':''
 const label=def.name+(def.zoom!==ITEMS[id].zoom?' · '+number.format(def.zoom)+'×':'')
 document.getElementById('weaponName').textContent=label
 return label
}
const kg=n=>number.format(n)+' kg'
const box=(n,min=0,max=100)=>Math.min(max,Math.max(min,n))
const supplies=['boarBait','deerBait','lynxBait','recovery','immunity','cigarette','cigar','medkit','bandage','plate','vest','light','heavy','shells','precision','bait','liver','crayfish']
const button=(action,label,title,primary=false)=>'<button type="button" class="bg-btn'+(primary?' bg-gold':'')+'" data-action="'+action+'" aria-label="'+title+'" title="'+title+'">'+label+'</button>'
const drop=(name,ammo=false)=>button('drop',icon('drop')+'<span>Soltar</span>',(ammo?'Soltar una caja de ':'Soltar ')+name)
function weaponCard(item,index,def){
 const key=index+1
 if(!item)return '<div class="bg-slot-title"><span class="bg-index">'+key+'</span>'+(index===KNIFE_SLOT?'Funda de cuchillo':'Hueco libre')+'</div><div class="bg-slot-empty">+</div>'
 const actions='<div class="bg-actions">'+button('equip','Equipar','Equipar '+def.name,true)+drop(def.name)+'</div>'
 if(item.id==='knife')return '<div class="bg-slot-title"><span class="bg-index">'+key+'</span>'+icon('knife')+'<h4>Cuchillo</h4><small>'+kg(def.weight)+'</small></div>'+
  '<div class="bg-slot-info">'+def.info+' · '+reachText(def)+'</div>'+actions
 const base=ITEMS[item.id],extras=[]
 if(def.mag>base.mag)extras.push('Cargador ampliado')
 if(def.zoom>base.zoom)extras.push('Mira '+number.format(def.zoom)+'×')
 if(def.reload<base.reload)extras.push('Recarga rápida')
 if(def.kick<1)extras.push('Empuñadura estable')
 const extra=extras.length?'<div class="bg-extra">'+extras.join(' · ')+'</div>':''
 const info=def.zoom>base.zoom?def.info.replace(/ · Mira .+$/,''):def.info
 return '<div class="bg-slot-title"><span class="bg-index">'+key+'</span><h4>'+def.name+'</h4><small>'+kg(def.weight)+'</small></div>'+
  '<div class="bg-slot-body">'+icon(item.id,item.skin)+'<div class="bg-rounds"><span class="bg-loaded"></span><small> / '+def.mag+'</small><div class="bg-reserve"></div></div></div>'+
  '<div class="bg-slot-info">'+extra+info+' · '+rate(def)+'<br>Daño '+(def.pellets?def.pellets+' × ':'')+def.damage+' · Alcance '+def.range+' m</div>'+
  actions
}
function stockRow(id){
 const def=ITEMS[id],ammo=def.type==='ammo'
 const action=def.type==='lure'?'Poner':def.type==='armor'?'Equipar':def.protectionMs?'Fumar':'Usar'
 const use=ammo||def.type==='bait'||id==='crayfish'?'':button('use',action,action+' '+def.name,true)
 const discard=def.type==='special'?'':drop(def.name,ammo)
 return '<span class="bg-icon bg-'+def.type+'">'+icon(id)+'</span><div class="bg-description"><h4>'+def.name+'<span class="bg-count"></span><span class="bg-mass"></span></h4><small>'+def.info+'</small></div><div class="bg-actions">'+use+discard+'</div>'
}
function unavailable(id,me){
 if(ITEMS[id].type==='lure')return baitError(me,id)
 if(me.smoke)return 'Espera a terminar de fumar'
 if(id==='recovery')return me.hp>=100&&me.armor>=ITEMS.plate.value?'Salud y blindaje al máximo':''
 if(id==='immunity'||ITEMS[id].protectionMs){
  if(ITEMS[id].healthCost&&me.hp<=ITEMS[id].healthCost)return 'No tienes suficiente vida'
  return me.immunity?'Inmunidad activa':me.shield>0?'Protección activa':''
 }
 if(ITEMS[id].type==='heal')return me.hp>=100?'Salud al máximo':''
 return me.armor>=ITEMS[id].value?'Ya tienes esa protección o una mejor':''
}
function footer(near){
 if(!near)return '<span class="bg-icon">'+icon('ground')+'</span><div class="bg-description"><h4>Nada al alcance</h4><small>Acércate a un objeto para recogerlo.</small></div>'
 const def=ITEMS[near.item],name=near.lot?.name??def.name
 return '<span class="bg-icon bg-'+def.type+'">'+icon(near.item==='game'?'knife':near.item)+'</span><div class="bg-description"><h4>'+name+'<span class="bg-count"></span></h4><small></small></div>'+button('pickup','Recoger','Recoger '+name,true)
}

// Build the panel once and retain each control while its action is valid.
// Server snapshots, e.g. ammo changes, must not interrupt a tap in progress.
export function createBag(root,dispatch,close,openBench,openSales){
 root.setAttribute('role','dialog')
 root.setAttribute('aria-modal','true')
 root.setAttribute('aria-label','Inventario')
 root.innerHTML=`
 <section class="bg-shell">
  <header class="bg-header">
   <div class="bg-title">${icon('pack')}<h2>Inventario</h2></div>
   <div class="bg-vitals">
    <span class="bg-health" title="Salud">${icon('heart')}<strong>100</strong></span>
    <span class="bg-armor" title="Protección">${icon('shield')}<strong>0</strong></span>
   </div>
   <button type="button" data-action="close" class="bg-close" aria-label="Cerrar inventario">${icon('cross')}</button>
  </header>
  <div class="bg-load">
   <span>Carga</span>
   <div class="bg-track" role="meter" aria-label="Peso de la mochila en kilos" aria-valuemin="0"><i></i></div>
   <div><strong>0</strong> / <span class="bg-limit"></span></div>
   <button type="button" class="bg-sales" data-action="sales" hidden>${icon('sales')} Mis ventas <span hidden></span></button>
  </div>
  <button type="button" class="bg-bench" data-action="bench" hidden>
   <svg viewBox="0 0 32 32" width="31" height="31" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 13h28v5H2zm4 5L4 29h4l2-11m12 0 2 11h4l-2-11M9 24h14M5 8h9v5H5zm12 5 5-7m-3-3 5 4 3-2-5-4z"/>
   </svg>
   <strong>Mesa de trabajo</strong><span></span><kbd>T</kbd> ›
  </button>
  <div class="bg-scroll">
   <div class="bg-kit">
    <h3>Armas <span class="bg-weapon-count"></span></h3>
    <div class="bg-slots"><div class="bg-slot" data-slot="0"></div><div class="bg-slot" data-slot="1"></div><div class="bg-slot" data-slot="2"></div></div>
   </div>
   <div class="bg-stock">
    <h3>Suministros <span class="bg-stock-count"></span></h3>
    <div class="bg-contents">
     <div class="bg-row bg-apples" hidden>
      <span class="bg-icon">${icon('deerBait')}</span>
      <div class="bg-description"><h4>Bolsa de manzanas <span class="bg-count">Préstamo</span></h4><small></small></div>
      ${button('placeApples','Poner','Poner la bolsa de manzanas del Cazador',true)}
     </div>
     <div class="bg-tools" role="group" aria-label="Herramientas de tala" hidden>
      ${[axeOffer,chainsawOffer].map(({item,name})=>`<button type="button" data-action="woodTool" data-tool="${item}" hidden>
       ${icon(item)}<span>${name}<small></small></span>${icon('check')}
      </button>`).join('')}
     </div>
    </div>
    <div class="bg-empty">${icon('empty')}<h4>Mochila vacía</h4><p>Recoge munición, protección y curas al explorar el pueblo.</p></div>
   </div>
  </div>
  <div class="bg-footer"></div>
 </section>`
 const find=selector=>root.querySelector(selector)
 const hp=find('.bg-health strong'),armor=find('.bg-armor strong'),weight=find('.bg-load strong')
 const track=find('.bg-track'),limit=find('.bg-limit'),slots=[...root.querySelectorAll('.bg-slot')]
 const stock=find('.bg-contents'),empty=find('.bg-empty'),foot=find('.bg-footer')
 const apples=find('.bg-apples'),placeApples=apples.querySelector('button'),appleHint=apples.querySelector('small')
 const tools=find('.bg-tools'),cutters=[...tools.querySelectorAll('[data-tool]')]
 const specs=[],rows=new Map(),weaponCount=find('.bg-weapon-count'),stockCount=find('.bg-stock-count')
 for(const id of supplies){
  const row=document.createElement('div')
  row.className='bg-row'
  row.dataset.item=id
  row.innerHTML=stockRow(id)
  row.hidden=true
  stock.appendChild(row)
  rows.set(id,row)
 }
 const bench=find('.bg-bench'),materials=bench.querySelector('span'),benchTitle=bench.querySelector('strong')
 const pieces=[]
 for(const [kind,{name}] of Object.entries(furniture)){
  const row=document.createElement('div')
  row.className='bg-row bg-furniture'
  row.dataset.kind=kind
  row.hidden=true
  row.innerHTML=illustration(kind)+'<div class="bg-description"><h4>'+name+' <span class="bg-count"></span></h4>'+
   '<small>Mercadillo · '+number.format(furniturePrice(kind))+' monedas</small></div>'+
   (openSales?button('sellFurniture','Poner en venta','Poner en venta · '+name,true):'')
  stock.append(row)
  pieces.push({kind,row,count:row.querySelector('.bg-count'),sell:row.querySelector('button')})
 }
 const sales=find('.bg-sales'),offers=sales.querySelector('span')
 sales.hidden=!openSales
 let pickup=null,nearKey,lotsKey='',player
 function workbench(){
  if(!bench.hidden&&!root.hidden)openBench(player)
 }
 const lots=[]
 // Tab abre el marcador. Las flechas permiten recorrer el inventario
 // igual que con la cruceta, sin cambiar los atajos generales.
 new MutationObserver(()=>{
  if(root.hidden)find('[data-bird-release="cancelar"]')?.click()
  else{
   if(!apples.hidden)find('.bg-scroll').scrollTop=0
   const first=!apples.hidden&&!placeApples.disabled?placeApples:find('.bg-close')
   first.focus({preventScroll:true})
  }
 }).observe(root,{attributes:true,attributeFilter:['hidden']})
 const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}
 root.onkeydown=e=>{
  if(e.code==='Escape'&&find('[data-bird-release="cancelar"]')){
   e.stopPropagation()
   find('[data-bird-release="cancelar"]').click()
  }else if(directions[e.code]){
   e.preventDefault()
   navigate(root,directions[e.code])
  }else if(e.code==='Space'||e.code==='Enter'){
   e.stopPropagation()
   if(e.repeat)e.preventDefault()
  }
 }
 root.onclick=e=>{
  const btn=e.target.closest('button[data-action]')
  if(!btn||btn.disabled||!root.contains(btn))return
  const type=btn.dataset.action
  if(type==='close'){close();return}
  if(type==='bench')return workbench()
  if(type==='sales')return openSales('mine')
  if(type==='sellFurniture'){
   const kind=btn.closest('[data-kind]').dataset.kind
   if(player.wood?.[kind]>0&&!player.woodPending&&!player.woodSaving)openSales('sell',{kind})
   return
  }
  if(type==='sell'){
   const bird=player.birdGear?.birds.find(b=>b.id===btn.closest('[data-bird-id]').dataset.birdId)
   if(bird&&!player.birdsPending)openSales('sell',bird)
   return
  }
  if(type==='trophies')return openBench(player,'collection')
  if(type==='placeApples'){
   if(apples.hidden||!player.mission?.canPlace)return
   dispatch({type:'hunt',action:'bait',id:'deerBait'})
   return close()
  }
  if(type==='woodTool'){
   const tool=btn.dataset.tool
   if(player?.[tool]&&!player.woodToolPending&&!player.woodPending&&!player.swing&&cuttingTool(player)!==tool)dispatch({type,tool})
   return
  }
  if(type==='pickup'){if(pickup)dispatch({type,id:pickup.id});return}
  const slot=btn.closest('[data-slot]')
  if(slot)dispatch({type,slot:Number(slot.dataset.slot)})
  else{
   const item=btn.closest('[data-item]').dataset.item
   if(type==='use'&&ITEMS[item].type==='lure'){
    dispatch({type:'hunt',action:'bait',id:item})
    return close()
   }
   dispatch({type,item})
   if(type==='use'&&ITEMS[item].protectionMs)close()
  }
 }
 function set(node,value){
  const text=String(value)
  if(node.textContent!==text)node.textContent=text
 }
 function paint(me,near){
  if(!me)return
  player=me
  if(openSales){
   const count=me.saleOffers||0
   if(offers.hidden!==!count)offers.hidden=!count
   set(offers,count)
   const title=count?count+(count===1?' oferta pendiente':' ofertas pendientes'):'Anuncios y ofertas'
   if(sales.title!==title){
    sales.title=title
    sales.setAttribute('aria-label','Mis ventas · '+title)
   }
  }
  const lesson=me.mission?.kind==='wood'&&me.mission.phase==='craft'
  const wood=me.wood??{}
  let types=0,stored=0
  // Solo las unidades guardadas pertenecen al inventario. No incluir las del plano.
  for(const {kind,row,count,sell} of pieces){
   const units=wood[kind]||0
   if(row.hidden!==!units)row.hidden=!units
   if(!units)continue
   stored+=units
   types++
   set(count,'×'+units)
   const busy=!!(me.woodPending||me.woodSaving)
   if(sell&&sell.disabled!==busy)sell.disabled=busy
  }
  bench.hidden=!openBench||!(wood.bench||lesson||stored||wood.rev)
  if(!bench.hidden){
   set(benchTitle,wood.bench||lesson?'Mesa de trabajo':'Mis muebles')
   const info=wood.bench||lesson||wood.logs?['Leña × '+(wood.logs??0)+' (1 kg por tronco)']:['Colocar, mover y guardar']
   if(wood.trailer)info.push('Remolque × '+wood.trailer)
   if(lesson)info.push('Fabrica un leñero')
   else if(stored)info.push('Muebles ×\u00a0'+stored)
   set(materials,info.join(' · '))
  }
  set(hp,me.hp)
  set(armor,me.armor)
  const load=me.weight||0,capacity=bagCapacity(me)
  set(weight,number.format(load))
  if(track.getAttribute('aria-valuenow')!==String(load)||track.getAttribute('aria-valuemax')!==String(capacity)){
   set(limit,kg(capacity))
   track.setAttribute('aria-valuemax',capacity)
   track.setAttribute('aria-valuenow',load)
   track.firstElementChild.style.width=box(100*load/capacity)+'%'
   track.classList.toggle('bg-full',load>=capacity)
  }
  const arms=me.weapons||[],bag=me.bag||{}
  const carried=arms.filter(Boolean).length
  set(weaponCount,carried+' / 3')
  slots.forEach((card,i)=>{
   const gun=arms[i],id=gun?.id||''
   const def=gunSpec(id,me.storeUpgrades)
   if(card.dataset.weapon!==id||card.dataset.skin!==(gun?.skin||'')||specs[i]!==def){
    specs[i]=def
    card.dataset.weapon=id
    card.dataset.skin=gun?.skin||''
    card.innerHTML=weaponCard(gun,i,def)
   }
   const active=!!gun&&me.slot===i&&me.weapon===id
   card.classList.toggle('bg-current',active)
   if(!gun)return
   const equip=card.querySelector('[data-action="equip"]')
   if(equip.disabled!==active){
    equip.disabled=active
    equip.innerHTML=active?icon('check')+'En uso':'Equipar'
    equip.setAttribute('aria-label',(active?'En uso, ':'Equipar ')+ITEMS[id].name)
    equip.title=equip.getAttribute('aria-label')
   }
   if(i===KNIFE_SLOT)return
   set(card.querySelector('.bg-loaded'),gun.mag)
   set(card.querySelector('.bg-reserve'),(bag[ITEMS[id].ammo]||0)+' en reserva')
  })
  // La bolsa de la lección no ocupa peso ni modifica los paquetes propios.
  const loan=me.mission?.kind==='ambush'&&me.mission.phase==='place'
  if(apples.hidden!==!loan)apples.hidden=!loan
  if(loan){
   types++
   const ready=!!me.mission.canPlace
   if(placeApples.disabled!==!ready)placeApples.disabled=!ready
   set(appleHint,ready?'A la espera · Coloca el cebo del Cazador.':'Ve al claro señalado junto a la torreta T1.')
  }
  // Mantener los dos botones y el foco mientras se confirma el cambio.
  const active=cuttingTool(me),pending=me.woodToolPending?'Guardando…':me.woodPending||me.swing?'Cortando…':''
  if(tools.hidden!==!active)tools.hidden=!active
  if(active)for(const btn of cutters){
   const tool=btn.dataset.tool,chosen=active===tool
   if(btn.hidden!==!me[tool])btn.hidden=!me[tool]
   if(btn.hidden)continue
   types++
   const locked=String(chosen||!!pending)
   if(btn.getAttribute('aria-pressed')!==String(chosen))btn.setAttribute('aria-pressed',String(chosen))
   if(btn.getAttribute('aria-disabled')!==locked)btn.setAttribute('aria-disabled',locked)
   set(btn.querySelector('small'),chosen?'Equipada':pending||'Equipar')
  }
  for(const [id,row] of rows){
   const count=bag[id]||0
   if(row.hidden!==(count===0))row.hidden=!count
   if(!count)continue
   types++
   set(row.querySelector('.bg-count'),'×'+count)
   set(row.querySelector('.bg-mass'),kg(ITEMS[id].weight*count))
   const use=row.querySelector('[data-action="use"]')
   if(use){
    const reason=unavailable(id,me)
    if(use.disabled!==!!reason)use.disabled=!!reason
    const title=reason||use.getAttribute('aria-label')
    if(use.title!==title)use.title=title
    if(ITEMS[id].protectionMs||ITEMS[id].type==='lure')set(row.querySelector('small'),reason||ITEMS[id].info)
   }
  }
  const poles=me.birdSticks?.filter(s=>s.mine).length??0
  const looseLogs=bench.hidden&&wood.logs
  const borrowed=me.mission?.kind==='wood'&&me.mission.phase==='cut'
  const releaseReason=me.birdsPending?'Guardando las jaulas…':me.mission?'Podrás soltarlo al terminar la misión.':
   me.lakeTrip?'Vuelve del Arquillo para soltarlo.':
   me.vehicle||me.barSeat!=null||me.boardSeat!=null?'Ponte a pie para soltarlo.':
   me.hunt||me.smoke||me.swing||me.kartTrial||me.crossing?'Termina la acción para soltarlo.':''
  const canBrowse=!!openBench&&!!me.taxidermySeen&&!me.mission&&!me.vehicle&&!me.hunt
  const nextKey=[canBrowse,me.pickaxe,me.stone,me.henStock?.feed,me.henStock?.eggs,me.henStock?.value,poles,looseLogs,borrowed,!!me.huntPermit,!!me.huntUnlocked,me.hunt?.mode==='carry'?me.hunt.animal.id:'',
   ...(me.gameBag??[]).map(t=>t.id),!!me.fishingDone,!!me.fishingRod,me.traps,...(me.fishBag??[]).map(t=>t.id),
   me.birdGear?.cages,me.birdGear?.bait,releaseReason,...(me.birdGear?.birds??[]).map(t=>t.id)].join(',')
  if(lotsKey!==nextKey){
   lotsKey=nextKey
   for(const node of lots)node.remove()
   lots.length=0
   function gear(id,name,info,permanent=true){
    const node=document.createElement('div')
    node.className='bg-row'
    node.innerHTML='<span class="bg-icon">'+(id==='cage'?cageIcon:icon(id))+'</span><div class="bg-description"><h4></h4><small></small></div>'
    node.querySelector('h4').textContent=name
    node.querySelector('small').textContent=(permanent?'Permanente · ':'')+info
    stock.append(node)
    lots.push(node)
    return node
   }
   if(canBrowse){
    const row=gear('trophies','Mis trofeos','Taxidermia y decoración de la cabaña',false)
    row.insertAdjacentHTML('beforeend','<button class="bg-trophies" data-action="trophies">Ver</button>')
   }
   if(me.henStock?.feed)gear('feed','Pienso × '+me.henStock.feed,'Una ración diaria por gallina. Se guarda en tu cuenta.',false)
   if(me.henStock?.eggs)gear('eggs','Huevos × '+me.henStock.eggs,'Súper M o estanco · '+me.henStock.value+' monedas por todos.',false)
   if(me.fishingRod)gear('fishingRod','Caña de pescar','Se equipa en el hidropedal.')
   if(borrowed)gear('axe','Hacha de Axel','Prestada para la lección de tala.',false)
   if(me.pickaxe)gear('pickaxe','Pico de cantera','N-322 hacia Alcaraz · A la derecha antes de El Horcajo.')
   if(me.pickaxe||me.stone)gear('stone','Piedra × '+(me.stone??0),'El remolque la guarda aquí sin límite ni peso.',false)
   if(looseLogs)gear('logs','Leña × '+looseLogs,'Para fabricar muebles en la mesa de trabajo de Axel.',false)
   if(me.traps)gear('trap','Cangrejera × '+me.traps,'Gasta una porción de hígado por lance.')
   if(me.birdsDone&&me.birdGear){
    const {birds,cages,bait}=me.birdGear
    gear('cage','Jaulas ocupadas '+birds.length+' / '+cages+' · Cebo de liga × '+bait,
     poles?'Reservadas para los palos · '+poles:birds.length?'Si tienes un expositor en tu huerta, deja allí tus pájaros para liberar jaulas.':
      'En el parque o la Vega. Cada palo necesita una jaula libre.',false)
    for(const bird of birds){
     const row=gear('cage',birdLabel(bird),'Axel · '+bird.price+' monedas · '+(releaseReason||'A salvo si mueres'),false)
     if(openSales){
      row.classList.add('bg-sale-bird')
      row.querySelector('.bg-icon').innerHTML=birdPortrait(bird)
      row.insertAdjacentHTML('beforeend',button('sell','Poner en venta','Poner en venta',true))
      row.lastElementChild.setAttribute('aria-label','Poner en venta · '+birdLabel(bird))
      row.lastElementChild.disabled=!!me.birdsPending
     }
     birdRelease(row,bird,()=>{
      dispatch({type:'birdAct',op:'release',id:bird.id})
      close()
     },releaseReason)
    }
   }
   for(const lot of [...fishOffers(me),...huntOffers(me)]){
    const node=document.createElement('div')
    node.className='bg-row'
    node.innerHTML='<span class="bg-icon">'+icon(lot.fish?'fish':'knife')+'</span><div class="bg-description"><h4></h4><small></small></div>'
    node.querySelector('h4').textContent=lot.name+' · '+lot.sellPrice+(lot.sellPrice===1?' moneda':' monedas')
    const buyer=lot.part==='whole'?'Venta al Cazador frente al cuartel':
     lot.part==='small'?'Sin cupo · Cazador, Súper M o estanco':'Venta en Súper M y estanco'
    node.querySelector('small').textContent=[lot.info,cotoNote(lot),buyer].filter(Boolean).join(' · ')
    stock.append(node)
    lots.push(node)
   }
  }
  types+=lots.length
  if(empty.hidden!==!!types)empty.hidden=!!types
  set(stockCount,types?String(types).padStart(2,'0'):'')
  pickup=near&&Object.hasOwn(ITEMS,near.item)?near:null
  const key=pickup?pickup.id+'-'+pickup.item:''
  if(nearKey!==key){
   nearKey=key
   foot.innerHTML=footer(pickup)
  }
  if(pickup){
   const def=pickup.lot??ITEMS[pickup.item]
   const count=pickup.count||1
   const {amount,replaced,owned,locked}=pickupPlan(me,pickup,load)
   const old=replaced&&ITEMS[replaced.id].name
   const pick=foot.querySelector('[data-action="pickup"]')
   const partial=amount>0&&amount<count
   const label=old?'Cambiar '+old+' por '+def.name:'Recoger '+(partial?amount+' × ':'')+def.name
   if(pick.getAttribute('aria-label')!==label){
    pick.setAttribute('aria-label',label)
    pick.title=label
   }
   const disabled=!amount
   if(pick.disabled!==disabled)pick.disabled=disabled
   set(pick,old?'Cambiar':partial?'Recoger '+amount:'Recoger')
   set(foot.querySelector('.bg-count'),count>1?'×'+count:'')
   const info=old?'Dejas «'+old+'»':'En el suelo'
   set(foot.querySelector('small'),locked?pickupRequirement(pickup.item,me):owned?'Ya llevas un cuchillo':amount?info+' · '+kg(def.weight*count):'Falta espacio · '+kg(def.weight)+' por unidad')
  }
 }
 return {paint,workbench}
}
