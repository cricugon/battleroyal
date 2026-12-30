import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {createHuntView} from '../huntView.js'
import {huntValue,speciesCodes} from '../shared/wildlife.js'
import {vegaEntry} from '../shared/vega.js'
import {smallGameLot} from '../shared/hunting.js'
import {huntHouse} from '../shared/montero.js'
import {taxidermyPrice} from '../shared/taxidermy.js'
import {taxidermyDuration,taxidermyLines} from '../shared/taxidermyScene.js'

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
 return {p,view,me,paint,body,buttons,title,prices,cars,sent}
}

function workshop(t,mode){
 const result=panel(t,mode==='táctil')
 const {p,me,paint,view,buttons}=result
 Object.assign(p,huntHouse,{poachingUnlocked:true,ambushUnlocked:true})
 Object.assign(me,p,{wallet:200})
 function act(key,pad,action,index=0){
  const button=buttons.filter(b=>b.dataset.action===action)[index]
  assert.ok(button,action)
  if(mode==='táctil')button.onclick({stopPropagation(){}})
  else assert.ok(view.control(mode==='mando'?pad:key))
  paint()
 }
 return {...result,act}
}

for(const mode of ['teclado','táctil','mando']){
 test('El Cazador · presentación única y dos montajes del lince con '+mode,t=>{
  const {me,act,paint,sent,buttons,view}=workshop(t,mode)
  const a={id:23,species:'lynx',size:1,damage:0}
  a.value=huntValue(a)
  me.ambushUnlocked=false
  paint()
  assert.equal(view.control('KeyE'),false)
  me.ambushUnlocked=true
  paint()
  act('KeyE','pickup','taxidermyIntro')
  assert.deepEqual(sent.pop(),{type:'hunt',action:'taxidermyIntro'})
  me.hunt={mode:'carry',animal:a}
  paint()
  assert.deepEqual(buttons.map(b=>b.dataset.action),['taxidermyIntro','drop'])
  me.taxidermySeen=true
  paint()
  assert.deepEqual(buttons.map(b=>b.dataset.action),['sell','prepare','drop'])
  act('KeyT','prev','prepare')
  assert.match(buttons[0].textContent,/Cabeza para pared/)
  assert.match(buttons[1].textContent,/Peana para mesa o vitrina/)
  act('KeyH','holster','back')
  assert.deepEqual(sent,[])
  act('KeyE','pickup','sell')
  assert.deepEqual(sent.pop(),{type:'hunt',action:'sell',id:a.id})
  act('KeyT','prev','prepare')
  me.wallet=taxidermyPrice(a,'head')
  paint()
  assert.equal(buttons[1].disabled,true)
  assert.equal(view.control('KeyR'),false)
  act('KeyE','pickup','taxidermy')
  assert.deepEqual(sent.pop(),{type:'hunt',action:'taxidermy',mount:'head',id:a.id})
  me.wallet=taxidermyPrice(a,'whole')
  paint()
  act('KeyR','reload','taxidermy',1)
  assert.deepEqual(sent.pop(),{type:'hunt',action:'taxidermy',mount:'whole',id:a.id})
 })
 test('El Cazador · elegir la pieza de la mochila y conservar la venta con '+mode,t=>{
  const {me,act,paint,sent,buttons,title}=workshop(t,mode)
  me.taxidermySeen=true
  me.gameBag=[{id:'p',part:'meat'},...['partridge','pigeon','rabbit'].map((species,id)=>{
   const a={species,id,size:1,damage:0}
   return smallGameLot({...a,value:huntValue(a)})
  })]
  paint()
  assert.equal(title.textContent,'Perdiz')
  act('ArrowLeft','prev','prev')
  assert.equal(title.textContent,'Conejo')
  act('KeyE','pickup','prepare')
  assert.deepEqual(buttons.map(b=>b.dataset.action),['taxidermy','back'])
  assert.match(buttons[0].textContent,/estantería/)
  act('KeyR','reload','taxidermy')
  assert.deepEqual(sent.pop(),{type:'hunt',action:'taxidermy',mount:'whole',id:me.gameBag.pop().id})
  paint()
  act('ArrowRight','next','next')
  assert.equal(title.textContent,'Paloma torcaz')
  act('KeyR','reload','sellSmall')
  assert.deepEqual(sent.pop(),{type:'hunt',action:'sellSmall',id:me.gameBag.at(-1).id})
 })
}

test('El taller · reloj de subtítulos compartido en todas las entregas',()=>{
 for(const species of [null,'deer','boar','lynx','vulture','rabbit','partridge','pigeon']){
  const m=species?{phase:'taxidermy',animal:{species}}:{phase:'taxidermyIntro'}
  const lines=taxidermyLines(m)
  let time=0
  for(const [a,b,name,text] of lines){
   assert.ok(a>=time&&b-a>=text.length/10+2&&name)
   time=b
  }
  assert.equal(taxidermyDuration(m),time*1000)
  if(!species)assert.match(lines[0][3],/don Eustaquio/)
 }
})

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
