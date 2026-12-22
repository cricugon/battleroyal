import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

// Modelos, arma y animaciones reales. Solo la sombra necesita un lienzo.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
   export {Scene} from 'three'
   export {createEntities} from './online/entities.js'
   export {actorsReady} from './models.js'
   export {ground} from './world.js'
 `},
 bundle:true,platform:'node',format:'cjs',loader:{'.glb':'dataurl'},write:false
})
const init=new Function('module','self','globalThis','createImageBitmap','ProgressEvent','document',outputFiles[0].text)
const bundle={exports:{}}
const canvas={getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})}
init(bundle,globalThis,{location:{search:'?graficos=alta'}},async()=>({width:1,height:1}),class {},{createElement:()=>canvas})
const {Scene,createEntities,actorsReady,ground}=bundle.exports

test('Echato usa un solo avatar sin rótulo, cae y reaparece sin recorrer la distancia entre vidas',async()=>{
 await actorsReady()
 const scene=new Scene(),actors=createEntities(scene),stage=scene.children[0]
 const me={id:'me',x:0,z:-900,y:ground(0,-900)}
 const bot={id:'bot:echato',bot:true,name:'Echato',x:10,z:-900,y:ground(10,-900),
  yaw:0,pitch:0,jump:0,shield:0,dead:false,weapon:'rifle',armor:0}
 const draw=(...others)=>{
  actors.sync([me,...others],[],me.id)
  actors.update(1/60,me)
  scene.updateMatrixWorld(true)
  const avatars=stage.children.filter(c=>c.isGroup)
  assert.equal(avatars.length,others.length)
  for(const a of avatars)a.traverse(o=>{
   assert.ok(!o.isSprite)
   assert.ok(o.matrixWorld.elements.every(Number.isFinite))
  })
  return avatars[0]
 }
 const avatar=draw(bot)
 assert.equal(avatar.position.x,10)
 assert.equal(draw({...bot,dead:true,weapon:null}),avatar)
 const next={...bot,x:-40,y:ground(-40,-900)}
 assert.equal(draw(next),avatar)
 assert.equal(avatar.position.x,-40)
 draw()
 assert.notEqual(draw(bot),avatar)
 actors.clear()
})
