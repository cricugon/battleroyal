import {camera,contexts,devices,preset,readInput,readPreferences} from './gamepadConfig.js'
import {setupGamepad} from './gamepadSettings.js'

const stickNav={up:'a1-',down:'a1+',west:'a0-',east:'a0+'}
const defaults=preset()
function navigate(root,action){
 const choices=[...root.querySelectorAll('button:enabled,input:enabled')].filter(el=>el.offsetWidth&&el.offsetHeight)
 if(!choices.length)return
 const i=choices.indexOf(document.activeElement)
 const step=action==='up'||action==='west'?-1:1
 const el=choices[i]
 if(el?.type==='range'&&(action==='west'||action==='east')){
  if(step>0)el.stepUp()
  else el.stepDown()
  el.dispatchEvent(new Event('input',{bubbles:true}))
  el.dispatchEvent(new Event('change',{bubbles:true}))
  return
 }
 const next=i<0?(root.querySelector('#resume')||choices[0]):choices[(i+step+choices.length)%choices.length]
 const target=action==='accept'&&el?el:next
 if(!target.classList.contains('padFocus')){
  target.classList.add('padFocus')
  target.addEventListener('blur',()=>target.classList.remove('padFocus'),{once:true})
 }
 target.focus({preventScroll:true})
 target.scrollIntoView({block:'nearest',inline:'nearest'})
 if(action==='accept')target.click()
}

// Mantener las entradas del mando separadas de teclas, ratón y punteros.
// Al cambiar de contexto se exige soltar sólo los controles que ya estaban
// pulsados, para que aceptar no salte y acelerar no dispare al bajar.
export function gamepadState(settings,{press,release}){
 let previous,values={},held=new Set(),waiting=new Set(),clicking=false
 const value=action=>values[action]||0
 function reset(){
  const old=held
  held=new Set()
  previous=null
  values={}
  waiting.clear()
  // Un cambio de contexto cancela los gestos en curso.
  for(const action of old)release(action,true)
 }
 function poll(pad,mode,screen=mode){
  const menu=mode==='menu'||mode==='pause'
  const changed=previous!==screen
  if(changed){reset();previous=screen}
  if(!contexts[mode])return
  const read=code=>readInput(pad,code,settings.deadzone/100)
  const next=new Set()
  for(const action of contexts[mode]){
   let v=read(settings.bindings[action])
   // La palanca también navega los menús, salvo si el jugador le ha
   // asignado otra función o ha cambiado la dirección de la cruceta.
   const alt=stickNav[action]
   if(menu&&alt&&settings.bindings[action]===defaults[action]&&!contexts.menu.some(a=>settings.bindings[a]===alt)){
    v=Math.max(v,read(alt))
   }
   if(changed&&v>.15)waiting.add(action)
   if(v<=.15)waiting.delete(action)
   values[action]=waiting.has(action)?0:v
   if(values[action]>(held.has(action) ? .25 : .5))next.add(action)
  }
  if(mode==='menu')for(const action of camera)values[action]=read(settings.bindings[action])
  const old=held
  held=next
  for(const action of old)if(!next.has(action))release(action)
  for(const action of next){
   if(old.has(action))continue
   clicking=true
   try{press(action)}finally{clicking=false}
   if(previous!==screen)break
  }
 }
 return {poll,reset,value,down:action=>held.has(action),get clicking(){return clicking},
  look(dt,zoom=1){
   const angle=settings.speed*Math.PI/180*dt/zoom
   return [(value('lookLeft')-value('lookRight'))*angle,(value('lookUp')-value('lookDown'))*angle*(settings.invert?-1:1)]
  }}
}

export function bindGamepad({context,press,release,disconnect}){
 const settings=readPreferences()
 let device=null,frame=0,root=null,blurred=false
 const state=gamepadState(settings,{
  release,
  press(action){
   if(root){
    if(action==='accept'||stickNav[action])return navigate(root,action)
    if(root.matches('dialog.gfx,dialog.padSettings'))return root.close()
   }
   press(action)
  }
 })
 function update(){
  frame=requestAnimationFrame(update)
  if(blurred||document.hidden)return
  const pads=devices()
  const pad=device?pads.find(p=>p.index===device.index&&p.id===device.id):pads[0]
  if(!pad){
   if(device){device=null;state.reset();disconnect()}
   return
  }
  device=pad
  let mode=context()
  root=document.querySelector('dialog[open]')
  if(root){
   if(root.matches('.padSettings[data-listening]'))mode='blocked'
   else if(root.matches('.gfx,.padSettings,#scores'))mode='menu'
   else mode='blocked'
  }else if(mode==='pause'||mode==='menu'){
   root=document.querySelector('#modal:not([hidden]) > .panel:not([hidden]),#bag:not([hidden])')
  }
  state.poll(pad,mode,mode==='blocked'?mode:root||mode)
 }
 function configure(next){
  cancelAnimationFrame(frame)
  state.reset()
  device=null
  Object.assign(settings,next)
  if(settings.enabled)frame=requestAnimationFrame(update)
 }
 setupGamepad(document.getElementById('controllerSettings'),configure)
 window.addEventListener('blur',()=>{blurred=true;state.reset()})
 window.addEventListener('focus',()=>{blurred=false})
 document.addEventListener('visibilitychange',()=>state.reset())
 if(settings.enabled)frame=requestAnimationFrame(update)
 return state
}
