import {ObjectId} from 'mongodb'
import {randomUUID} from 'node:crypto'
import {atRock,facingRock} from '../shared/quarry.js'
import {CHOP_MS,HIT_MS} from '../shared/poplar.js'

// El remolque es un almacén automático de la cuenta. Nunca se mezcla
// con la mochila que cae al morir ni con el remolque de la leña.
export function quarryBank(users){
 return async(id,amount)=>{
  const _id=new ObjectId(id),stoneStrike=randomUUID()
  const projection={stone:1}
  try{
   return await users.findOneAndUpdate({_id,pickaxe:true},
    {$inc:{stone:amount},$set:{stoneStrike}},{projection,returnDocument:'after'})
  }catch{
   // Un corte después de escribir no debe sumar dos veces el mismo golpe.
   return users.findOne({_id,stoneStrike},{projection})
  }
 }
}

const ready=p=>p.riverTrip&&p.connected&&!p.bot&&!p.dead&&!p.trading&&p.stance!=='prone'&&
 !p.hunt&&p.pickaxe&&atRock(p)&&facingRock(p)
export class Quarry{
 constructor(match){
  this.match=match
  this.pending=new Map()
 }
 sync(p,user){
  if(p.team||p.bot)return
  if(user.pickaxe)p.pickaxe=true
  if(p.stone==null||!this.pending.has(p.id))p.stone=user.stone??0
 }
 start(p){
  if(!this.credit||!ready(p)||p.swing||this.pending.has(p.id)||this.match.now<p.nextPick)return
  p.swing={pickaxe:true,since:this.match.now}
  p.lastInput=this.match.now
  p.input.firing=p.input.aim=false
  p.reloadAt=0
 }
 step(p){
  const m=this.match,s=p.swing
  if(!ready(p)||m.now-p.lastInput>1500){
   delete p.swing
   return
  }
  if(m.now-s.since>=HIT_MS&&!s.hit){
   s.hit=true
   p.nextPick=m.now+CHOP_MS-HIT_MS
   const amount=2+Math.floor(Math.random()*3)
   m.emit('quarryHit',{z:p.z})
   const task=this.credit(p.id,amount).then(saved=>{
    if(!saved)throw Error('Pico no disponible')
    const current=m.players.get(p.id)
    if(!current)return
    // Los gastos de obra se restan también por diferencia. Pueden
    // terminar antes que la respuesta del último golpe en la cantera.
    if(current===p)p.stone+=amount
    else current.stone=saved.stone
    if(current.riverTrip)current.riverTrip.lastStone={at:m.now,amount}
   }).catch(()=>{
    delete p.swing
    if(p.connected)m.notice(p,'No se pudo confirmar la piedra. Vuelve a picar.')
   }).finally(()=>this.pending.delete(p.id))
   this.pending.set(p.id,task)
  }
  if(m.now-s.since>=CHOP_MS&&!this.pending.has(p.id)){
   p.swing={pickaxe:true,since:m.now}
  }
 }
}
