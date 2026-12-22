import test from 'node:test'
import assert from 'node:assert/strict'
import {stanceControls} from '../stanceControls.js'

function setup(t){
 t.mock.timers.enable({apis:['setTimeout']})
 const actions=[],button={querySelector:()=>({}),setPointerCapture(){}}
 const previous=globalThis.document
 globalThis.document={getElementById:()=>button}
 t.after(()=>{
  if(previous===undefined)delete globalThis.document
  else globalThis.document=previous
 })
 let playing=true
 const controls=stanceControls(action=>actions.push(action),()=>playing)
 return {actions,button,controls,tick:ms=>t.mock.timers.tick(ms),pause:()=>{playing=false}}
}

test('La pulsación corta actúa al soltar y la larga solo una vez a los 400 ms',t=>{
 const {actions,controls,tick}=setup(t)
 controls.press('keyboard')
 tick(150)
 assert.deepEqual(actions,[])
 controls.release('keyboard')
 controls.press('gamepad')
 tick(399)
 assert.deepEqual(actions,['crouch'])
 tick(1)
 assert.deepEqual(actions,['crouch','prone'])
 tick(500)
 controls.release('gamepad')
 assert.deepEqual(actions,['crouch','prone'])
})

test('Un segundo dedo, la pérdida de captura o la pausa no generan un toque extra',t=>{
 const {actions,button,controls,tick,pause}=setup(t)
 const first={pointerId:1,button:0},second={pointerId:2,button:0}
 button.onpointerdown(first)
 button.onpointerdown(second)
 button.onpointerup(second)
 tick(400)
 button.onpointerup(first)
 button.onclick({detail:1,pointerType:'touch'})
 assert.deepEqual(actions,['prone'])
 button.onpointerdown(first)
 button.onlostpointercapture(first)
 button.onpointerup(first)
 controls.press('gamepad')
 controls.release('gamepad',true)
 controls.press('keyboard')
 pause()
 tick(500)
 controls.release('keyboard')
 assert.deepEqual(actions,['prone'])
})
