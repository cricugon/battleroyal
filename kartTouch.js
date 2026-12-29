import {touchDevice} from './touchDevice.js'

// Las dos placas se distinguen también por la forma y el dibujo de la goma.
function pedal(gas){
 const name=gas?'gas':'brake'
 const plate=gas?'M9 10Q9 4 15 4H36Q43 4 43 12L47 82Q47 90 40 90H15Q7 90 7 82Z':
  'M6 9Q6 4 13 4H61Q68 4 68 11L66 48Q66 55 59 55H15Q8 55 8 48Z'
 const grip=gas?'M17 25L35 19M17 36L35 30M17 47L36 41M17 58L36 52M17 69L37 63M17 80L37 74':
  'M16 17L37 21L58 17M16 28L37 32L58 28M16 39L37 43L58 39'
 return `<button type="button" class="krPedal" data-key="${name}" aria-label="${gas?'Acelerar':'Frenar y mantener para retroceder'}" aria-pressed="false">
  <svg aria-hidden="true" focusable="false" viewBox="${gas?'0 0 54 99':'0 0 74 64'}">
   <path d="${plate}" transform="translate(0 5)" fill="#081722" stroke="#06131e" stroke-width="5"/>
   <path d="${plate}" fill="currentColor" stroke="#061724" stroke-width="3"/>
   <path d="${plate}" fill="none" stroke="#ffffffad" stroke-width="1.2"/>
   <path d="${grip}" transform="translate(0 1.4)" stroke="#ffffff98" stroke-width="5"/>
   <path d="${grip}" stroke="#0c2532" stroke-width="5"/>
   <path d="${gas?'M17 12h.2M35 12h.2':'M15 10h.2M59 10h.2M16 48h.2M58 48h.2'}" stroke="#17303c" stroke-width="3.7"/>
  </svg></button>`
}

export const kartPads=`<div class="krPads">
 <div class="krStick" data-key="steer" role="slider" aria-label="Dirección" aria-orientation="horizontal"
  aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0">
  <div class="krTrack"><svg aria-hidden="true" focusable="false" viewBox="0 0 150 56">
   <path d="M22 20L14 28L22 36M128 20L136 28L128 36" stroke="currentColor" stroke-width="4"/>
   <path d="M32 28H118" stroke="#cadbe4" stroke-opacity=".5" stroke-dasharray="1 6" stroke-width="3"/>
  </svg></div>
  <div class="krThumb"><i></i></div>
 </div>
 ${pedal(false)}${pedal(true)}
</div>`

export function kartTouch(panel,signal){
 const pads=panel.querySelector('.krPads'),stick=pads.querySelector('.krStick'),thumb=pads.querySelector('.krThumb')
 const gas=pads.querySelector('[data-key=gas]'),brake=pads.querySelector('[data-key=brake]')
 const fingers=new Map()
 let axis=0,center=0,range=1
 panel.classList.toggle('krTouch',touchDevice()||!!globalThis.matchMedia?.('(any-pointer:coarse)').matches)
 const suppress=e=>e.preventDefault()
 for(const type of ['contextmenu','selectstart','dragstart','touchstart']){
  pads.addEventListener(type,suppress,{passive:false,signal})
 }
 function steer(dx){
  const pos=Math.max(-1,Math.min(1,dx/range))
  // Pequeña zona muerta para mantener una recta con el pulgar apoyado.
  axis=Math.abs(pos)<=.09?0:Math.sign(pos)*(Math.abs(pos)-.09)/.91
  thumb.style.transform='translateX('+pos*range+'px)'
  stick.setAttribute('aria-valuenow',String(Math.round(axis*100)))
 }
 function down(e){
  const control=e.target.closest('[data-key]')
  if(!control||!pads.contains(control))return false
  e.preventDefault()
  if(control===stick&&stick.classList.contains('down'))return true
  control.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,control)
  control.classList.add('down')
  if(control===stick){
   const r=stick.getBoundingClientRect()
   center=r.left+r.width/2
   range=Math.max(1,(r.width-thumb.offsetWidth)/2)
   steer(e.clientX-center)
  }else control.setAttribute('aria-pressed','true')
  return true
 }
 function move(e){
  const control=fingers.get(e.pointerId)
  if(control===stick)steer(e.clientX-center)
  return !!control
 }
 function release(id){
  const control=fingers.get(id)
  if(!control)return
  fingers.delete(id)
  // Dos dedos pueden pisar el mismo pedal. Sigue activo hasta soltar ambos.
  for(const other of fingers.values())if(other===control)return
  control.classList.remove('down')
  if(control===stick)steer(0)
  else control.setAttribute('aria-pressed','false')
 }
 function clear(){
  for(const id of fingers.keys())release(id)
 }
 return {down,move,release,clear,get steer(){return axis},
  get gas(){return gas.classList.contains('down')},get brake(){return brake.classList.contains('down')}}
}
