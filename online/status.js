import {ITEMS,CAPACITY} from '../shared/catalog.js'
import {itemIcon} from './bag.js'

const by=id=>document.getElementById(id)
const text=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
const hide=(el,v)=>{if(el.hidden!==v)el.hidden=v}
const mass=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
const present=p=>p.connected!==false
const percent=n=>Math.min(100,Math.max(0,n))+'%'

export function createStatus(){
 const count=by('onlineCount'),kills=by('mykills'),name=by('nameTag'),hp=by('hp'),armor=by('armor')
 const hpbar=by('hpbar'),armorbar=by('armorbar'),safe=by('protection')
 const img=by('weaponImg'),weapon=by('weaponName'),rounds=by('ammo'),reserve=by('reserve')
 const bars=by('bars'),hint=by('loadingGun'),load=by('load'),bag=by('bagBtn')
 const take=by('near'),icon=by('nearIcon'),label=by('nearLabel'),rows=by('rows')
 const healthIcon=hp.previousElementSibling,armorIcon=armor.previousElementSibling
 healthIcon.innerHTML=itemIcon('heart')
 armorIcon.innerHTML=itemIcon('shield')
 hp.parentElement.title='Salud'
 armor.parentElement.title='Protección'
 safe.innerHTML=itemIcon('shield')+'<span></span>'
 bag.insertAdjacentHTML('afterbegin',itemIcon('pack'))
 label.innerHTML='<small>Recoger</small><span></span>'
 const large=label.lastElementChild,small=label.firstElementChild
 const ammoBox=by('number'),gun=by('gun')
 let lastGun,lastMag,lastItem,lastScore,lastWeight
 function paint(me,players,near){
  if(!me)return
  const total=players.reduce((n,p)=>n+Number(present(p)),0)
  text(count,total)
  text(kills,me.kills+(me.kills===1?' baja':' bajas'))
  text(name,me.name)
  if(hp.textContent!==String(me.hp)||!hpbar.style.width){
   text(hp,me.hp)
   hpbar.style.width=percent(me.hp)
   hp.parentElement.classList.toggle('st-hurt',me.hp<=35)
  }
  if(armor.textContent!==String(me.armor)||!armorbar.style.width){
   text(armor,me.armor)
   armorbar.style.width=percent(me.armor/ITEMS.plate.value*100)
  }
  const seconds=Math.ceil(me.shield/1000)
  hide(safe,!(seconds>0&&!me.dead))
  if(seconds>0)text(safe.lastElementChild,'Protección · '+seconds+' s')
  if(me.weight!==lastWeight){
   lastWeight=me.weight
   text(load,mass.format(me.weight)+' / '+CAPACITY+' kg')
   bag.classList.toggle('st-packed',me.weight>=CAPACITY)
  }
  const slot=me.weapons[me.slot],id=slot?.id||'',spec=ITEMS[id]
  if(id!==lastGun){
   lastGun=id
   lastMag=null
   img.innerHTML=id?itemIcon(id):''
   hide(ammoBox,!id)
   hide(bars,!id)
   bars.innerHTML='<i></i>'.repeat(spec?.mag||0)
   gun.classList.toggle('st-pistol',id==='pistol')
  }
  text(weapon,id?spec.name:'Sin arma')
  if(slot){
   const spare=me.bag[spec.ammo]||0
   text(rounds,slot.mag)
   text(reserve,spare)
   if(slot.mag!==lastMag){
    lastMag=slot.mag
    for(let i=0;i<bars.children.length;i++)bars.children[i].classList.toggle('spent',i>=slot.mag)
    rounds.classList.toggle('st-low',slot.mag<=Math.ceil(spec.mag*.2))
   }
   const message=me.holstered?'Guardada':me.reload>0?'Recargando…':slot.mag?'':spare?'Recargar':'Sin munición'
   text(hint,message)
   hint.classList.toggle('st-reload',message==='Recargar')
  }else text(hint,'')
  hide(take,!near||!!me.dead)
  if(near){
   const item=ITEMS[near.item]
   if(near.item!==lastItem){
    lastItem=near.item
    icon.innerHTML=itemIcon(lastItem)
    icon.className='st-'+item.type
   }
   text(large,item.name+(near.count>1?' ×'+near.count:''))
   const noSlot=item.type==='weapon'&&me.weapons.every(Boolean)
   const full=CAPACITY-me.weight+.0001<item.weight
   text(small,noSlot?'Sin huecos de arma':full?'Mochila llena':'Recoger')
   take.classList.toggle('st-full',full||noSlot)
  }
 }
 function scores(players,myId){
  // Changes in positions and view angles should not reset the scroll position.
  const sorted=players.filter(present).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths||a.name.localeCompare(b.name,'es'))
  const key=JSON.stringify([myId,sorted.map(p=>[p.id,p.name,p.kills,p.deaths])])
  if(key===lastScore)return
  lastScore=key
  const table=document.createElement('table')
  table.innerHTML='<thead><tr><th scope="col">#</th><th scope="col">Jugador</th><th scope="col">Bajas</th><th scope="col">Muertes</th></tr></thead>'
  const body=table.createTBody()
  sorted.forEach((p,i)=>{
   const row=body.insertRow()
   row.insertCell().textContent=i+1
   const player=row.insertCell()
   const span=document.createElement('span')
   span.textContent=p.name
   span.title=p.name
   player.append(span)
   if(p.id===myId){
    row.className='st-self'
    const tag=document.createElement('small')
    tag.textContent='Tú'
    player.append(tag)
   }
   row.insertCell().textContent=p.kills
   row.insertCell().textContent=p.deaths
  })
  rows.replaceChildren(table)
 }
 return {paint,scores}
}
