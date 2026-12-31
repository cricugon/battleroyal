import test from 'node:test'
import assert from 'node:assert/strict'
import {canFarmVega,rentChanged,rentLegend,rentLabel} from '../rentBoard.js'
import {canFarmNava} from '../shared/nava.js'

test('Los aperos y el tractor siguen a quien trabaja, sin consumir el cupo de propiedad',()=>{
 for(const [zone,canFarm] of [['vega',canFarmVega],['nava',canFarmNava]]){
  const me={[zone+'Owned']:['1','2'],[zone+'Leased']:['2'],[zone+'Rented']:['3','4','5']}
  for(const id of ['1','3','4','5'])assert.ok(canFarm(me,id))
  for(const id of ['2','6'])assert.ok(!canFarm(me,id))
  assert.ok(!canFarm({},'1'))
 }
})

test('El tablón conserva los controles ante un refresco, pero invalida condiciones y compensaciones antiguas',()=>{
 const ad={id:'a',percent:20,daily:60}
 const lease={...ad,tenant:'J',nextAt:1200,compensation:50}
 assert.equal(rentChanged(ad,{...ad}),false)
 assert.equal(rentChanged(ad,undefined),true)
 assert.equal(rentChanged(ad,lease),true)
 for(const diff of [{id:'b'},{percent:40},{daily:70},{nextAt:1400},{missed:true},{compensation:51}]){
  assert.equal(rentChanged(lease,{...lease,...diff}),true)
 }
 assert.equal(rentLabel(ad),'A rento')
 assert.equal(rentLabel(lease),'En rento')
 const mine={...lease,mine:true}
 assert.equal(rentLabel(mine),'Tu rento')
 assert.equal(rentLegend({a:ad,b:lease,c:mine}),'A rento 1 · Alquilas 1')
})
