import {ITEMS} from '../shared/catalog.js'
import {itemIcon} from './bag.js'

function playerName(name,team){
 const tag=document.createElement('bdi')
 tag.textContent=name
 if(team)tag.dataset.team=team
 return tag
}

export function showKiller(who,me){
 if(me.by)who.replaceChildren('Te ha eliminado ',playerName(me.by,me.byTeam))
 else who.textContent=me.dead?'Caída mortal':'Eliminado'
}

export function report(feed,event,myId){
 const line=document.createElement('div')
 if(event.text){
  // Los avisos de conexión nunca desplazan una baja.
  feed.querySelector('.presence')?.remove()
  line.className='presence'
  line.textContent=event.text
  feed.append(line)
 }else{
  const {killer,killerId,killerTeam,victim,victimId,victimTeam,weapon}=event
  line.className='kill'
  if(killerId===myId||victimId===myId)line.classList.add('personal')
  if(ITEMS[weapon]?.type==='weapon'){
   const gun=document.createElement('span')
   gun.className='killWeapon'
   gun.setAttribute('role','img')
   gun.setAttribute('aria-label',ITEMS[weapon].name)
   gun.innerHTML=itemIcon(weapon)
   line.append(gun)
  }else if(weapon==='airstrike'||weapon==='dogs'||weapon==='vehicle'){
   const cause=document.createElement('span')
   cause.className='killCause'
   cause.textContent=weapon==='vehicle'?'Atropello':weapon==='dogs'?'Perros':'Ataque aéreo'
   line.append(cause)
  }
  const names=document.createElement('span')
  if(weapon==='fall')names.append(playerName(victim,victimTeam),' murió por una caída')
  else names.append(playerName(killer,killerTeam),' eliminó a ',playerName(victim,victimTeam))
  line.append(names)
  feed.prepend(line)
 }
 if(feed.children.length>4)feed.lastElementChild.remove()
 setTimeout(()=>line.remove(),5500)
}
