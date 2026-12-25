import {createHash} from 'node:crypto'
import {createReadStream} from 'node:fs'
import {readdir,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
import express from 'express'

// Los nombres estables (en especial individual.html) se revalidan en cada
// visita. La fecha del despliegue puede cambiar aunque el contenido sea igual.
// Calcular las etiquetas una vez, por bloques y antes de aceptar jugadores.
export async function staticFiles(root){
 const tags=new Map()
 for(const entry of await readdir(root,{withFileTypes:true})){
  if(!entry.isFile()||entry.name.startsWith('.'))continue
  const file=resolve(root,entry.name),info=await stat(file)
  const hash=createHash('sha256')
  for await(const chunk of createReadStream(file))hash.update(chunk)
  tags.set(file,{info,tag:'"'+hash.digest('base64url')+'"'})
 }
 const files=express.static(root,{setHeaders(res,file,current){
  // esbuild cambia la URL de los recursos y módulos compartidos al editarlos.
  const hashed=/[\\/]relief[\\/][\w-]+-([A-Z0-9]{8})\.(?:jpg|glb|mp3|js)$/.exec(file)
  if(hashed){
   res.set('Cache-Control','public, max-age=31536000, immutable')
   res.set('ETag','"'+hashed[1]+'"')
   return
  }
  res.set('Cache-Control','no-cache')
  // Si se recompila en caliente, dejar que Express valide el archivo nuevo.
  const cached=tags.get(file),info=cached?.info
  if(info&&info.size===current.size&&info.mtimeMs===current.mtimeMs&&info.ctimeMs===current.ctimeMs)
   res.set('ETag',cached.tag)
 }})
 // La URL habitual sirve el juego con audio a demanda. La descarga
 // explícita conserva las pistas para abrir el HTML sin conexión.
 const web=tags.has(resolve(root,'individual-web.html'))
 return (req,res,next)=>{
  if(web&&req.path==='/individual.html'){
   if(req.query.descargar==='1')res.attachment('individual.html')
   else req.url='/individual-web.html'
  }
  files(req,res,next)
 }
}
