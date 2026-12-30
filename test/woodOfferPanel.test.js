import test from 'node:test'
import assert from 'node:assert/strict'
import {woodOfferPanel,woodTransfer} from '../woodOfferPanel.js'
import {woodBuyer} from '../shared/woodBuyer.js'
import {woodLines,woodSaleTitle} from '../shared/woodSale.js'
import {truckCapacity} from '../shared/woodTruck.js'
import {CAPACITY,EXPANDED_CAPACITY} from '../shared/catalog.js'

test('Alguacil · el panel y las tres ofertas pagan dos monedas por tronco',()=>{
 for(const truck of [undefined,'loaded','away']){
  const lines=woodLines({phase:'offer',truck})
  assert.ok(lines.some(row=>row[3].includes('dos monedas el tronco')))
 }
 const input={value:1,validity:{valid:true},get valueAsNumber(){return Number(this.value)}}
 const controls={input,'[type=submit]':{},'[data-all]':{},'[data-less]':{},'[data-more]':{},'[data-back]':{}}
 const form={querySelector:s=>controls[s]}
 const body={querySelectorAll:()=>[],querySelector:s=>s==='form'?form:null}
 const p={wood:{logs:20,trailer:truckCapacity}}
 woodOfferPanel(body,p,{truck:{...woodBuyer,woodTruck:true},status:()=>{}})
 assert.match(body.innerHTML,/2 monedas el tronco/)
 assert.match(body.innerHTML,/Vender carga del carro · \+1500 monedas/)
 assert.equal(controls['[type=submit]'].textContent,'Vender · +2 monedas')
 controls['[data-all]'].onclick()
 assert.equal(controls['[type=submit]'].textContent,'Vender · +40 monedas')
})

test('Alguacil · la escena muestra lo abonado y conserva el importe de los recibos anteriores',()=>{
 assert.equal(woodSaleTitle({phase:'sold',count:1,amount:2}),'Leña entregada · +2 monedas')
 assert.equal(woodSaleTitle({phase:'sold',count:750,amount:1500}),'Leña entregada · +1500 monedas')
 assert.equal(woodSaleTitle({phase:'sold',count:1}),'Leña entregada · +1 moneda')
 assert.equal(woodSaleTitle({phase:'sold',count:7,amount:7}),'Leña entregada · +7 monedas')
})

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
