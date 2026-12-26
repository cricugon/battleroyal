import assert from 'node:assert/strict'
import test from 'node:test'
import {Group} from 'three'
import {createBoardGlasses} from '../barGlasses.js'
import {boardSips,sipMs} from '../shared/boardTable.js'

test('Cada vaso tiene su nivel, la mano levanta solo el suyo y se retira al dejar la mesa',()=>{
 const table=new Group()
 const draw=createBoardGlasses(table,(i,x,z)=>({x,z,yaw:i*Math.PI/2}))
 const seats=['whisky','whisky','cubata','cubata'].map(item=>({drink:{item,sips:boardSips}}))
 draw(seats,0,0)
 assert.equal(table.children.length,4)
 const [first,other,tall]=table.children
 const liquid=glass=>glass.getObjectByName('Bebida')
 const full=liquid(first).scale.y
 assert.ok(liquid(tall).scale.y>full)
 assert.equal(liquid(other).geometry,liquid(first).geometry)
 for(let sips=boardSips-1;sips>=0;sips--){
  const sipAt=(boardSips-sips)*sipMs
  seats[0].drink={item:'whisky',sips,sipAt}
  draw(seats,sipAt+sipMs/2,0)
  assert.ok(first.getObjectByName('Vaso').position.y>.4)
  assert.ok(first.getObjectByName('glass-glove').parent.visible)
  assert.equal(other.getObjectByName('glass-glove'),undefined)
  draw(seats,sipAt+sipMs,0)
  assert.equal(first.getObjectByName('glass-glove').parent.visible,false)
  assert.equal(liquid(first).scale.y,full*sips/boardSips)
  assert.equal(liquid(first).visible,sips!==0)
  assert.equal(liquid(other).scale.y,full)
 }
 draw(undefined,8000)
 assert.equal(table.children.length,0)
})
