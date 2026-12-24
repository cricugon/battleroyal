import {ITEMS} from '../shared/catalog.js'
import {WEAPONS,TIERS,SKINS,getSkin} from '../shared/skins.js'
import {skinLevel} from '../shared/levels.js'
import {skinIcon} from './skinIcon.js'
import {OFFERS,gunSpec} from '../shared/store.js'
import {coinIcon} from './coinIcon.js'

const icon=path=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const lock=icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2')
const check=icon('m4 12 5 5L20 6')
const down=icon('m6 9 6 6 6-6')
const pin=icon('M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z')
const shop='Súper M · Calle Huertas, 16',locationHint='Punto 22 del mapa'
const symbols={
 mag:icon('M5 3h12l-.4 3H6Zm1 3c0 5 1 10 5 14l9-4c-3-3-4-7-4-10M9 8l2 7m2-7 2 6M9 21l12-5'),
 scope:icon('M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 1v7m0 8v7M1 12h7m8 0h7M12 11v2')
}
const base={name:'De serie',color:'#b8c8d6'}
const nameOf=skin=>skin?.name||'Original'
const rarity=skin=>skin?TIERS[skin.tier]:base

export function skinCollection(dialog,{ownedSkins:ids=[],skinCounts={},storeUpgrades=[],disabledUpgrades=[]},equipped,skinId){
 const owned=new Set(ids)
 const prize=owned.has(skinId)?getSkin(skinId):null
 const copies=skin=>skin&&owned.has(skin.id)?skinCounts[skin.id]||1:0
 const one=q=>dialog.querySelector(q)
 const stage=one('.skinStage'),tools=one('.skinTools'),grid=one('.skinGrid')
 const mods=one('.weaponMods'),scroll=one('.avScroll'),hint=one('.skinHint span')
 const skinHint=hint.textContent,disabled=new Set(disabledUpgrades)
 const active=id=>storeUpgrades.includes(id)&&!disabled.has(id)
 stage.innerHTML=`
  <div class="skinWeapons">
   <button type="button" aria-label="Arma anterior" data-cycle="-1">${icon('m15 6-6 6 6 6')}</button>
   <div class="skinSelect">
    <select aria-label="Tipo de arma">${WEAPONS.map(w=>`<option value="${w}">${ITEMS[w].name}</option>`).join('')}</select>${down}
   </div>
   <button type="button" aria-label="Arma siguiente" data-cycle="1">${icon('m9 6 6 6-6 6')}</button>
  </div>
  <div class="skinArt" aria-hidden="true"></div>
  <div class="skinCaption" role="status"></div>`
 tools.innerHTML=`
  <span class="skinCount"></span>
  <div class="skinSelect"><select aria-label="Filtrar skins">
   <option value="all">Todas las skins</option>
   <option value="owned">Solo las mías</option>
   <option value="duplicates">Repetidas</option>
   ${TIERS.map(({name},i)=>`<option value="${i}">${name}</option>`).join('')}
  </select>${down}</div>`
 const weapon=stage.querySelector('select'),filter=tools.querySelector('select')
 // Start on a weapon with something to try, including a newly earned skin.
 weapon.value=prize?.weapon??getSkin(ids.at(-1))?.weapon??WEAPONS[0]

 function accessories(){
  const cards=OFFERS.filter(o=>o.weapon===weapon.value).map(o=>{
   const owned=storeUpgrades.includes(o.id),on=active(o.id)
   const title=o.name.split(' · ')[0]
   const status=!owned?'Bloqueado':on?'En uso':'Desbloqueado'
   return `<article class="modCard${on?' modOn':''}">
    <div class="modIcon">${symbols[o.upgrade]}</div>
    <div class="modInfo"><small>${!owned?lock:check}${status}</small>
     <strong>${title}</strong><span>${o.info}</span></div>
    ${owned?`<button type="button" data-mod="${o.id}" aria-label="${title}" aria-pressed="${on}">${on?'Quitar':'Equipar'}</button>`
      :`<span class="modPrice">${coinIcon}${o.price} <span>monedas</span></span>`}
   </article>`
  })
  mods.innerHTML=cards.join('')+`<div class="modShop">${pin}
   <div><strong>${shop}</strong><span>${locationHint}. Pídele mejoras al tendero.</span></div></div>`
 }
 function summary(){
  const gun=gunSpec(weapon.value,storeUpgrades.filter(active))
  one('.skinMods').innerHTML=`<span class="${active(gunKey('mag'))?'modOn':''}">Cargador <b>${gun.mag}</b></span>
   <span class="${active(gunKey('scope'))?'modOn':''}">Mira <b>${String(gun.zoom).replace('.',',')}×</b></span>`
 }
 const gunKey=type=>weapon.value+'-'+type
 function switchMode(mode){
  const editing=mode==='mods'
  mods.hidden=!editing
  grid.hidden=tools.hidden=editing
  for(const btn of dialog.querySelectorAll('[data-weapons]'))btn.setAttribute('aria-pressed',String(btn.dataset.weapons===mode))
  if(editing)hint.innerHTML=`<span class="modTip">Puedes volver a equiparlos gratis.</span><span class="modAddress">${shop} · ${locationHint}</span>`
  else hint.textContent=skinHint
  list()
 }

 function card(skin){
  const {name,color}=rarity(skin)
  const locked=skin&&!owned.has(skin.id)
  const level=locked&&skinLevel(skin.id)
  const count=copies(skin)
  const label=locked?'Vista previa de skin bloqueada':'Equipar'
  return `<button type="button" tabindex="-1" data-skin="${skin?.id||''}" style="--rarity:${color}"
   aria-label="${label} · ${nameOf(skin)} · ${name}${count>1?' · '+count+' copias':''}${level?' · Nivel '+level+' o caja':''}">
   <span class="skinTier">${name}${locked?lock:''}</span>
   <span class="skinThumb" aria-hidden="true">${skinIcon(weapon.value,skin?.id)}</span>
   <span class="skinName">${nameOf(skin)}${count>1?'<span class="skinCopies">×'+count+'</span>':''}${level?'<span class="skinCopies">Nv. '+level+'</span>':''}</span></button>`
 }
 function preview(skin){
  const current=getSkin(equipped[weapon.value])
  const {color,name}=rarity(skin)
  const count=copies(skin)
  const level=skin&&skinLevel(skin.id)
  for(const btn of grid.querySelectorAll('button')){
   const id=btn.dataset.skin
   btn.setAttribute('aria-pressed',String(id===(current?.id||'')))
   btn.classList.toggle('inspected',id===(skin?.id||''))
  }
  stage.style.setProperty('--rarity',color)
  one('.skinArt').innerHTML=skinIcon(weapon.value,skin?.id)
  const state=skin===current?check+'Equipada':count
   ?`<button type="button" class="skinWear" data-wear="${skin.id}">Equipar</button>`
   :lock+(level?'Nivel '+level+' o caja':'Solo en cajas')
  one('.skinCaption').innerHTML=`
   <span class="skinTier">${name}</span>
   <strong>${nameOf(skin)}</strong>
   <span class="skinState">${state}${count>1?' · '+count+' copias':''}</span>
   <small class="skinMods"></small>`
  summary()
 }
 function list(inspect){
  scroll.scrollTop=0
  if(!mods.hidden){
   accessories()
   preview(getSkin(equipped[weapon.value]))
   return
  }
  const skins=SKINS.filter(s=>s.weapon===weapon.value)
  const mine=skins.filter(s=>owned.has(s.id)).reverse()
  // Keep the latest shop prize at the top even when it was a repeat.
  if(prize?.weapon===weapon.value)mine.unshift(...mine.splice(mine.indexOf(prize),1))
  one('.skinCount').textContent=`Colección · ${mine.length} / ${skins.length}`
  const options=filter.value==='all'?[null,...mine,...skins.filter(s=>!owned.has(s.id))]
    :filter.value==='duplicates'?mine.filter(s=>copies(s)>1)
    :filter.value==='owned'?[null,...mine]:skins.filter(s=>s.tier===+filter.value)
  grid.innerHTML=options.map(card).join('')||'<p class="skinEmpty" role="status">No tienes skins repetidas de esta arma.</p>'
  preview(inspect||getSkin(equipped[weapon.value]))
  const first=grid.querySelector('.inspected')||grid.querySelector('button')
  if(first)first.tabIndex=0
 }
 weapon.onchange=filter.onchange=()=>list()
 // One tab stop for up to 61 designs. Arrow keys move the focus only.
 grid.onfocusin=e=>{
  const old=grid.querySelector('[tabindex="0"]')
  if(old)old.tabIndex=-1
  e.target.tabIndex=0
 }
 grid.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return
  e.preventDefault()
  const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const buttons=[...grid.children],index=buttons.indexOf(e.target)
  const next={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index-cols,ArrowDown:index+cols,Home:0,End:buttons.length-1}
  buttons[next[e.key]]?.focus()
 }
 list(prize)
 function choose(btn){
  if(btn.dataset.weapons)return switchMode(btn.dataset.weapons)
  if(btn.dataset.mod){
   const id=btn.dataset.mod
   if(!storeUpgrades.includes(id))return
   if(disabled.has(id))disabled.delete(id)
   else disabled.add(id)
   const on=active(id),card=btn.closest('.modCard')
   card.classList.toggle('modOn',on)
   card.querySelector('small').innerHTML=check+(on?'En uso':'Desbloqueado')
   btn.setAttribute('aria-pressed',String(on))
   btn.textContent=on?'Quitar':'Equipar'
   summary()
   return
  }
  if(btn.dataset.cycle){
   weapon.selectedIndex=(weapon.selectedIndex+WEAPONS.length+Number(btn.dataset.cycle))%WEAPONS.length
   list()
   return
  }
  const skin=getSkin(btn.dataset.wear||btn.dataset.skin)
  // Locked designs can be inspected without overwriting the current slot.
  if(!skin)delete equipped[weapon.value]
  else if(owned.has(skin.id))equipped[weapon.value]=skin.id
  preview(skin)
  if(btn.dataset.wear)grid.querySelector('.inspected')?.focus()
 }
 return {choose,get disabledUpgrades(){
  // Guardar una skin no debe cambiar la selección hecha en otro dispositivo.
  if(disabled.size===disabledUpgrades.length&&disabledUpgrades.every(id=>disabled.has(id)))return
  return [...disabled]
 }}
}
