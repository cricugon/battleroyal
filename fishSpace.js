import {bagCapacity} from './shared/catalog.js'
import {carriedGrams,discardRows,grams,missingGrams} from './shared/fishSpace.js'

const kg=g=>(g/1000).toLocaleString('es-ES')+' kg'
const sale=(p,lot)=>p.lakeTrip===true&&lot?.price?' · '+lot.price+' monedas':''

// Mantener un único diálogo por lance, incluso con instantáneas nuevas
// mientras el jugador recorre la mochila o ajusta las cantidades.
export function createFishSpace(send){
 let box,id,sentAt
 function close(){
  box?.close()
  box?.remove()
  box=null
 }
 function sync(p,m){
  if(m?.kind!=='angling'||m.phase!=='space'){
   id=null
   if(box)close()
   return
  }
  const fish=m.fish
  if(id===fish.id&&(box||performance.now()-sentAt<2500))return
  close()
  id=fish.id
  const rows=discardRows(p)
  const needed=missingGrams(p,fish)
  const possible=rows.reduce((sum,row)=>sum+row.unit*row.count,0)>=needed
  const picks=new Map()
  box=document.createElement('dialog')
  box.className='fishSpace'
  box.setAttribute('aria-labelledby','fsTitle')
  box.setAttribute('aria-describedby','fsInfo')
  box.innerHTML=`
   <header>
    <svg viewBox="0 0 64 48" aria-hidden="true">
     <path fill="#d0a04f" d="M37 18 Q32 5 19 9 L23 20 M38 31 L29 40 22 32"/>
     <path fill="#93dcc8" d="M4 13 Q13 14 18 21 Q43 2 60 24 Q43 45 18 27 Q14 34 4 35 L8 24Z"/>
     <path d="M41 14 Q32 25 43 34 M32 26l-8-4 3 6Z"/><circle fill="currentColor" cx="48" cy="21" r="2"/>
    </svg>
    <div><small>Mochila · ${kg(carriedGrams(p))} de ${bagCapacity(p)} kg</small>
    <h2 id="fsTitle"></h2></div>
   </header>
   <p id="fsInfo"></p>
   <div class="fsList" hidden></div>
   <output aria-live="polite" hidden></output>
   <footer><button data-release>Devolver al agua</button><button data-keep>Hacer sitio</button></footer>`
  const el=sel=>box.querySelector(sel)
  const list=el('.fsList'),info=el('p'),status=el('output'),keep=el('[data-keep]'),release=el('[data-release]')
  el('h2').textContent=fish.name+' · '+kg(grams(fish.weight))+sale(p,fish)
  info.textContent=possible?'¿Quieres liberar '+kg(needed)+' para guardar el pez?':
   'Necesitas liberar '+kg(needed)+'. No llevas suficientes objetos que puedas tirar.'
  keep.hidden=!possible
  function submit(details){
   sentAt=performance.now()
   close()
   send({phase:'space',fishId:fish.id,...details})
  }
  const cancel=()=>submit({release:true})
  release.onclick=cancel
  box.oncancel=e=>{e.preventDefault();cancel()}
  box.onkeydown=e=>{
   e.stopPropagation()
   if(e.repeat&&(e.code==='Enter'||e.code==='Space'))e.preventDefault()
  }
  let freed=0
  function update(){
   const left=needed-freed
   status.textContent=left>0?'Falta liberar '+kg(left):'Cabe el pez · Quedarán '+kg(-left)+' libres'
   keep.disabled=left>0
   status.classList.toggle('fsReady',!keep.disabled)
  }
  function add(row){
   const line=document.createElement('div')
   const stack=row.count>1
   line.innerHTML='<button data-row aria-pressed="false"><i></i><span><b></b><small></small></span></button>'+
    (stack?'<button data-less>−</button><strong>0</strong><button data-more>+</button>':'')
   list.append(line)
   const select=line.firstElementChild,less=line.querySelector('[data-less]'),more=line.querySelector('[data-more]')
   select.dataset.row=row.key
   line.querySelector('b').textContent=row.name+(stack?' × '+row.count:'')
   line.querySelector('small').textContent=stack?kg(row.unit)+' por unidad':kg(row.unit)+sale(p,row.lot)
   let n=0
   function set(count){
    freed+=(count-n)*row.unit
    n=count
    if(n)picks.set(row.key,n)
    else picks.delete(row.key)
    select.setAttribute('aria-pressed',String(n>0))
    if(stack){
     less.disabled=n===0
     more.disabled=n===row.count
     line.querySelector('strong').textContent=n
    }
    update()
   }
   select.onclick=()=>set(n?0:Math.min(row.count,Math.max(1,Math.ceil((needed-freed)/row.unit))))
   if(stack){
    less.setAttribute('aria-label','Quitar una unidad de '+row.name)
    more.setAttribute('aria-label','Marcar una unidad de '+row.name)
    less.disabled=true
    less.onclick=()=>set(n-1)
    more.onclick=()=>set(n+1)
   }
  }
  keep.onclick=()=>{
   info.textContent='Marca lo que quieras tirar. '+(p.lakeTrip===true?'Quedará flotando junto al hidropedal.':'Se perderá al confirmar.')
   list.hidden=status.hidden=false
   rows.forEach(add)
   keep.textContent='Tirar y guardar'
   keep.onclick=()=>submit({discard:[...picks]})
   update()
   list.querySelector('button')?.focus()
  }
  document.body.append(box)
  if(document.pointerLockElement)document.exitPointerLock()
  box.showModal()
  if(possible)keep.focus()
 }
 return {sync,close}
}
