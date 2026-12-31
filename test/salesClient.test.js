import test from 'node:test'
import assert from 'node:assert/strict'
import {saleRequest} from '../online/sales.js'
import {illustration} from '../online/woodArt.js'
import {furniture,furniturePrice} from '../shared/furniture.js'

test('Mercadillo · cada pieza tiene ilustración, compra al precio del puesto y venta a precio libre',()=>{
 for(const [kind,{cost}] of Object.entries(furniture)){
  assert.doesNotMatch(illustration(kind),/undefined|NaN/)
  const item={kind,price:furniturePrice(kind)}
  assert.deepEqual(saleRequest('retail',item),{action:'retail',kind,price:cost*6})
  assert.deepEqual(saleRequest('list',item,null,13),{action:'list',kind,price:13})
 }
})

test('Ventas · el comprador distingue el puesto del tablón y el vendedor gestiona ambos desde la mochila',()=>{
 const piece={id:'a',kind:'armory',price:140},bird={id:'b',bird:{id:'ave'},price:90},bid={id:'oferta',price:21}
 assert.deepEqual(saleRequest('list',bird,null,82),{action:'list',birdId:'ave',price:82})
 for(const item of [piece,bird]){
  const listing=item.id,point=item===piece?{market:true}:{}
  assert.deepEqual(saleRequest('buy',item),{action:'buy',listing,price:item.price,...point})
  assert.deepEqual(saleRequest('offer',item,null,32),{action:'offer',listing,price:32,...point})
  assert.deepEqual(saleRequest('cancel',item,bid),{action:'cancel',listing,offer:bid.id,...point})
  assert.deepEqual(saleRequest('withdraw',item),{action:'withdraw',listing})
  for(const action of ['accept','reject']){
   assert.deepEqual(saleRequest(action,item,bid),{action,listing,offer:bid.id})
  }
 }
})
