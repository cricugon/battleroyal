import {camera,contexts,devices,inputName,preset,readInput,readPreferences} from './gamepadConfig.js'
import {setupGamepad} from './gamepadSettings.js'
import {menuPanel,startMenu,navigate,goBack,scrollMenu} from './gamepadMenu.js'

const stickNav={up:'a1-',down:'a1+',west:'a0-',east:'a0+'}
const defaults=preset()

// Mantener las entradas del mando separadas de teclas, ratón y punteros.
// Al cambiar de contexto se exige soltar sólo los controles que ya estaban
// pulsados, para que aceptar no salte y acelerar no dispare al bajar.
export function gamepadState(settings,{press,release}){
 let previous,values={},held=new Set(),waiting=new Set(),clicking=false
 let repeatAt=0
 const value=action=>values[action]||0
 const strength=action=>value(action)+(held.has(action) ? .12 : 0)
 function reset(){
  const old=held
  held=new Set()
  previous=null
  values={}
  waiting.clear()
  // Un cambio de contexto cancela los gestos en curso.
  for(const action of old)release(action,true)
 }
 function poll(pad,mode,screen=mode,now=performance.now()){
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
  if(menu){
   for(const action of camera)values[action]=read(settings.bindings[action])
   // En diagonal se conserva la dirección mientras los dos ejes tengan
   // fuerzas parecidas. Así el ruido de la palanca no repite pulsaciones.
   const directions=[...next].filter(action=>stickNav[action])
   const strongest=directions.reduce((a,b)=>strength(a)>=strength(b)?a:b,null)
   for(const action of directions)if(action!==strongest)next.delete(action)
  }
  const old=held
  held=next
  for(const action of old)if(!next.has(action))release(action)
  for(const action of next){
   if(menu&&stickNav[action]){
    if(old.has(action)&&now<repeatAt)continue
    repeatAt=now+(old.has(action)?115:410)
   }else if(old.has(action))continue
   clicking=true
   try{press(action)}finally{clicking=false}
   if(menu||previous!==screen)break
  }
 }
 return {poll,reset,value,down:action=>held.has(action),get clicking(){return clicking},
  look(dt,zoom=1){
   const angle=settings.speed*Math.PI/180*dt/zoom
   return [(value('lookLeft')-value('lookRight'))*angle,(value('lookUp')-value('lookDown'))*angle*(settings.invert?-1:1)]
  }}
}

export function bindGamepad({button=document.getElementById('controllerSettings'),context,press=()=>{},release=()=>{},disconnect=()=>{}}){
 const settings=readPreferences()
 let device=null,frame=0,root=null,blurred=false,usingPad=false,last=0
 const events=new AbortController()
 const options={signal:events.signal,capture:true}
 function highlight(){
  if(usingPad&&root?.contains(document.activeElement))document.activeElement.classList.add('padFocus')
 }
 function manual(){
  if(!usingPad)return
  usingPad=false
  document.activeElement?.classList.remove('padFocus')
 }
 const state=gamepadState(settings,{
  release,
  press(action){
   usingPad=true
   if(root){
    highlight()
    if(action==='accept'||stickNav[action]||action==='pagePrev'||action==='pageNext')return navigate(root,action)
    if(goBack(root,action))return
   }
   press(action)
  }
 })
 function update(now){
  frame=requestAnimationFrame(update)
  if(blurred||document.hidden)return
  const pads=devices()
  const pad=device?pads.find(p=>p.index===device.index&&p.id===device.id):pads[0]
  if(!pad){
   if(device){device=root=null;manual();state.reset();disconnect()}
   return
  }
  if(!device)usingPad=true
  device=pad
  let mode=context()
  const previous=root
  root=menuPanel(mode)
  if(root?.matches('.padSettings[data-listening]')){root=null;mode='blocked'}
  if(root){
   mode='menu'
   if(root!==previous){
    const nav=root.querySelector('.avOptions nav,.padSettings nav')
    if(nav){
     for(const action of ['pagePrev','pageNext']){
      const name=inputName(settings.bindings[action],pad)
      // Reservar las insignias para botones con nombre corto (L1, LB…).
      if(name.length<=3)nav.dataset[action]=name
      else delete nav.dataset[action]
     }
    }
    if(usingPad){startMenu(root);highlight()}
   }
  }
  state.poll(pad,mode,root||mode,now)
  if(root)scrollMenu(root,(state.value('lookDown')-state.value('lookUp'))*Math.min(50,now-last)*.6)
  last=now
 }
 function configure(next){
  cancelAnimationFrame(frame)
  state.reset()
  device=root=null
  manual()
  Object.assign(settings,next)
  if(settings.enabled)frame=requestAnimationFrame(update)
 }
 setupGamepad(button,configure)
 state.label=action=>usingPad&&device&&settings.bindings[action]?inputName(settings.bindings[action],device):''
 window.addEventListener('blur',()=>{blurred=true;state.reset()},{signal:events.signal})
 window.addEventListener('focus',()=>{blurred=false},{signal:events.signal})
 document.addEventListener('visibilitychange',()=>state.reset(),options)
 document.addEventListener('pointerdown',manual,options)
 document.addEventListener('keydown',manual,options)
 document.addEventListener('focusin',highlight,options)
 document.addEventListener('focusout',e=>e.target.classList.remove('padFocus'),options)
 state.dispose=()=>{
  events.abort()
  cancelAnimationFrame(frame)
  state.reset()
  manual()
 }
 if(settings.enabled)frame=requestAnimationFrame(update)
 return state
}
