import express from 'express'
import {limiter} from './auth.js'
import {validBarOrder} from './barRequest.js'

// Las compras de Individual solo permiten gastar el saldo de la cuenta
// conectada. La mochila del navegador no se acepta para vender artículos.
export function soloStore(app,auth,store,clients){
 const rate=limiter()
 const parse=express.json({limit:'512b'})
 async function authorize(req,res,next){
  res.set('Cache-Control','no-store')
  const user=await auth.identify(req)
  if(!user||user.id!==req.body?.userId)return res.status(401).json({error:'Vuelve a entrar con tu cuenta.'})
  const wait=rate(user.id,30,60000)
  if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:'Espera unos segundos antes de continuar.'})
  if(clients.has(user.id))return res.status(409).json({error:'Sal de la partida multijugador antes de comprar en Individual.'})
  res.locals.userId=user.id
  next()
 }
 app.post('/api/solo/store',parse,authorize,async(req,res)=>{
  const {order,shop='super'}=req.body
  if(shop!=='super'&&shop!=='estanco')return res.status(400).json({error:'Tienda no válida.'})
  const id=res.locals.userId
  const {farmStock,farmVersion,...receipt}=
   order==null?await store.read(id):await store.trade(id,order,null,undefined,shop)
  res.json(receipt)
 })
 app.post('/api/solo/bar',parse,authorize,async(req,res)=>{
  const {item,token}=req.body
  if(Object.keys(req.body).length!==3||!validBarOrder(item,token))return res.status(400).json({error:'Pedido no válido.'})
  res.json(await store.barOrder(res.locals.userId,item,token))
 })
 app.use(['/api/solo/bar','/api/solo/store'],(err,req,res,next)=>{
  if([400,413,415].includes(err.status))return res.status(err.status).json({error:'Pedido no válido.'})
  next(err)
 })
}
