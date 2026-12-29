import test from 'node:test'
import assert from 'node:assert/strict'
import {ObjectId} from 'mongodb'
import {kartSessions} from '../server/kart.js'
import {driveHz,driveKart,resetKart,tracks} from '../shared/kartDrive.js'
import {lapPose,poseInterval} from '../shared/kartLap.js'
import {kartStats} from '../shared/kartParts.js'
import {lapQueue} from '../kartTimes.js'
import {kartPilot} from './helpers/kartPilot.js'

function setup(){
 let now=0
 const saved=new Map(),user={_id:new ObjectId(),name:'Piloto',missions:{kart:{runs:1}}}
 const db={
  async updateOne({_id},update){if(!saved.has(_id))saved.set(_id,update.$setOnInsert)},
  async findOne(){return [...saved.values()].sort((a,b)=>a.ms-b.ms)[0]}
 }
 const sessions=kartSessions(db,()=>now),id=String(user._id)
 const {session,equipped}=sessions.start(user)
 const stats=kartStats(equipped),k=resetKart()
 function next(drift=false){
  const bytes=Buffer.alloc(driveHz*100*2),path=[]
  for(let i=0;i<bytes.length/2;i++){
   // Diferencia de milímetros al salir de una curva entre dos motores JS.
   if(drift&&i===17*poseInterval){k.x+=.0014;k.speed+=.0005}
   if(i%poseInterval===0)path.push(lapPose(k,!i))
   const input=kartPilot(k,tracks.town,stats)
   bytes.writeUInt16LE(input,2*i)
   const ms=driveKart(k,tracks.town,stats,input)
   if(ms){
    path.push(lapPose(k,true))
    now=Math.ceil(k.ticks*1000/driveHz)
    const inputs=bytes.subarray(0,(i+1)*2).toString('base64')
    return {op:'lap',session,seq:k.lap,inputs,path,ms}
   }
  }
  assert.fail('El piloto no llegó a meta.')
 }
 return {db,saved,next,send:q=>sessions.lap(id,q),advance:ms=>{now+=ms}}
}

test('Contrarreloj · corrige la deriva sin aceptar un crono del cliente ni saltarse el trazado',async()=>{
 const {saved,next,send}=setup()
 for(let i=0;i<6;i++){
  const lap=next(true)
  const empty=Buffer.alloc(Buffer.from(lap.inputs,'base64').length).toString('base64')
  assert.ok((await send({...lap,inputs:empty})).error)
  assert.ok((await send({...lap,seq:lap.seq+1})).error)
  const receipt=await send({...lap,ms:1})
  assert.equal(receipt.ms,lap.ms)
 }
 assert.equal(saved.size,6)
})

test('Contrarreloj · el cruce puede caer en fotogramas contiguos tras pasar todos los controles',async()=>{
 for(const offset of [-1,1]){
  const {next,send}=setup(),lap=next()
  const input=Buffer.from(lap.inputs,'base64')
  lap.inputs=(offset<0?input.subarray(0,-2):Buffer.concat([input,Buffer.alloc(2)])).toString('base64')
  lap.path.at(-1).ticks+=offset
  const result=await send(lap)
  assert.equal(result.seq,1)
  assert.ok(Math.abs(result.ms-lap.ms)<=17)
 }
})

test('Contrarreloj · una vuelta sin validar no deja fuera la siguiente ni permite volver atrás',async()=>{
 const {saved,next,send}=setup(),bad=next(),good=next()
 assert.ok((await send({...bad,inputs:'AAAA'})).error)
 const result=await send(good)
 assert.equal(result.ms,good.ms)
 assert.equal(result.seq,2)
 assert.ok((await send(bad)).error)
 assert.equal(saved.size,1)
})

test('Contrarreloj · reintentos simultáneos y fallo tras la escritura devuelven un único recibo',async()=>{
 const {db,saved,next,send}=setup(),lap=next()
 let writes=0,reads=0
 const write=db.updateOne,read=db.findOne
 db.updateOne=async(...args)=>{
  writes++
  await write(...args)
  if(writes===1)throw Error('Se perdió la confirmación de la base de datos.')
 }
 db.findOne=async()=>++reads===1?null:read()
 assert.ok((await send(lap)).retry)
 assert.ok((await send(lap)).retry)
 const [a,b]=await Promise.all([send(lap),send(lap)])
 assert.deepEqual(a,b)
 assert.equal(a.ms,lap.ms)
 assert.equal(writes,3)
 assert.equal(saved.size,1)
})

test('Contrarreloj · sigue conduciendo y reenvía en orden tras demora del reloj, desconexión y respuesta perdida',async()=>{
 const {next,send,saved,advance}=setup(),order=[],messages=[]
 const queue=lapQueue(text=>messages.push(text),async op=>{
  order.push(op.seq)
  if(order.length===1)throw new TypeError('Sin conexión')
  if(order.length===2)throw Object.assign(Error('Reintentando'),{status:503})
  const result=await send(op)
  if(order.length===4){
   // Mientras se recupera la red el kart completa la segunda vuelta.
   advance(second.ms)
   throw Error('Se perdió la respuesta tras guardar')
  }
  return result
 },async ms=>advance(ms))
 const first=next(),second=next()
 advance(-Math.ceil((second.path.at(-1).ticks-first.path.at(-1).ticks)*1000/driveHz)-3000)
 queue.push(first)
 queue.push(second)
 await queue.settle()
 queue.close()
 assert.deepEqual(order,[1,1,1,1,1,2])
 assert.deepEqual([...saved.values()].map(lap=>lap.ms),[first.ms,second.ms])
 assert.equal(messages.filter(text=>text.includes('Mejor')).length,2)
})
