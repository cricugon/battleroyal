import {hash} from './appearance.js'
import {bodies,hairstyles,hairColors,hairNames,skinColors,outfits,glasses,hats} from './avatarCatalog.js'
import {avatarIcon} from './avatarIcons.js'
import {requiredLevel,levelForXp} from '../shared/levels.js'
import {AVATAR_LIMITS} from '../shared/avatar.js'
import {skinCollection} from './skinCollection.js'

const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
const cuts=[
 'M7 11Q12 2 23 7L26 11Q17 5 7 11',
 'M7 12V8Q8 4 16 4T25 8V12L22 9H10Z',
 'M7 15Q4 5 15 4Q27 3 25 15L20 7Q16 12 9 11Z',
 'M7 14L6 8Q1 3 14 2Q27 0 25 13L21 8Q18 12 9 10Z',
 'M7 16Q1 14 5 10Q2 5 9 5Q10 1 15 3Q19 0 22 4Q29 4 27 9Q32 13 25 16L22 10Q18 14 15 10Q10 13 8 11Z',
 'M13 10L11 5L14 6 15 1 18 5 20 3 19 10Z',
 'M7 17Q1 4 16 4T25 17L22 10 19 14 18 11 15 14 13 10 9 13Z',
 'M8 24H4L5 12Q6 1 17 4Q28 4 27 17L29 24H23L22 10Q13 14 10 10Z',
 'M11 29H3L5 10Q8 2 16 4Q28 3 27 19L30 29H21L24 15 16 7 8 15Z',
 'M7 16Q1 5 13 4Q26 2 25 15Q30 12 30 27Q26 25 24 19L22 10 14 7 9 11Z',
 'M7 17Q2 7 11 5Q9 0 16 1T21 5Q30 9 25 17L22 11 16 7 9 11Z',
 'M6 17Q5 23 1 24Q0 11 6 11Q6 3 16 4Q26 3 26 11Q32 10 31 24Q26 23 25 15L21 10 16 7 9 11Z'
]
function cut(i){
 return `<svg viewBox="0 0 32 32" aria-hidden="true" class="cutIcon">
 <path fill="#9eb0bc" d="M8 17C4 0 28 0 24 17Q26 20 23 21Q16 33 9 21Q6 20 8 17"/>
 <path fill="currentColor" d="${cuts[i]}"/>
 <path d="M11 17h2m6 0h2m-7 5q2 1 4 0" stroke="#1b2a34" stroke-width="1.5"/></svg>`
}
const options=(field,items,pic)=>`<div class="choices" data-field="${field}">${items.map((name,i)=>
 `<button type="button" data-choice="${i}">${pic?.(i)||''}<span>${name}</span></button>`).join('')}</div>`
const palette=(field,colors,names)=>`<div class="choices tones" data-field="${field}">${colors.map((color,i)=>{
 const name=names?.[i]||'Tono de piel '+(i+1)
 return `<button type="button" data-choice="${i}" title="${name}" aria-label="${name}" style="--swatch:${color}"></button>`
}).join('')}</div>`
const tabs=['Ropa','Pelo','Aspecto','Gafas y gorros','Armas']
const weaponTab=tabs.indexOf('Armas')
const lock=icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2')
const zoomIn=icon('M4 21a8 7 0 0 1 16 0M7 8a5 5 0 1 0 10 0A5 5 0 1 0 7 8Z')
const zoomOut=icon('M5 9l7-1 7 1m-7 0v5l-4 8m4-8 4 8M10 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0')
const layout=`
 <header>
  <div><small>ROBLEDO ROYALE &nbsp; / &nbsp; VESTUARIO</small><h2 id="wardrobeTitle">Mi avatar</h2></div>
  <button type="button" class="close" aria-label="Cerrar sin guardar">${icon('m5 5 14 14m0-14L5 19')}</button>
 </header>
 <div class="avStage">
  <div id="avatarView"></div>
  <div class="avTag"><i></i><bdi></bdi></div>
  <button type="button" id="avZoom"></button>
  <div class="avRotate"><button type="button" aria-label="Girar a la izquierda" data-turn="-1">${icon('m15 6-6 6 6 6')}</button>
  <span>Girar 360°</span><button type="button" aria-label="Girar a la derecha" data-turn="1">${icon('m9 6 6 6-6 6')}</button></div>
  <span id="avWait" role="status">Cargando personaje…</span>
 </div>
 <div class="skinStage" hidden></div>
 <div class="avOptions">
  <nav aria-label="Personalización">${tabs.map((name,i)=>`<button data-tab="${i}">${name}</button>`).join('')}</nav>
  <div class="weaponTools" hidden>
   <div class="weaponModes" role="group" aria-label="Personalizar arma">
    <button type="button" data-weapons="skins" aria-pressed="true">${icon('M4 13 14 3l7 7-10 10-7-7Zm4-4 7 7M3 16l5 5H3z')}Skins</button>
    <button type="button" data-weapons="mods" aria-pressed="false">${icon('M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Zm0-3v7m0 8v7M1 12h7m8 0h7')}Accesorios</button>
   </div>
   <div class="skinTools"></div>
  </div>
  <div class="avScroll">
   <section><h3>Equipación</h3>${options('outfit',outfits,i=>avatarIcon('outfit',i))}</section>
   <section hidden><h3>Color de pelo</h3>${palette('hairColor',hairColors,hairNames)}<h3>Peinado</h3>${options('hair',hairstyles,cut)}</section>
   <section hidden><h3>Cuerpo</h3>${options('body',bodies)}<h3>Tono de piel</h3>${palette('skin',skinColors)}</section>
   <section hidden><h3>Gorros y sombreros</h3>${options('hat',hats,i=>avatarIcon('hat',i))}
    <h3>Gafas</h3>${options('glasses',glasses,i=>avatarIcon('glasses',i))}</section>
   <section class="weaponPane" aria-label="Personalización del arma" hidden>
    <div class="skinGrid" aria-label="Skins de arma"></div>
    <div class="weaponMods" hidden></div>
   </section>
  </div>
 </div>
 <footer>
  <div role="alert" hidden></div>
  <p class="skinHint" hidden>${icon('M3 9h18v4H3zM5 13v8h14v-8m-7-4v12M12 9C-2 9 8-4 12 9m0 0c14 0 4-13 0 0')}<span>Consigue skins en cajas o al subir de nivel.</span></p>
  <button id="endPreview" type="button" hidden>${icon('M8 5 2 11l6 6M2 11h13a6 6 0 0 1 0 12')}Volver</button>
  <span id="lockedPreview" role="status" hidden>${lock}<span></span></span>
  <button id="randomAvatar" type="button">${icon('M3 6h2c6 0 8 12 14 12h2m-3-3 3 3-3 3M3 18h2q3 0 5-3m4-6q2-3 5-3h2m-3-3 3 3-3 3')}Al azar</button>
  <button type="button" id="saveAvatar" class="primary" disabled>${icon('m4 12 5 5L20 6')}<span>Guardar avatar</span></button>
 </footer>`

export function openWardrobe(user,save,skinId){
 const dialog=document.createElement('dialog')
 dialog.id='wardrobe'
 dialog.setAttribute('aria-labelledby','wardrobeTitle')
 dialog.innerHTML=layout
 const one=q=>dialog.querySelector(q),all=q=>dialog.querySelectorAll(q)
 one('bdi').textContent=user.name
 document.body.append(dialog)
 const stage=one('#avatarView'),confirm=one('#saveAvatar'),error=one('[role=alert]')
 const seed=hash(user.id),body=seed%2
 const level=user.level??levelForXp(user.xp)
 const unlocked=Object.entries(AVATAR_LIMITS).map(([field,n])=>[
  field,Array.from({length:n},(_,i)=>i).filter(i=>requiredLevel(field,i)<=level)
 ])
 for(const b of all('[data-choice]')){
  const field=b.parentElement.dataset.field,i=+b.dataset.choice
  const need=requiredLevel(field,i)
  if(need<=level)continue
  b.dataset.required=need
  b.setAttribute('aria-label','Probar '+b.querySelector('span').textContent+' · Se desbloquea en el nivel '+need)
  b.querySelector('span').insertAdjacentHTML('beforeend',`<small>${lock}Nivel ${need}</small>`)
 }
 let draft=user.avatar?{...user.avatar}:{body,hair:body?7:2,hairColor:1,skin:2,outfit:0,glasses:0}
 const initialAvatar=draft,equipped={...user.equippedSkins}
 let view,skins,zoom=false,saving=false,drag=null,preview=null
 const saveLabel=()=>one('.skinStage').hidden?'Guardar avatar':'Guardar cambios'
 function setZoom(near){
  zoom=near
  view?.zoom(near)
  one('#avZoom').innerHTML=near?zoomOut+'Cuerpo':zoomIn+'Cara'
  one('.avStage').classList.toggle('zoom',near)
 }
 function tab(index){
  if(preview)update()
  const weapons=index===weaponTab
  if(weapons)skins??=skinCollection(dialog,user,equipped,skinId)
  one('#wardrobeTitle').textContent=weapons?'Mis armas':'Mi avatar'
  one('.avStage').hidden=one('#randomAvatar').hidden=weapons
  one('.skinStage').hidden=one('.weaponTools').hidden=one('.skinHint').hidden=!weapons
  one('#saveAvatar span').textContent=saveLabel()
  confirm.disabled=!weapons&&!view
  for(const btn of all('[data-tab]'))btn.setAttribute('aria-pressed',String(+btn.dataset.tab===index))
  all('.avScroll > section').forEach((section,i)=>section.hidden=i!==index)
  one('.avScroll').scrollTop=0
  if(!weapons)setZoom(index!==0)
 }
 // Una prueba nunca modifica el borrador que se envía al guardar.
 function update(button=null){
  preview=button?{...draft,[button.parentElement.dataset.field]:+button.dataset.choice}:null
  one('#endPreview').hidden=one('#lockedPreview').hidden=!preview
  confirm.hidden=one('#randomAvatar').hidden=!!preview
  confirm.disabled=!!preview||!view
  if(preview)one('#lockedPreview span').textContent='Vista previa · Nivel '+button.dataset.required
  for(const btn of all('[data-choice]')){
   btn.setAttribute('aria-pressed',String(+btn.dataset.choice===(draft[btn.parentElement.dataset.field]??0)))
   btn.classList.toggle('trying',btn===button)
  }
  view?.change(preview||draft)
 }
 stage.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  stage.setPointerCapture(e.pointerId)
  drag=e.clientX
 }
 stage.onpointermove=e=>{
  if(drag===null||!stage.hasPointerCapture(e.pointerId))return
  view?.rotate((e.clientX-drag)*.016)
  drag=e.clientX
 }
 stage.onlostpointercapture=()=>{drag=null}
 dialog.oncancel=e=>{if(saving)e.preventDefault()}
 dialog.onclose=()=>{view?.dispose();dialog.remove()}
 dialog.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||saving)return
  if(b.matches('.close'))return dialog.close()
  if(b.dataset.tab)return tab(+b.dataset.tab)
  if(b.matches('[data-skin],[data-cycle],[data-wear],[data-weapons],[data-mod]'))return skins.choose(b)
  if(b.id==='avZoom')return setZoom(!zoom)
  if(b.dataset.turn)return view?.rotate(+b.dataset.turn*Math.PI/4)
  if(b.id==='endPreview'){
   const tried=one('.trying')
   update()
   return tried?.focus()
  }
  if(b.dataset.choice){
   if(b.dataset.required)return update(b.classList.contains('trying')?null:b)
   const field=b.parentElement.dataset.field
   if((draft[field]??0)!==+b.dataset.choice)draft={...draft,[field]:+b.dataset.choice}
   else if(!preview)return
   update()
  }else if(b.id==='randomAvatar'){
   draft=Object.fromEntries(unlocked.map(([field,ids])=>[field,ids[Math.floor(Math.random()*ids.length)]]))
   update()
  }else if(b===confirm&&!preview){
   saving=true
   confirm.disabled=true
   error.hidden=true
   one('#saveAvatar span').textContent='Guardando…'
   try{
    // Saving only a weapon should preserve the original, uncustomized avatar.
    const avatar={...draft}
    if(!avatar.hat)delete avatar.hat
    const disabled=skins?.disabledUpgrades
    const weaponsOnly=draft===initialAvatar&&(!one('.skinStage').hidden||disabled!==undefined)
    await save(weaponsOnly?undefined:avatar,equipped,disabled)
    dialog.close()
   }catch(err){
    error.textContent=err.message
    error.hidden=false
    confirm.disabled=false
    one('#saveAvatar span').textContent=saveLabel()
   }finally{saving=false}
  }
 }
 update()
 tab(skinId?weaponTab:0)
 dialog.showModal()
 import('./avatarView.js').then(async module=>{
  const initial=preview||draft
  view=await module.showAvatar(stage,initial,zoom)
  if(!dialog.open){view?.dispose();return}
  if((preview||draft)!==initial)view.change(preview||draft)
  view.zoom(zoom)
  one('#avWait').hidden=true
  confirm.disabled=saving||!!preview
 }).catch(()=>{
  one('#avWait').textContent='No se pudo cargar la vista 3D. Cierra y vuelve a intentarlo.'
 })
}
