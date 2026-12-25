import {defaults,isMuted,saveSound,soundSettings} from './audioMix.js'
import {createPreview} from './audioPreview.js'
import url from './assets/radio/rumba-tres.mp3'

// The lobby and the online match are separate bundles in the same page.
// Share the decoded track, but load it only on a preview or an audible car.
// Use the last full tenth of a second, before the MP3 encoder padding.
globalThis.robledoRadio??={url,title:'Rumba Tres · Acuérdate que te quiero',duration:187.7}

const channels=[
 ['effects','Efectos','Armas, explosiones y rachas','M2 12h3l2-7 4 14 3-10 2 6 2-3h4',1600],
 ['steps','Pasos','Pisadas y salpicaduras','M4 13c-2-4-1-10 2-10 3 0 4 6 3 10zM5 16h4v1a2 2 0 0 1-4 0zM15 16c-1-4 0-10 3-10 3 0 4 6 2 10zM15 19h4v1a2 2 0 0 1-4 0z',1600],
 ['alerts','Avisos','Alertas de equipo y peligro','M5 11a7 7 0 1 1 14 0l2 6H3zM10 20q2 3 4 0M12 2v2',650],
 ['ambience','Ambiente','Viento, tráfico y voces del bar','M3 8h8a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M4 16h9a3 3 0 1 1-3 3',4000],
 ['rain','Lluvia','Lluvia y gotas al caer','M5 14a4 4 0 0 1 1-8 6 6 0 0 1 11 1 4 4 0 1 1 2 7M9 13l-2 5m7-5-3 8m7-4-1 3',4500],
 ['music','Música','Guitarra instrumental','M9 17V5l11-2v12M9 9l11-2M9 17a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0M20 15a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0',12000],
 ['radio','Radio','Música de los coches y del bar','M3 8l15-6M4 8h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2v-9q0-2 2-2ZM11 14.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M15 12h4m-4 4h3',12000]
]
const svg=path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const speaker=off=>`<svg aria-hidden="true"><use href="#${off?'mute':'sound'}icon"/></svg>`
const playIcon=svg('M8 5l11 7-11 7z'),stopIcon=svg('M6 6h12v12H6z')

export function syncSoundIcon(){
 const off=isMuted(),button=document.getElementById('audio')
 document.getElementById('sounduse').setAttribute('href',off?'#muteicon':'#soundicon')
 const action=off?'Activar sonido':'Silenciar'
 button.setAttribute('aria-label',action)
 button.title=action+' (V)'
}

export function setupSound(button){
 const id=button.id
 const dialog=document.createElement('dialog')
 dialog.className='gfx soundPanel'
 dialog.setAttribute('aria-labelledby',id+'Title')
 const row=([key,label,help,icon])=>`
  <div class="soundRow ${key}" data-channel="${key}">
   <label for="${id}-${key}">${icon?svg(icon):speaker(false)}<span>${label}<small>${help}</small></span></label>
   <input type="range" id="${id}-${key}" name="${key}" min="0" max="100" step="1" aria-label="${label}">
   <output for="${id}-${key}"></output>
   <button type="button" class="listen" aria-pressed="false"></button>
  </div>`
 dialog.innerHTML=`<form>
  <header><div><small>ROBLEDO ROYALE &nbsp; / &nbsp; AJUSTES</small><h2 id="${id}Title">Sonido</h2></div>
   <button type="button" class="gfxClose" aria-label="Cancelar">${svg('M5 5l14 14m0-14L5 19')}</button></header>
  ${row(['master','Volumen general','Todos los sonidos'])}
  <div class="soundChannels">${channels.map(row).join('')}</div>
  <p role="status"></p>
  <footer><button type="button" class="gfxAuto">${svg('M3 11a9 9 0 1 1 3 7M3 5v6h6')}Restablecer</button>
   <button type="submit" class="primary">Aplicar</button></footer>
 </form>`
 document.body.append(dialog)
 const form=dialog.firstElementChild,notice=dialog.querySelector('p')
 const rows=[...form.querySelectorAll('.soundRow')].map(el=>({
  key:el.dataset.channel,el,input:el.querySelector('input'),out:el.querySelector('output'),listen:el.querySelector('button')
 }))
 const muted=()=>draft.muted||!draft.master
 let draft,playing,preview,timer,warning
 function paint(){
  const off=muted()
  for(const {key,input,out,listen,el} of rows){
   const master=key==='master',on=master?off:key===playing
   input.value=draft[key]
   input.style.setProperty('--level',draft[key]+'%')
   out.value=draft[key]+' %'
   input.setAttribute('aria-valuetext',out.value)
   el.classList.toggle('silent',!master&&(off||!draft[key]))
   const label=master?(off?'Activar sonido':'Silenciar todo'):
    (on?'Detener muestra de ':'Probar ')+input.getAttribute('aria-label').toLowerCase()
   listen.title=label
   listen.setAttribute('aria-label',label)
   listen.setAttribute('aria-pressed',String(on))
   listen.disabled=!master&&(off||!draft[key]||!window.AudioContext)
   if(listen.dataset.state!==String(on)){
    listen.innerHTML=master?speaker(off):on?stopIcon:playIcon
    listen.dataset.state=String(on)
   }
  }
  notice.textContent=warning||(!window.AudioContext?'Este navegador no admite audio.':
   off?'El sonido está silenciado. Actívalo para escuchar las muestras.':
   playing?'Ajusta el volumen mientras escuchas la muestra.':
   'Pulsa ▶ para probar un sonido. Los ajustes se guardan en este navegador.')
 }
 function stop(){
  clearTimeout(timer);playing=null
  preview?.stop()
 }
 function update(){
  if(playing&&(muted()||!draft[playing]))stop()
  preview?.update(draft)
  paint()
 }
 function listenTo(key){
  const wasPlaying=playing
  stop()
  warning=''
  if(key==='master'){
   draft.muted=!muted()
   if(!draft.master)draft.master=defaults.master
  }else if(key!==wasPlaying){
   const error=()=>{
    if(playing!==key)return
    stop();warning='No se ha podido reproducir la muestra en este navegador.';paint()
   }
   playing=key
   try{
    preview??=createPreview()
    preview.play(key,draft).catch(error)
    timer=setTimeout(()=>{stop();paint()},channels.find(c=>c[0]===key)[4])
   }catch{error()}
  }
  paint()
 }
 for(const {key,input,listen} of rows){
  input.oninput=()=>{
   draft[key]=input.valueAsNumber
   if(key==='master')draft.muted=false
   update()
  }
  listen.onclick=()=>listenTo(key)
 }
 dialog.querySelector('.gfxAuto').onclick=()=>{stop();draft={...defaults};warning='';paint()}
 dialog.querySelector('.gfxClose').onclick=()=>dialog.close()
 dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation()
 form.onsubmit=e=>{
  e.preventDefault()
  stop()
  const saved=saveSound(draft)
  syncSoundIcon()
  if(saved)dialog.close()
  else{warning='Cambios aplicados en esta sesión. El navegador ha bloqueado el guardado.';paint()}
 }
 const hide=()=>{if(document.hidden&&dialog.open){stop();paint()}}
 dialog.onclose=()=>{
  stop();preview?.close();preview=null
  document.removeEventListener('visibilitychange',hide)
 }
 button.setAttribute('aria-haspopup','dialog')
 button.onclick=()=>{
  draft=soundSettings();warning='';paint()
  document.addEventListener('visibilitychange',hide)
  dialog.showModal()
  dialog.scrollTop=0
 }
 syncSoundIcon()
}
