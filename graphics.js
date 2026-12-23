import {graphics,profiles,matchingProfile,recommended,saveGraphics,detailed,minimapSizes} from './quality.js'

const names={economico:'Ahorro',equilibrado:'Equilibrado',alta:'Alta',ultra:'Ultra'}
const pick=(key,label,values)=>`<label>${label}<select name="${key}">${values.map((v,i)=>`<option value="${i}">${v}</option>`).join('')}</select></label>`
const range=(key,label)=>`<label>${label}<span><input name="${key}" type="range" min="50" max="125" step="5"><output data-for="${key}"></output></span></label>`
const toggle=(key,label)=>`<label>${label}<input name="${key}" type="checkbox"></label>`
export function setupGraphics(button,apply){
 const sizeMap=()=>document.documentElement.style.setProperty('--radar-scale',minimapSizes[graphics.minimap].scale)
 sizeMap()
 const dialog=document.createElement('dialog')
 dialog.className='gfx'
 dialog.setAttribute('aria-labelledby',button.id+'Title')
 dialog.innerHTML=`<form>
  <header><div><small>ROBLEDO ROYALE &nbsp; / &nbsp; AJUSTES</small><h2 id="${button.id}Title">Gráficos</h2></div>
  <button type="button" class="gfxClose" aria-label="Cancelar"><svg viewBox="0 0 24 24"><path d="M5 5l14 14m0-14L5 19"/></svg></button></header>
  <div class="gfxSummary">Calidad gráfica <strong></strong></div>
  <div class="gfxPresets">${Object.entries(names).map(([k,v])=>`<button type="button" data-profile="${k}">${v}</button>`).join('')}</div>
  ${range('resolution','Resolución')}
  ${toggle('dynamic','Ajustar resolución si bajan los FPS')}
  ${pick('materials','Texturas y modelos',['Ligeros','Alta definición'])}
  ${pick('shadows','Sombras',['Desactivadas','Bajas','Altas','Ultra'])}
  ${pick('contact','Oclusión ambiental',['Desactivada','Media','Alta'])}
  ${pick('reflections','Reflejos en lluvia',['Desactivados','Medios','Altos'])}
  ${range('distance','Distancia de detalle')}
  ${pick('limit','Límite de FPS',['Sin límite','60 FPS','30 FPS'])}
  ${pick('minimap','Tamaño del minimapa',minimapSizes.map(size=>size.label))}
  ${toggle('fps','Mostrar FPS y resolución')}
  <p role="status"></p>
  <footer><button type="button" class="gfxAuto">Recomendado</button><button type="submit" class="primary">Aplicar</button></footer>
 </form>`
 document.body.append(dialog)
 const form=dialog.firstElementChild,fields=form.elements
 const presets=dialog.querySelectorAll('[data-profile]')
 const notice=dialog.querySelector('p')
 const read=()=>Object.fromEntries(Object.keys(graphics).map(key=>[key,
  fields[key].type==='checkbox'?fields[key].checked:Number(fields[key].value)]))
 function describe(){
  const value=read(),profile=matchingProfile(value)
  dialog.querySelector('strong').textContent=names[profile]||'Personalizada'
  for(const b of presets)b.setAttribute('aria-pressed',String(b.dataset.profile===profile))
  for(const out of dialog.querySelectorAll('output'))out.value=value[out.dataset.for]+' %'
  const reload=apply&&detailed!==!!value.materials
  notice.textContent=(reload?'Texturas y modelos cambiarán al volver a entrar. ':'')+
   (value.limit===2?'El límite de 30 FPS reduce la carga gráfica y ayuda a ahorrar batería.':
    reload?'El resto se aplica ahora.':'Se guarda en este navegador. Si el juego va lento, baja primero las sombras y la resolución.')
 }
 function fill(value){
  for(const [key,v] of Object.entries(value)){
   if(fields[key].type==='checkbox')fields[key].checked=v
   else fields[key].value=v
  }
  describe()
 }
 for(const b of presets)b.onclick=()=>fill(profiles[b.dataset.profile])
 dialog.querySelector('.gfxAuto').onclick=()=>fill(profiles[recommended()])
 dialog.querySelector('.gfxClose').onclick=()=>dialog.close()
 // Keep movement, pause and map shortcuts out of native form controls.
 dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation()
 form.oninput=describe
 form.onsubmit=e=>{
  e.preventDefault()
  const next=read()
  const redraw=Object.keys(next).some(key=>key!=='minimap'&&next[key]!==graphics[key])
  const saved=saveGraphics(next)
  sizeMap()
  // A preset in a shared preview link is a starting point for this session.
  const url=new URL(location.href)
  if(url.searchParams.has('graficos')){
   url.searchParams.delete('graficos')
   try{history.replaceState(history.state,'',url)}catch{}
  }
  if(redraw)apply?.()
  if(!saved){
   notice.textContent='Cambios aplicados en esta sesión. El navegador ha bloqueado el guardado. Cierra la ventana para continuar.'
   return
  }
  dialog.close()
 }
 button.onclick=()=>{
  fill(graphics)
  dialog.showModal()
  dialog.scrollTop=0
 }
}
