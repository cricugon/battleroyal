const titles={race:'Carrera de karts',duel:'Duelo por equipos',brisca:'Brisca',domino:'Dominó'}
const short={race:'Karts',duel:'Duelo'}

export function createActivityNotices(join){
 const panel=document.createElement('section')
 panel.id='activityNotices'
 panel.hidden=true
 panel.setAttribute('aria-label','Partidas abiertas')
 panel.innerHTML=`<button class="anNext" aria-keyshortcuts="Shift+Y"><kbd>Mayús + Y</kbd> Cambiar de invitación</button>`
 const change=panel.firstElementChild
 document.getElementById('hud').append(panel)
 const cards=new Map(),dismissed=new Set()
 let visible=true,selected,busy,timer

 // No quitar el foco al juego ni propagar el toque al control de cámara.
 panel.onpointerdown=e=>{e.stopPropagation();if(e.pointerType==='mouse')e.preventDefault()}
 panel.onclick=e=>e.stopPropagation()
 panel.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space')e.stopPropagation()}
 change.onclick=next

 function create(id){
  const el=document.createElement('article')
  el.innerHTML=`
   <div class="anCopy">
    <div class="anTitle"><strong></strong><span></span><small>Bar Nuevo</small><time></time></div>
    <div class="anSeats"><bdi dir="auto"></bdi><span></span></div>
    <div class="anCost"></div><div class="anReason"></div>
   </div>
   <button class="anJoin"><kbd>Y</kbd><span>Unirme</span></button>
   <div class="anTools">
    <button class="anClose" aria-label="Cerrar invitación">×</button>
    <button class="anMore" aria-label="Siguiente invitación"><span></span> ›</button>
   </div>`
  const find=s=>el.querySelector(s)
  const button=find('.anJoin')
  button.onclick=()=>accept(id)
  find('.anClose').onclick=()=>dismiss(id)
  find('.anMore').onclick=next
  panel.insertBefore(el,change)
  return {el,find,button,time:find('time')}
 }

 function update(card,offer){
  const {kind,host,count,max,stake,eligible,reason}=offer
  const {find,button}=card
  const table=kind==='brisca'||kind==='domino'
  const cost=stake?'Apuesta · '+stake+(stake===1?' moneda':' monedas'):'Gratis'
  find('strong').textContent=titles[kind]
  find('.anTitle span').textContent=short[kind]||titles[kind]
  find('small').hidden=!table
  find('bdi').textContent=host
  find('.anSeats').title='Organiza '+host+' · '+count+' de '+max+' plazas ocupadas'
  find('.anSeats span').textContent=count+' / '+max
  find('.anCost').textContent=cost
  find('.anCost').classList.toggle('anPaid',stake>0)
  find('.anReason').textContent=eligible?'':reason
  button.hidden=!eligible
  button.setAttribute('aria-label','Unirme a '+titles[kind]+' de '+host+' · '+cost)
 }

 function refresh(){
  clearTimeout(timer)
  const now=performance.now()
  let delay=Infinity
  for(const [id,card] of cards){
   const left=card.until-now
   if(left<=0){
    card.el.remove()
    cards.delete(id)
    continue
   }
   const seconds=Math.ceil(left/1000)
   if(card.time.textContent!==seconds+' s')card.time.textContent=seconds+' s'
   delay=Math.min(delay,left-(seconds-1)*1000)
  }
  panel.hidden=!visible||!cards.size
  if(panel.hidden)return
  if(!cards.has(selected)){
   const first=[...cards.values()].find(c=>c.offer.eligible)
   selected=first?.offer.id??cards.keys().next().value
  }
  change.hidden=cards.size<2
  change.disabled=!!busy
  let n=0
  for(const [id,{el,find,button}] of cards){
   el.classList.toggle('anPicked',id===selected)
   button.disabled=!!busy
   const label=find('.anJoin span'),text=busy?.offer.id===id?'…':'Unirme'
   if(label.textContent!==text)label.textContent=text
   if(id===selected)button.setAttribute('aria-keyshortcuts','Y')
   else button.removeAttribute('aria-keyshortcuts')
   find('.anMore').hidden=cards.size<2
   find('.anMore').disabled=!!busy
   const number=find('.anMore span'),index=++n+'/'+cards.size
   if(number.textContent!==index)number.textContent=index
  }
  timer=setTimeout(refresh,Math.ceil(delay))
 }

 function dismiss(id){
  dismissed.add(id)
  cards.get(id)?.el.remove()
  cards.delete(id)
  refresh()
 }

 function sync(offers){
  const ids=new Set(offers.filter(o=>o.remaining>0).map(o=>o.id))
  for(const id of dismissed)if(!ids.has(id))dismissed.delete(id)
  for(const [id,card] of cards)if(!ids.has(id)){
   card.el.remove()
   cards.delete(id)
  }
  const now=performance.now()
  for(const offer of offers){
   const {id,remaining}=offer
   if(dismissed.has(id)||remaining<=0)continue
   const card=cards.get(id)??create(id)
   card.offer=offer
   // Un cambio de anfitrión o de plazas no alarga una invitación en curso.
   card.until=Math.min(card.until??Infinity,now+remaining)
   cards.set(id,card)
   update(card,offer)
  }
  refresh()
 }

 function next(){
  if(panel.hidden||busy||cards.size<2)return false
  const ids=[...cards.keys()]
  selected=ids[(ids.indexOf(selected)+1)%ids.length]
  refresh()
  return true
 }

 function accept(id){
  const card=cards.get(id)
  if(panel.hidden||busy||!card?.offer.eligible||card.until<=performance.now())return false
  busy=card
  selected=id
  refresh()
  submit(card)
  return true
 }

 async function submit(card){
  try{
   const ok=await join(card.offer)
   if(ok&&busy===card)dismiss(card.offer.id)
  }finally{
   if(busy===card){busy=null;refresh()}
  }
 }

 return {sync,next,press:()=>accept(selected),
  setVisible(value){if(value!==visible){visible=value;refresh()}},
  clear(){busy=selected=null;sync([])}
 }
}
