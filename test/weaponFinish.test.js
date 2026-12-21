import test from 'node:test'
import assert from 'node:assert/strict'
import {makeWeapon,miniWeapon} from '../sidearm.js'
import {getSkin,SKINS,WEAPONS} from '../shared/skins.js'

function meshes(root){
 const list=[]
 root.traverseVisible(node=>{if(node.isMesh)list.push(node)})
 return list
}

test('Cada arma recuerda su acabado y el cambio de skin conserva las manos y la retícula',()=>{
 const gun=makeWeapon()
 gun.setOutfit(4)
 for(const weapon of WEAPONS){
  const skin=getSkin(weapon+'-gold')
  gun.setWeapon(weapon)
  const parts=meshes(gun.scene)
  const source=parts.map(mesh=>mesh.material)
  assert.ok(parts.some(m=>m.geometry.attributes.gunPaint))
  assert.ok(parts.some(m=>!m.geometry.attributes.gunPaint))
  gun.setWeapon(weapon,skin.id)
  for(const [i,mesh] of parts.entries()){
   const paint=mesh.geometry.attributes.gunPaint
   if(!paint){assert.equal(mesh.material,source[i]);continue}
   assert.equal(paint.count,mesh.geometry.attributes.position.count)
   assert.notEqual(mesh.material,source[i])
   assert.equal(mesh.material.name,skin.name)
  }
  gun.setWeapon(null)
  gun.setWeapon(weapon,weapon==='smg'?'pistol-gold':'smg-pool')
  for(const [i,mesh] of parts.entries())assert.equal(mesh.material,source[i])
 }
})

test('Dos jugadores con la misma arma comparten la geometría pero no se pintan las armas del suelo',()=>{
 const held=id=>meshes(miniWeapon('rifle',id))[0]
 const stock=held(),gold=held('rifle-gold'),lava=held('rifle-lava')
 assert.equal(stock.geometry,gold.geometry)
 assert.equal(stock.geometry,lava.geometry)
 assert.notEqual(stock.material,gold.material)
 assert.notEqual(lava.material,gold.material)
 assert.equal(held('rifle-gold').material,gold.material)
 assert.equal(held('smg-pool').material,stock.material)
 assert.equal(held().material,stock.material)
})

test('Los acabados comparten un solo mapa por dibujo y un solo programa por material',()=>{
 const maps=new Map(),programs=new Set()
 for(const skin of SKINS.filter(s=>s.weapon==='rifle')){
  const {material}=meshes(miniWeapon(skin.weapon,skin.id))[0]
  const shader={uniforms:{},vertexShader:'',fragmentShader:''}
  material.onBeforeCompile(shader)
  const {gunPattern,gunPalette}=shader.uniforms
  assert.deepEqual(gunPalette.value.map(c=>'#'+c.getHexString()),skin.colors)
  if(maps.has(skin.pattern))assert.equal(maps.get(skin.pattern),gunPattern.value)
  else maps.set(skin.pattern,gunPattern.value)
  programs.add(material.customProgramCacheKey())
 }
 assert.equal(new Set(maps.values()).size,maps.size)
 assert.equal(programs.size,1)
})
