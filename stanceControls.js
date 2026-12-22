const holdMs=400

// Un gesto produce una sola acción. La pulsación corta se resuelve al
// soltar y la larga al cruzar el umbral, sin agacharse antes de tumbarse.
export function stanceControls(change,enabled){
 const button=document.getElementById('crouch'),icon=button.querySelector('use')
 let owner,timer,start
 function cancel(){
  clearTimeout(timer)
  owner=undefined
 }
 function finish(long){
  cancel()
  if(enabled())change(long?'prone':'crouch')
 }
 function press(source){
  if(owner!==undefined||!enabled())return
  owner=source
  start=performance.now()
  timer=setTimeout(()=>finish(true),holdMs)
  return true
 }
 function release(source,cancelled=false){
  if(owner!==source)return
  if(cancelled)cancel()
  else finish(performance.now()-start>=holdMs)
 }
 button.onpointerdown=e=>{
  if(e.button===0&&press(e.pointerId))button.setPointerCapture(e.pointerId)
 }
 button.onpointerup=e=>release(e.pointerId)
 button.onpointercancel=button.onlostpointercapture=e=>release(e.pointerId,true)
 // Activación por teclado o lector de pantalla sin eventos de puntero.
 button.onclick=e=>{if(!e.detail&&!e.pointerType&&owner===undefined)finish(false)}
 function show(stance='stand'){
  if(document.body.dataset.stance===stance)return
  document.body.dataset.stance=stance
  button.setAttribute('aria-pressed',String(stance!=='stand'))
  icon.setAttribute('href',stance==='prone'?'#proneIcon':'#crouchIcon')
  const tap=stance==='stand'?'Agacharse':'Levantarse'
  button.setAttribute('aria-label',tap+(stance==='prone'?'':'. Mantén pulsado para tumbarte'))
 }
 return {press,release,cancel,show}
}
