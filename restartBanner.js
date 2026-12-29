let current

export function createRestartBanner(){
 if(current)return current
 const banner=document.createElement('div')
 banner.id='restartBanner'
 banner.hidden=true
 banner.setAttribute('role','status')
 banner.setAttribute('aria-live','polite')
 banner.setAttribute('aria-atomic','true')
 banner.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
  <path d="M3 11a9 9 0 1 1 2.2 7M3 5v6h6M12 7v5l3 2"/>
 </svg><span>El servidor se reiniciará en los próximos minutos por una actualización. No perderás tus enseres.</span>`
 if(banner.showPopover)banner.popover='manual'
 document.body.append(banner)

 // Una ventana nativa recién abierta queda por encima de cualquier
 // z-index. Volver a situar la banda arriba sin cambiar el foco.
 function raise(){
  if(banner.hidden||!banner.showPopover)return
  if(banner.matches(':popover-open'))banner.hidePopover()
  banner.showPopover()
 }
 const dialogs=new MutationObserver(changes=>{
  if(changes.some(({target})=>target.matches('dialog[open]')))raise()
 })
 function measure(){
  if(!banner.hidden)document.body.style.setProperty('--restart-space',banner.offsetHeight+'px')
 }
 const size=new ResizeObserver(measure)
 function set(active){
  active=!!active
  if(!banner.isConnected||banner.hidden===!active)return
  banner.hidden=!active
  document.body.classList.toggle('serverRestart',active)
  if(active){
   raise()
   measure()
   size.observe(banner)
   dialogs.observe(document.body,{subtree:true,attributeFilter:['open']})
   document.addEventListener('fullscreenchange',raise)
  }else{
   size.disconnect()
   dialogs.disconnect()
   document.removeEventListener('fullscreenchange',raise)
   if(banner.hidePopover)banner.hidePopover()
   document.body.style.removeProperty('--restart-space')
  }
 }
 function dispose(){
  if(!banner.isConnected)return
  set(false)
  banner.remove()
  current=null
 }
 current={set,dispose}
 return current
}
