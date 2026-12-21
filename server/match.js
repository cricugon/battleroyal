import {randomInt} from 'node:crypto'
import {roads,places,blocked,clamp} from '../world.js'
import {ITEMS,CAPACITY,MAX_PLAYERS,RESPAWN,SHIELD,REACH,weapon,load,distance} from '../shared/catalog.js'
import {floorY,canMove,rayLimit,installObstacles,PLAYER_HEIGHT} from '../shared/physics.js'
import {planVault,vaultPose,actorBlocks} from '../shared/vault.js'
import {still,integrate} from '../shared/motion.js'
import {createCars,nearCar,exitPoint,drive,carBlocks} from '../shared/driving.js'
import {createCrowd} from '../shared/crowd.js'
import {inBounds} from '../shared/perimeter.js'
import {encodeAvatar} from '../shared/avatar.js'
import {Streaks} from './streaks.js'

const round=n=>Math.round(n*100)/100
const rifleIds=['pistol','smg','shotgun','pistol','marksman','rifle','sniper','pistol','smg','rifle']
const pick=arr=>arr[randomInt(arr.length)]
const free=(x,z)=>inBounds(x,z,2)&&!blocked(x,z,.6)&&canMove({},x,z)
const floor=(x,z)=>({x:round(x),y:round(floorY({x,z})),z:round(z)})
const point=(p,d,a)=>floor(p.x-d*Math.sin(a),p.z-d*Math.cos(a))
function spot(p,d=1.36,a=p.yaw||0){
 for(let k=0;k<16;k++){
  const q=point(p,d,k*.79+a)
  if(free(q.x,q.z)&&Math.abs(q.y-floorY(p))<.8)return q
 }
 return floor(p.x,p.z)
}
// The centre lines of walkable streets give continuous, publicly accessible
// positions, without needing to spawn items on inaccessible private plots.
function streets(){
 const result=[]
 for(const r of roads){
  if(!r.name||!['residential','living_street'].includes(r.type))continue
  let next=8
  for(let i=1;i<r.pts.length;i++){
   const [x,z]=r.pts[i-1],[u,v]=r.pts[i],len=Math.hypot(u-x,v-z)
   while(next<len){
    const X=x+(u-x)*next/len,Z=z+(v-z)*next/len
    if(free(X,Z)&&!result.some(p=>Math.hypot(p.x-X,p.z-Z)<12))result.push({...floor(X,Z),yaw:Math.atan2(x-u,z-v)})
    next+=20+randomInt(11)
   }
   next-=len
  }
 }
 return result
}
function hitDistance(o,d,target,radius,height){
 const x=o.x-target.x,z=o.z-target.z,y=o.y-target.y
 const A=d.x*d.x+d.z*d.z,B=x*d.x+z*d.z,C=x*x+z*z-radius*radius
 const det=B*B-A*C
 if(det<0||A<1e-10)return Infinity
 let near=Math.max(.02,(-B-Math.sqrt(det))/A),far=(-B+Math.sqrt(det))/A
 if(Math.abs(d.y)<.00001){if(y<0||y>height)return Infinity}
 else{
  const lo=-y/d.y,hi=(height-y)/d.y
  near=Math.max(near,Math.min(lo,hi));far=Math.min(far,Math.max(lo,hi))
 }
 return near<=far?near:Infinity
}
// In car space a shot can hit the bodywork or pass through the windows
// to the driver's seat. Test the roof independently of the bonnet.
function hitCar(o,d,c,limit){
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw),x=o.x-c.x,z=o.z-c.z
 const origins=[x*v-z*s,o.y-c.y,x*s+z*v],dir=[d.x*v-d.z*s,d.y,d.x*s+d.z*v]
 function box(w,h,l,y){
  let a=.01,b=limit
  for(let i=0;i<3;i++){
   const r=i===0?w:i===1?h:l,q=origins[i]-(i===1?y:0)
   if(Math.abs(dir[i])<1e-8){if(Math.abs(q)>r)return;continue}
   const lo=(-r-q)/dir[i],hi=(r-q)/dir[i]
   a=Math.max(a,Math.min(lo,hi));b=Math.min(b,Math.max(lo,hi))
   if(a>b)return
  }
  limit=a
 }
 box(.92,.43,2.1,.54);box(.78,.055,1.08,1.48)
 return limit
}
export class Match{
 constructor({emit=()=>{},tell=()=>{},record=()=>{},history,now=Date.now(),crowd=true}={}){
  installObstacles()
  this.now=now;this.emit=emit;this.tell=tell;this.record=record
  this.history=history
  this.players=new Map();this.loot=new Map();this.serial=0;this.version=0;this.spawns=[]
  this.rosterVersion=0
  this.cars=createCars()
  this.carAt=(x,z)=>carBlocks(this.cars,x,z)
  this.traffic=crowd?createCrowd(this.cars):null
  const streetsList=streets()
  for(const [x,z,name,yaw] of places){
   if(!free(x,z))continue
   const sp={...floor(x,z),yaw}
   this.spawns.push(sp)
   this.addLoot(spot(sp,1.77,yaw),'pistol',1,12,true)
   this.addLoot(spot(sp,1.94,yaw+.81),'light',24,0,true)
  }
  for(const [i,p] of streetsList.entries()){
   const q=spot(p,1.21,p.yaw+Math.PI/2)
   let item=i%2===0?pick(rifleIds):pick(['vest','plate','medkit','bandage','bandage','light','heavy','vest','medkit'])
   this.addLoot(q,item,ITEMS[item].pack||1,ITEMS[item].mag||0,true)
   if(ITEMS[item].ammo){
    const ammo=ITEMS[item].ammo
    this.addLoot(spot(p,1.23,p.yaw-.84),ammo,ITEMS[ammo].pack,0,true)
    if(i%4===0)this.spawns.push(p)
   }
  }
  for(const [i,item] of ['rifle','marksman','sniper','smg','shotgun','plate','vest','bandage','medkit'].entries()){
   const p=this.spawns[i]
   this.addLoot(spot(p,4.7,p.yaw-.3),item,1,ITEMS[item].mag||0,true)
  }
 }
 get online(){return [...this.players.values()].filter(p=>p.connected)}
 // Only expose the fields used by the scoreboard. Movement snapshots and
 // private inventory keep their own, independent wire formats.
 roster(){
  return {serverTime:this.now,players:this.online.map(p=>({
   id:p.id,name:p.name,device:p.device,joinedAt:p.joinedAt,memberSince:p.memberSince,...(p.team&&{team:p.team}),
   ...(p.avatar&&{avatar:p.avatar}),
   kills:p.kills,deaths:p.deaths,totalKills:p.priorKills+p.kills,totalDeaths:p.priorDeaths+p.deaths
  }))}
 }
 setAvatar(p,avatar){
  const code=encodeAvatar(avatar)
  if(p.avatarCode===code)return
  p.avatar=code?avatar:undefined
  p.avatarCode=code
  this.rosterVersion++
 }
 addLoot(q,item,count=1,mag=0,base=false){
  if(!count)return
  if(this.carAt(q.x,q.z)){
   const c=this.cars.find(car=>carBlocks([car],q.x,q.z))
   if(Math.abs(q.y-c.y)<1){
    const to=exitPoint(c,this.cars)
    if(to)q=floor(to.x,to.z)
   }
  }
  if(!base){
   for(const l of this.loot.values()){
    if(!l.base&&l.item===item&&l.mag===mag&&distance(l,q)<1.2&&ITEMS[item].type!=='weapon'){
     l.count+=count;l.expires=this.now+120000;this.version++;return
    }
   }
   if(this.loot.size>720){
    const old=[...this.loot.values()].find(l=>!l.base)
    if(old)this.loot.delete(old.id)
   }
  }
  const id=(++this.serial).toString(36)
  const {x,y,z}=q
  this.loot.set(id,{id,x,y,z,item,count,mag,base,expires:base?0:this.now+120000,respawn:0})
  this.version++
 }
 listLoot(){
  return [...this.loot.values()].filter(l=>!l.respawn).map(({id,x,y,z,item,count,mag})=>({id,x,y,z,item,count,mag}))
 }
 spawn(p,first=false){
  const rivals=[...this.players.values()].filter(a=>!a.dead&&a.id!==p.id)
  const safe=q=>!this.carAt(q.x,q.z)&&!rivals.some(a=>distance(a,q)<32)&&!this.traffic?.actors.some(a=>distance(a,q)<(a.car?3:1))
  const armed=this.spawns.filter(q=>safe(q)&&[...this.loot.values()].some(l=>!l.respawn&&ITEMS[l.item].type==='weapon'&&distance(q,l)<2.65))
  const candidates=armed.length?armed:this.spawns.filter(safe)
  const open=candidates.length?candidates:this.spawns.filter(q=>!this.carAt(q.x,q.z))
  const start=first&&!rivals.length&&safe(this.spawns[0])?this.spawns[0]:pick(open.length?open:this.spawns)
  Object.assign(p,start,{hp:100,armor:0,dead:false,shieldUntil:this.now+SHIELD,respawnAt:0,life:p.life+1,
   pitch:-.15,input:still(),jump:0,vault:null,vehicle:null,vy:0,vx:0,vz:0,tunnel:false,holstered:false,slot:0,
   bag:{},weapons:[null,null],reloadAt:0,nextShot:0,lastUse:0,lastInput:this.now,by:null,byTeam:null})
 }
 join(user,device='pc',team){
  const prev=this.players.get(user.id)
  if(prev?.connected)throw new Error('Tu cuenta ya está en la partida.')
  if(this.online.length>=MAX_PLAYERS)throw new Error('Sala completa. Vuelve en unos instantes.')
  this.rosterVersion++
  if(prev){
   if(prev.quit){
    // A voluntary exit ends the visit, but cannot skip the respawn countdown.
    prev.priorKills+=prev.kills;prev.priorDeaths+=prev.deaths
    prev.kills=prev.deaths=0;prev.joinedAt=this.now;prev.quit=false
   }
   // The current score has already been incremented in MongoDB. Retain the
   // original baseline during the reconnect window, even on a new device.
   prev.device=device
   this.setAvatar(prev,user.avatar)
   // During the reconnect grace period another driver may have parked
   // over the disconnected player's last position.
   if(!prev.dead&&!prev.tunnel&&this.carAt(prev.x,prev.z)){
    const c=this.cars.find(car=>carBlocks([car],prev.x,prev.z))
    const to=this.safeDoor(c)
    Object.assign(prev,to,{jump:0,vy:0,vx:0,vz:0,vault:null})
   }
   prev.connected=true;prev.leftAt=0;prev.input=still()
   return prev
  }
  const p={id:user.id,name:user.name,kills:0,deaths:0,life:0,connected:true,
   device,joinedAt:this.now,memberSince:user.memberSince??null,priorKills:user.kills??0,priorDeaths:user.deaths??0}
  this.setAvatar(p,user.avatar)
  if(team){
   this.streaks??=new Streaks()
   Object.assign(p,{team,streak:0,uavs:0,airstrikes:0})
  }
  this.spawn(p,true);this.players.set(p.id,p);this.emit('feed',{text:p.name+' ha entrado'})
  return p
 }
 disconnect(p){
  if(p.connected&&this.players.has(p.id))this.rosterVersion++
  if(p.vehicle)this.park(p,true)
  p.connected=false;p.leftAt=this.now;p.input=still()
 }
 leave(p,voluntary=false){
  if(!this.players.has(p.id))return
  if(p.vehicle)this.park(p,true)
  this.history?.leave(p,this.now)
  if(voluntary&&!p.team&&p.dead){p.quit=true;return}
  if(p.connected)this.rosterVersion++
  if(!p.dead)this.spill(p)
  this.players.delete(p.id)
  this.emit('feed',{text:p.name+' ha salido'})
 }
 input(p,v){
  if(!p.connected||p.dead||p.vault||!v||typeof v!=='object')return
  const {yaw,pitch,right,forward}=v
  if(![yaw,pitch,right,forward].every(Number.isFinite))return
  if(p.vehicle){
   p.input={right:clamp(right,-1,1),forward:clamp(forward,-1,1),brake:v.brake===true}
   p.lastInput=this.now
   return
  }
  p.yaw=yaw%(2*Math.PI);p.pitch=clamp(pitch,-1.45,1.45)
  p.input={yaw:p.yaw,pitch:p.pitch,right:clamp(right,-1,1),forward:clamp(forward,-1,1),aim:v.aim===true,run:v.run===true,firing:v.firing===true}
  p.lastInput=this.now
 }
 notice(p,text){this.tell(p.id,'notice',text)}
 carState({id,x,y,z,yaw}){
  return {id,x,y,z,yaw}
 }
 occupants(){
  return [...this.players.values()].filter(p=>!p.dead&&!p.vehicle&&p.connected).concat(this.traffic?.actors||[])
 }
 safeDoor(c,force=true){
  const to=exitPoint(c,this.cars,this.occupants())
  if(to||!force)return to
  return exitPoint(c,this.cars)||this.spawns.find(q=>!this.carAt(q.x,q.z))||this.spawns[0]
 }
 seat(p,c){
  Object.assign(p,{x:c.x,y:c.y,z:c.z,yaw:c.yaw-Math.PI,pitch:0,vx:0,vz:0,vy:0,jump:0,tunnel:false})
 }
 enter(p,id){
  const c=nearCar(this.cars,p)
  if(!c||c.id!==id)return this.notice(p,'Acércate a un coche libre')
  c.driver=p.id;p.vehicle=c;p.reloadAt=0;p.input=still()
  this.seat(p,c)
 }
 park(p,force=false){
  const c=p.vehicle
  if(!c)return
  if(!force&&Math.abs(c.speed)>1)return this.notice(p,'Frena para bajar del coche')
  const to=this.safeDoor(c,force)
  if(!to)return this.notice(p,'No hay sitio para bajar · Mueve el coche')
  c.speed=c.steer=0;c.driver=null
  Object.assign(p,{...to,vehicle:null,pitch:-.08,input:still()})
  // Idle cars cost no bandwidth between parking events. A reconnect
  // always gets the complete set from the room's welcome packet.
  this.emit('parked',this.carState(c))
 }
 take(p,id){
  const l=this.loot.get(id)
  if(!l||l.respawn||distance(l,p)>REACH||Math.abs(l.y-floorY(p))>1.3)return this.notice(p,'Objeto fuera de alcance')
  const dx=l.x-p.x,dy=l.y+.34-p.y-1.11,dz=l.z-p.z,len=Math.hypot(dx,dy,dz)
  if(len>.1&&rayLimit(p.x,p.y+1.11,p.z,dx/len,dy/len,dz/len,len)<len-.14)return this.notice(p,'Hay un obstáculo')
  const item=ITEMS[l.item],gun=item.type==='weapon'
  const slot=p.weapons.indexOf(null)
  if(gun&&slot<0)return this.notice(p,'Dos armas equipadas · Suelta una en el inventario')
  const amount=Math.min(l.count,Math.floor((CAPACITY-load(p)+.0001)/item.weight))
  if(amount<1)return this.notice(p,'Mochila llena · Abre el inventario')
  if(gun){
   p.weapons[slot]={id:l.item,mag:l.mag};p.slot=slot;p.holstered=false;p.reloadAt=0
  }else p.bag[l.item]=(p.bag[l.item]||0)+amount
  if(l.base){
   // A partial pickup leaves the remainder available until collected.
   l.full??=l.count
   l.count-=amount
   if(!l.count)l.respawn=this.now+(gun?43000:30000)
  }else if((l.count-=amount)<=0)this.loot.delete(id)
  this.version++;this.notice(p,item.name+(amount>1?' × '+amount:''))
 }
 consume(p,id,n){
  if((p.bag[id]-=n)===0)delete p.bag[id]
 }
 drop(p,v){
  if((v.slot===0||v.slot===1)&&p.weapons[v.slot]){
   const w=p.weapons[v.slot];this.addLoot(spot(p),w.id,1,w.mag)
   p.weapons[v.slot]=null
   if(v.slot===p.slot){p.slot=1-p.slot;p.reloadAt=0}
  }else if(typeof v.item==='string'&&Object.hasOwn(p.bag,v.item)){
   const n=Math.min(ITEMS[v.item].pack||1,p.bag[v.item])
   this.addLoot(spot(p),v.item,n);this.consume(p,v.item,n)
  }
 }
 use(p,id){
  if(typeof id!=='string'||!Object.hasOwn(p.bag,id)||this.now<p.lastUse+500)return
  const item=ITEMS[id]
  if(item.type==='heal'){
   if(p.hp===100)return this.notice(p,'Salud completa')
   p.hp=Math.min(100,p.hp+item.value)
  }else if(item.type==='armor'){
   if(p.armor>=item.value)return this.notice(p,'Ya tienes esa protección o una mejor')
   p.armor=item.value
  }else return
  this.consume(p,id,1);p.lastUse=this.now
  this.notice(p,item.name+' · '+(item.type==='heal'?'Salud '+p.hp:'Protección '+p.armor))
 }
 action(p,v){
  if(!v||typeof v!=='object'||!p.connected||p.dead||p.vault)return
  if(p.vehicle){
   if(v.type==='exit')this.park(p)
   return
  }
  switch(v.type){
   case 'enter':return this.enter(p,v.id)
   case 'uav':case 'airstrike':
    if(p.team)this.streaks.activate(this,p,v)
    return
   case 'pickup':return this.take(p,v.id)
   case 'drop':return this.drop(p,v)
   case 'use':return this.use(p,v.item)
   case 'equip':
    if((v.slot===0||v.slot===1)&&p.weapons[v.slot]){
     p.slot=v.slot;p.holstered=false;p.reloadAt=0
    }
    break
   case 'holster':if(weapon(p)){p.holstered=!p.holstered;p.reloadAt=0}break
   case 'jump':{
    if(p.jump||p.vy)break
    // The client asks to jump. The server alone picks the wall and landing.
    const vault=planVault(p,(x,z)=>{
     for(const a of this.players.values())if(a!==p&&a.connected&&actorBlocks(a,x,z))return true
     return this.carAt(x,z)||this.traffic?.actors.some(a=>actorBlocks(a,x,z))
    })
    if(!vault){p.vy=4.62;break}
    p.vault=vault;p.input=still();p.vx=p.vz=0
    break
   }
   case 'reload':{
    const w=p.weapons[p.slot],a=ITEMS[w?.id]
    if(!a||p.holstered||w.mag===a.mag||p.reloadAt)return
    if(!p.bag[a.ammo])return this.notice(p,'Sin munición de reserva')
    p.reloadAt=this.now+a.reload;break
   }
   case 'fire':
    if(Number.isFinite(v.yaw)&&Number.isFinite(v.pitch)){
     p.yaw=v.yaw%(2*Math.PI);p.pitch=clamp(v.pitch,-1.45,1.45)
     this.fire(p)
    }
  }
 }
 spill(p){
  let angle=p.yaw
  const next=()=>p.tunnel?{x:p.x,y:floorY(p),z:p.z}:spot(p,.84,angle+=2.4)
  for(const w of p.weapons)if(w)this.addLoot(next(),w.id,1,w.mag)
  for(const [id,n] of Object.entries(p.bag))this.addLoot(next(),id,n)
  if(p.armor>=55)this.addLoot(next(),p.armor===80?'plate':'vest')
  p.armor=0;p.bag={};p.weapons=[null,null];p.reloadAt=0;p.input=still()
 }
 runOver(driver,target,amount){
  if(this.players.get(target.id)===target){
   if(!this.damage(target,driver,'vehicle',driver.life,amount))return
  }else{
   target.hp=Math.max(0,target.hp-amount)
   if(!target.hp)this.traffic.kill(target.id)
   else this.traffic.panic(driver.x,driver.z)
  }
  this.emit('impact',{id:driver.id,x:target.x,z:target.z,damage:amount,dead:target.dead})
 }
 damage(p,attacker,gun,life=attacker.life,impact=0){
  if(p.team&&(attacker.team===p.team||!p.connected))return false
  if(p.dead||this.now<p.shieldUntil)return false
  const bite=gun==='dogs'
  const damage=gun==='vehicle'?impact:gun==='airstrike'?100:bite?(p.armor?50:100):100-p.armor
  if(gun!=='vehicle')p.armor=bite&&p.armor>=55?Math.floor(p.armor/2):0
  p.hp=Math.max(0,p.hp-damage)
  this.tell(p.id,'wound',{by:attacker.name,damage,weapon:gun})
  if(p.hp>0)return true
  if(p.vehicle)this.park(p,true)
  // Keep the body and dropped items on the side reached at impact.
  if(p.vault){
   const v=p.vault,d=v.elapsed<v.duration/2?-v.start:v.end
   p.x=v.x+v.nx*d;p.z=v.z+v.nz*d;p.y=floorY(p)
   p.jump=0;p.vault=null
  }
  p.dead=true;p.respawnAt=this.now+RESPAWN;p.deaths++;attacker.kills++
  p.by=attacker.name;p.byTeam=attacker.team??null
  if(p.team){
   p.streak=0
   this.streaks.award(this,attacker,life)
  }
  this.rosterVersion++
  this.spill(p)
  this.record(p.id,0,1);this.record(attacker.id,1,0)
  this.history?.kill(attacker,p,gun,this.now)
  this.emit('feed',{killer:p.by,killerId:attacker.id,killerTeam:p.byTeam,
   victim:p.name,victimId:p.id,victimTeam:p.team??null,weapon:gun})
  return true
 }
 fire(p){
  const w=p.weapons[p.slot]
  if(!w||p.dead||p.vault||p.vehicle||p.holstered||p.reloadAt||p.nextShot>this.now||!w.mag)return
  const g=ITEMS[w.id]
  p.shieldUntil=0;p.nextShot=this.now+g.interval;w.mag--
  const o={x:p.x,y:p.y+1.62,z:p.z}
  const actors=this.traffic?.actors||[]
  const pack=this.streaks?.packs.get(p.team==='blue'?'red':'blue')
  let hit=false,kill=false,mainEnd
  const targets=new Set()
  const pellets=w.id==='shotgun'?7:1
  for(let i=0;i<pellets;i++){
   const spread=i===0?0:p.input.aim?.033:.064
   const yaw=p.yaw+spread*Math.cos(i*Math.PI/3),pitch=p.pitch+spread*Math.sin(i*Math.PI/3)
   const d={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
   let t=rayLimit(o.x,o.y,o.z,d.x,d.y,d.z,g.range),target=null
   for(const c of this.cars){
    if((c.x-o.x)**2+(c.z-o.z)**2<(t+2.5)**2)t=hitCar(o,d,c,t)
   }
   for(const a of [...this.players.values(),...actors]){
    if(a===p||a.dead||(p.team&&(a.team===p.team||!a.connected)))continue
    let l=hitDistance(o,d,a,a.car?1.39:a.vehicle?.59:.316,a.car?1.47:a.vehicle?1.42:PLAYER_HEIGHT)
    if(l<t){t=l;target=a}
   }
   if(pack)for(const dog of pack.dogs){
    const l=hitDistance(o,d,dog,.42,.94)
    if(l<t){t=l;target=dog}
   }
   if(i===0)mainEnd={endX:o.x+t*d.x,endY:o.y+t*d.y,endZ:o.z+t*d.z}
   if(target&&!target.car)targets.add(target)
  }
  for(const q of targets){
   if(this.players.get(q.id)===q){
    if(this.damage(q,p,w.id)){hit=true;kill||=q.dead}
    else this.notice(p,'Protección de reaparición')
   }else if(pack?.kill(q)||this.traffic?.kill(q.id))hit=true
  }
  this.traffic?.panic(p.x,p.z)
  this.emit('shot',{id:p.id,weapon:w.id,...o,...mainEnd,hit,kill})
 }
 step(dt,now){
  this.now=now
  for(const l of this.loot.values()){
   if(l.expires&&now>=l.expires){this.loot.delete(l.id);this.version++}
   if(l.respawn&&now>=l.respawn){l.respawn=0;l.count=l.full;this.version++}
  }
  const active=[]
  for(const p of this.players.values()){
   if(!p.connected&&now-p.leftAt>=25000){this.leave(p);continue}
   if(p.dead){
    if(p.connected&&now>=p.respawnAt)this.spawn(p)
    continue
   }
   if(now-p.lastInput>400)p.input=p.vehicle?{...still(),brake:true}:still()
   if(p.vehicle){
    drive(p.vehicle,p.input,dt,this.cars,this.occupants(),(target,amount)=>this.runOver(p,target,amount))
    this.seat(p,p.vehicle)
   }else integrate(p,p.input,dt,p.tunnel?null:this.carAt)
   if(p.reloadAt&&now>=p.reloadAt){
    const w=p.weapons[p.slot]
    if(w){
     const g=ITEMS[w.id],n=Math.min(p.bag[g.ammo]||0,g.mag-w.mag)
     if(n){w.mag+=n;this.consume(p,g.ammo,n)}
    }
    p.reloadAt=0
   }
   if(p.input.firing&&ITEMS[weapon(p)]?.auto)this.fire(p)
   if(p.connected)active.push(p)
  }
  if(active.length)this.traffic?.step(dt,active)
  this.streaks?.step(this,dt)
 }
 publicState(p,includeAvatar=false){
  const pose=vaultPose(p)
  return {id:p.id,name:p.name,...(p.team&&{team:p.team}),x:round(p.x),y:round(p.y),z:round(p.z),yaw:round(p.yaw),pitch:round(p.pitch),weapon:p.holstered||p.vehicle?null:weapon(p),
   ...(p.vehicle&&{vehicle:p.vehicle.id,speed:round(p.vehicle.speed),steer:round(p.vehicle.steer)}),
   ...(pose&&{vault:round(pose.progress),gap:round(pose.distance),ledge:round(pose.top-p.y)}),
   ...(p.input.aim&&!p.reloadAt&&{aim:1}),
   ...(p.avatarCode&&{avatarCode:p.avatarCode}),...(includeAvatar&&p.avatar&&{avatar:p.avatar}),
   jump:round(p.jump),armor:p.armor,dead:p.dead,shield:Math.max(0,p.shieldUntil-this.now),kills:p.kills,deaths:p.deaths,connected:p.connected}
 }
 privateState(p,includeAvatar=false){
  return {...this.publicState(p,includeAvatar),yaw:p.yaw,pitch:p.pitch,life:p.life,hp:p.hp,by:p.by,byTeam:p.byTeam,slot:p.slot,weapons:p.weapons,bag:p.bag,
   ...(p.team&&{streak:p.streak,uavs:p.uavs,airstrikes:p.airstrikes,uav:Math.max(0,this.streaks.uavUntil[p.team]-this.now)}),
   weight:load(p),reload:Math.max(0,p.reloadAt-this.now),respawn:Math.max(0,p.respawnAt-this.now),
   ...(p.vault&&{crossing:{...p.vault}}),jump:p.jump,vy:p.vy,vx:p.vx,vz:p.vz,tunnel:p.tunnel,holstered:p.holstered}
 }
}
