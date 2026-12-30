import test from 'node:test'
import assert from 'node:assert/strict'
import {woodTransfer} from '../woodOfferPanel.js'
import {truckCapacity} from '../shared/woodTruck.js'
import {CAPACITY,EXPANDED_CAPACITY} from '../shared/catalog.js'

test('Remolque · el panel ofrece llevar la máxima cantidad en cada sentido sin contar dos veces el peso de la leña',()=>{
 const p={wood:{logs:9,trailer:truckCapacity-3},weight:CAPACITY-2.8}
 assert.deepEqual(woodTransfer(p),{load:3,unload:2})
 assert.deepEqual(woodTransfer({...p,bigBag:true}),{load:3,unload:2+EXPANDED_CAPACITY-CAPACITY})
 assert.deepEqual(woodTransfer({...p,wood:{logs:9}}),{load:9,unload:0})
 assert.deepEqual(woodTransfer({...p,wood:{logs:0,trailer:1}}),{load:0,unload:1})
})

test('Remolque · no ofrece mover troncos cuando faltan o no queda espacio',()=>{
 assert.deepEqual(woodTransfer({}),{load:0,unload:0})
 const p={weight:CAPACITY-.95,wood:{logs:1,trailer:truckCapacity}}
 assert.deepEqual(woodTransfer(p),{load:0,unload:0})
 assert.deepEqual(woodTransfer({...p,weight:CAPACITY-1}),{load:0,unload:1})
})
