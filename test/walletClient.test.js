import test from 'node:test'
import assert from 'node:assert/strict'
import {walletNote,walletPage} from '../online/wallet.js'

test('Extracto · pide solo el filtro y la página a la sesión sin enviar el identificador de cuenta',async()=>{
 const signal=new AbortController().signal
 const data={userId:'ana',balance:-20,opening:30,partial:true,income:40,expense:90,
  items:[{id:-1,amount:-90,balance:null,legacy:true}]}
 for(const kind of ['all','income','expense']){
  const request=async(...args)=>{
   assert.deepEqual(args,['wallet?filter='+kind+'&page=2',undefined,signal])
   return data
  }
  assert.equal(await walletPage(request,'ana',kind,2,signal),data)
 }
})

test('Extracto · si se cambia de cuenta en otra pestaña descarta los movimientos del nuevo titular',async()=>{
 const request=async()=>({userId:'otra',balance:42,items:[{label:'Compra'}]})
 await assert.rejects(walletPage(request,'ana','all',1),{status:401})
 await assert.rejects(walletPage(async()=>({items:[]}),'ana','all',1),{status:401})
})

test('Extracto · rechaza peticiones sin usuario o con filtros y páginas inválidos antes de consultar',async()=>{
 const request=()=>assert.fail('No debe hacer una petición')
 for(const [id,kind,n] of [[null,'all',1],['ana','constructor',1],['ana','other',1],['ana','all',0],['ana','expense',1.25]]){
  await assert.rejects(walletPage(request,id,kind,n),/Consulta no válida/)
 }
})

test('Extracto · distingue el saldo inicial de los movimientos recuperados sin inventar una fecha si falta',()=>{
 const since=new Date(2026,11,29,12,30).getTime()
 const note=walletNote({partial:true,opening:321,since})
 assert.match(note,/29 dic 2026 a las 12:30, con 321 monedas/)
 assert.match(note,/totales incluyen los movimientos anteriores/)
 assert.doesNotMatch(walletNote({partial:true,opening:0}),/desde|1970/)
 assert.equal(walletNote({partial:false,opening:0,since}),'')
})
