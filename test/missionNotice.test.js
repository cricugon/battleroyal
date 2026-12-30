import test from 'node:test'
import assert from 'node:assert/strict'
import {missionNotice,updateNotice} from '../missionNotice.js'

function page(t){
 const calls=[],modals=[]
 const storage=()=>{
  const data=new Map()
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
 }
 for(const [key,value] of Object.entries({
  localStorage:storage(),sessionStorage:storage(),
  fetch:async(path,{body})=>calls.push([path,JSON.parse(body).userId]),
  document:{body:{append(){}},createElement:()=>({
   setAttribute(){},remove(){},showModal(){modals.push(this)},
   close(value){this.returnValue=value;this.onclose()}
  })}
 })){
  const original=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{value,configurable:true})
  t.after(()=>{
   if(original)Object.defineProperty(globalThis,key,original)
   else delete globalThis[key]
  })
 }
 return {calls,modals}
}

test('Invitación · la guía se puede consultar antes de entrar y la primera sesión conserva la lectura del invitado',async t=>{
 const {calls,modals}=page(t)
 localStorage.setItem('robledo-misiones-monedas-v1','1')
 const guide=new EventTarget()
 let done=false
 const invitation=missionNotice(null,()=>guide).then(()=>{done=true})
 assert.equal(modals[0].id,'missionNotice')
 assert.match(modals[0].innerHTML,/Ver misiones/)
 modals[0].close('missions')
 await Promise.resolve()
 assert.equal(done,false)
 guide.dispatchEvent(new Event('close'))
 await invitation
 assert.equal(done,true)
 await missionNotice(null)
 // El usuario vuelve de Individual al menú de inicio en la misma pestaña.
 const fresh=await import('../missionNotice.js?lobby')
 await fresh.missionNotice({id:'uno'})
 assert.equal(modals.length,1)
 assert.deepEqual(calls,[['/api/mission-guide-notice','uno']])
 const second=fresh.missionNotice({id:'dos'})
 assert.equal(modals.length,2)
 modals[1].close()
 await second
 assert.deepEqual(calls[1],['/api/mission-guide-notice','dos'])
})

test('Invitación · es independiente del aviso de monedas y del de reinicio, y no se repite al cambiar de dispositivo',async t=>{
 const {calls,modals}=page(t)
 const user={id:'uno',missionNoticeSeen:true}
 localStorage.setItem('robledo-misiones-monedas-v1:uno','1')
 const invitation=missionNotice(user)
 assert.equal(modals[0].id,'missionNotice')
 modals[0].close()
 await invitation
 assert.equal(user.missionGuideSeen,true)
 await missionNotice(user)
 await missionNotice({id:'dos',missionGuideSeen:true})
 assert.equal(modals.length,1)
 const restart=updateNotice(user)
 assert.equal(modals[1].id,'updateNotice')
 modals[1].close()
 await restart
 assert.deepEqual(calls,[['/api/mission-guide-notice','uno'],['/api/update-notice','uno']])
})
