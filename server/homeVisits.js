import {homeAt,homePlan,doorAt,worldPoint,lotById,nearEstate} from '../shared/homes.js'
import {canMove,floorY} from '../shared/physics.js'
import {placeAtTable} from './barTable.js'

const available=p=>p?.connected&&!p.dead&&!p.team&&!p.bot
const present=(p,id)=>available(p)&&p.homePlot===id&&homeAt(p)?.plot.id===id
const expired='La llamada ya no está activa.'

// Las llaves de visita solo viven en la sala y solo sirven para una entrada.
// La propiedad se comprueba por la escritura del jugador, nunca por su nombre.
export class HomeVisits{
 constructor(match){
  this.match=match
  this.calls=new Map()
  this.serial=0
 }
 ready(p){
  return available(p)&&!p.vehicle&&!p.jump&&!p.vault&&!p.trading&&!p.cinematic&&!p.swing&&!p.smoke&&
   !p.hunt&&!this.match.missionFor(p)&&this.match.players.get(p.id)===p
 }
 valid(call){
  const {visitor,host,plot,until}=call
  return this.match.now<until&&present(host,plot)&&this.ready(visitor)&&doorAt(visitor)?.id===plot
 }
 close(call,text){
  this.calls.delete(call.visitor)
  if(text&&call.visitor.connected)this.match.notice(call.visitor,text)
 }
 state(p){
  if(p.homeVisit)return {homeVisit:p.homeVisit}
  if(!this.calls.size)return
  if(this.calls.has(p))return {homeWaiting:this.calls.get(p).plot}
  for(const call of this.calls.values())if(call.host===p){
   return {homeBell:{id:call.id,name:call.visitor.name,plot:call.plot}}
  }
 }
 move(p,plot,floor,out=false){
  const m=this.match
  // El pasillo central queda libre al decorar. Busca sitio sin apilar visitas.
  const offsets=out?[[0,1.5],[1,1.6],[-1,1.6],[0,2.7],[2,2.7],[-2,2.7],[0,3.8]]:
   [[0,-1.7],[0,-2.8],[0,-3.9],[0,-.7],[0,-5.1]]
  let dest
  for(const [x,z] of offsets){
   const q=worldPoint(plot,x,z)
   if(!canMove({...p,homeFloor:floor},q.x,q.z)||m.carAt(q.x,q.z))continue
   dest??=q
   if(![...m.players.values()].some(a=>a!==p&&available(a)&&(a.homeFloor??0)===floor&&Math.hypot(a.x-q.x,a.z-q.z)<.75)){
    dest=q;break
   }
  }
  dest??=worldPoint(plot,0,out?1.5:-1.7)
  if(out)dest.yaw+=Math.PI
  placeAtTable(p,{...dest,y:floorY(dest),pitch:-.09,deck:null,vault:null,tunnel:false,homeFloor:floor,
   homeChange:Math.max(m.now,(p.homeChange??0)+1)})
 }
 endVisit(p,text){
  const key=p.homeVisit
  delete p.homeVisit
  delete p.homeHost
  p.homeFloor=0
  if(!p.dead&&homeAt(p)?.plot.id===key){
   this.move(p,lotById(key),0,true)
   if(text&&p.connected)this.match.notice(p,text)
  }
 }
 request(p,q){
  const m=this.match
  if(!this.ready(p))return {error:'Acércate a la puerta a pie y sin realizar otra actividad.'}
  if(q.op==='cancel'){
   const call=this.calls.get(p)
   if(call)this.close(call)
   return {message:'Has dejado de esperar.'}
  }
  if(q.op==='knock'){
   const plot=doorAt(p)?.id
   if(!plot||plot===p.homePlot||p.homeVisit)return {error:'Acércate a la puerta de la casa.'}
   if(this.calls.has(p))return {error:'Ya has llamado. Espera la respuesta.'}
   if(m.now<p.nextKnock)return {error:'Espera unos segundos antes de volver a llamar.'}
   const host=[...m.players.values()].find(a=>present(a,plot))
   if(!host)return {error:'No hay nadie en casa.'}
   p.nextKnock=m.now+15000
   this.calls.set(p,{id:++this.serial,visitor:p,host,plot,until:m.now+30000})
   m.notice(host,p.name+' llama a la puerta.')
   return {message:'Has llamado. Espera junto a la puerta.'}
  }
  if(q.op==='answer'){
   const call=[...this.calls.values()].find(c=>c.host===p&&c.id===q.id)
   if(!call||typeof q.accept!=='boolean')return {error:expired}
   if(!this.valid(call)){
    this.close(call,'La llamada ha caducado.')
    return {error:expired}
   }
   const v=call.visitor
   this.close(call)
   if(!q.accept){
    m.notice(v,'El dueño ha rechazado tu visita.')
    return {message:'Visita rechazada.'}
   }
   v.homeVisit=call.plot
   v.homeHost=p.id
   this.move(v,lotById(call.plot),p.homeFloor??0)
   m.notice(v,p.name+' te ha abierto la puerta.')
   return {message:v.name+' ha entrado en casa.'}
  }
  const key=p.homeVisit
  if(!key||homeAt(p)?.plot.id!==key||!present(m.players.get(p.homeHost),key))return {error:'La visita ha terminado.'}
  if(q.op==='leave'){
   this.endVisit(p)
   return {message:'Has salido de casa.'}
  }
  if(q.op==='floor'&&homePlan(p.homes[key].level).floors.includes(q.floor)){
   this.move(p,lotById(key),q.floor)
   return {}
  }
  return {error:'Elige una planta disponible.'}
 }
 drop(p){
  for(const call of this.calls.values()){
   if(call.host===p)this.close(call,'Ya no hay nadie en casa.')
   else if(call.visitor===p)this.close(call)
  }
  if(p.homeVisit)this.endVisit(p)
  for(const v of this.match.players.values())if(v.homeHost===p.id)this.endVisit(v,'El dueño ha salido. La visita ha terminado.')
 }
 step(){
  for(const call of this.calls.values())if(!this.valid(call))this.close(call,'La llamada ha terminado.')
  for(const p of this.match.players.values()){
   if(!p.homeVisit&&!p.homeFloor&&!nearEstate(p.x,p.z))continue
   const key=homeAt(p)?.plot.id
   if(p.homeVisit&&(p.homeVisit!==key||!available(p)||!present(this.match.players.get(p.homeHost),key))){
    this.endVisit(p,'El dueño ha salido. La visita ha terminado.')
    continue
   }
   if(!key){p.homeFloor=0;continue}
   // Una obra, una venta o la recuperación de una posición antigua pueden
   // situar a alguien dentro sin haber atravesado la puerta.
   if(available(p)&&p.homePlot!==key&&p.homeVisit!==key){
    if(p.vehicle)this.match.park(p,true)
    this.move(p,lotById(key),0,true)
    this.match.notice(p,'Casa privada. Llama a la puerta para entrar.')
   }
  }
 }
}
