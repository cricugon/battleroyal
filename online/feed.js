import {ITEMS} from '../shared/catalog.js'
import {itemIcon} from './bag.js'

function playerName(name,team){
 const tag=document.createElement('bdi')
 tag.textContent=name
 if(team)tag.dataset.team=team
 return tag
}

export function showKiller(who,me){
 if(me.by&&me.wreck)who.replaceChildren(playerName(me.by,me.byTeam),' hizo explotar tu coche')
 else if(me.by)who.replaceChildren('Te ha eliminado ',playerName(me.by,me.byTeam))
 else who.textContent=me.wreck?'Tu coche ha explotado':me.dead?'Caída mortal':'Eliminado'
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
  if(ITEMS[weapon]?.type==='weapon'||ITEMS[weapon]?.type==='melee'){
   const gun=document.createElement('span')
   gun.className='killWeapon'
   gun.setAttribute('role','img')
   gun.setAttribute('aria-label',ITEMS[weapon].name)
   gun.innerHTML=itemIcon(weapon)
   line.append(gun)
  }else if(weapon==='airstrike'||weapon==='dogs'||weapon==='vehicle'||weapon==='explosion'){
   const cause=document.createElement('span')
   cause.className='killCause'
   cause.textContent=weapon==='explosion'?'Explosión':weapon==='vehicle'?'Atropello':weapon==='dogs'?'Perros':'Ataque aéreo'
   line.append(cause)
  }
  const names=document.createElement('span')
  if(weapon==='fall')names.append(playerName(victim,victimTeam),' murió por una caída')
  else if(weapon==='explosion'&&killerId==null)names.append(playerName(victim,victimTeam),' murió al chocar')
  else names.append(playerName(killer,killerTeam),' eliminó a ',playerName(victim,victimTeam),
    weapon==='knife'?' con cuchillo':weapon==='fists'?' a puñetazos':'')
  line.append(names)
  feed.prepend(line)
 }
 if(feed.children.length>4)feed.lastElementChild.remove()
 setTimeout(()=>line.remove(),5500)
}
