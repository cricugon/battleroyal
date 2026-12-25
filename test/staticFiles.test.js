import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtemp,mkdir,writeFile,utimes,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname,join,resolve} from 'node:path'
import express from 'express'
import {staticFiles} from '../server/staticFiles.js'

async function fixture(t){
 const base=resolve(tmpdir()),root=await mkdtemp(join(base,'robledo-static-'))
 t.after(async()=>{
  assert.equal(dirname(root),base)
  await rm(root,{recursive:true,force:true})
 })
 return root
}

async function serve(t,root){
 const app=express()
 app.use(await staticFiles(root))
 const server=app.listen(0,'127.0.0.1')
 t.after(()=>new Promise(resolve=>server.close(resolve)))
 await once(server,'listening')
 return (path,headers={})=>fetch('http://127.0.0.1:'+server.address().port+path,{
  headers:{'Cache-Control':'max-age=0',...headers}
 })
}

test('Un nuevo despliegue revalida el contenido idéntico y entrega los cambios aunque midan lo mismo',async t=>{
 const root=await fixture(t)
 const build=async (version,time)=>{
  for(const name of ['index.html','individual.html','game.js']){
   const file=join(root,name)
   await writeFile(file,name+version)
   await utimes(file,time,time)
  }
 }
 await build('A',10000)
 const first=await serve(t,root)
 const tags=new Map()
 for(const path of ['/','/individual.html','/game.js']){
  const res=await first(path)
  assert.equal(res.headers.get('cache-control'),'no-cache')
  assert.match(await res.text(),/A$/)
  tags.set(path,res.headers.get('etag'))
 }
 await build('A',20000)
 const again=await serve(t,root)
 for(const [path,tag] of tags){
  const res=await again(path,{'If-None-Match':tag,'If-Modified-Since':new Date(10000000).toUTCString()})
  assert.equal(res.status,304)
  assert.equal(await res.text(),'')
 }
 await build('B',20000)
 const updated=await serve(t,root)
 for(const [path,tag] of tags){
  const res=await updated(path,{'If-None-Match':tag})
  assert.equal(res.status,200)
  assert.notEqual(res.headers.get('etag'),tag)
  assert.match(await res.text(),/B$/)
 }
 // Una recompilación local sin reiniciar el servidor invalida la copia.
 const last=(await updated('/game.js')).headers.get('etag')
 await writeFile(join(root,'game.js'),'versión nueva')
 assert.equal(await (await updated('/game.js',{'If-None-Match':last})).text(),'versión nueva')
})

test('Individual web carga las pistas aparte y la descarga conserva el HTML autónomo',async t=>{
 const root=await fixture(t)
 await writeFile(join(root,'individual.html'),'con música integrada')
 await writeFile(join(root,'individual-web.html'),'pistas externas')
 const get=await serve(t,root)
 const page=await get('/individual.html?vista=bar-nuevo')
 assert.equal(await page.text(),'pistas externas')
 const copy=await get('/individual.html?descargar=1')
 assert.equal(await copy.text(),'con música integrada')
 assert.match(copy.headers.get('content-disposition'),/attachment.*individual.html/)
 assert.notEqual(page.headers.get('etag'),copy.headers.get('etag'))
})

test('Solo las URL con hash son inmutables y se puede reanudar el audio por rangos',async t=>{
 const root=await fixture(t)
 await mkdir(join(root,'relief'))
 const names=['chunk-AXQG182M.js','casa-ADGBDW43.jpg','player-E37FJXZR.glb','radio-6JB1XQ75.mp3']
 for(const name of [...names,'chunk-editable.js'])await writeFile(join(root,'relief',name),'123456789')
 const get=await serve(t,root)
 const mutable=await get('/relief/chunk-editable.js')
 assert.equal(mutable.headers.get('cache-control'),'no-cache')
 for(const name of names){
  const path='/relief/'+name
  const res=await get(path)
  assert.equal(res.headers.get('cache-control'),'public, max-age=31536000, immutable')
  assert.equal(await res.text(),'123456789')
  const tag=res.headers.get('etag')
  assert.equal((await get(path,{'If-None-Match':tag})).status,304)
  if(name.endsWith('.mp3')){
   const part=await get(path,{Range:'bytes=3-5','If-Range':tag})
   assert.equal(part.status,206)
   assert.equal(part.headers.get('content-range'),'bytes 3-5/9')
   assert.equal(await part.text(),'456')
  }
 }
})
