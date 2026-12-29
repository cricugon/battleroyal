import {gridKart} from './kartStart.js'
import {kartStats} from './kartParts.js'
import {driveHz} from './kartDrive.js'
import {stepField} from './kartField.js'

// La simulación local responde al volante sin esperar el viaje de ida y
// vuelta. Solo la clasificación y el cronómetro confirmados cuentan vueltas.
export class KartPrediction{
 constructor(players,slot){
  this.drivers=players.map(({equipped},i)=>({
   k:{...gridKart(i),out:false},slot:i,stats:kartStats(equipped),last:0,gap:0,inputs:[]
  }))
  this.me=this.drivers[slot]
  this.official={...this.me.k}
  this.history=new Map()
  this.tick=this.confirmed=0
  this.arrived=false
 }
 accept(frame){
  if(frame.tick<this.confirmed||frame.now<this.stamp)return false
  this.stamp=frame.now
  const target=this.tick
  this.tick=this.confirmed=frame.tick
  for(const t of this.history.keys())if(t<this.confirmed)this.history.delete(t)
  for(const {slot,k,last,gap,inputs,finished,left} of frame.rows){
   const p=this.drivers[slot]
   Object.assign(p.k,k,{out:!!(left||finished)})
   Object.assign(p,{last,gap,inputs,left,finished})
  }
  this.official={...this.me.k}
  this.arrived=!!this.me.finished
  // Incluso sin pérdidas, las funciones matemáticas del navegador y de
  // Node difieren un poco. Repetir solo lo pendiente desde el mismo paso
  // para todos evita acumular ese error, también al chocar en una curva.
  while(this.tick<target)this.step()
  return true
 }
 step(){
  const i=this.tick-this.confirmed
  stepField(this.drivers,p=>p===this.me?this.history.get(this.tick)??p.inputs[i]:p.inputs[i])
  this.tick++
 }
 drive(target,read){
  // Al reactivar una pestaña larga no inventamos minutos de conducción.
  if(target-this.confirmed<=90)while(this.tick<target){
   if(!this.arrived)this.history.set(this.tick,read())
   this.step()
  }
  return this.view()
 }
 packet(){
  if(this.arrived||!this.history.size)return null
  // Se repiten los mandos recientes sin confirmar. Un envío posterior
  // puede rellenar un hueco, pero nunca sustituir una orden ya recibida.
  const from=Math.max(this.confirmed,this.tick-60)
  const packet=[from]
  for(let t=from;t<this.tick;t++)packet.push(this.history.get(t))
  return packet
 }
 view(){
  const {lap,startMs,lastMs}=this.official
  const elapsedMs=this.arrived?this.official.elapsedMs:Math.round(this.tick*1000/driveHz-startMs)
  return {...this.me.k,lap,startMs,lastMs,elapsedMs}
 }
}
