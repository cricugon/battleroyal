export const activityTitles={race:'Carrera de karts',duel:'Duelo por equipos',brisca:'Brisca',domino:'Dominó'}
const cards=new Map()
let inbox,observer

function remove(id){
 const card=cards.get(id)
 if(!card)return
 clearTimeout(card.timer)
 card.el.remove()
 cards.delete(id)
 if(!cards.size){
  observer.disconnect()
  inbox.remove()
  inbox=null
 }
}
export {remove as removePersonalInvite}
export function clearPersonalInvites(){
 for(const id of cards.keys())remove(id)
}

// Los diálogos nativos vuelven inerte el resto de la página. Acompañar
// al diálogo activo al entrar y salir del selector de jugadores.
function mount(){
 const dialogs=document.querySelectorAll('dialog[open]')
 const owner=document.activeElement?.closest('dialog[open]')||dialogs[dialogs.length-1]||document.body
 if(inbox.parentElement===owner)return
 owner.append(inbox)
 if(inbox.showPopover)inbox.showPopover()
}

// Con una partida en marcha no se interrumpe el juego. Solo las colas
// compatibles ofrecen cambiar de turno, siempre por decisión del jugador.
export function showPersonalInvite(offer,{close,change}={}){
 const {id,kind,inviter,stake,remaining,eligible}=offer
 if(cards.has(id)||remaining<=0)return
 if(!inbox){
  inbox=document.createElement('aside')
  inbox.id='personalInvites'
  inbox.setAttribute('aria-live','polite')
  if(inbox.showPopover)inbox.popover='manual'
  observer=new MutationObserver(mount)
  observer.observe(document.body,{subtree:true,attributeFilter:['open']})
  mount()
 }
 const el=document.createElement('article')
 el.innerHTML=`<div><strong></strong><span><bdi dir="auto"></bdi> te invita</span></div>
  <button type="button" class="piJoin">Cambiar de cola</button>
  <button type="button" class="piClose" aria-label="Cerrar invitación">×</button>`
 el.querySelector('strong').textContent=activityTitles[kind]+(stake?' · '+stake+(stake===1?' moneda':' monedas'):'')
 el.querySelector('bdi').textContent=inviter
 el.onpointerdown=e=>e.stopPropagation()
 el.onclick=e=>e.stopPropagation()
 el.onkeydown=e=>e.stopPropagation()
 el.querySelector('.piClose').onclick=()=>{
  close?.(id)
  remove(id)
 }
 const join=el.querySelector('.piJoin')
 join.hidden=!eligible||!change
 join.onclick=async()=>{
  join.disabled=true
  try{
   const error=await change(id)
   if(error){
    join.hidden=true
    el.querySelector('span').textContent=error
   }
  }catch{
   join.hidden=true
   el.querySelector('span').textContent='No se pudo confirmar la entrada.'
  }
 }
 inbox.append(el)
 cards.set(id,{el,timer:setTimeout(()=>remove(id),remaining)})
}

export function receivePersonalInvites(socket,accountId){
 const actions={
  close(id){if(socket.connected)socket.emit('activity:dismiss',id)},
  async change(id){
   const result=await socket.timeout(6000).emitWithAck('activity:join',id)
   if(!result.ticket)return result.error||'Ya no hay plazas.'
   sessionStorage.setItem('rr-activity',JSON.stringify({...result,accountId}))
   location.reload()
  }
 }
 socket.on('activity:personal',offer=>showPersonalInvite(offer,actions))
 socket.on('activity:withdraw',remove)
 socket.on('disconnect',clearPersonalInvites)
 socket.on('race:prepare',clearPersonalInvites)
 socket.on('welcome',clearPersonalInvites)
}
