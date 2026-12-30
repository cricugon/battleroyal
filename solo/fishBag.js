import {savePractice} from './tackle.js'
import {bagCapacity,ITEMS} from '../shared/catalog.js'
import {releaseFish} from '../shared/fish.js'
import {missingTackle,practiceWeight} from '../shared/tackle.js'
import {describe as birdLabel} from '../shared/birds.js'
import {birdRelease} from '../birdRelease.js'
import {releaseBird} from './birds.js'

export function setupFishBag(player,account=()=>null){
 const panel=document.getElementById('fishBag')
 const list=panel.querySelector('ul'),close=panel.querySelector('button')
 function paint(){
  const p=player(),bag=p.fishBag??[]
  const count=bag.length===1?'1 pez':bag.length+' peces'
  const gear=p.fishingDone?(p.fishingRod?'Con caña':'Sin caña')+' · '+(p.bag?.bait===1?'1 cebo':(p.bag?.bait??0)+' cebos')+' · ':''
  const river=p.crayfishDone?'Cangrejeras × '+(p.traps??0)+' · Hígado × '+(p.bag.liver??0)+' · Cangrejos × '+(p.bag.crayfish??0)+' · ':''
  panel.querySelector('output').textContent=gear+count+' · '+river+practiceWeight(p).toLocaleString('es-ES')+' / '+bagCapacity(p)+' kg'
  const missing=p.fishingDone&&missingTackle(p)||p.crayfishDone&&(!p.traps||!p.bag.liver)
  panel.querySelector('p').textContent=missing?'Recoge el material de práctica gratis en Súper M o el estanco.':
   bag.length||p.bag?.crayfish?'Suelta capturas para hacer sitio. Solo se venden en Todos contra todos.':
   p.fishingDone?'Para ir al Arquillo, sigue por la N-322 después de la Venta Bonanza.':
   'Aprende a pescar con el Inversor Misterioso en la charca del parque de Angelón.'
  list.replaceChildren()
  if(p.birdsDone&&p.birdGear){
   const {cages,birds,bait}=p.birdGear
   panel.querySelector('output').textContent+=' · Jaulas '+birds.length+'/'+cages+' · Cebo de liga × '+bait
   if(p.birdSticks?.length)panel.querySelector('output').textContent+=' · Palos '+p.birdSticks.length
   if(birds.length)panel.querySelector('p').textContent='Puedes soltar cada pájaro aquí o llevárselo a Axel al árbol de Angelón.'
   for(const bird of birds){
    const row=document.createElement('li')
    row.textContent=birdLabel(bird)
    birdRelease(row,bird,()=>{
     if(releaseBird(p,account(),bird.id))panel.close()
     else paint()
    })
    list.append(row)
   }
  }
  function rowFor(text,release){
   const index=list.children.length
   const row=document.createElement('li'),button=document.createElement('button')
   row.textContent=text
   button.setAttribute('aria-label','Soltar '+row.textContent)
   button.textContent='Soltar'
   button.onclick=()=>{
    release()
    savePractice(p,account())
    paint()
    const next=list.children[index]??list.lastElementChild
    const focus=next?.querySelector('button')??close
    focus.focus()
   }
   row.append(button)
   list.append(row)
  }
  for(const fish of bag)rowFor(fish.name+' · '+fish.weight.toLocaleString('es-ES')+' kg',()=>releaseFish(p,fish.id))
  for(const id of ['crayfish','liver','bait']){
   const total=p.bag?.[id]
   if(!total)continue
   const n=Math.min(total,ITEMS[id].pack)
   rowFor(ITEMS[id].name+' × '+n+' de '+total,()=>{
    p.bag[id]-=n
    if(!p.bag[id])delete p.bag[id]
   })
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
