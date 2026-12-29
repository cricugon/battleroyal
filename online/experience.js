import {MAX_LEVEL,xpForLevel,unlockedRewards} from '../shared/levels.js'
import {getSkin,TIERS} from '../shared/skins.js'
import {ITEMS} from '../shared/catalog.js'
import {furniture} from '../shared/furniture.js'
import {outfits,glasses,hats} from './avatarCatalog.js'

const gear={outfit:outfits,glasses,hat:hats}
const number=n=>n.toLocaleString('es-ES')

// Both the final scoreboard and the history show the original receipt.
export function experienceSummary(xp){
 const {level,from,total,team,individual,earned}=xp
 const max=level===MAX_LEVEL,base=xpForLevel(level)
 const next=max?total:xpForLevel(level+1)
 const percent=max?100:100*(total-base)/(next-base)
 const box=document.createElement('div')
 box.className='xpResult'
 const heading=level>from?'Subes al nivel '+level:max?'Nivel máximo · 100':'Nivel '+level
 box.innerHTML=`<div><b>${heading}</b><strong>+${earned} XP</strong></div>
  <div class="xpTrack"><i style="width:${percent}%"></i></div>
  <div><span>Equipo +${team} · Individual +${individual}</span>
  <span>${max?number(total)+' XP · Máximo':number(next-total)+' XP para el '+(level+1)}</span></div>`
 if(max&&earned<team+individual)box.querySelector('div:last-child span').textContent='Límite alcanzado'
 for(const {field,index,id} of unlockedRewards(xp)){
  const label=document.createElement('small')
  if(field==='skin'){
   const skin=getSkin(id)
   label.textContent=ITEMS[skin.weapon].name+' · '+skin.name
   label.style.color=TIERS[skin.tier].color
  }else if(field==='furniture')label.textContent='Receta · '+furniture[id].name
  else label.textContent=gear[field][index]+' · Exclusivo'
  box.append(label)
 }
 return box
}
