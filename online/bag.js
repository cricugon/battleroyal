import {ITEMS,CAPACITY,rate} from '../shared/catalog.js'

// The long and short guns share a coordinate system, so their relative sizes
// stay readable in both the weapon slots and the pickup strip.
const silhouettes={
 pistol:'M20 5H25V8H72V5H76V8H79V20H60L55 29H42L38 39H22L28 21H18V9H20ZM43 20L41 26H53L56 20H50Q48 23 50 25Q45 24 47 20ZM25 10V17H27V10ZM30 10V17H32V10ZM35 10V17H37V10Z',
 smg:'M4 13H29L35 11V8H41V11H46V7H59V11H72V9H101V6H105V13H118V11H123V19H118V17H105V22H86L89 30H83L78 22H72L78 36L69 39L63 26H53L48 37H38L43 22H30V18H16L6 27H4ZM55 20L54 24H62L61 20ZM78 13V18H81V13ZM85 13V18H88V13ZM92 13V18H95V13Z',
 rifle:'M2 14H33L37 12H44V8H48V12H56V6H71V11H79V10H101L110 14H117L120 7H123V14H135V12H142V19H135V17H110L99 21H76Q76 30 83 36L73 40Q67 33 65 26H55L49 38H40L45 22H30L26 19H22L5 29H2ZM55 20V24H63L62 20ZM79 14V17H83V14ZM86 14V17H90V14ZM93 14V17H97V14Z',
 marksman:'M2 16L13 13H42V11H48V8H43L35 10V2L43 4H59V2H64V4H76L87 1V11L77 8H72V13H95V15H141V20H99L95 22H73L75 33H61L60 27H49L43 38H35L39 23H26L22 21L6 31H2ZM51 8V13H68V8ZM50 21L49 25H58V21ZM80 16V19H85V16ZM87 16V19H92V16Z',
 sniper:'M1 17H6V14H26L31 16H43V12H52V9H47L40 11V3L47 5H61V3H66V5H76L88 2V12L77 9H73V13H81V16H129V14H143V21H129V19H111L118 32H115L106 21L100 32H97L102 20H93L89 23H71V31H61V27H49L42 34H33L37 24H24L4 33H1ZM55 9V13H69V9ZM50 22L49 25H58V22ZM132 16V19H134V16ZM137 16V19H139V16Z',
 shotgun:'M2 14L21 12L27 15H36L43 11H52V8H55V11H129V8H132V16H108V18H127V22H105V24H73L70 21H57L51 27H42L35 23L6 33H2ZM44 21V25H50L54 21ZM75 18V22H78V18ZM81 18V22H84V18ZM87 18V22H90V18ZM93 18V22H96V18ZM99 18V22H102V18Z'
}
const icons={
 pack:'<path d="M9 5V3h6v2M5 10c0-7 14-7 14 0v11H5zM8 21v-7h8v7M8 10h8M3 13v6m18-6v6"/>',
 cross:'<path d="m6 6 12 12M6 18 18 6"/>',
 drop:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 heart:'<path d="M12 21 3.8 12C-1 6 7 0 12 6c5-6 13 0 8.2 6Z" fill="currentColor" stroke="none"/>',
 shield:'<path d="M12 2c2 2 5 3 9 3v5c0 5-4 9-9 12-5-3-9-7-9-12V5c4 0 7-1 9-3Z" fill="currentColor" stroke="none"/>',
 empty:'<path d="m4 8 8-4 8 4v9l-8 4-8-4ZM4 8l8 4 8-4m-8 4v9M8 6l8 4"/>',
 ground:'<path d="M4 17h4l2 2h4l2-2h4M5 17l3-6h8l3 6M12 3v5m-3-3 3 3 3-3"/>',
 plate:'<path d="M12 2 4 5v7c0 4 5 9 8 10 3-1 8-6 8-10V5ZM8 9l4-2 4 2m-8 4 4-2 4 2"/>',
 vest:'<path d="M8 3H5v4l-2 4 2 10h14l2-10-2-4V3h-3c0 5-8 5-8 0ZM6 13h12M6 17h12m-9-4v4m6-4v4"/>',
 medkit:'<rect x="3" y="6" width="18" height="15" rx="2"/><path d="M9 6V3h6v3m-3 4v7m-3.5-3.5h7"/>',
 bandage:'<g transform="rotate(-45,12,12)"><rect x="1" y="8" width="22" height="8" rx="4"/><path d="M9 8v8m6-8v8m-9-5v.1M6 13v.1M18 11v.1M18 13v.1"/></g>',
 light:'<path d="M4 21V8L6 4l2 4v13Zm8 0V8l2-4 2 4v13ZM4 10h4m4 0h4M3 18h6m2 0h6"/>',
 heavy:'<path d="M4 21V11l1-2V6l2-4 2 4v3l1 2v10Zm10 0V11l1-2V6l2-4 2 4v3l1 2v10ZM4 18h6m4 0h6"/>',
 shells:'<path d="M4 5h6v16H4zm10 0h6v16h-6zM3 17h8m2 0h8M3 21h8m2 0h8"/>',
 precision:'<path d="M8 21V12l2-3V6l2-5 2 5v3l2 3v9Zm0-3h8m-6-9h4"/>',
 check:'<path d="m4 12 5 5L20 6"/>'
}
export {icon as itemIcon}
function icon(id){
 const gun=Object.hasOwn(silhouettes,id)&&silhouettes[id]
 if(gun)return '<svg class="bg-weapon" viewBox="0 0 '+(id==='pistol'?98:144)+' 42" aria-hidden="true"><path fill="currentColor" stroke="none" fill-rule="evenodd" d="'+gun+'"/></svg>'
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(Object.hasOwn(icons,id)?icons[id]:icons.empty)+'</svg>'
}
const kilos=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
const kg=n=>kilos.format(n)+' kg'
const box=(n,min=0,max=100)=>Math.min(max,Math.max(min,n))
const supplies=['medkit','bandage','plate','vest','light','heavy','shells','precision']
const button=(action,label,title,primary=false)=>'<button type="button" class="bg-btn'+(primary?' bg-gold':'')+'" data-action="'+action+'" aria-label="'+title+'" title="'+title+'">'+label+'</button>'
const drop=(name,ammo=false)=>button('drop',icon('drop')+'<span>Soltar</span>',(ammo?'Soltar una caja de ':'Soltar ')+name)
function weaponCard(item,index){
 const key=index+1
 if(!item)return '<div class="bg-slot-title"><span class="bg-index">'+key+'</span>Hueco libre</div><div class="bg-slot-empty">+</div>'
 const def=ITEMS[item.id]
 return '<div class="bg-slot-title"><span class="bg-index">'+key+'</span><h4>'+def.name+'</h4><small>'+kg(def.weight)+'</small></div>'+
  '<div class="bg-slot-body">'+icon(item.id)+'<div class="bg-rounds"><span class="bg-loaded"></span><small> / '+def.mag+'</small><div class="bg-reserve"></div></div></div>'+
  '<div class="bg-slot-info">'+def.info+' · '+rate(def)+'<br>Daño '+(def.pellets?def.pellets+' × ':'')+def.damage+' · Alcance '+def.range+' m</div>'+
  '<div class="bg-actions">'+button('equip','Equipar','Equipar '+def.name,true)+drop(def.name)+'</div>'
}
function stockRow(id){
 const def=ITEMS[id],ammo=def.type==='ammo'
 const use=ammo?'':button('use',def.type==='armor'?'Equipar':'Usar','Usar '+def.name,true)
 return '<span class="bg-icon bg-'+def.type+'">'+icon(id)+'</span><div class="bg-description"><h4>'+def.name+'<span class="bg-count"></span><span class="bg-mass"></span></h4><small>'+def.info+'</small></div><div class="bg-actions">'+use+drop(def.name,ammo)+'</div>'
}
function footer(near){
 if(!near)return '<span class="bg-icon">'+icon('ground')+'</span><div class="bg-description"><h4>Nada al alcance</h4><small>Acércate a un objeto para recogerlo.</small></div>'
 const def=ITEMS[near.item]
 return '<span class="bg-icon bg-'+def.type+'">'+icon(near.item)+'</span><div class="bg-description"><h4>'+def.name+'<span class="bg-count"></span></h4><small></small></div>'+button('pickup','Recoger','Recoger '+def.name,true)
}

// Build the panel once and retain each control while its action is valid.
// Server snapshots, e.g. ammo changes, must not interrupt a tap in progress.
export function createBag(root,dispatch,close){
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
   <div class="bg-track" role="meter" aria-label="Peso de la mochila en kilos" aria-valuemin="0" aria-valuemax="${CAPACITY}"><i></i></div>
   <div><strong>0</strong> / ${kg(CAPACITY)}</div>
  </div>
  <div class="bg-scroll">
   <div class="bg-kit">
    <h3>Armas <span class="bg-weapon-count"></span></h3>
    <div class="bg-slots"><div class="bg-slot" data-slot="0"></div><div class="bg-slot" data-slot="1"></div></div>
   </div>
   <div class="bg-stock">
    <h3>Suministros <span class="bg-stock-count"></span></h3>
    <div class="bg-contents"></div>
    <div class="bg-empty">${icon('empty')}<h4>Mochila vacía</h4><p>Recoge munición, protección y curas al explorar el pueblo.</p></div>
   </div>
  </div>
  <div class="bg-footer"></div>
 </section>`
 const find=selector=>root.querySelector(selector)
 const hp=find('.bg-health strong'),armor=find('.bg-armor strong'),weight=find('.bg-load strong')
 const track=find('.bg-track'),slots=[...root.querySelectorAll('.bg-slot')]
 const stock=find('.bg-contents'),empty=find('.bg-empty'),foot=find('.bg-footer')
 const rows=new Map(),weaponCount=find('.bg-weapon-count'),stockCount=find('.bg-stock-count')
 for(const id of supplies){
  const row=document.createElement('div')
  row.className='bg-row'
  row.dataset.item=id
  row.innerHTML=stockRow(id)
  row.hidden=true
  stock.appendChild(row)
  rows.set(id,row)
 }
 let pickup=null,nearKey
 root.onclick=e=>{
  const btn=e.target.closest('button[data-action]')
  if(!btn||btn.disabled||!root.contains(btn))return
  const type=btn.dataset.action
  if(type==='close'){close();return}
  if(type==='pickup'){if(pickup)dispatch({type,id:pickup.id});return}
  const slot=btn.closest('[data-slot]')
  if(slot)dispatch({type,slot:Number(slot.dataset.slot)})
  else dispatch({type,item:btn.closest('[data-item]').dataset.item})
 }
 function set(node,value){
  const text=String(value)
  if(node.textContent!==text)node.textContent=text
 }
 function paint(me,near){
  if(!me)return
  set(hp,me.hp)
  set(armor,me.armor)
  const load=me.weight||0
  set(weight,kilos.format(load))
  if(track.getAttribute('aria-valuenow')!==String(load)){
   track.setAttribute('aria-valuenow',load)
   track.firstElementChild.style.width=box(100*load/CAPACITY)+'%'
   track.classList.toggle('bg-full',load>=CAPACITY)
  }
  const arms=me.weapons||[],bag=me.bag||{}
  const carried=arms.filter(Boolean).length
  set(weaponCount,carried+' / 2')
  slots.forEach((card,i)=>{
   const gun=arms[i],id=gun?.id||''
   if(card.dataset.weapon!==id){
    card.dataset.weapon=id
    card.innerHTML=weaponCard(gun,i)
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
   set(card.querySelector('.bg-loaded'),gun.mag)
   set(card.querySelector('.bg-reserve'),(bag[ITEMS[id].ammo]||0)+' en reserva')
  })
  let types=0
  for(const [id,row] of rows){
   const count=bag[id]||0
   if(row.hidden!==(count===0))row.hidden=!count
   if(!count)continue
   types++
   set(row.querySelector('.bg-count'),'×'+count)
   set(row.querySelector('.bg-mass'),kg(ITEMS[id].weight*count))
   const use=row.querySelector('[data-action="use"]')
   if(use){
    const heal=ITEMS[id].type==='heal'
    const full=heal?me.hp>=100:me.armor>=ITEMS[id].value
    if(use.disabled!==full){
     use.disabled=full
     use.title=full?(heal?'Salud al máximo':'Ya tienes esa protección o una mejor'):'Usar '+ITEMS[id].name
    }
   }
  }
  if(empty.hidden!==!!types)empty.hidden=!!types
  set(stockCount,types?String(types).padStart(2,'0'):'')
  pickup=near&&Object.hasOwn(ITEMS,near.item)?near:null
  const key=pickup?pickup.id+'-'+pickup.item:''
  if(nearKey!==key){
   nearKey=key
   foot.innerHTML=footer(pickup)
  }
  if(pickup){
   const def=ITEMS[pickup.item]
   const count=pickup.count||1
   const swap=def.type==='weapon'&&carried>=2
   const amount=Math.max(0,Math.min(count,Math.floor((CAPACITY-load+.0001)/def.weight)))
   const pick=foot.querySelector('[data-action="pickup"]')
   const disabled=swap||!amount
   const label='Recoger '+(amount&&amount<count?amount+' × ':'')+def.name
   if(pick.getAttribute('aria-label')!==label)pick.setAttribute('aria-label',label)
   if(pick.disabled!==disabled)pick.disabled=disabled
   set(pick,amount>0&&amount<count?'Recoger '+amount:'Recoger')
   set(foot.querySelector('.bg-count'),count>1?'×'+count:'')
   set(foot.querySelector('small'),swap?'Suelta un arma para liberar un hueco.':amount?'En el suelo · '+kg(def.weight*count):'Falta espacio · '+kg(def.weight)+' por unidad')
  }
 }
 return {paint}
}
