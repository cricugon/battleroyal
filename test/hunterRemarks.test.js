import test from 'node:test'
import assert from 'node:assert/strict'
import {hunterRemark} from '../shared/hunterRemarks.js'
import {huntValue} from '../shared/wildlife.js'

function piece(species,points,damage=0,size=1){
 const animal={species,points,damage,size}
 return {...animal,value:huntValue(animal)}
}

// Recorrer el sorteo con muestras fijas evita pruebas que fallan por azar.
function remarks(animal,previous){
 return [...new Set(Array.from({length:32},(_,i)=>hunterRemark(animal,previous,()=>i/32)))]
}

test('El Cazador distingue el estado y cita el precio real de la pieza entera',()=>{
 for(const [damage,phrase] of [[0,'de un tiro'],[42,'tocao'],[45,'colador'],[100,'colador']]){
  for(const species of ['deer','boar']){
   const animal=piece(species,3,damage)
   const lines=remarks(animal).join(' ')
   assert.ok(lines.includes(phrase))
   const {whole,hide,meat,trophy}=animal.value
   assert.ok(lines.includes(whole+' monedas'))
   assert.equal(lines.includes('a trozos'),hide+meat+trophy>whole)
   assert.equal(lines.includes('de un tiro'),damage===0)
  }
 }
})

test('El Cazador menciona el importe que se lleva el vendedor tras descontar el coto',()=>{
 const a={...piece('deer',6,0,1.24),coto:{plot:'V01',owner:'vecino'}}
 const heard=id=>Array.from({length:32},(_,i)=>hunterRemark(a,null,()=>i/32,id)).join(' ')
 assert.match(heard('otro'),/140 monedas/)
 assert.doesNotMatch(heard('otro'),/Doscientas|200 monedas/)
 assert.match(heard('vecino'),/200 monedas/)
})

test('Reconoce las puntas por asta, el tamaño del animal y los colmillos del jabalí',()=>{
 const heard=(...args)=>remarks(piece(...args)).join(' ')
 assert.match(heard('deer',0),/Sin cuernas/)
 assert.match(heard('deer',4),/8 puntas/)
 assert.match(heard('deer',6,0,1.24),/don Eustaquio/)
 assert.match(heard('boar',4,0,1.24),/Doscientas monedas/)
 assert.doesNotMatch(heard('boar',4,0,1.22),/Doscientas monedas/)
 const small=heard('boar',1,0,.82),large=heard('boar',4,45,1.24)
 assert.match(small,/menudo/)
 assert.match(small,/colmillos son chiquitines/)
 assert.match(large,/porte/)
 assert.match(large,/navajas/)
})

test('El Cazador reconoce los especiales sin confundir el ciervo con don Eustaquio',()=>{
 for(const [species,points,line] of [['deer',12,/Doce en cada asta/],['boar',8,/sin botones/]]){
  const a=piece(species,points,0,1.52)
  const text=remarks(a).join(' ')
  assert.match(text,line)
  assert.match(text,/1000 monedas/)
  assert.doesNotMatch(text,/don Eustaquio|Doscientas/)
 }
})

test('Cada venta ofrece varias frases breves y excluye la anterior',()=>{
 for(const species of ['deer','boar']){
  const [min,max]=species==='deer'?[0,6]:[1,4]
  for(let points=min;points<=max;points++){
   for(const damage of [0,28,45,100])for(const size of [.82,1,1.24]){
    const animal=piece(species,points,damage,size),lines=remarks(animal)
    assert.ok(lines.length>=4)
    for(const text of lines){
     assert.ok(text.length>=38&&text.length<=79,text)
     const rows=text.split('\n')
     assert.ok(rows.length<=2&&rows.every(row=>row.length<=40),text)
     assert.ok(!remarks(animal,text).includes(text))
    }
   }
  }
 }
})
