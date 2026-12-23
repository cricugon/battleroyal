import {fileURLToPath} from 'node:url'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import express from 'express'
import {limiter,scryptOptions} from './auth.js'
import {setupPanelStats} from './panelStats.js'

const files=fileURLToPath(new URL('../dist/panel/',import.meta.url))
const derive=promisify(scrypt)
const sessionMs=2*60*60*1000
const cookie='rr_stats'
const tokenFor=req=>/(?:^|;\s*)rr_stats=([\w-]{43})(?:;|$)/.exec(req.headers.cookie||'')?.[1]
const options=req=>({httpOnly:true,sameSite:'strict',path:'/panel',
 secure:req.secure||/^(1|true)$/i.test(process.env.COOKIE_SECURE||'')})

// La clave del panel se configura fuera del repositorio. La cuenta de juego
// y su cookie nunca dan acceso al panel, ni siquiera desde el mismo navegador.
export async function setupPanel(app,db,clients){
 const stats=setupPanelStats(db,clients)
 const sessions=new Map(),limit=limiter()
 const router=express.Router()
 let pending=0,configured
 if(process.env.PANEL_PASSWORD){
  const salt=randomBytes(16).toString('hex')
  const key=await derive(process.env.PANEL_PASSWORD,salt,32,scryptOptions)
  configured={salt,key:key.toString('hex')}
 }
 router.use((req,res,next)=>{
  res.set({'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow',
   'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer',
   'Content-Security-Policy':"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; font-src 'self' data:"})
  next()
 })
 router.get('/',(req,res)=>res.sendFile('index.html',{root:files}))
 for(const file of ['panel.js','panel.css'])router.get('/'+file,(req,res)=>res.sendFile(file,{root:files}))

 router.post('/api/login',express.json({limit:'1kb'}),async(req,res)=>{
  const wait=limit(req.ip,6,60000)
  if(wait)return res.set('Retry-After',String(wait)).status(429).json({error:'Demasiados intentos. Espera '+wait+' segundos.'})
  const {password}=req.body??{}
  if(typeof password!=='string'||!password||password.length>256)return res.status(400).json({error:'Introduce la clave.'})
  if(pending>=3)return res.status(503).json({error:'Vuelve a intentarlo en unos segundos.'})
  pending++
  try{
   const record=configured??await db.collection('panelAccess').findOne({_id:'statistics'},{projection:{key:1,salt:1}})
   if(!record?.salt||!/^[a-f0-9]{64}$/.test(record.key))return res.status(503).json({error:'El panel todavía no está configurado.'})
   const check=await derive(password,record.salt,32,scryptOptions)
   if(!timingSafeEqual(check,Buffer.from(record.key,'hex')))return res.status(401).json({error:'Clave incorrecta.'})
  }finally{pending--}
  const now=Date.now(),token=randomBytes(32).toString('base64url')
  sessions.delete(tokenFor(req))
  for(const [id,expiry] of sessions)if(expiry<=now)sessions.delete(id)
  if(sessions.size>=32)sessions.delete(sessions.keys().next().value)
  sessions.set(token,now+sessionMs)
  res.cookie(cookie,token,{...options(req),maxAge:sessionMs})
  res.json({ok:true})
 })
 router.post('/api/logout',(req,res)=>{
  sessions.delete(tokenFor(req))
  res.clearCookie(cookie,options(req)).json({ok:true})
 })
 router.use('/api',(req,res,next)=>{
  const token=tokenFor(req),until=sessions.get(token)
  if(!until||until<=Date.now()){
   sessions.delete(token)
   return res.status(401).json({error:'Acceso privado.'})
  }
  res.set('X-Session-Remaining',String(until-Date.now()))
  next()
 })
 router.get('/api/players',async(req,res)=>res.json(await stats.list(req.query)))
 router.get('/api/players/:id',async(req,res)=>{
  const data=await stats.detail(req.params.id,req.query)
  if(!data)return res.status(404).json({error:'Jugador no encontrado.'})
  res.json(data)
 })
 router.use((err,req,res,next)=>{
  if(err.status===400||err.status===413)return res.status(err.status).json({error:'Solicitud no válida.'})
  next(err)
 })
 app.use('/panel',router)
}
