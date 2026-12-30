import test from 'node:test'
import assert from 'node:assert/strict'
import {gamepadState} from '../gamepad.js'
import {actions,conflicts,contexts,detect,inputName,preferences,preset,readInput,snapshot} from '../gamepadConfig.js'

function pad(){
 return {id:'DualSense Wireless Controller',mapping:'standard',axes:[0,0,0,0],
  buttons:Array.from({length:18},()=>({value:0,pressed:false}))}
}
function setup(options){
 const device=pad(),events=[],settings=preferences(options)
 const state=gamepadState(settings,{
  press(action){assert.ok(state.clicking);events.push('+'+action)},
  release(action){events.push('-'+action)}
 })
 const poll=(mode='foot')=>state.poll(device,mode)
 return {device,events,state,poll,settings}
}

test('El mando empieza desactivado y valida las preferencias sin perder botones borrados',()=>{
 assert.equal(preferences().enabled,false)
 const p=preferences({enabled:true,invert:'no',speed:-2,deadzone:100,bindings:{jump:'',fire:'a1',reload:'b22',fake:'b1'}})
 assert.equal(p.enabled,true)
 assert.equal(p.invert,false)
 assert.equal(p.speed,30)
 assert.equal(p.deadzone,50)
 assert.equal(p.bindings.fire,'b7')
 assert.equal(p.bindings.reload,'b22')
 assert.equal(p.bindings.fake,undefined)
 assert.deepEqual(preferences(JSON.parse(JSON.stringify(p))),p)
 assert.equal(p.bindings.jump,'')
})

test('Ambos perfiles son coherentes y comparten controles solo en contextos compatibles',()=>{
 for(const alternate of [true,false]){
  const bindings=preset(alternate)
  for(const [a,code] of Object.entries(bindings)){
   assert.ok(actions[a])
   assert.deepEqual(conflicts(bindings,a,code),[])
  }
  assert.equal(bindings.fire,alternate?'b5':'b7')
  assert.equal(bindings.accelerate,'b7')
  assert.equal(bindings.recover,'b2')
  assert.equal(bindings.pagePrev,'b4')
  assert.equal(bindings.pageNext,'b5')
 }
 assert.deepEqual(new Set(Object.values(contexts).flat()),new Set(Object.keys(actions)))
 assert.deepEqual(conflicts(preset(),'fire','b0'),['jump'])
 assert.deepEqual(new Set(conflicts(preset(),'pause','b0')),new Set(['jump','brake','accept','skip']))
 assert.deepEqual(conflicts(preset(),'jump',''),[])
 assert.deepEqual(conflicts(preset(),'accept','b4'),['pagePrev'])
 assert.deepEqual(conflicts(preset(),'pageNext','b4'),['pagePrev'])
})

test('Cuadrado o X recarga a pie y restablece una vez por pulsación al conducir',()=>{
 const {device,events,poll}=setup()
 poll()
 device.buttons[2].value=1
 poll()
 poll('car')
 assert.deepEqual(events,['+reload','-reload'])
 device.buttons[2].value=0
 poll('car')
 device.buttons[2].value=1
 poll('car');poll('car')
 poll()
 assert.deepEqual(events,['+reload','-reload','+recover','-recover'])
})

test('Restablecer respeta los botones de conducción personalizados',()=>{
 const legacy=preferences({bindings:{brake:'b2'}})
 assert.equal(legacy.bindings.brake,'b2')
 assert.equal(legacy.bindings.recover,'')
 assert.equal(preferences({bindings:{recover:'b5'}}).bindings.recover,'b5')
 assert.equal(preferences({bindings:{recover:''}}).bindings.recover,'')
})

test('El atajo del 4×4 es propio de la conducción y deja libres las maniobras y los karts',()=>{
 const {device,events,poll}=setup()
 poll('car')
 device.buttons[3].value=1
 poll('car');poll('car')
 poll('foot')
 assert.deepEqual(events,['+resetWoodTruck','-resetWoodTruck'])
 device.buttons[3].value=0
 poll('foot')
 device.buttons[3].value=1
 poll('foot')
 assert.equal(events.at(-1),'+next')
 assert.ok(!contexts.kart.includes('resetWoodTruck'))
 assert.equal(preferences({bindings:{recover:'b3'}}).bindings.resetWoodTruck,'')
 assert.equal(preferences({bindings:{resetWoodTruck:'b5'}}).bindings.resetWoodTruck,'b5')
})

test('Los atajos de página respetan botones personalizados, antiguos y sin asignar',()=>{
 const legacy=preferences({bindings:{up:'b4'}})
 assert.equal(legacy.bindings.up,'b4')
 assert.equal(legacy.bindings.pagePrev,'')
 assert.equal(legacy.bindings.pageNext,'b5')
 const custom=preferences({bindings:{pagePrev:'b3',pageNext:''}})
 assert.equal(custom.bindings.pagePrev,'b3')
 assert.equal(custom.bindings.pageNext,'')
 assert.deepEqual(preferences(JSON.parse(JSON.stringify(custom))),custom)
})

test('L1 y R1 cambian de página una vez por pulsación sin activar acciones al volver a jugar',()=>{
 for(const alternate of [false,true]){
  const {device,state,events,poll}=setup({bindings:preset(alternate)})
  for(const [mode,index,action] of [['menu',4,'pagePrev'],['pause',5,'pageNext']]){
   poll(mode)
   device.buttons[index].value=1
   for(const time of [10,500,1400])state.poll(device,mode,mode,time)
   assert.deepEqual(events,['+'+action])
   poll('foot')
   assert.deepEqual(events,['+'+action,'-'+action])
   device.buttons[index].value=0
   poll('foot')
   device.buttons[index].value=1
   poll('foot')
   const expected=alternate?['aim','fire']:['pickup','prev']
   assert.equal(events.at(-1),'+'+expected[index-4])
   device.buttons[index].value=0
   poll('foot')
   events.length=0
  }
 }
})

test('La escucha ignora la pulsación inicial y reconoce botones, gatillos y ejes en ambos sentidos',()=>{
 const p=pad()
 p.buttons[0].value=1
 const base=snapshot(p)
 assert.equal(detect(p,base),'')
 p.buttons[0].value=0
 p.axes[2]=.12
 assert.equal(detect(p,base),'')
 p.axes[0]=-.81
 p.axes[2]=.99
 assert.equal(detect(p,base),'a2+')
 p.axes[2]=.01
 assert.equal(detect(p,base),'a0-')
 p.buttons[7].value=.65
 assert.equal(detect(p,base),'b7')
 assert.equal(readInput(p,'b7',.2),.65)
 p.buttons[7].value=0
 p.buttons[0].value=1
 assert.equal(detect(p,base),'b0')
 assert.equal(inputName('b7',p),'R2')
 p.id='Xbox Wireless Controller'
 assert.equal(inputName('b7',p),'RT')
})

test('Los gatillos no estándar con reposo en un extremo recorren el intervalo completo',()=>{
 const p=pad()
 p.mapping=''
 p.axes.push(-1,1)
 const base=snapshot(p)
 assert.equal(detect(p,base),'')
 assert.equal(readInput(p,'a4>',.16),0)
 assert.equal(readInput(p,'a5<',.16),0)
 p.axes[4]=1
 assert.equal(detect(p,base),'a4>')
 assert.equal(readInput(p,'a4>',.16),1)
 p.axes[4]=-1
 p.axes[5]=-1
 assert.equal(detect(p,base),'a5<')
 assert.equal(readInput(p,'a5<',.16),1)
 assert.equal(readInput(p,'a99+',.16),0)
 assert.equal(readInput(p,'b22',.16),0)
})

test('El mando permite asignar la postura y el blindaje a pie sin repetir ni cambiar el coche',()=>{
 assert.equal(preferences({bindings:{prone:'b5'}}).bindings.crouch,'b5')
 assert.equal(preferences({bindings:{crouch:'b4',prone:'b5'}}).bindings.crouch,'b4')
 const {device,events,poll}=setup({bindings:{crouch:'b4',armor:'b5',pickup:'',prev:''}})
 poll()
 for(const i of [4,5]){
  device.buttons[i].value=1
  poll();poll()
  device.buttons[i].value=0
  poll()
 }
 poll('car')
 device.buttons[4].value=device.buttons[5].value=1
 poll('car')
 assert.deepEqual(events,['+crouch','-crouch','+armor','-armor'])
})

test('La cámara respeta zona muerta, sensibilidad, zoom, tiempo e inversión',()=>{
 const {device,state,poll,settings}=setup({speed:180,deadzone:20})
 poll()
 device.axes=[-.6,.19,1,-1]
 poll()
 assert.ok(Math.abs(state.value('left')-.5)<1e-8)
 assert.equal(state.value('back'),0)
 assert.deepEqual(state.look(.5,2),[-Math.PI/4,Math.PI/4])
 settings.invert=true
 assert.deepEqual(state.look(.25),[-Math.PI/4,-Math.PI/4])
})

test('Disparo y movimiento se sueltan al pausar y los gatillos no pasan del coche al arma',()=>{
 const {device,state,events,poll}=setup()
 poll()
 device.buttons[7].value=1
 device.axes[1]=-.95
 poll();poll()
 assert.ok(state.down('fire'))
 assert.equal(state.clicking,false)
 poll('pause')
 assert.equal(state.value('forward'),0)
 assert.deepEqual(events,['+forward','+fire','-forward','-fire'])
 poll('car')
 assert.equal(state.value('accelerate'),0)
 device.buttons[7].value=0
 poll('car')
 device.buttons[7].value=.72
 poll('car')
 assert.equal(state.value('accelerate'),.72)
 poll();poll()
 assert.equal(state.down('fire'),false)
 assert.deepEqual(events.slice(4),['+accelerate','-accelerate'])
 device.buttons[7].value=0
 poll()
 device.buttons[7].value=1
 poll()
 state.reset()
 state.reset()
 assert.deepEqual(events.slice(-2),['+fire','-fire'])
})

test('Se puede asignar un eje a una acción y un botón al movimiento sin repeticiones espurias',()=>{
 const {device,state,events,poll}=setup({bindings:{jump:'a5+',forward:'b0'}})
 device.axes.push(0,0)
 poll()
 device.buttons[0].value=1
 for(const x of [.9,.65,.55,.69,0]){
  device.axes[5]=x
  poll()
 }
 assert.deepEqual(events,['+forward','+jump','-jump'])
 assert.equal(state.value('forward'),1)
 poll('blocked')
 assert.equal(state.value('forward'),0)
 assert.equal(events.at(-1),'-forward')
})

test('Aceptar, omitir, saltar y frenar solo se activan al volver a pulsar en su contexto',()=>{
 const {device,events,poll}=setup()
 for(const mode of ['initial','foot','car','replay','cinematic','menu']){
  poll(mode)
  device.buttons[0].value=0
  poll(mode)
  device.buttons[0].value=1
  poll(mode)
 }
 assert.deepEqual(events.filter(e=>e.startsWith('+')),['+accept','+jump','+brake','+skip','+skip','+accept'])
})

test('La cruceta navega sin activar rachas y se puede mover la mira del mapa',()=>{
 const {device,state,events,poll}=setup()
 poll('menu')
 device.buttons[15].value=1
 device.axes[3]=-1
 poll('menu')
 assert.deepEqual(events,['+east'])
 assert.equal(state.value('lookUp'),1)
 assert.equal(state.down('airstrike'),false)
 poll('blocked')
 assert.equal(state.value('lookUp'),0)
})

test('Cambiar la palanca a aceptar evita que también mueva el foco del menú',()=>{
 const {device,events,poll}=setup({bindings:{accept:'a1+',west:''}})
 poll('menu')
 device.axes=[-1,1,0,0]
 poll('menu')
 assert.deepEqual(events,['+accept'])
})

test('La palanca en diagonal recorre una sola opción y solo se repiten las direcciones',()=>{
 const {device,state,events}=setup()
 const menu=now=>state.poll(device,'menu','home',now)
 menu(0)
 device.axes=[.68,.92,0,0]
 menu(10)
 device.axes=[.94,.92,0,0]
 menu(150);menu(400)
 assert.deepEqual(events,['+down'])
 menu(430);menu(500);menu(550)
 assert.deepEqual(events,['+down','+down','+down'])
 device.axes=[0,0,0,0]
 device.buttons[0].value=1
 menu(560);menu(1100);menu(2100)
 assert.deepEqual(events.slice(3),['-down','+accept'])
})

test('Abrir otro menú o salir de la reasignación exige soltar los botones pulsados',()=>{
 const {device,state,events}=setup()
 const home={},settings={}
 state.poll(device,'menu',home,0)
 device.buttons[0].value=1
 state.poll(device,'menu',home,100)
 state.poll(device,'menu',settings,200)
 state.poll(device,'menu',settings,900)
 device.buttons[0].value=0
 state.poll(device,'menu',settings,1000)
 device.buttons[13].value=1
 state.poll(device,'menu',settings,1100)
 state.poll(device,'blocked','listening',1200)
 state.poll(device,'menu',settings,1300)
 state.poll(device,'menu',settings,2200)
 assert.deepEqual(events,['+accept','-accept','+down','-down'])
 device.buttons[13].value=0
 state.poll(device,'menu',settings,2300)
 device.buttons[13].value=1
 state.poll(device,'menu',settings,2400)
 assert.equal(events.at(-1),'+down')
})
