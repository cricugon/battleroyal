import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,storeDialogue} from '../storeDialogue.js'

test('El tendero recorre cada repertorio sin repetir ni al cambiar de ronda',()=>{
 const next=storeDialogue(()=>undefined,()=>0)
 for(const [kind,pool] of Object.entries(lines)){
  const batch=pool.map(()=>next(kind))
  assert.equal(new Set(batch).size,pool.length)
  assert.notEqual(batch.at(-1),next(kind))
  assert.ok(batch.every(text=>typeof text==='string'&&text.length>0))
 }
})

test('El tendero recuerda por cuenta los guiños que usó aunque se cambie de modo',t=>{
 const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 t.after(()=>{
  if(saved)Object.defineProperty(globalThis,'localStorage',saved)
  else delete globalThis.localStorage
 })
 const data=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)
 }})
 let player='Ana'
 const open=()=>storeDialogue(()=>player,()=>0)
 const next=open()
 const first=next('offer')
 player='Luis'
 assert.equal(next('offer'),first)
 player='Ana'
 assert.notEqual(open()('offer'),first)
 assert.equal(open()('hello'),lines.hello[0])
 assert.equal(open()('bye'),lines.bye[0])
})
