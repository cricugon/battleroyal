import {CAPACITY} from '../shared/catalog.js'
import {fishWeight,releaseFish} from '../shared/fish.js'

export function setupFishBag(player){
 const panel=document.getElementById('fishBag')
 const list=panel.querySelector('ul'),close=panel.querySelector('button')
 function paint(){
  const p=player(),bag=p.fishBag??[]
  const count=bag.length===1?'1 pez':bag.length+' peces'
  panel.querySelector('output').textContent=count+' · '+fishWeight(p).toLocaleString('es-ES')+' / '+CAPACITY+' kg'
  panel.querySelector('p').textContent=bag.length?'Suelta peces para hacer sitio. Solo se puede vender pescado en Todos contra todos.':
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
