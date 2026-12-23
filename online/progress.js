import {MAX_LEVEL,levelForXp,xpForLevel,levelRewards} from '../shared/levels.js'
import {ITEMS} from '../shared/catalog.js'
import {getSkin,TIERS} from '../shared/skins.js'
import {skinIcon} from './skinIcon.js'
import {outfits,glasses,hats} from './avatarCatalog.js'
import {avatarIcon} from './avatarIcons.js'

const number=n=>n.toLocaleString('es-ES')
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const check=icon('m4 12 5 5L20 6')
const lock=icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2')
const stripes=icon('M4 10l8-5 8 5m-16 5 8-5 8 5m-16 5 8-5 8 5')
const gear={outfit:['Traje',outfits],hat:['Accesorio',hats],glasses:['Gafas',glasses]}

function progress({xp=0}){
 const level=levelForXp(xp),start=xpForLevel(level)
 const next=level===MAX_LEVEL?xp:xpForLevel(level+1)
 const left=next-xp
 const percent=left?100*(xp-start)/(next-start):100
 const meter=`<span class="xpMeter" aria-hidden="true"><i style="width:${percent}%"></i></span>`
 const goal=left?`${number(left)} XP para el nivel ${level+1}`:'Nivel máximo'
 return {level,meter,goal}
}

export function showLevel(button,user){
 const {level,meter,goal}=progress(user)
 button.innerHTML=`<b>${stripes}Nivel ${level}</b>${meter}<span>Progreso ${icon('m9 6 6 6-6 6')}</span>`
 button.title=goal
 button.setAttribute('aria-label',`Mi progreso · Nivel ${level} · ${goal}`)
}

function prize({field,id,index},owned){
 if(field==='skin'){
  const skin=getSkin(id),tier=TIERS[skin.tier]
  const detail=tier.name+(owned.has(id)?' · En tu colección':'')
  return `<span class="xpPrize" style="--tier:${tier.color}">
   <span class="xpArt">${skinIcon(skin.weapon,id)}</span>
   <span><small>${ITEMS[skin.weapon].name}</small><b>${skin.name}</b><em>${detail}</em></span>
  </span>`
 }
 const [category,names]=gear[field]
 return `<span class="xpPrize xpGear" role="img" aria-label="${category} · ${names[index]} · Solo por nivel">${avatarIcon(field,index)}
  <span><small>${category}</small><b>${names[index]}</b><em>Solo por nivel</em></span>
 </span>`
}

function milestone(n,level,owned){
 const rewards=levelRewards(n)
 const state=n===level?'Actual':n<level?'Alcanzado':'Pendiente'
 const items=n===1?`<span class="xpPrize">${avatarIcon('outfit',0)}<span><small>Avatar</small><b>Equipo inicial</b></span></span>`
  :rewards.map(item=>prize(item,owned)).join('')
 return `<li data-level="${n}" ${n===level?'aria-current="step"':''} class="${n<=level?'xpEarned':''}">
  <span class="xpMark" role="img" aria-label="${state}" title="${state}">${n<=level?check:lock}</span>
  <span class="xpStep"><b>Nivel ${n}</b><small>${number(xpForLevel(n))} XP</small></span>
  ${items}
 </li>`
}

export function openProgress(user){
 const {level,meter,goal}=progress(user),owned=new Set(user.ownedSkins)
 const dialog=document.createElement('dialog')
 dialog.id='progressDialog'
 dialog.setAttribute('aria-labelledby','xpTitle')
 const levels=Array.from({length:MAX_LEVEL},(_,i)=>i+1)
 const next=levelRewards(level+1)
 dialog.innerHTML=`
  <header>
   <div class="xpBadge" aria-hidden="true">${stripes}<b>${level}</b></div>
   <div class="xpSummary">
    <h2 id="xpTitle">Mi progreso</h2>
    <div><b>Nivel ${level}</b><span>${number(user.xp||0)} XP totales</span></div>
    ${meter}<p>${goal}</p>
   </div>
   <button type="button" class="xpNext" ${level===MAX_LEVEL?'hidden':''}>
    <span>Siguiente · Nivel ${level+1}</span>
    <span>${next.map(item=>prize(item,owned)).join('')}</span>
   </button>
   <button type="button" class="xpClose" aria-label="Cerrar progreso" autofocus>${icon('M6 6l12 12M6 18 18 6')}</button>
  </header>
  <nav aria-label="Explorar las recompensas">
   <button type="button" class="xpAll" aria-pressed="true">Todos los niveles</button>
   <button type="button" class="xpOnly" aria-pressed="false">Avatar exclusivo</button>
   <button type="button" class="xpMine">Mi nivel</button>
   <span class="xpSelect"><select aria-label="Ir al nivel">
    <option value="">Ir a nivel</option>
    ${levels.map(n=>`<option value="${n}">Nivel ${n}</option>`).join('')}
   </select>${icon('m6 9 6 6 6-6')}</span>
  </nav>
  <ol class="xpList" tabindex="0" aria-label="Recompensas por nivel">
   ${levels.map(n=>milestone(n,level,owned)).join('')}
  </ol>
  <footer>Gana 80 XP al completar <b>La primera siega</b> por primera vez y suma XP en <b>Duelo por equipos</b> con premios. Las skins también salen en cajas.</footer>`
 const one=q=>dialog.querySelector(q)
 const list=one('.xpList'),all=one('.xpAll'),only=one('.xpOnly'),select=one('select')
 function show(gearOnly,n,jump=false){
  if(only.getAttribute('aria-pressed')!==String(gearOnly)){
   only.setAttribute('aria-pressed',gearOnly)
   all.setAttribute('aria-pressed',!gearOnly)
   list.classList.toggle('xpOnlyGear',gearOnly)
   for(const row of list.children)row.hidden=gearOnly&&!row.querySelector('.xpGear')
  }
  const row=list.children[n-1]
  one('.xpTarget')?.classList.remove('xpTarget')
  if(jump)row.classList.add('xpTarget')
  select.value=jump?n:''
  list.scrollTop=row?row.offsetTop:0
 }
 only.onclick=()=>show(true)
 all.onclick=()=>show(false,1)
 one('.xpMine').onclick=()=>show(false,level)
 one('.xpNext').onclick=()=>show(false,level+1,true)
 select.onchange=()=>show(false,+select.value,!!select.value)
 one('.xpClose').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 dialog.showModal()
 show(false,level)
}
