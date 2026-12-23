import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

// Usamos el grafo real de Three.js sin cargar los modelos de peatones y coches.
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export {Scene} from 'three'
  export {createEntities} from './online/entities.js'
 `},
 bundle:true,platform:'node',format:'cjs',loader:{'.glb':'empty'},write:false
})
const bundle={exports:{}}
new Function('module',outputFiles[0].text)(bundle)
const {Scene,createEntities}=bundle.exports

for(const soft of [true,false]){
 const radius=soft?42:66
 test('El botín a partir de '+radius+' m no añade nodos a la escena y vuelve al acercarse',()=>{
  const scene=new Scene(),view=createEntities(scene,soft),stage=scene.children[0]
  function draw(x){
   view.update(1/30,{x,z:0})
   scene.updateMatrixWorld()
   let nodes=0
   scene.traverse(()=>nodes++)
   return nodes
  }
  const empty=draw(0)
  const loot=Array.from({length:240},(_,i)=>({id:String(i),item:'pistol',x:radius+i*2,y:0,z:0}))
  view.sync(null,loot,'me')
  assert.equal(draw(0),empty)
  const near=draw(1)
  assert.ok(near>empty)
  const drop=stage.children.find(c=>c.isGroup)
  assert.equal(drop.position.x,radius)
  assert.equal(draw(0),empty)
  assert.equal(drop.parent,null)
  assert.equal(draw(1),near)
  assert.equal(drop.parent,stage)
  view.replay([],'rival','me')
  assert.equal(draw(1),empty)
  view.endReplay()
  assert.equal(draw(1),near)
  view.sync(null,loot.slice(1),'me')
  assert.equal(draw(1),empty)
  assert.equal(draw(3),near)
  view.clear()
  assert.equal(draw(3),empty)
 })
}
