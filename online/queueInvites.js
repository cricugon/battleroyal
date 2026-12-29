import {navigate} from '../gamepadMenu.js'
import {activityTitles as titles} from './personalInvite.js'

const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>'
const add=icon('<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2m3-14v6m-3-3h6"/>')
const check=icon('<path d="m4 12 5 5L20 6"/>')
export const inviteLabel=add+'Invitar'

function playerRow(player,full){
 const row=document.createElement('li')
 row.innerHTML='<div><bdi dir="auto"></bdi><small></small></div><button></button>'
 row.querySelector('bdi').textContent=player.name
 row.querySelector('small').textContent=player.mode
 const send=row.querySelector('button')
 send.dataset.to=player.id
 send.disabled=full||player.invited
 send.innerHTML=player.invited?check+'Invitado':'Invitar'
 send.setAttribute('aria-label',player.invited?'Invitación enviada a '+player.name:'Invitar a '+player.name)
 row.classList.toggle('qiSent',!!player.invited)
 return row
}

// La cola puede arrancar o disolverse mientras llega una respuesta. Cada
// apertura tiene su propio diálogo y solo actualiza su lista si sigue abierto.
export function createQueueInvites(socket){
 let dialog
 function close(){
  dialog?.close()
  dialog?.remove()
  dialog=null
 }
 function open(kind){
  if(!socket||dialog?.open)return
  const panel=dialog=document.createElement('dialog')
  panel.id='queueInvites'
  panel.dataset.kind=kind
  panel.setAttribute('aria-labelledby','qiTitle')
  panel.innerHTML=`
   <header>
    <div><div class="duelTag">${titles[kind]}</div><h2 id="qiTitle">Invitar jugadores</h2></div>
    <button class="qiClose" aria-label="Cerrar invitaciones" autofocus>${icon('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
   </header>
   <ul class="qiList" aria-label="Jugadores conectados"></ul>
   <p role="status" aria-atomic="true"></p>
   <footer>
    <button class="qiRefresh">${icon('<path d="M20 5v6h-6M4 19v-6h6M20 11a8 8 0 0 0-15-3m-1 5a8 8 0 0 0 15 3"/>')}Actualizar</button>
    <button class="qiAll" data-to="*" disabled>${add}Invitar a todos</button>
   </footer>`
  const list=panel.querySelector('.qiList'),status=panel.querySelector('p')
  const all=panel.querySelector('.qiAll'),refresh=panel.querySelector('.qiRefresh')
  let id,busy=false
  function report(message,error=false){
   status.textContent=message
   status.classList.toggle('qiError',error)
  }
  async function request(to){
   if(busy)return
   busy=true
   panel.setAttribute('aria-busy','true')
   report(to?'Enviando invitaciones…':'Buscando jugadores…')
   try{
    const channel=socket.timeout(5000)
    const data=await (to?channel.emitWithAck('activity:invite',{id,to}):channel.emitWithAck('activity:targets'))
    if(!panel.open)return
    if(data.error)return report(data.error,true)
    if(data.kind!==kind||id&&data.id!==id)return close()
    id=data.id
    const {players,full,sent}=data
    const scroll=list.scrollTop,focus=document.activeElement
    const index=[...list.children].indexOf(focus.parentElement)
    list.replaceChildren(...players.map(p=>playerRow(p,full)))
    list.scrollTop=scroll
    all.disabled=full||!players.some(p=>!p.invited)
    if(index>=0||all.disabled&&focus===all){
     const next=[...list.querySelectorAll('button')].slice(index).find(b=>!b.disabled)
     const target=next||list.querySelector('button:enabled')||refresh
     target.focus({preventScroll:true})
     target.scrollIntoView({block:'nearest'})
    }
    if(full)report('La cola está llena.')
    else if(sent!=null)report(sent===1?'Invitación enviada.':sent?sent+' invitaciones enviadas.':'No se han enviado nuevas invitaciones.')
    else if(!players.length)report('No hay otros jugadores a los que invitar.')
    else if(all.disabled)report('Todos tienen invitación.')
    else report(players.length===1?'1 jugador conectado':players.length+' jugadores conectados')
   }catch{
    if(panel.open)report('No se pudo contactar con el servidor. Actualiza la lista.',true)
   }finally{
    busy=false
    panel.removeAttribute('aria-busy')
   }
  }
  panel.onkeydown=e=>{
   e.stopPropagation()
   const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'west',ArrowRight:'east'}[e.code]
   if(dir){e.preventDefault();navigate(panel,dir)}
   if(e.repeat&&(e.code==='Enter'||e.code==='Space'))e.preventDefault()
  }
  panel.onclick=e=>{
   const button=e.target.closest('button:enabled')
   if(!button)return
   if(button.classList.contains('qiClose'))return close()
   request(button.dataset.to)
  }
  panel.oncancel=e=>{e.preventDefault();close()}
  panel.onclose=()=>panel.remove()
  document.body.append(panel)
  panel.showModal()
  request()
 }
 return {open,close,get visible(){return !!dialog?.open}}
}
