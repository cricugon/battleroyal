import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {createHuntView} from '../huntView.js'
import {huntValue,speciesCodes} from '../shared/wildlife.js'
import {vegaEntry} from '../shared/vega.js'

function panel(t,touch){
 const old=globalThis.document,buttons=[],title={},prices={append(){}}
 const footer={append:b=>buttons.push(b),replaceChildren:()=>{buttons.length=0}}
 const element={classList:{toggle(){}},querySelectorAll:()=>[title,{},prices,footer,{}]}
 globalThis.document={
  getElementById:()=>({append(){}}),
  createElement:tag=>tag==='section'?element:{dataset:{},children:[{style:{}},{},{},{}]}
 }
 t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document})
 const p={...vegaEntry,id:'a',huntUnlocked:true},me={...p},cars=[],sent=[]
 const view=createHuntView(p,{scene:new Scene(),camera:new PerspectiveCamera(),
  label:()=>'',dispatch:e=>sent.push(e),cars,touch})
 const paint=()=>view.paint(.025,2000,me,true)
 const body=(id,species,dx)=>[id,speciesCodes.indexOf(species),1,0,p.x+dx,p.y,p.z,0,'dead',0,0,0,1000,huntValue({species,size:1,points:0})]
 return {view,me,paint,body,buttons,title,prices,cars,sent}
}

for(const touch of [false,true])test('Ni un tiro más · recogida y descarga con '+(touch?'botón táctil':'teclado'),t=>{
 const {view,me,paint,body,buttons,title,prices,cars,sent}=panel(t,touch)
 function locked(){
  paint()
  assert.match(prices.textContent,/Ni un tiro más/)
  assert.equal(buttons.length,0)
  for(const key of ['KeyE','KeyR','pickup','reload'])assert.equal(view.control(key),false)
 }
 function pick(action,id){
  paint()
  assert.equal(buttons[0].dataset.action,action)
  if(touch)buttons[0].onclick({stopPropagation(){}})
  else assert.ok(view.control('KeyE'))
  assert.deepEqual(sent.pop(),{type:'hunt',action,id})
 }
 const lynx=body(1,'lynx',1)
 view.sync([lynx])
 me.huntUnlocked=false
 me.huntEligible=true
 paint()
 assert.match(prices.textContent,/Doce puntas/)
 me.huntUnlocked=true
 locked()
 view.sync([lynx,body(2,'rabbit',2)])
 pick('take',2)
 view.sync([lynx])
 me.poachingUnlocked=true
 pick('take',1)
 me.poachingUnlocked=false
 locked()
 const boar=body(5,'boar',1)
 boar[13].reserved=true
 view.sync([boar])
 paint()
 assert.match(prices.textContent,/Pieza reservada/)
 assert.equal(view.control('KeyE'),false)
 view.sync([])
 const cargo={id:3,species:'vulture',value:huntValue({species:'vulture'})}
 const car={...vegaEntry,id:'truck',montero:true,cargo}
 cars.push(car)
 locked()
 car.extraCargo=[{id:4,species:'deer',size:1,points:4,value:huntValue({species:'deer',size:1,points:4})}]
 pick('unload','truck')
 assert.match(title.textContent,/Ciervo/)
 me.poachingUnlocked=true
 pick('unload','truck')
 assert.match(title.textContent,/Buitre/)
})
