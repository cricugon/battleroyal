import test from 'node:test'
import assert from 'node:assert/strict'
import {bindLookControls} from '../lookControls.js'
import {mouseCalibration,tabletMouse} from '../tabletMouse.js'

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
  if(['pointerrawupdate','pointermove','mousemove'].includes(type))Object.defineProperty(event,'target',{value:canvas})
  target.dispatchEvent(event)
  return event
 }
 const move=(x,y)=>emit(doc,'pointermove',{pointerType:'mouse',clientX:x,clientY:y,buttons:0})
 return {doc,canvas,pointer,state,emit,move}
}

test('Cerrar la mochila antes de que el ratón se suelte no tapa el aviso con la pausa',()=>{
 const {doc,canvas,pointer,state,emit}=setup()
 doc.pointerLockElement=canvas
 emit(doc,'pointerlockchange')
 state.playing=false
 pointer.reset()
 state.playing=true
 pointer.start(true)
 doc.pointerLockElement=null
 emit(doc,'pointerlockchange')
 assert.equal(state.pauses,0)
 // Una salida normal con Escape sigue abriendo el menú.
 doc.pointerLockElement=canvas
 emit(doc,'pointerlockchange')
 doc.pointerLockElement=null
 emit(doc,'pointerlockchange')
 assert.equal(state.pauses,1)
})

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
 pointer.flush()
 assert.equal(attempts,0)
 assert.deepEqual(state.turns,[[10,-1,false],[11,-3,true],[9,3,true],[6,1,false]])
 assert.deepEqual(state.buttons,[[2,true],[2,false]])
 assert.equal(state.pauses,0)
})

test('Tras reconectar el ratón, mousemove sigue funcionando aunque se interrumpa pointermove',()=>{
 const {doc,state,emit,move,pointer}=setup(true)
 move(90,80)
 move(104,75)
 emit(doc,'mousemove',{clientX:104,clientY:75,movementX:14,movementY:-5})
 pointer.flush()
 emit(doc,'mousemove',{clientX:107,clientY:83,movementX:0,movementY:0})
 pointer.flush()
 move(112,82)
 pointer.flush()
 assert.deepEqual(state.turns,[[14,-5,false],[3,8,false],[5,-1,false]])
})

test('El movimiento directo sin botones sigue girando y no suma dos veces las ráfagas agrupadas',()=>{
 const {doc,state,emit,move,pointer}=setup(true)
 move(120,100)
 const sample={pointerType:'mouse',buttons:0,clientX:140,clientY:108,movementX:20,movementY:8}
 emit(doc,'pointerrawupdate',sample)
 pointer.flush()
 assert.deepEqual(state.turns,[[20,8,false]])
 const batch={...sample,clientX:180,clientY:124,movementX:60,movementY:24}
 emit(doc,'pointermove',batch)
 emit(doc,'mousemove',batch)
 emit(doc,'pointerrawupdate',{...batch,movementX:40,movementY:16})
 pointer.flush()
 assert.deepEqual(state.turns,[[20,8,false],[40,16,false]])
})

function tablet(){
 const controls=setup(true)
 const {doc,canvas,state,emit}=controls
 state.locks=0
 canvas.requestPointerLock=()=>{
  state.locks++
  doc.pointerLockElement=canvas
  emit(doc,'pointerlockchange')
 }
 doc.exitPointerLock=()=>{
  doc.pointerLockElement=null
  emit(doc,'pointerlockchange')
 }
 return controls
}

test('Soltar el botón no captura el ratón y el primer toque libera una captura manual',()=>{
 for(const button of [0,2]){
  const {doc,canvas,state,emit,pointer}=tablet()
  emit(canvas,'pointerdown',{pointerType:'mouse',clientX:40,clientY:60})
  emit(canvas,'mousedown',{button})
  emit(doc,'pointermove',{pointerType:'mouse',clientX:50,clientY:60,buttons:button===0?1:2})
  emit(doc,'mouseup',{button})
  assert.equal(state.locks,0)
  assert.equal(pointer.locked,false)
  pointer.activateMouse()
  assert.ok(pointer.locked)
  const delta={pointerType:'mouse',buttons:0,movementX:12,movementY:-3}
  emit(doc,'pointerrawupdate',delta)
  emit(doc,'pointermove',{...delta,movementX:30,movementY:-6})
  emit(doc,'mousemove',{...delta,movementX:30,movementY:-6})
  emit(doc,'pointerrawupdate',{...delta,movementX:18})
  emit(doc,'pointerdown',{pointerType:'touch'})
  assert.equal(pointer.locked,false)
  const point={identifier:3,clientX:100,clientY:100}
  emit(canvas,'touchstart',{changedTouches:[point]})
  emit(canvas,'touchmove',{changedTouches:[{...point,clientX:75}]})
  assert.deepEqual(state.turns,[[10,0,false],[30,-6,false],[-25,0,true]])
  assert.deepEqual(state.buttons,[[button,true],[button,false]])
  assert.equal(state.pauses,0)
  assert.equal(state.locks,1)
 }
})

test('La activación manual se deshace si Chrome acepta la captura pero no envía movimiento libre',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {doc,state,pointer,emit,move}=tablet()
 pointer.activateMouse()
 assert.equal(pointer.locked,true)
 emit(doc,'mousemove',{buttons:0,movementX:0,movementY:0})
 t.mock.timers.tick(4000)
 assert.equal(pointer.locked,false)
 assert.equal(state.pauses,0)
 move(15,30)
 move(22,33)
 pointer.flush()
 assert.deepEqual(state.turns,[[7,3,false]])
})

test('Si la captura manual no responde, se libera en el primer intento de apuntar',()=>{
 const {doc,canvas,state,pointer,emit}=tablet()
 pointer.activateMouse()
 assert.equal(pointer.locked,true)
 emit(canvas,'pointerdown',{pointerType:'mouse',pointerId:6,clientX:21,clientY:75})
 assert.equal(pointer.locked,false)
 emit(canvas,'mousedown',{button:2})
 emit(doc,'pointermove',{pointerType:'mouse',clientX:52,clientY:75,buttons:2})
 emit(doc,'mouseup',{button:2})
 assert.deepEqual(state.turns,[[31,0,false]])
 assert.equal(state.locks,1)
 assert.equal(state.pauses,0)
})

test('Un ratón sin pulsar avanza aunque un canal vuelva al centro o use otro origen',()=>{
 const {doc,pointer,state,emit}=tablet()
 for(let i=0;i<7;i++){
  const x=220+7*i
  for(const type of ['pointerrawupdate','pointermove','mousemove']){
   const pos=type==='pointerrawupdate'?(i%2?25:x+82):x
   emit(doc,type,{pointerType:'mouse',buttons:0,clientX:pos,clientY:150,screenX:pos,screenY:150})
  }
  pointer.flush()
 }
 assert.deepEqual(state.turns,Array(6).fill([7,0,false]))
})

for(const rawOnly of [false,true])test('Con captura, el giro sin pulsar se mantiene aunque falle '+(rawOnly?'la pareja pointermove y mousemove':'el movimiento directo'),()=>{
 const {doc,emit,state,pointer}=tablet()
 pointer.activateMouse()
 for(let i=0;i<6;i++){
  for(const type of ['pointerrawupdate','pointermove','mousemove']){
   const dx=(type==='pointerrawupdate')===rawOnly?6:(i%2?1:-1)
   emit(doc,type,{pointerType:'mouse',buttons:0,movementX:dx,movementY:0})
  }
  pointer.flush()
 }
 assert.deepEqual(state.turns,Array(6).fill([6,0,false]))
 emit(doc,'pointerdown',{pointerType:'touch'})
 assert.equal(pointer.locked,false)
})

test('Alternar canales en cada fotograma no duplica el recorrido del ratón',()=>{
 const {doc,emit,state,pointer}=tablet()
 for(let i=0;i<7;i++){
  const x=220+7*i+(i%2?82:0)
  emit(doc,i%2?'pointerrawupdate':'pointermove',{pointerType:'mouse',buttons:0,screenX:x,screenY:10,movementX:i?7:0})
  pointer.flush()
 }
 assert.deepEqual(state.turns,Array(6).fill([7,0,false]))
})

test('La oscilación de un píxel no valida la captura ni mueve la cámara',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {doc,emit,state,pointer}=tablet()
 pointer.activateMouse()
 for(let i=0;i<12;i++){
  emit(doc,'pointerrawupdate',{pointerType:'mouse',buttons:0,movementX:i%2?1:-1})
  pointer.flush()
 }
 t.mock.timers.tick(4000)
 assert.deepEqual(state.turns,[])
 assert.equal(pointer.locked,false)
})

test('Si todas las señales repiten un desplazamiento y su inverso se detiene el temblor y se libera el ratón',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {doc,emit,state,pointer}=tablet()
 pointer.activateMouse()
 for(let i=0;i<14;i++){
  for(const type of ['pointerrawupdate','pointermove','mousemove']){
   emit(doc,type,{pointerType:'mouse',buttons:0,clientX:240,clientY:100,
    screenX:240,screenY:100,movementX:i%2?-7:7,movementY:i%2?4:-4})
  }
  pointer.flush()
 }
 assert.deepEqual(state.turns,[[7,-4,false],[-7,4,false]])
 t.mock.timers.tick(4000)
 assert.equal(pointer.locked,false)
})

test('Con captura y deltas a cero se aprovecha el desplazamiento de pantalla si está disponible',t=>{
 t.mock.timers.enable({apis:['setTimeout']})
 const {doc,emit,state,pointer}=tablet()
 pointer.activateMouse()
 for(let i=0;i<4;i++){
  emit(doc,'pointermove',{pointerType:'mouse',buttons:0,screenX:55+5*i,screenY:14,movementX:0,movementY:0})
  pointer.flush()
 }
 assert.deepEqual(state.turns,Array(3).fill([5,0,false]))
 t.mock.timers.tick(4000)
 assert.equal(pointer.locked,true)
 emit(doc,'pointerdown',{pointerType:'touch'})
 assert.equal(pointer.locked,false)
})

test('La posición del puntero manda aunque tiemblen las otras lecturas al mirar, apuntar o disparar',()=>{
 for(const button of [null,2,0]){
  const {doc,canvas,state,emit,pointer}=tablet()
  const buttons=button===null?0:button===2?2:1
  const start={pointerType:'mouse',pointerId:5,clientX:240,clientY:100,screenX:240,screenY:100,buttons}
  if(button===null)emit(doc,'pointermove',start)
  else{
   emit(canvas,'pointerdown',start)
   emit(canvas,'mousedown',{button})
   assert.equal(state.captured,5)
  }
  for(let i=1;i<=8;i++){
   for(const type of ['pointerrawupdate','pointermove','mousemove']){
    const noise=i%2?34:-17
    emit(doc,type,{...start,clientX:240+i*7+(type==='mousemove'?noise:0),
     screenX:240+noise,movementX:noise,movementY:-noise})
   }
   pointer.flush()
  }
  if(button!==null)emit(doc,'mouseup',{button})
  assert.deepEqual(state.turns,Array(8).fill([7,0,false]))
  assert.equal(state.locks,0)
 }
})

test('Se puede seguir apuntando en varios arrastres aunque el navegador no envíe nada al soltar',()=>{
 const {doc,canvas,state,emit}=tablet()
 for(const dx of [45,-38,60,-51]){
  emit(canvas,'pointerdown',{pointerType:'mouse',pointerId:1,clientX:350,clientY:200})
  emit(canvas,'mousedown',{button:2})
  emit(doc,'pointermove',{pointerType:'mouse',buttons:2,clientX:350+dx,clientY:200})
  emit(doc,'mouseup',{button:2})
 }
 assert.equal(state.locks,0)
 assert.deepEqual(state.turns,[45,-38,60,-51].map(x=>[x,0,false]))
})

test('La calibración aísla el canal que sigue el recorrido de ida y vuelta sin botones',()=>{
 const calibration=mouseCalibration(),turns=[]
 const mouse=tabletMouse((x,y)=>turns.push([x,y]))
 const event=(x,i)=>({type:'pointermove',buttons:0,clientX:i%2?180:200,clientY:50,
  screenX:x,screenY:20,movementX:i%2?50:-50,movementY:0,timeStamp:i})
 const sweep=[50,70,90,110,90,70,50]
 for(const [i,x] of sweep.entries())assert.equal(calibration.sample({...event(x,i),buttons:1}),undefined)
 assert.equal(calibration.returning,false)
 let result
 for(const [i,x] of sweep.entries())result=calibration.sample(event(x,i))
 assert.equal(result,'pointermove-screen')
 mouse.setMode(result)
 for(let i=0;i<5;i++){
  mouse.sample(event(100+i*9,i),false,i>2)
  mouse.sample({...event(500-i*18,i),type:'mousemove'},false,i>2)
  mouse.flush()
 }
 assert.deepEqual(turns,Array(4).fill([9,0]))
})

test('Solo al pulsar descarta el ruido libre y mantiene el arrastre desde el punto de clic',()=>{
 const turns=[]
 const mouse=tabletMouse((x,y)=>turns.push([x,y]))
 mouse.setMode('drag')
 const origin={type:'pointermove',clientX:100,clientY:50,timeStamp:1}
 mouse.sample({...origin,movementX:44,movementY:7},false,false)
 mouse.flush()
 mouse.clear(origin)
 mouse.sample({...origin,clientX:115,timeStamp:2},false,true)
 mouse.flush()
 mouse.sample({...origin,clientX:95,timeStamp:3},false,false)
 mouse.flush()
 assert.deepEqual(turns,[[15,0]])
})
