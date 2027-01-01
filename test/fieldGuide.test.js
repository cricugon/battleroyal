import test from 'node:test'
import assert from 'node:assert/strict'
import {atFieldPost,navaPosts,vegaPosts} from '../fieldPosts.js'
import {manual} from '../vegaField.js'
import {navaManual} from '../fieldGuide.js'
import {vegaEntry,canMoveVega} from '../shared/vega.js'
import {navaEntry,navaEnd,navaBlocked} from '../shared/nava.js'
import {farEnd} from '../shared/vegaTravel.js'
import {bikeParkAt,vegaBikeParks,navaBikeParks} from '../shared/bikeParks.js'

test('Carteles · se puede leer a pie desde cada entrada sin perder los viajes ni los aparcamientos',()=>{
 assert.equal(vegaPosts.length,2)
 assert.equal(navaPosts.length,2)
 for(const point of [vegaEntry,farEnd,navaEntry,navaEnd,...vegaBikeParks,...navaBikeParks]){
  assert.equal(atFieldPost(point),undefined)
 }
 for(const {guide,x,z,heading} of [...vegaPosts,...navaPosts]){
  const p={x:x+2.5*Math.sin(heading),z:z+2.5*Math.cos(heading)}
  assert.equal(atFieldPost(p),guide)
  assert.equal(bikeParkAt(p),undefined)
  assert.equal(guide==='vega'?canMoveVega(p,p.x,p.z):!navaBlocked(p.x,p.z,.4),true)
  for(const extra of [{team:1},{vehicle:'tractor'},{dead:true},{hunt:{}},{jump:1}]){
   assert.equal(atFieldPost({...p,...extra}),undefined)
  }
 }
})

test('Guías · ambos caminos explican el acuerdo y distinguen sus labores y plazos',()=>{
 const garden=manual(),grain=navaManual()
 for(const book of [garden,grain]){
  for(const label of ['Poner a rento','Tomar a rento','Cancelar rento','Dejar rento','cada 24 horas','dos veces seguidas','sin límite']){
   assert.ok(book.includes(label),label)
  }
 }
 assert.match(garden,/riego para el próximo corte/)
 assert.match(garden,/Arrancar.*sin recibir frutos ni recuperar la semilla/)
 assert.match(garden,/Cómo hacer una reguera/)
 assert.match(garden,/Gallinas en la huerta/)
 assert.match(grain,/tiempo de maduración desde la siembra/)
 assert.match(grain,/Tractores y aperos/)
 assert.match(grain,/Los gorrinos de Josua/)
})
