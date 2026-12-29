import test from 'node:test'
import assert from 'node:assert/strict'
import {kartPads,kartTouch} from '../kartTouch.js'

function setup(){
 const pads=new EventTarget(),events=new AbortController()
 function control(){
  const classes=new Set()
  return {
   classList:{contains:s=>classes.has(s),add:s=>classes.add(s),remove:s=>classes.delete(s)},
   setAttribute(key,value){this[key]=value},
   closest(){return this},
   setPointerCapture(id){this.captured=id}
  }
 }
 const stick=control(),gas=control(),brake=control()
 stick.getBoundingClientRect=()=>({left:10,width:160})
 const elements={'.krStick':stick,'.krThumb':{style:{},offsetWidth:60},'[data-key=gas]':gas,'[data-key=brake]':brake}
 pads.querySelector=s=>elements[s]
 pads.contains=e=>Object.values(elements).includes(e)
 const panel={querySelector:()=>pads,classList:{toggle(){}}}
 const input=kartTouch(panel,events.signal)
 function press(target,pointerId,clientX){
  let prevented=false
  assert.ok(input.down({target,pointerId,clientX,preventDefault(){prevented=true}}))
  assert.ok(prevented)
 }
 return {pads,input,stick,gas,brake,press,events}
}

test('El joystick regula el giro, respeta la zona central y conserva el dedo al salir del carril',()=>{
 const {input,stick,gas,press}=setup()
 press(gas,1)
 press(stick,2,86)
 assert.equal(stick.captured,2)
 assert.equal(input.steer,0)
 input.move({pointerId:2,clientX:115})
 assert.ok(input.steer>.4&&input.steer<.5)
 assert.equal(stick['aria-valuenow'],'45')
 press(stick,3,155)
 assert.equal(input.move({pointerId:3,clientX:15}),false)
 assert.equal(stick.captured,2)
 input.move({pointerId:2,clientX:8})
 assert.equal(input.steer,-1)
 input.release(2)
 assert.equal(input.steer,0)
 assert.equal(input.gas,true)
 input.release(1)
 assert.equal(input.gas,false)
})

test('Soltar un dedo no suelta los otros y una interrupción devuelve todos los mandos a reposo',()=>{
 const {input,stick,gas,brake,press}=setup()
 press(brake,1)
 press(brake,2)
 input.release(1)
 input.release(1)
 assert.equal(input.brake,true)
 press(stick,3,160)
 press(gas,4)
 assert.equal(input.steer,1)
 input.clear()
 assert.equal(input.steer,0)
 assert.equal(input.gas,false)
 assert.equal(input.brake,false)
 assert.equal(brake['aria-pressed'],'false')
 assert.equal(input.move({pointerId:3,clientX:20}),false)
 assert.equal(input.down({target:{closest:()=>null}}),false)
})

test('Los mandos tienen nombres accesibles sin texto seleccionable y cancelan la pulsación larga',()=>{
 const {pads,events}=setup()
 assert.equal(kartPads.replace(/<[^>]*>/g,'').trim(),'')
 assert.match(kartPads,/aria-label="Acelerar"/)
 assert.match(kartPads,/aria-label="Frenar/)
 for(const type of ['touchstart','selectstart','dragstart','contextmenu']){
  assert.equal(pads.dispatchEvent(new Event(type,{cancelable:true})),false)
 }
 events.abort()
 assert.equal(pads.dispatchEvent(new Event('contextmenu',{cancelable:true})),true)
})
