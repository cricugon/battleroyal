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
 const root={id,ownerDocument,querySelectorAll:selector=>elements.filter(el=>selector.includes(el.tag))}
 function add(tag,id,hidden=false){
  const el=Object.assign(new EventTarget(),{
   tag,id,clicks:0,parentElement:{matches:()=>false},
   matches:selector=>selector.includes(tag),
   getClientRects:()=>hidden?[]:[{}],closest:()=>null,
   focus(){ownerDocument.activeElement=this},
   click(){this.clicks++},scrollIntoView(){}
  })
  elements.push(el)
  return el
 }
 return {add,active:()=>ownerDocument.activeElement,press:action=>navigate(root,action)}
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
