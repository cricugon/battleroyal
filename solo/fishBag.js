import {CAPACITY} from '../shared/catalog.js'
import {releaseFish} from '../shared/fish.js'
import {missingTackle,practiceWeight} from '../shared/tackle.js'

export function setupFishBag(player){
 const panel=document.getElementById('fishBag')
 const list=panel.querySelector('ul'),close=panel.querySelector('button')
 function paint(){
  const p=player(),bag=p.fishBag??[]
  const count=bag.length===1?'1 pez':bag.length+' peces'
  const gear=p.fishingDone?(p.fishingRod?'Con caña':'Sin caña')+' · '+(p.bag?.bait===1?'1 cebo':(p.bag?.bait??0)+' cebos')+' · ':''
  panel.querySelector('output').textContent=gear+count+' · '+practiceWeight(p).toLocaleString('es-ES')+' / '+CAPACITY+' kg'
  panel.querySelector('p').textContent=p.fishingDone&&missingTackle(p)?'Recoge la caña y los cebos de práctica gratis en Súper M o el estanco.':
   bag.length?'Suelta peces para hacer sitio. Solo se puede vender pescado en Todos contra todos.':
   p.fishingDone?'Para ir al Arquillo, sigue por la N-322 después de la Venta Bonanza.':
   'Aprende a pescar con el Inversor Misterioso en la charca del parque de Angelón.'
  list.replaceChildren()
  for(const [index,fish] of bag.entries()){
   const row=document.createElement('li'),button=document.createElement('button')
   row.textContent=fish.name+' · '+fish.weight.toLocaleString('es-ES')+' kg'
   button.setAttribute('aria-label','Soltar '+row.textContent)
   button.textContent='Soltar'
   button.onclick=()=>{
    releaseFish(p,fish.id)
    paint()
    const next=list.children[index]??list.lastElementChild
    const focus=next?.querySelector('button')??close
    focus.focus()
   }
   row.append(button)
   list.append(row)
  }
 }
 document.getElementById('fishBagBtn').onclick=()=>{
  paint()
  panel.showModal()
 }
 close.onclick=()=>panel.close()
 panel.onkeydown=panel.onkeyup=e=>{
  e.stopPropagation()
  if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
 }
}
