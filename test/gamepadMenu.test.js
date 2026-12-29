import test from 'node:test'
import assert from 'node:assert/strict'
import {goBack,navigate} from '../gamepadMenu.js'

function panel(t,id){
 const ownerDocument={activeElement:null}
 const elements=[]
 const previous=globalThis.getComputedStyle
 globalThis.getComputedStyle=()=>({visibility:'visible',pointerEvents:'auto'})
 t.after(()=>{
  if(previous)globalThis.getComputedStyle=previous
  else delete globalThis.getComputedStyle
 })
 const root={id,ownerDocument,querySelector:()=>null,
  querySelectorAll:selector=>elements.filter(el=>selector.includes(el.tag)&&!el.disabled&&(!selector.startsWith('nav ')||el.tab))}
 function add(tag,id,hidden=false,left=0,top=elements.length*50,width=40,height=40){
  const el=Object.assign(new EventTarget(),{
   tag,id,clicks:0,
   matches:selector=>selector.includes(tag),
   getBoundingClientRect:()=>({left,top,right:left+width,bottom:top+height}),
   getClientRects:()=>hidden?[]:[{}],closest:()=>null,
   focus(){ownerDocument.activeElement=this},
   click(){this.clicks++},scrollIntoView(){}
  })
  elements.push(el)
  return el
 }
 return {root,add,active:()=>ownerDocument.activeElement,press:action=>navigate(root,action)}
}

test('La portada permite elegir Individual, saltar controles ocultos y volver al principio',t=>{
 const {add,active,press}=panel(t,'home')
 const play=add('button','connect')
 add('button','loginHistory',true)
 const solo=add('a[href]','solo')
 play.focus()
 press('down')
 assert.equal(active(),solo)
 press('accept')
 assert.equal(solo.clicks,1)
 press('down')
 assert.equal(active(),play)
 press('up')
 assert.equal(active(),solo)
})

test('Izquierda y derecha recorren los colores, abajo entra en peinados y arriba vuelve al mismo color',t=>{
 const {add,active,press}=panel(t,'wardrobe')
 const colors=Array.from({length:8},(_,i)=>add('button','color'+i,false,i*45,0))
 const cuts=Array.from({length:6},(_,i)=>add('button','hair'+i,false,i%3*120,80+Math.floor(i/3)*70,110,60))
 colors[7].focus()
 press('east')
 assert.equal(active(),colors[0])
 press('west')
 assert.equal(active(),colors[7])
 for(const [color,hair] of [[0,0],[4,1],[7,2]]){
  colors[color].focus()
  press('down')
  assert.equal(active(),cuts[hair])
  press('down')
  assert.equal(active(),cuts[hair+3])
  press('up')
  press('up')
  assert.equal(active(),colors[color])
 }
 assert.ok([...colors,...cuts].every(button=>!button.clicks))
})

test('La navegación usa las filas visibles aunque estén desordenadas o incompletas',t=>{
 const {add,active,press}=panel(t,'armory')
 const bottom=add('button','last',false,0,50)
 const right=add('button','right',false,100,0)
 const left=add('button','left',false,0,0)
 add('button','disabled',false,50,0).disabled=true
 add('button','hidden',true,100,50)
 const footer=add('button','footer',false,0,100,140)
 left.focus()
 press('east')
 assert.equal(active(),right)
 press('down')
 assert.equal(active(),bottom)
 press('down')
 assert.equal(active(),footer)
 press('up')
 assert.equal(active(),bottom)
})

test('Una lista desplazada no mezcla los botones del pie y de la cabecera con sus filas',t=>{
 const {root,add,active,press}=panel(t,'wardrobe')
 const header=add('button','tab',false,0,0)
 const rows=Array.from({length:5},(_,i)=>add('button','row'+i,false,0,i*50-50))
 const footer=add('button','save',false,0,150)
 const list={scrollHeight:250,clientHeight:100,scrollTop:100,contains:item=>rows.includes(item),
  getBoundingClientRect:()=>({top:50,bottom:150})}
 root.querySelector=q=>q.includes('.avScroll')?list:null
 header.focus()
 for(const item of [...rows,footer]){press('down');assert.equal(active(),item)}
 for(const item of [...rows.reverse(),header]){press('up');assert.equal(active(),item)}
})

test('L1 y R1 recorren las pestañas activas y no hacen clic en otras acciones del diálogo',t=>{
 const {add,active,press}=panel(t,'wardrobe')
 const save=add('button','save')
 const tabs=['Ropa','Pelo','Aspecto','Armas'].map(name=>add('button',name))
 let selected=tabs[0]
 for(const tab of tabs){
  tab.tab=true
  tab.getAttribute=()=>String(tab===selected)
  tab.click=()=>{selected=tab}
 }
 tabs[1].disabled=true
 save.focus()
 press('pageNext')
 assert.equal(active(),tabs[2])
 press('pagePrev')
 assert.equal(active(),tabs[0])
 press('pagePrev')
 assert.equal(active(),tabs[3])
 press('pageNext')
 assert.equal(active(),tabs[0])
 for(const tab of tabs)tab.disabled=true
 save.focus()
 press('pageNext')
 assert.equal(active(),save)
 assert.equal(save.clicks,0)
})

test('Los selectores saltan las opciones deshabilitadas y notifican el cambio',t=>{
 const {add,press}=panel(t,'pausemenu')
 const select=add('select','mouseMode')
 select.options=[{index:0},{index:1,disabled:true},{index:2}]
 select.selectedIndex=0
 Object.defineProperties(select,{
  value:{get:()=>select.selectedIndex},
  selectedOptions:{get:()=>[select.options[select.selectedIndex]]}
 })
 select.focus()
 const events=[]
 for(const name of ['input','change'])select.addEventListener(name,()=>events.push(name))
 press('east')
 assert.equal(select.selectedIndex,2)
 press('west')
 assert.equal(select.selectedIndex,0)
 assert.deepEqual(events,['input','change','input','change'])
})

test('Desde una skin se accede al tipo de arma en un paso y se sale por el filtro',t=>{
 const {root,add,active,press}=panel(t,'wardrobe')
 const weapon=add('select','weapon',false,10,0,120)
 const arrow=add('button','next',false,140,0)
 arrow.matches=q=>q==='[data-cycle]'
 const filter=add('select','filter',false,230,30)
 const skin=add('button','skin',false,230,90)
 const stage={getBoundingClientRect:()=>({right:190}),contains:b=>b===weapon||b===arrow}
 weapon.closest=q=>q==='.skinWeapons'?stage:null
 root.querySelector=q=>q.includes('.skinStage')?stage:q==='.avOptions'?{getBoundingClientRect:()=>({left:190})}
  :q==='.skinTools select'?filter:null
 skin.focus()
 press('west')
 assert.equal(active(),weapon)
 press('down')
 assert.equal(active(),filter)
 press('down')
 assert.equal(active(),skin)
 const mods=add('button','mods',false,230,10)
 const find=root.querySelector
 root.querySelector=q=>q==='[data-weapons=mods][aria-pressed=true]'?mods:find(q)
 weapon.focus()
 press('down')
 assert.equal(active(),mods)
})

test('En las filas del historial los botones de página no cambian de modo ni desbordan la última página',t=>{
 const {root,add,press}=panel(t,'matchHistory')
 const item=add('button','histRow')
 const prev=add('button','histPrev')
 const next=add('button','histNext')
 item.closest=q=>q==='.histScroll'?{}:null
 root.querySelector=q=>q.includes('.histPages')?{}:q.includes('Prev')?prev:next.disabled?null:next
 item.focus()
 press('pageNext')
 next.disabled=true
 press('pageNext')
 press('pagePrev')
 assert.equal(next.clicks,1)
 assert.equal(prev.clicks,1)
 assert.equal(item.clicks,0)
})

test('Capturas · L1 y R1 cambian de modo en la cabecera y de página junto a los filtros',t=>{
 const {root,add,press,active}=panel(t,'captureHistory')
 const tabs=[add('button','public'),add('button','solo')]
 let selected=tabs[0]
 for(const tab of tabs){
  tab.tab=true
  tab.closest=q=>q==='nav'?tabs:null
  tab.getAttribute=()=>String(tab===selected)
  tab.click=()=>{selected=tab}
 }
 const filter=add('button','fish'),prev=add('button','prev'),next=add('button','next')
 root.querySelector=q=>q.includes('footer')?q.includes('first-child')?prev:next:null
 selected.focus()
 press('pageNext')
 assert.equal(active(),tabs[1])
 filter.focus()
 press('pageNext')
 press('pagePrev')
 assert.equal(prev.clicks,1)
 assert.equal(next.clicks,1)
 assert.equal(selected,tabs[1])
})

test('Extracto · L1 y R1 pasan página sin perder el filtro y se detienen en los extremos',t=>{
 const {root,add,press}=panel(t,'walletHistory')
 const filter=add('button','income'),prev=add('button','prev'),next=add('button','next')
 filter.closest=q=>q==='nav'?{}:null
 root.querySelector=q=>{
  if(!q.includes('footer'))return null
  const b=q.includes('.waPrev')?prev:q.includes('.waNext')?next:null
  if(!b)return null
  return b.disabled?null:b
 }
 filter.focus()
 prev.disabled=true
 press('pagePrev')
 press('pageNext')
 prev.disabled=false
 next.disabled=true
 press('pageNext')
 press('pagePrev')
 assert.deepEqual([prev.clicks,next.clicks,filter.clicks],[1,1,0])
})

test('En Misiones L1 y R1 cambian de modo en la cabecera y de página en la tabla o desde la pausa',t=>{
 const {root,add,press,active}=panel(t,'missionHistory')
 const tabs=[add('button','public'),add('button','solo')]
 let selected=tabs[0]
 for(const tab of tabs){
  tab.tab=true
  tab.getAttribute=()=>String(tab===selected)
  tab.click=()=>{selected=tab}
 }
 const close=add('button','close'),prev=add('button','prev'),next=add('button','next')
 const pages={querySelector:q=>q.includes('first-child')?prev:next}
 next.closest=q=>q==='.msPages'?pages:null
 root.querySelector=q=>q==='nav'?{}:null
 selected.focus()
 press('pageNext')
 assert.equal(active(),tabs[1])
 next.focus()
 press('pageNext')
 assert.equal(next.clicks,1)
 assert.equal(selected,tabs[1])
 root.querySelector=q=>q==='.msPages'?pages:null
 close.focus()
 press('pagePrev')
 assert.equal(prev.clicks,1)
 assert.equal(close.clicks,0)
})

test('Subir de Continuar a Sensibilidad y bajar vuelve a Continuar aunque la barra esté a la derecha',t=>{
 const {add,active,press}=panel(t,'pausemenu')
 const slider=add('input','sens',false,200,0,100)
 slider.closest=q=>q==='label'?{getBoundingClientRect:()=>({left:0,top:0,right:300,bottom:40})}:null
 const resume=add('button','resume',false,0,60,90)
 add('button','atlas',false,100,60,90)
 add('button','leave',false,200,60,90)
 resume.focus()
 press('up')
 assert.equal(active(),slider)
 press('down')
 assert.equal(active(),resume)
})

test('Aceptar mientras se espera al rival nunca elige salir de la cola por defecto',t=>{
 const {add,press}=panel(t,'duelQueue')
 const start=add('button','duelStart',true),leave=add('button','duelLeave')
 press('accept');press('accept')
 assert.equal(leave.clicks,0)
 start.getClientRects=()=>[{}]
 press('accept')
 assert.equal(start.clicks,1)
})

test('Volver respeta el veto del diálogo mientras se guarda o compra',()=>{
 const dialog=Object.assign(new EventTarget(),{
  matches:()=>true,querySelector:()=>null,open:true,close(){this.open=false}
 })
 dialog.addEventListener('cancel',e=>e.preventDefault(),{once:true})
 assert.equal(goBack(dialog,'cancel'),true)
 assert.ok(dialog.open)
 goBack(dialog,'cancel')
 assert.equal(dialog.open,false)
})
