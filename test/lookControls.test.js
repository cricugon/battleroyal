import test from 'node:test'
import assert from 'node:assert/strict'
import {bindLookControls} from '../lookControls.js'

function setup(touch=false){
 const doc=new EventTarget(),canvas=new EventTarget()
 const state={playing:true,enabled:true,enter:false,pauses:0,turns:[],buttons:[]}
 canvas.ownerDocument=doc
 canvas.setPointerCapture=id=>state.captured=id
 const pointer=bindLookControls(canvas,{
  touch,playing:()=>state.playing,enabled:()=>state.enabled,enter:()=>state.enter,
  pause:()=>state.pauses++,look:(...args)=>state.turns.push(args),
  button:(...args)=>state.buttons.push(args)
 })
 function emit(target,type,props={}){
  const event=new Event(type,{cancelable:true})
  Object.assign(event,props)
  // Deliver the bubbled events with the same target as in the browser.
  if(type==='pointermove'||type==='mousemove')Object.defineProperty(event,'target',{value:canvas})
  target.dispatchEvent(event)
  return event
 }
 const move=(x,y)=>emit(doc,'pointermove',{pointerType:'mouse',clientX:x,clientY:y,buttons:0})
 return {doc,canvas,pointer,state,emit,move}
}

test('El ratón de la tablet gira sin pulsar incluso sin captura y sin deltas nativos',()=>{
 const {doc,canvas,pointer,state,emit,move}=setup()
 pointer.start(false)
 move(110,40)
 move(125,35)
 emit(doc,'mousemove',{movementX:15,movementY:-5})
 assert.deepEqual(state.turns,[[15,-5,false]])
 emit(canvas,'pointerleave',{pointerType:'mouse'})
 move(25,60)
 state.playing=false
 move(50,70)
 pointer.reset()
 state.playing=true
 move(90,60)
 move(91,64)
 assert.deepEqual(state.turns,[[15,-5,false],[1,4,false]])
})

test('Un gesto táctil mantiene su propia sensibilidad y no genera disparos al alternar con ratón',()=>{
 const {doc,canvas,state,emit,move}=setup()
 const finger={pointerType:'touch',pointerId:8,clientX:21,clientY:70}
 emit(doc,'pointermove',finger)
 assert.ok(emit(canvas,'pointerdown',finger).defaultPrevented)
 assert.equal(state.captured,8)
 emit(doc,'pointermove',{...finger,clientY:40})
 emit(doc,'pointercancel',finger)
 emit(doc,'pointermove',finger)
 emit(canvas,'mousedown',{button:0,sourceCapabilities:{firesTouchEvents:true}})
 emit(doc,'mousemove',{movementX:25,movementY:10,sourceCapabilities:{firesTouchEvents:true}})
 move(90,120)
 move(94,117)
 assert.deepEqual(state.turns,[[0,-30,true],[4,-3,false]])
 assert.deepEqual(state.buttons,[])
})

test('Si se rechaza la captura, se puede disparar mientras se apunta y seguir mirando al soltar',()=>{
 const {doc,canvas,state,emit,move}=setup()
 canvas.requestPointerLock=()=>Promise.reject(new Error('unsupported'))
 emit(canvas,'pointerdown',{pointerType:'mouse',clientX:40,clientY:60})
 emit(canvas,'mousedown',{button:2})
 emit(canvas,'mousedown',{button:0})
 emit(doc,'mouseup',{button:0})
 emit(doc,'mouseup',{button:2})
 emit(doc,'mouseup',{button:0})
 move(45,59)
 assert.deepEqual(state.buttons,[[2,true],[0,true],[0,false],[2,false]])
 assert.deepEqual(state.turns,[[5,-1,false]])
 assert.equal(state.pauses,0)
})

test('El clic de entrada no dispara y la captura no duplica el giro ni interfiere con la pausa',()=>{
 const {doc,canvas,pointer,state,emit,move}=setup()
 state.enter=true
 emit(canvas,'pointerdown',{pointerType:'mouse'})
 emit(canvas,'mousedown',{button:0})
 emit(doc,'mouseup',{button:0})
 assert.deepEqual(state.buttons,[])
 state.enter=false
 doc.pointerLockElement=canvas
 emit(doc,'pointerlockchange')
 assert.equal(pointer.locked,true)
 move(40,40)
 move(47,43)
 emit(doc,'mousemove',{movementX:7,movementY:3})
 state.enabled=false
 emit(doc,'mousemove',{movementX:7,movementY:3})
 assert.deepEqual(state.turns,[[7,3,false]])
 doc.pointerLockElement=null
 emit(doc,'pointerlockchange')
 emit(doc,'pointerlockchange')
 assert.equal(state.pauses,1)
})

test('La tablet puede pasar de apuntar con ratón a arrastrar con el dedo sin pausar ni bloquear el puntero',()=>{
 const {doc,canvas,pointer,state,emit,move}=setup(true)
 let attempts=0
 canvas.requestPointerLock=()=>{attempts++}
 pointer.start(true)
 emit(canvas,'pointerdown',{pointerType:'mouse',clientX:32,clientY:9})
 emit(canvas,'mousedown',{button:2})
 move(42,8)
 emit(doc,'mouseup',{button:2})
 const finger={identifier:0,clientX:120,clientY:100}
 emit(canvas,'pointerdown',{pointerType:'touch',pointerId:6,...finger})
 emit(canvas,'touchstart',{changedTouches:[finger]})
 emit(doc,'pointermove',{pointerType:'touch',pointerId:6,clientX:131,clientY:97})
 emit(canvas,'touchmove',{changedTouches:[{...finger,clientX:131,clientY:97}]})
 emit(canvas,'touchmove',{changedTouches:[{...finger,clientX:140}]})
 emit(canvas,'touchcancel',{changedTouches:[finger]})
 move(48,9)
 assert.equal(attempts,0)
 assert.deepEqual(state.turns,[[10,-1,false],[11,-3,true],[9,3,true],[6,1,false]])
 assert.deepEqual(state.buttons,[[2,true],[2,false]])
 assert.equal(state.pauses,0)
})

test('Tras reconectar el ratón, mousemove sigue funcionando aunque se interrumpa pointermove',()=>{
 const {doc,state,emit,move}=setup(true)
 move(90,80)
 move(104,75)
 emit(doc,'mousemove',{clientX:104,clientY:75,movementX:14,movementY:-5})
 emit(doc,'mousemove',{clientX:107,clientY:83,movementX:0,movementY:0})
 move(112,82)
 assert.deepEqual(state.turns,[[14,-5,false],[3,8,false],[5,-1,false]])
})
