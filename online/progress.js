import {MAX_LEVEL,levelForXp,xpForLevel,levelRewards} from '../shared/levels.js'
import {ITEMS} from '../shared/catalog.js'
import {getSkin,TIERS} from '../shared/skins.js'
import {skinIcon} from './skinIcon.js'
import {outfits,glasses,hats} from './avatarCatalog.js'
import {avatarIcon} from './avatarIcons.js'
import {furniture} from '../shared/furniture.js'
import {lynxBaitRecipe} from '../shared/lynxBait.js'
import {illustration} from './woodArt.js'
import {workTasks,XP_UNIT} from '../shared/workXp.js'

const number=n=>n.toLocaleString('es-ES')
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const check=icon('m4 12 5 5L20 6')
const lock=icon('M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2')
const stripes=icon('M4 10l8-5 8 5m-16 5 8-5 8 5m-16 5 8-5 8 5')
const gear={outfit:['Traje',outfits],hat:['Accesorio',hats],glasses:['Gafas',glasses]}

function progress({xp=0,workFraction=0}){
 xp=Math.min(xpForLevel(MAX_LEVEL),xp+workFraction/XP_UNIT)
 const level=levelForXp(xp),start=xpForLevel(level)
 const next=level===MAX_LEVEL?xp:xpForLevel(level+1)
 const left=next-xp
 const percent=left?100*(xp-start)/(next-start):100
 const meter=`<span class="xpMeter" aria-hidden="true"><i style="width:${percent}%"></i></span>`
 const goal=left?`${number(left)} XP para el nivel ${level+1}`:'Nivel máximo'
 return {level,meter,goal,xp}
}

function workGuide(){
 const groups=[
  ['Caza',['hunt','smallGame','skin','sellGame','sellPart']],
  ['Pesca y aves',['fish','sellFish','crayfish','sellCrayfish','bird','sellBird']],
  ['Huerta',['sow','water','harvest','sellCrop']],
  ['Leña y mesa de trabajo',['chop','craft','craftBait']]
 ]
 return `<section class="xpGuide" id="xpGuide" tabindex="0" aria-label="Trabajo en Todos contra todos" hidden>
  <h3>Trabajos en Todos contra todos</h3>
  <p>Cada unidad cuenta. Si vendes 5 de los 20 cangrejos del ejemplo, sumas 0,25 XP. Las fracciones se guardan en tu cuenta.</p>
  <div>${groups.map(([label,ids])=>`<section><h4>${label}</h4>
   ${ids.map(id=>{
    const {action,units,example=1}=workTasks[id]
    return `<p><span>${action}</span><b>+${number(units*example/XP_UNIT)} XP</b></p>`
   }).join('')}
  </section>`).join('')}</div>
  <p>La preparación de la tierra cuenta al sembrar. Las prácticas de misión, el riego automático y las piezas decomisadas en la venta no suman XP de trabajo.</p>
 </section>`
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
 if(field==='furniture'){
  const {name,cost,cols,rows,indoor}=furniture[id]
  const detail=cost+' de leña · '+(indoor?'Interior de cabaña':cols+' × '+rows)
  return `<span class="xpPrize xpFurniture" title="Receta · ${name}" role="img" aria-label="Receta de ${name}, ${detail}">
   ${illustration(id)}<span><small>Mesa de trabajo</small><b>${name}</b><em>${detail}</em></span>
  </span>`
 }
 const [category,names]=gear[field]
 return `<span class="xpPrize xpGear" role="img" aria-label="${category} · ${names[index]} · Solo por nivel">${avatarIcon(field,index)}
  <span><small>${category}</small><b>${names[index]}</b><em>Solo por nivel</em></span>
 </span>`
}

function milestone(n,level,owned){
 const [skin,...extras]=n===1?[null,...levelRewards(n)]:levelRewards(n)
 const state=n===level?'Actual':n<level?'Alcanzado':'Pendiente'
 const item=skin?prize(skin,owned):`<span class="xpPrize">${avatarIcon('outfit',0)}<span><small>Avatar</small><b>Equipo inicial</b></span></span>`
 return `<li data-level="${n}" ${n===level?'aria-current="step"':''} class="${n<=level?'xpEarned':''}">
  <span class="xpMark" role="img" aria-label="${state}" title="${state}">${n<=level?check:lock}</span>
  <span class="xpStep"><b>Nivel ${n}</b><small>${number(xpForLevel(n))} XP</small></span>
  ${item}
  ${extras.length?`<span class="xpExtras">${extras.map(r=>prize(r,owned)).join('')}</span>`:''}
  ${n===lynxBaitRecipe.level?`<span class="xpBait" role="note">
   ${icon('M3 22 16 8m-9 9Q4 6 19 2l2 1-2 8-4 1 2 1q-3 5-10 4Z')}<span><b>${lynxBaitRecipe.name} · Mesa de trabajo</b>
   <span>Requiere nivel ${n} y completar «A la espera» con el Cazador. ${lynxBaitRecipe.dailyLimit} reclamo al día por cuenta.</span></span>
  </span>`:''}
 </li>`
}

export function openProgress(user){
 const {level,meter,goal,xp}=progress(user),owned=new Set(user.ownedSkins)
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
    <div><b>Nivel ${level}</b><span>${number(xp)} XP totales</span></div>
    ${meter}<p>${goal}<button type="button" class="xpHelp" aria-expanded="false" aria-controls="xpGuide">XP por trabajo</button></p>
   </div>
   <button type="button" class="xpNext" ${level===MAX_LEVEL?'hidden':''}>
    <span>Siguiente · Nivel ${level+1}</span>
    <span>${next.map(item=>prize(item,owned)).join('')}</span>
   </button>
   <button type="button" class="xpClose" aria-label="Cerrar progreso" autofocus>${icon('M6 6l12 12M6 18 18 6')}</button>
  </header>
  ${workGuide()}
  <nav aria-label="Explorar las recompensas">
   <button type="button" class="xpAll" aria-pressed="true">Todos <span>los niveles</span></button>
   <button type="button" class="xpOnly" aria-pressed="false">Avatar <span>exclusivo</span></button>
   <button type="button" class="xpWood" aria-pressed="false">Muebles</button>
   <button type="button" class="xpMine">Mi nivel</button>
   <span class="xpSelect"><select aria-label="Ir al nivel">
    <option value="">Ir a nivel</option>
    ${levels.map(n=>`<option value="${n}">Nivel ${n}</option>`).join('')}
   </select>${icon('m6 9 6 6 6-6')}</span>
  </nav>
  <ol class="xpList" tabindex="0" aria-label="Recompensas por nivel">
   ${levels.map(n=>milestone(n,level,owned)).join('')}
  </ol>
  <footer>Gana XP en <b>Todos contra todos</b> y en <b>Duelo por equipos</b> con premios. Las skins también salen en cajas.</footer>
  <footer hidden>Los niveles son para fabricar con la <b>mesa de trabajo</b> de Axel en <b>Más madera</b>. En Todos contra todos puedes comprar muebles ya hechos desde el primer nivel en el <b>mercadillo de Mayor, 8</b>.</footer>`
 const one=q=>dialog.querySelector(q)
 const list=one('.xpList'),select=one('select')
 const help=one('.xpHelp'),guide=one('.xpGuide')
 function explain(open){
  guide.hidden=!open
  help.setAttribute('aria-expanded',open)
  help.textContent=open?'Ver niveles':'XP por trabajo'
 }
 help.onclick=()=>explain(guide.hidden)
 const filters={'':one('.xpAll'),xpGear:one('.xpOnly'),xpFurniture:one('.xpWood')}
 function show(filter,n,jump=false){
  if(!guide.hidden)explain(false)
  if(filters[filter].getAttribute('aria-pressed')!=='true'){
   for(const [key,button] of Object.entries(filters))button.setAttribute('aria-pressed',key===filter)
   list.dataset.filter=filter
   for(const row of list.children)row.hidden=!!filter&&!row.querySelector('.'+filter)
   one('footer').hidden=filter==='xpFurniture'
   one('footer:last-child').hidden=filter!=='xpFurniture'
  }
  const row=list.children[n-1]
  one('.xpTarget')?.classList.remove('xpTarget')
  if(jump)row.classList.add('xpTarget')
  select.value=jump?n:''
  list.scrollTop=row?row.offsetTop:0
 }
 for(const [filter,button] of Object.entries(filters))button.onclick=()=>show(filter)
 one('.xpMine').onclick=()=>show('',level)
 one('.xpNext').onclick=()=>show('',level+1,true)
 select.onchange=()=>show('',+select.value,!!select.value)
 one('.xpClose').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 document.body.append(dialog)
 dialog.showModal()
 show('',level)
}
