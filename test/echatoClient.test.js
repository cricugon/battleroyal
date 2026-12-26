import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'
import {barPoint} from '../shared/barNuevo.js'
import {seats} from '../shared/barMenu.js'
import {boardSeats} from '../shared/boardTable.js'

// Modelos, arma y animaciones reales. Simulamos los lienzos de Three.js.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
   export {Scene} from 'three'
   export {createEntities} from './online/entities.js'
   export {actorsReady,makePerson} from './models.js'
   export {ground} from './world.js'
 `},
 bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','document',outputFiles[0].text)
const bundle={exports:{}}
const labels=[]
const context={
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){},scale(){},strokeRect(){},beginPath(){},
 moveTo(){},lineTo(){},closePath(){},fill(){},arc(){},roundRect(){},stroke(){},
 measureText:name=>({width:name.length*20}),fillText:name=>labels.push(name)
}
init(bundle,globalThis,{location:{search:'?graficos=alta'}},async()=>({width:1,height:1}),class {},{createElement:()=>({getContext:()=>context})})
const {Scene,createEntities,actorsReady,ground,makePerson}=bundle.exports

test('Echato tiene aspecto propio y rótulo de jugador, cae y reaparece sin recorrer la distancia entre vidas',async()=>{
 await actorsReady()
 const resident=makePerson(4).children[0]
 const original=resident.geometry.attributes.position.array.slice()
 const scene=new Scene(),actors=createEntities(scene),stage=scene.children[0]
 const me={id:'me',x:-41.39,z:-875.52,y:ground(-41.39,-875.52)}
 const bot={id:'bot:echato',bot:true,name:'Echato',x:me.x,z:me.z-5,y:ground(me.x,me.z-5),
  yaw:0,pitch:0,jump:0,shield:0,dead:false,weapon:'rifle',armor:0}
 const draw=(...others)=>{
  actors.sync([me,...others],[],me.id)
  actors.update(1/60,me)
  scene.updateMatrixWorld(true)
  const avatars=stage.children.filter(c=>c.isGroup)
  assert.equal(avatars.length,others.length)
  for(const a of avatars)a.traverse(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
  })
  return avatars[0]
 }
 const avatar=draw(bot)
 const body=avatar.children[0],mesh=body.children[0]
 assert.equal(mesh.material.defines.ECHATO,1)
 assert.notDeepEqual(mesh.geometry.attributes.position.array,original)
 assert.deepEqual(resident.geometry.attributes.position.array,original)
 assert.ok(body.userData.joints.Head.children.some(c=>c.isMesh))
 const tag=avatar.children.find(c=>c.isSprite)
 assert.deepEqual(labels,['Echato'])
 assert.ok(tag.visible && tag.position.y>1.8)
 me.hiddenNames=[bot.id]
 draw(bot)
 assert.equal(tag.visible,false)
 me.hiddenNames=[]
 assert.equal(avatar.position.x,bot.x)
 assert.equal(draw({...bot,dead:true,weapon:null}),avatar)
 assert.equal(tag.visible,false)
 const next={...bot,x:me.x+45,y:ground(me.x+45,bot.z)}
 assert.equal(draw(next),avatar)
 assert.equal(avatar.position.x,next.x)
 assert.equal(tag.visible,false)
 draw(bot)
 assert.equal(tag.visible,true)
 draw()
 assert.notEqual(draw(bot),avatar)
 actors.clear()
})

test('El avatar empuña el cuchillo y alterna puñetazos sin generar trazadoras',async()=>{
 await actorsReady()
 const scene=new Scene(),actors=createEntities(scene),stage=scene.children[0]
 const me={id:'me',x:-41.39,z:-875.52,y:ground(-41.39,-875.52)}
 const player={id:'a',name:'Ana',x:me.x,z:me.z-5,y:ground(me.x,me.z-5),
  yaw:Math.PI,pitch:0,jump:0,shield:0,dead:false,weapon:'knife',armor:0}
 const draw=dt=>{actors.update(dt,me);scene.updateMatrixWorld(true)}
 const position=o=>o.getWorldPosition(o.position.clone())
 actors.sync([me,player],[],me.id)
 draw(0)
 const blade=scene.getObjectByName('knife')
 const {R_Hand,L_Hand}=stage.children.find(c=>c.isGroup).children[0].userData.joints
 const rest=position(blade),count=stage.children.length
 const strike={id:player.id,x:player.x,y:player.y+1.62,z:player.z,
  endX:player.x,endY:player.y+1.3,endZ:player.z+1,hit:true}
 actors.shot({...strike,weapon:'knife',kill:true})
 draw(.16)
 assert.equal(stage.children.length,count)
 assert.ok(position(blade).z>rest.z+.2)
 const grip=position(blade).distanceTo(position(R_Hand))
 assert.ok(grip>.04&&grip<.09)
 actors.sync([me,{...player,weapon:null}],[],me.id)
 draw(.2)
 assert.equal(scene.getObjectByName('knife'),undefined)
 for(const left of [false,true]){
  actors.shot({...strike,weapon:'fists',left})
  draw(.16)
  assert.equal(stage.children.length,count)
  const [active,guard]=left?[L_Hand,R_Hand]:[R_Hand,L_Hand]
  assert.ok(position(active).z>position(guard).z+.16)
  draw(.25);draw(.25)
  assert.equal(active.scale.x,1)
 }
 actors.clear()
})

test('Bar Nuevo muestra nombres y micrófonos de pie o en ambas mesas solo entre clientes de la sala',async()=>{
 await actorsReady()
 const scene=new Scene(),actors=createEntities(scene),stage=scene.children[0]
 const me={id:'me',...barPoint(.12,-6.8),barSpeakers:new Set()}
 const guest={id:'guest',name:'Ana',pitch:0,jump:0,shield:0,armor:0,weapon:null}
 const draw=(point,extra={})=>{
  actors.sync([me,{...guest,...point,...extra}],[],me.id)
  actors.update(.2,me)
  return stage.children.find(c=>c.isGroup).children.find(c=>c.isSprite)
 }
 const standing=barPoint(.12,-1),outside=barPoint(0,.35)
 const tag=draw(standing),base=tag.material.map,height=tag.position.y
 assert.ok(tag.visible&&tag.material.depthTest&&height>1.8)
 me.barSpeakers.add(guest.id)
 draw(seats[0],{barSeat:0})
 const speaking=tag.material.map
 assert.ok(tag.visible&&tag.position.y<height)
 assert.notEqual(speaking,base)
 draw(boardSeats[1],{boardSeat:1})
 assert.ok(tag.visible&&tag.position.y<height)
 assert.equal(tag.material.map,speaking)
 me.barSpeakers.clear()
 assert.equal(draw(standing).material.map,base)
 me.hiddenNames=[guest.id]
 assert.equal(draw(standing).visible,false)
 me.hiddenNames=[]
 assert.equal(draw(outside).visible,false)
 Object.assign(me,outside)
 assert.equal(draw(standing).visible,false)
 let disposed=0
 for(const map of [base,speaking])map.addEventListener('dispose',()=>disposed++)
 actors.clear()
 assert.equal(disposed,2)
})
