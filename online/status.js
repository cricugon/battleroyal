import {ITEMS,bagCapacity,pickupPlan} from '../shared/catalog.js'
import {gunSpec} from '../shared/store.js'
import {itemIcon,attackControls,pickupRequirement,reachText} from './bag.js'
import {coinIcon} from './coinIcon.js'
import {workTasks,XP_UNIT} from '../shared/workXp.js'

const by=id=>document.getElementById(id)
const text=(el,v)=>{if(el.textContent!==String(v))el.textContent=v}
const hide=(el,v)=>{if(el.hidden!==v)el.hidden=v}
const mass=new Intl.NumberFormat('es-ES',{maximumFractionDigits:3})
const percent=n=>Math.min(100,Math.max(0,n))+'%'

// Agrupar el trabajo seguido y esperar a salir del mostrador, la mochila
// o la cinemática para enseñar el abono sin tapar sus controles.
export function workNotice(socket){
 const tag=document.createElement('span')
 tag.className='workXp'
 tag.setAttribute('role','status')
 tag.innerHTML='<span></span><b></b>'
 let pending,visible=false,timer
 function show(){
  if(!pending||!visible)return
  const {kind,units,level}=pending
  tag.classList.toggle('workUp',!!level)
  text(tag.firstChild,level?'¡Nivel '+level+'!':workTasks[kind]?.label??'Trabajo')
  text(tag.lastChild,'+'+(units/XP_UNIT).toLocaleString('es-ES')+' XP')
  if(!tag.isConnected)by('netstats').append(tag)
  clearTimeout(timer)
  timer=setTimeout(()=>{tag.remove();pending=null},level?5300:3000)
 }
 socket.on('workXp',({kind,units,from,level})=>{
  if(!pending)pending={kind,units:0}
  if(pending.kind!==kind)pending.kind=null
  pending.units+=units
  if(level>from)pending.level=level
  show()
 })
 return active=>{
  if(visible===active)return
  visible=active
  if(visible)show()
  else{clearTimeout(timer);tag.remove()}
 }
}

function publicWallet(kills){
 kills.insertAdjacentHTML('afterend',`<button id="publicWallet" type="button" aria-haspopup="dialog" aria-keyshortcuts="L" hidden>
  ${coinIcon}<b></b>
  <span class="st-cycle"><span></span><i aria-hidden="true">${'<i></i>'.repeat(7)}</i></span>
  <strong hidden></strong>
 </button>`)
 const chip=by('publicWallet'),balance=chip.querySelector('b'),gain=chip.querySelector('strong')
 const caption=chip.querySelector('.st-cycle span'),days=chip.querySelectorAll('i i')
 let previous,streak,lastId,timer
 // Repeated snapshots carry the same receipt. Show each confirmed reward once.
 function reset(){
  gain.hidden=true
  chip.classList.remove('st-gain')
  caption.className='st-day'
  text(caption,streak?'Día '+streak+'/7':'Día —')
 }
 return ({wallet,dailyStreak,coinReward})=>{
  hide(chip,!Number.isFinite(wallet))
  if(chip.hidden)return
  if(wallet!==previous||dailyStreak!==streak){
   previous=wallet;streak=dailyStreak
   text(balance,wallet)
   days.forEach((day,i)=>day.classList.toggle('st-earned',i<streak))
   chip.title='Extracto de monedas (L) · Saldo de '+wallet+(wallet===1?' moneda':' monedas')+(streak?' · Racha de '+streak+(streak===1?' día':' días'):'')
   chip.setAttribute('aria-label',chip.title)
   reset()
  }
  if(!coinReward?.id){
   if(!gain.hidden)reset()
   return
  }
  if(coinReward.id===lastId)return
  lastId=coinReward.id
  const {kind,amount}=coinReward
  if(kind!=='daily'){
   caption.className=kind==='secret'?'st-secret':''
   text(caption,kind==='echato'?'Echato':kind==='kill'?'Baja':'Secreta')
  }
  text(gain,'+'+amount)
  gain.hidden=false
  chip.classList.add('st-gain')
  clearTimeout(timer)
  timer=setTimeout(reset,kind==='daily'?5500:3000)
 }
}

function coinCounter(kills){
 kills.insertAdjacentHTML('afterend',`<button id="duelCoins" type="button" aria-haspopup="dialog" aria-keyshortcuts="L" hidden>
  ${coinIcon}<b></b><small>En pausa</small>
 </button>`)
 const chip=by('duelCoins'),amount=chip.querySelector('b')
 let previous,paused
 chip.onanimationend=()=>chip.classList.remove('st-gain')
 return me=>{
  const n=me.coins,stop=me.coinsActive===false
  if(n===previous&&stop===paused)return
  hide(chip,!Number.isFinite(n))
  if(!chip.hidden){
   text(amount,n)
   chip.classList.toggle('st-paused',stop)
   const label=n+(n===1?' moneda encima':' monedas encima')+(stop?' · En pausa. Hacen falta dos jugadores por equipo.':'')+' · Ver extracto de la cuenta (L)'
   chip.title=label
   chip.setAttribute('aria-label',label)
   if(n>previous&&!stop){
    chip.classList.add('st-gain')
    for(const animation of chip.getAnimations?.()||[])animation.currentTime=0
   }else chip.classList.remove('st-gain')
  }
  previous=n;paused=stop
 }
}

export function createStatus(openWallet){
 const kills=by('mykills'),name=by('nameTag'),hp=by('hp'),armor=by('armor')
 const coins=coinCounter(kills),wallet=publicWallet(kills)
 by('publicWallet').onclick=by('duelCoins').onclick=openWallet
 const hpbar=by('hpbar'),armorbar=by('armorbar'),safe=by('protection')
 const img=by('weaponImg'),rounds=by('ammo'),reserve=by('reserve')
 const bars=by('bars'),hint=by('loadingGun'),load=by('load'),bag=by('bagBtn')
 const take=by('near'),icon=by('nearIcon'),label=by('nearLabel')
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
 let lastSpec,lastSkin,lastMag,lastItem,lastWeight,lastCapacity
 function paint(me,near){
  if(!me)return
  text(kills,me.kills+(me.kills===1?' baja':' bajas'))
  coins(me)
  wallet(me)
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
  if(seconds>0){
   safe.classList.toggle('st-immunity',!!me.immunity)
   text(safe.lastElementChild,(me.immunity?'Inmunidad':'Protección')+' · '+seconds+' s')
  }
  const capacity=bagCapacity(me)
  if(me.weight!==lastWeight||capacity!==lastCapacity){
   lastWeight=me.weight
   lastCapacity=capacity
   text(load,mass.format(me.weight)+' / '+capacity+' kg')
   bag.classList.toggle('st-packed',me.weight>=capacity)
  }
  const slot=me.holstered?null:me.weapons[me.slot],id=slot?.id||'fists',spec=gunSpec(id,me.storeUpgrades)
  if(spec!==lastSpec||lastSkin!==slot?.skin){
   lastSpec=spec
   lastSkin=slot?.skin
   lastMag=null
   img.innerHTML=itemIcon(id,lastSkin)
   attackControls(id,spec)
   hide(ammoBox,false)
   hide(bars,!spec.mag)
   gun.classList.toggle('st-pistol',id==='pistol')
  }
  if(spec.type==='melee'){
   text(rounds,reachText(spec))
   rounds.classList.remove('st-low')
   text(hint,'')
  }else if(slot){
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
    icon.innerHTML=itemIcon(lastItem==='game'?'knife':lastItem)
    icon.className='st-'+item.type
   }
   text(large,near.lot?.name??item.name+(near.count>1?' ×'+near.count:''))
   const plan=pickupPlan(me,near,me.weight)
   text(small,plan.locked?pickupRequirement(near.item,me):plan.owned?'Ya equipado':!plan.amount?'Mochila llena':plan.replaced?'Cambiar arma '+(plan.slot+1):'Recoger')
   take.classList.toggle('st-full',!plan.amount)
  }
 }
 return {paint}
}
