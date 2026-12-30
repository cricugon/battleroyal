import {actions,groups,conflicts,preset,preferences,readPreferences,storageKey,devices,inputName,snapshot,detect} from './gamepadConfig.js'

const solo=['weather','slot4','slot5','slot6','slot7']
const online=['pickup','heal','scores','skip','resetWoodTruck']
const duel=['uav','airstrike']

export function setupGamepad(button,apply){
 const dialog=document.createElement('dialog')
 dialog.className='padSettings'
 dialog.setAttribute('aria-labelledby',button.id+'Title')
 const tabs=['Ajustes',...Object.keys(groups)]
 dialog.innerHTML=`
 <header><h2 id="${button.id}Title">Mando</h2>
  <label><input type="checkbox" name="enabled"> Activar mando</label>
 </header>
 <div class="padDevice"><span></span><output></output></div>
 <nav aria-label="Controles del mando">${tabs.map(name=>`<button>${name}</button>`).join('')}</nav>
 <div class="padBody">
  <section>
   <p>Conecta el mando por Bluetooth o USB y pulsa un botón. Puedes seguir usando teclado, ratón y pantalla táctil.</p>
   <h3>Distribución de botones</h3>
   <div class="padProfiles"><button>Clásica <small></small></button>
    <button>Alternativa <small></small></button></div>
   <p>Usa ↑ y ↓ para cambiar de fila y ← y → para recorrerla. Cambia de pestaña con L1 y R1 (LB y RB en Xbox). En Menús puedes reasignar estos controles.</p>
   <label>Sensibilidad de cámara <output></output><input type="range" min="30" max="360" step="5" name="speed"></label>
   <label>Zona muerta <output></output><input type="range" min="0" max="50" name="deadzone"></label>
   <label><input type="checkbox" name="invert"> Invertir cámara vertical</label>
  </section>
  <div class="padRows"></div>
 </div>
 <aside role="status" hidden><span></span><button hidden>Reasignar</button><button>Cancelar</button></aside>
 <footer><button>Restablecer</button><button>Cancelar</button><button>Guardar</button></footer>`
 document.body.append(dialog)
 const find=selector=>dialog.querySelector(selector)
 const body=find('.padBody'),rows=find('.padRows'),status=find('.padDevice span'),live=find('.padDevice output')
 const notice=find('aside'),[replace,stop]=notice.querySelectorAll('button')
 const [restore,cancel,save]=dialog.querySelectorAll('footer button')
 const profiles=dialog.querySelectorAll('.padProfiles button')
 let draft,pad,base,frame,timer,listening,pending
 function message(text='',prompt=false){
  notice.hidden=!text
  notice.firstElementChild.textContent=text
  replace.hidden=!pending
  stop.textContent=prompt?'Cancelar':'Cerrar'
  save.disabled=prompt
 }
 function finish(text=''){
  clearTimeout(timer)
  listening=pending=null
  delete dialog.dataset.listening
  message(text)
  paint()
 }
 function paint(){
  for(const field of dialog.querySelectorAll('input')){
   if(field.type==='checkbox')field.checked=draft[field.name]
   else{
    field.value=draft[field.name]
    field.previousElementSibling.value=field.value+(field.name==='speed'?'°/s':' %')
   }
  }
  profiles.forEach((b,i)=>{
   const defaults=preset(i===1)
   b.setAttribute('aria-pressed',Object.keys(actions).every(a=>(draft.bindings[a]||'')===(defaults[a]||'')))
   const names=pad?[inputName(defaults.aim,pad),inputName(defaults.fire,pad)]:i?['L1','R1']:['L2','R2']
   b.querySelector('small').textContent='Apuntar y disparar con '+names.join(' / ')
  })
  for(const row of rows.children){
   const action=row.dataset.action,code=draft.bindings[action]
   const [bind,clear]=row.querySelectorAll('button')
   bind.textContent=action===listening?(pending?inputName(pending.code,pad):'Escuchando…'):inputName(code,pad)
   bind.setAttribute('aria-label',actions[action]+' · '+bind.textContent)
   bind.classList.toggle('waiting',action===listening)
   clear.disabled=!code
  }
 }
 function assign(code,others=[]){
  for(const action of others)draft.bindings[action]=''
  draft.bindings[listening]=code
  finish()
 }
 function listen(action){
  if(listening===action)return finish()
  finish()
  listening=action
  dialog.dataset.listening=''
  // Al abrir con el mando, el lector del menú puede ir un fotograma
  // por delante del de este diálogo. Ignorar también esa pulsación.
  if(pad)base=snapshot(devices()[0]||pad)
  message(actions[action]+' · Pulsa un botón o mueve una palanca hasta el extremo.',true)
  paint()
  timer=setTimeout(()=>finish('No se detectó ninguna entrada. Vuelve a intentarlo.'),15000)
 }
 function showTab(name){
  for(const b of dialog.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.textContent===name)
  find('section').hidden=name!==tabs[0]
  rows.replaceChildren()
  for(const [action,label] of Object.entries(groups[name]||{})){
   const row=document.createElement('div')
   row.dataset.action=action
   row.innerHTML=`<span>${label}</span><button></button><button aria-label="Quitar ${label}" title="Quitar asignación">×</button>`
   const mode=solo.includes(action)?'Individual':online.includes(action)?'En línea':duel.includes(action)?'Duelo por equipos':''
   if(mode)row.firstChild.appendChild(document.createElement('small')).textContent=mode
   const [bind,clear]=row.querySelectorAll('button')
   bind.onclick=()=>listen(action)
   clear.onclick=()=>{draft.bindings[action]='';finish();bind.focus()}
   rows.append(row)
  }
  finish()
  body.scrollTop=0
 }
 function poll(){
  frame=requestAnimationFrame(poll)
  const next=devices()[0]
  if(next?.index!==pad?.index||next?.id!==pad?.id||!base){
   if(pad&&listening)finish('Mando desconectado. Vuelve a seleccionar la acción.')
   pad=next
   status.textContent=pad?.id||(!window.isSecureContext?'Abre el juego con HTTPS para usar el mando.':
    !navigator.getGamepads?'Este navegador no permite leer el mando.':'Pulsa un botón del mando para detectarlo.')
   status.title=status.textContent
   status.classList.toggle('connected',!!pad)
   live.value=''
   base=pad?snapshot(pad):{}
   if(pad&&listening)base.buttons.fill(0)
   paint()
  }
  if(!next||pending)return
  pad=next
  const code=detect(pad,base)
  if(!code)return
  const name=inputName(code,pad)
  if(live.value!==name)live.value=name
  if(!listening)return
  const others=conflicts(draft.bindings,listening,code)
  if(!others.length)return assign(code)
  clearTimeout(timer)
  pending={code,others}
  paint()
  delete dialog.dataset.listening
  message(name+' se quitará de «'+others.map(a=>actions[a]).join('», «')+'» para asignarlo a «'+actions[listening]+'».',true)
  stop.focus()
 }
 replace.onclick=()=>assign(pending.code,pending.others)
 stop.onclick=()=>finish()
 for(const b of dialog.querySelectorAll('nav button'))b.onclick=()=>showTab(b.textContent)
 for(const field of dialog.querySelectorAll('input')){
  field.oninput=()=>{
   draft[field.name]=field.type==='checkbox'?field.checked:field.valueAsNumber
   paint()
  }
 }
 profiles.forEach((b,i)=>b.onclick=()=>{draft.bindings=preset(i===1);finish('Distribución aplicada. Guarda para confirmar los cambios.')})
 restore.onclick=()=>{
  draft=preferences({enabled:draft.enabled})
  showTab(tabs[0])
  message('Se han recuperado los ajustes iniciales del mando. Guarda para confirmarlo.')
 }
 cancel.onclick=()=>dialog.close()
 save.onclick=()=>{
  try{localStorage.setItem(storageKey,JSON.stringify(draft))}
  catch{
   message('El navegador ha bloqueado el guardado. '+(apply?'Se aplica solo a esta partida.':'Permite el almacenamiento para guardar los cambios.'))
   apply?.(preferences(draft))
   return
  }
  apply?.(draft)
  dialog.close()
 }
 dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation()
 dialog.oncancel=e=>{if(listening){e.preventDefault();finish()}}
 dialog.onclose=()=>{cancelAnimationFrame(frame);clearTimeout(timer)}
 button.setAttribute('aria-haspopup','dialog')
 button.onclick=()=>{
  draft=readPreferences()
  base=pad=null
  showTab(tabs[0])
  dialog.showModal()
  poll()
 }
}
