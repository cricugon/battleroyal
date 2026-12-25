import {atHome,atBartender,isFilm,duration,response} from './wine.js'
import {barPoint,barLocal,insideBar} from './barNuevo.js'
import {counterAt} from './shops.js'

// La sala y el juego sin conexión siguen el mismo recorrido. Solo el
// registro de la entrega da acceso fuera de este intento.
export class WineRun{
 constructor(now,individual=false){
  this.kind='wine'
  if(individual)this.individual=true
  this.started=now
  this.super=this.estanco=false
  this.quiz=0
  this.to('intro',now)
 }
 get cinematic(){
  return isFilm(this.phase)||this.phase==='choice'||this.phase==='saving'
 }
 to(phase,now){
  this.phase=phase
  this.since=now
  delete this.index
  delete this.skipped
  return phase
 }
 skip(){
  if(isFilm(this.phase))this.skipped=true
 }
 talk(p,now){
  if(this.phase==='shops'){
   const shop=counterAt(p)
   if(shop&&!this[shop])return this.to(shop,now)
  }
  if(this.phase==='talk'&&atBartender(p))return this.to('housing',now)
  if(this.phase==='return'&&atHome(p))return this.to('outro',now)
 }
 answer(quiz,index,now){
  if(this.phase!=='choice'||this.quiz!==quiz)return
  const next=response(quiz,index)
  if(!next)return
  if(next==='mini'||next==='fair')this.quiz++
  this.to(next,now)
  this.index=index
  return next
 }
 step(p,now){
  if(this.phase==='bar'&&insideBar(p)){
   p.barTrapped=true
   if(p.smoke||p.vault)return
   return this.to('panorama',now)
  }
  if(!isFilm(this.phase)||!this.skipped&&now-this.since<duration(this.phase))return
  switch(this.phase){
   case 'intro':return this.to('shops',now)
   case 'super':case 'estanco':
    this[this.phase]=true
    if(!this.super||!this.estanco)return this.to('shops',now)
    p.barAccess=true
    return this.to('bar',now)
   case 'panorama':return this.to('talk',now)
   case 'housing':case 'mini':case 'fair':
   case 'housingWrong':case 'miniWrong':case 'fairWrong':return this.to('choice',now)
   case 'serve':
    delete p.barTrapped
    return this.to('return',now)
   case 'outro':return this.to('saving',now)
  }
 }
}

// Al cancelar, retirar el permiso incluso si el tabernero ya ha dado la caja.
// Despejar también el umbral si el jugador está a medio cruzar la cortina.
export function leaveWine(p,free){
 delete p.barTrapped
 const hadPass=p.barAccess
 p.barAccess=!!p.wineDone
 if(p.barAccess||!hadPass||p.vehicle||p.deck!=null)return
 const local=barLocal(p)
 if(!insideBar(p)&&!(Math.abs(local.x)<.8&&local.z>=0&&local.z<.4))return
 for(let z=1.3;z<12;z+=1.4)for(const x of [0,1,-1,2,-2,3,-3,4,-4]){
  const q=barPoint(x,z)
  if(free(q.x,q.z))return q
 }
}
