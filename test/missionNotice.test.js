import test from 'node:test'
import assert from 'node:assert/strict'
import {missionNotice,updateNotice,lobbyNotices} from '../missionNotice.js'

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

test('Convivencia · una cuenta nueva termina la guía y el aviso de reinicio antes de leer cómo reportar',async t=>{
 const {calls,modals}=page(t)
 const guide=new EventTarget(),user={id:'nueva'}
 const next=()=>new Promise(resolve=>setImmediate(resolve))
 const start=lobbyNotices(user,()=>guide)
 assert.deepEqual(modals.map(m=>m.id),['missionNotice'])
 modals[0].close('missions')
 await next()
 assert.equal(modals.length,1)
 guide.dispatchEvent(new Event('close'))
 await next()
 assert.deepEqual(modals.map(m=>m.id),['missionNotice','updateNotice'])
 modals[1].close()
 await next()
 const notice=modals[2]
 assert.equal(notice.id,'reportNotice')
 assert.match(notice.innerHTML,/jugadores en línea.*Reportar.*Enviar reporte/)
 assert.match(notice.innerHTML,/4 jugadores distintos.*menos de 1 hora.*expulsa/)
 assert.match(notice.innerHTML,/cuenta y su IP.*12 horas.*ninguna otra cuenta/)
 assert.match(notice.innerHTML,/autofocus>Entendido/)
 assert.equal(user.reportNoticeSeen,undefined)
 notice.close()
 await next()
 assert.equal(modals[3].id,'rentNotice')
 modals[3].close()
 await start
 assert.equal(user.reportNoticeSeen,true)
 assert.deepEqual(calls,[['/api/mission-guide-notice','nueva'],['/api/update-notice','nueva'],['/api/report-notice','nueva'],['/api/rent-notice','nueva']])
})

test('Convivencia · recuerda la lectura por cuenta y reintenta guardarla sin abrir otro aviso',async t=>{
 const {calls,modals}=page(t)
 const veteran={id:'uno',missionGuideSeen:true,updateNoticeSeen:true,rentNoticeSeen:true}
 const start=lobbyNotices({...veteran})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(modals[0].id,'reportNotice')
 modals[0].close()
 await start
 await lobbyNotices({...veteran})
 await lobbyNotices({...veteran,id:'otro',reportNoticeSeen:true})
 assert.equal(modals.length,1)
 assert.deepEqual(calls,[['/api/report-notice','uno'],['/api/report-notice','uno']])
 const other=lobbyNotices({...veteran,id:'dos'})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(modals[1].id,'reportNotice')
 modals[1].close()
 await other
 assert.deepEqual(calls[2],['/api/report-notice','dos'])
})

test('Rento · aparece tras los avisos pendientes una vez por cuenta y explica las condiciones',async t=>{
 const {calls,modals}=page(t)
 const veteran={id:'uno',missionGuideSeen:true,updateNoticeSeen:true,reportNoticeSeen:true}
 const start=lobbyNotices({...veteran})
 await new Promise(resolve=>setImmediate(resolve))
 const [notice]=modals
 assert.equal(notice.id,'rentNotice')
 assert.match(notice.innerHTML,/Vega y la Nava/)
 assert.match(notice.innerHTML,/porcentaje.*24 horas/)
 assert.match(notice.innerHTML,/negativo.*pierdes el rento y los cultivos/)
 assert.match(notice.innerHTML,/semilla.*precio de venta/)
 assert.match(notice.innerHTML,/carteles de entrada/)
 assert.equal(calls.length,0)
 notice.close()
 await start
 await lobbyNotices({...veteran})
 await lobbyNotices({...veteran,id:'otro',rentNoticeSeen:true})
 assert.equal(modals.length,1)
 assert.deepEqual(calls,[['/api/rent-notice','uno'],['/api/rent-notice','uno']])
})

test('Tablón del bar · la presentación se guarda al salir y se recuerda por cuenta',async t=>{
 const {calls,modals}=page(t)
 const player={id:'uno',missionGuideSeen:true,updateNoticeSeen:true,reportNoticeSeen:true}
 const intros=[]
 const show=user=>lobbyNotices(user,null,close=>intros.push(close))
 const first=show(player)
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(modals[0].id,'rentNotice')
 assert.equal(intros.length,0)
 modals[0].close()
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(intros.length,1)
 assert.equal(player.salesIntroSeen,undefined)
 intros[0]()
 await first
 assert.equal(player.salesIntroSeen,true)
 await show({...player,salesIntroSeen:false})
 await show({...player,id:'dos'})
 assert.equal(intros.length,1)
 assert.deepEqual(calls,[['/api/rent-notice','uno'],['/api/sales-intro','uno'],['/api/sales-intro','uno']])
 const other=show({...player,id:'tres',salesIntroSeen:false})
 await new Promise(resolve=>setImmediate(resolve))
 intros[1]()
 await other
 assert.deepEqual(calls.at(-1),['/api/sales-intro','tres'])
})
