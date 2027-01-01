import {floorSlots,wallSlots,trophyFits,trophyLabel} from '../shared/taxidermy.js'
import {furniture} from '../shared/furniture.js'
import {illustration} from './woodArt.js'
import {coordinates} from './woodLayout.js'
import {trophyCard} from './trophyCard.js'
import {plots} from '../shared/vega.js'

const supports=Object.keys(furniture).filter(k=>furniture[k].indoor)
const walls=[[2,1],[4,1],[1,3],[5,3],[2,5],[4,5]]
const wallIcon='<svg viewBox="0 0 42 38" aria-hidden="true"><path fill="#a26235" stroke="#f1c382" stroke-width="2" d="M7 6Q21 0 35 6V21L21 36 7 21Z"/>'+
 '<path d="M17 16 9 10 8 4M10 11 4 9m9 3 1-7m11 11 8-6 1-6m-2 7 6-2m-9 3-1-7" fill="none" stroke="#fff1d2" stroke-width="2"/>'+
 '<path fill="#f3ce91" d="m11 14 7 1 3-3 3 3 7-1-5 6-3 9h-4l-3-9Z"/></svg>'

function showCard(node,t){
 const {weight,hunter,stamp,detail}=trophyCard(t)
 node.className='wcPlate'
 node.textContent=''
 for(const line of [trophyLabel(t)+' · '+weight,hunter,stamp,detail]){
  const text=document.createElement(node.childElementCount?'span':'strong')
  text.textContent=line
  node.append(text)
 }
}

export function collectionView({result,view,find,tell,decorate,preferred,back}){
 const {trophies,homes,wood}=result
 view('Taxidermia · '+trophies.length+' sin colocar','Mis trofeos',`
  <div class="wdCollection"><h3>Mis cabañas</h3><div class="wdActions"></div>
  <h3>Trofeos disponibles</h3><div class="wdTrophies"></div>
  ${back?'<button class="wdBack">Volver a la mesa</button>':''}</div>`)
 const actions=find('.wdActions')
 for(const home of homes){
  const plot=plots.find(t=>t.id===home.plot)
  if(!plot)continue
  const b=document.createElement('button')
  b.className='wdGood'
  b.textContent=plot.id+' · '+coordinates(plot,home.cell)
  b.onclick=()=>decorate(plot,home.cell,preferred)
  actions.append(b)
 }
 if(!homes.length)actions.textContent=wood.cabin?'Coloca tu cabaña en una huerta de la Vega.':
  'Coloca una cabaña en tu huerta. Puedes comprarla en Mayor o fabricarla desde el nivel 15. Los trofeos se conservan.'
 const list=find('.wdTrophies')
 for(const t of trophies){
  const row=document.createElement('div')
  const plate=document.createElement('p')
  showCard(plate,t)
  const where=document.createElement('small')
  where.textContent=t.mount==='head'?'Pared':trophyFits(t,'shelf')?'Mesa, estantería o vitrina':'Mesa o vitrina'
  row.append(plate,where)
  list.append(row)
 }
 if(!trophies.length)list.textContent='No hay trofeos sin colocar. El Cazador prepara piezas enteras después de sus tres encargos.'
 if(back)find('.wdBack').onclick=back
 find('.wdCollection button')?.focus()
 tell(preferred?'Elige la cabaña donde colocar tu mueble.':'Los trofeos son permanentes. Entra en cada cabaña para ver los que ya has colocado.')
}

export function cabinView({plot,cell,result,find,view,tell,save,back,selected,preferred}){
 const {wood,room,trophies}=result
 const title=coordinates(plot,cell)
 const firstFree=room.floor.indexOf(null)
 const firstHead=!preferred&&trophies.some(t=>t.mount==='head')&&room.walls.includes(null)
 let area=selected?.area??(firstHead?'walls':'floor')
 let slot=selected?.slot??(firstHead?room.walls.indexOf(null):preferred&&firstFree>=0?firstFree:0)
 const buttons=(group,slots)=>slots.map(({label},i)=>{
  const wall=group==='walls',item=room[group][i],t=wall?item:item?.trophy
  const [col,row]=wall?walls[i]:[i%2?4:2,2+Math.floor(i/2)]
  const name=wall?'Pared':item?furniture[item.kind].name:'Suelo'
  const text=t?trophyLabel(t):item?name:'Libre'
  const desc=name+' · '+label+' · '+text
  return `<button data-area="${group}" data-slot="${i}" style="grid-area:${row}/${col}"
   title="${desc}" aria-label="${desc}" class="${wall?'wcWall':'wcFloor'}${t?' wcDisplay':''}">
   ${wall?wallIcon:item?illustration(item.kind):'<b>+</b>'}<span>${t?'◆ ':''}${text}</span></button>`
 }).join('')
 view(plot.id+' · '+title,'Decorar cabaña',`
  <div class="wcInterior"><div class="wcPlan" role="group" aria-label="Plano del interior">
   ${buttons('walls',wallSlots)}${buttons('floor',floorSlots)}<small>Entrada</small></div>
   <div class="wcEdit"></div></div><button class="wdBack wcBack">Mis cabañas y trofeos</button>`)
 const panel=find('.wcEdit'),grid=find('.wcPlan')
 find('.wcBack').onclick=back
 function select(group,i){
  area=group
  slot=i
  const wall=area==='walls',item=room[area][slot],t=wall?item:item?.trophy
  const places=wall?wallSlots:floorSlots
  for(const b of grid.querySelectorAll('button')){
   b.setAttribute('aria-pressed',String(b.dataset.area===area&&Number(b.dataset.slot)===slot))
  }
  const support=wall?'wall':item?.kind
  const name=wall?'Pared':item?furniture[support].name:'Espacio para mueble'
  panel.innerHTML='<h3>'+name+'</h3><span>'+places[slot].label+'</span>'
  const note=text=>{
   const el=document.createElement('p')
   el.textContent=text
   panel.append(el)
  }
  const button=(label,action,params={},good=false)=>{
   const b=document.createElement('button')
   b.dataset.roomAction=action
   b.textContent=label
   if(good)b.className='wdGood'
   b.onclick=()=>save({area,slot,action,...(typeof params==='function'?params():params)})
   panel.append(b)
   return b
  }
  const picker=(label,rows)=>{
   const el=document.createElement('select')
   el.setAttribute('aria-label',label)
   for(const [text,value] of rows)el.add(new Option(text,value))
   panel.append(el)
   return el
  }
  if(!support){
   for(const kind of supports){
    const b=button(furniture[kind].name+' × '+wood[kind],'place',{kind},preferred===kind&&wood[kind]>0)
    b.disabled=!wood[kind]
   }
   note('Muebles de Mayor o de la mesa de trabajo. Nivel 16 para expositores, 17 para cama y sofá.')
  }else if(t){
   const plate=document.createElement('p')
   showCard(plate,t)
   panel.append(plate)
   button('Devolver a mis trofeos','take',{id:t.id},true)
  }else{
   const eligible=trophies.filter(t=>trophyFits(t,support))
   note(support==='bed'||support==='sofa'?'Mueble de descanso. No admite trofeos.':wall?'Para cabezas de ciervo, jabalí o lince.':support==='shelf'?
    'Para conejo, perdiz o torcaz.':'Para cualquier pieza entera en peana.')
   if(eligible.length){
    const choice=picker('Trofeo disponible',eligible.map((t,i)=>[(i+1)+' · '+trophyLabel(t)+' · '+trophyCard(t).weight,t.id]))
    const plate=document.createElement('p')
    choice.onchange=()=>showCard(plate,eligible[choice.selectedIndex])
    choice.onchange()
    panel.append(plate)
    button(wall?'Colgar cabeza':'Colocar en peana','mount',()=>({id:choice.value}),true)
   }else note('No tienes trofeos disponibles para este sitio.')
  }
  if(item){
   const empty=places.flatMap((dest,j)=>room[area][j]?[]:[[dest.label,j]])
   if(empty.length){
    const other=picker('Mover a otro sitio',empty)
    button(t&&!wall?'Mover con trofeo':'Mover','move',()=>({to:Number(other.value)}))
   }
   if(!wall&&!t)button('Guardar mueble','pack')
  }
  tell('Elige un escudo de la pared o un hueco del suelo. ◆ indica que ya hay un trofeo.')
 }
 for(const b of grid.querySelectorAll('button'))b.onclick=()=>{
  select(b.dataset.area,Number(b.dataset.slot))
  panel.scrollIntoView({block:'nearest'})
 }
 select(area,slot)
 grid.querySelector('[aria-pressed=true]').focus({preventScroll:true})
}
