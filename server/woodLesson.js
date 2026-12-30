import {createCar} from '../shared/crayfish.js'
import {START,TREE_VIEW} from '../shared/birdSite.js'
import {atAxel,onFoot} from '../shared/birds.js'
import {saleFirst} from '../shared/birdSales.js'
import {groves,inVega,vegaEntry} from '../shared/vega.js'
import {nearPoplar,visiblePoplars,treeHits,treeLimit,HITS_PER_TREE,CHOP_MS,HIT_MS,SAW_MS,SAW_HIT_MS} from '../shared/poplar.js'
import {woodStock} from '../shared/woodStore.js'
import {woodSaleMs} from '../shared/woodSale.js'
import {logSpace} from '../shared/catalog.js'
import {restoreTruck} from './woodTruck.js'
import {GOAL,gap,destination,entrance,filmMs,freeChopError,cuttingTool} from '../shared/woodLesson.js'
import {DEMO,GOAL as penGate,canLearn,filmMs as henMs} from '../shared/henLesson.js'
import {coopTask} from '../shared/coop.js'
import {stationAt} from '../shared/henVisit.js'
import {crayfish,freeze} from './missions.js'
import {recoverySpace} from '../shared/driving.js'
import {still} from '../shared/motion.js'
import {lowered} from '../shared/stance.js'

const driving=p=>p.vehicle===p.woodCar&&p.vehicle?.driver===p.id
const available=p=>onFoot(p)&&p.connected&&!p.trading&&!p.cinematic&&!p.vegaBusy&&!p.kartTrial
const usingSaw=p=>!p.woodRun&&cuttingTool(p)==='chainsaw'
const duration=run=>run?.kind==='hens'?henMs(run.phase):filmMs(run?.phase)

export class WoodLesson{
 constructor(match){
  this.match=match
  this.serial=0
  this.trees={}
  this.cabins={}
  this.busy=new Set()
 }
 sync(p,user){
  if(p.team||p.bot)return
  p.cabins=this.cabins
  const stock=woodStock(user.wood)
  if(!p.wood||stock.rev>=p.wood.rev)p.wood=stock
  this.match.fleet?.resume(p,user)
  if(p.wood.trailer)restoreTruck(this.match,p)
  if(user.woodDone)p.woodDone=true
  if(user.hensDone)p.hensDone=true
  if(user.lynxBaitMadeAt)p.lynxBaitMadeAt=Math.max(p.lynxBaitMadeAt??0,user.lynxBaitMadeAt)
  if(user.axe)p.axe=true
  if(user.chainsaw)p.chainsaw=true
  if(user.woodTool&&!p.woodToolPending)p.woodTool=user.woodTool
  p.woodTool=cuttingTool(p)
 }
 snapshot(p){
  if(p.bot||p.team)return
  const state={}
  if(p.wood?.rev||p.wood?.bench||p.wood?.logs||p.wood?.trailer||p.birdsDone)state.wood=p.wood
  if(state.wood?.bench)state.woodLevel=p.level??1
  if(p.woodDone)state.woodDone=true
  if(p.hensDone)state.hensDone=true
  if(this.match.publicCoins?.savingWood?.has(p.id))state.woodSaving=true
  if(p.axe)state.axe=true
  if(p.chainsaw)state.chainsaw=true
  if(p.axe||p.chainsaw)state.woodTool=cuttingTool(p)
  if(p.woodToolPending)state.woodToolPending=true
  if(p.woodRun)state.mission={...p.woodRun}
  if(p.woodSale)state.mission=p.woodSale
  if(p.swing)state.swing=p.swing
  if(p.chop&&this.match.now-p.chop.at<2300)state.chop=p.chop
  if(this.busy.has(p.id))state.woodPending=true
  return state
 }
 start(p,started,kind='wood'){
  const m=this.match,hens=kind==='hens'
  if(hens?!canLearn(p):p.woodDone||!p.birdsDone)return
  if(m.publicCoins?.savingWood?.has(p.id)||!atAxel(p)||started==null&&saleFirst(p,m.now)||
   !p.connected||p.trading||p.vegaBusy||p.cinematic||
   m.missionFor(p)||m.birds.pending.has(p.id)||this.busy.has(p.id))return
  if(m.blessed(p))return m.warnBlessed(p)
  const car={...createCar('ribera-'+kind+'-'+ ++this.serial),owner:p.id,woodTrip:true,harinaRoute:false,nico:false}
  const actors=m.occupants()
  const spot=Array.from(crayfish.parking()).find(s=>recoverySpace({...car,...s},m.cars,actors))
  if(!spot)return m.notice(p,'No queda sitio para el Ribera junto al parque.')
  Object.assign(car,spot)
  m.cars.push(car)
  p.woodRun={kind,carId:car.id,started:started??m.now,...(hens?{index:0}:{cut:0}),park:spot}
  p.woodCar=car
  this.phase(p,'intro')
 }
 phase(p,phase){
  const m=this.match,run=p.woodRun,car=p.woodCar
  Object.assign(run,{phase,since:m.now})
  delete run.skip
  delete run.rideAt
  if(duration(run)){
   freeze(p)
   car.speed=car.steer=0
  }else p.cinematic=false
  const nico=['travel','drive','return','home'].includes(phase)
  if(phase==='intro'||car.nico!==nico){
   car.nico=nico
   m.emit('parked',m.carState(car))
  }
 }
 skip(p){
  if(p.woodSale)return this.release(p)
  if(duration(p.woodRun))p.woodRun.skip=true
 }
 // Esta práctica solo avanza el guion. No usa el inventario ni escribe
 // en la explotación del jugador, incluso si ya tiene gallinas.
 henTask(p,index){
  const run=p.woodRun
  if(run?.kind!=='hens'||run.phase!=='work'||index!==run.index||
   !available(p)||stationAt(run.demo,p)!==index||Math.abs(p.y)>.6)return
  this.phase(p,'task')
 }
 canTravel(p,to){
  if(!p.woodRun||!driving(p))return false
  return to==='vega'&&p.woodRun.phase==='travel'||to==='town'&&p.woodRun.phase==='return'
 }
 recover(p){
  if(!driving(p))return
  const m=this.match,car=p.woodCar
  if(!inVega(car.x,car.z))return m.missionCars.recover(p,p.woodRun,car)
  if(Math.abs(car.speed)>1||m.now-car.recoveredAt<5000)return m.notice(p,'Frena y espera para recolocar el coche.')
  for(const dz of [0,4,-4,7,-7]){
   const at={x:vegaEntry.x,y:0,z:car.z+dz,yaw:p.woodRun.phase==='return'?0:Math.PI,speed:0,steer:0}
   if(!recoverySpace({...car,...at},m.cars,m.occupants()))continue
   Object.assign(car,at,{recoveredAt:m.now})
   p.input=still()
   m.seat(p,car)
   return m.notice(p,'Ribera recolocado')
  }
  m.notice(p,'No hay sitio libre cerca.')
 }
 canChop(p){
  if(!available(p)||lowered(p)||p.woodToolPending||this.busy.has(p.id))return false
  if(p.woodRun)return p.woodRun.phase==='cut'&&!p.woodRun.readyAt
  return !this.match.missionFor(p)&&!freeChopError(p)
 }
 // Una sola pareja por intento. Preferimos los tocones junto a la entrada
 // y no reemplazamos un tronco parcialmente talado ni sus golpes públicos.
 ensurePractice(run){
  if(run.practice||run.cut>=GOAL)return
  const grove=groves.find(g=>g.gateZ===run.goal?.z)
  if(!grove)return
  const now=this.match.now
  let needed=GOAL-run.cut
  for(const tree of grove.trees){
   needed-=HITS_PER_TREE-treeHits(this.trees[tree.id],now)
   if(needed<=0)return
  }
  const pair=grove.trees.filter(t=>treeHits(this.trees[t.id],now)===HITS_PER_TREE)
   .sort((a,b)=>gap(a,run.goal)-gap(b,run.goal)).slice(0,2)
  run.practice=Object.fromEntries(pair.map(t=>[t.id,{hits:0}]))
 }
 // Solo al entrar en la sala. El resto del tiempo se envía un único
 // cambio por golpe. No hay temporizadores ni tráfico por cada rebrote.
 treeChanges(now){
  const changes={}
  for(const id in this.trees)if(treeHits(this.trees[id],now))changes[id]=this.trees[id]
  return changes
 }
 target(p){
  return nearPoplar(p,visiblePoplars(this.trees,p.woodRun),this.match.now,!!p.woodRun)
 }
 roomForCut(p,tree){
  if(p.woodRun)return true
  const needed=usingSaw(p)?treeLimit(tree)-treeHits(this.trees[tree.id],this.match.now):1
  if(logSpace(p)>=needed)return true
  this.match.notice(p,'Necesitas '+needed+' kg libres. Deja leña en el remolque o en tu leñero.')
  return false
 }
 chop(p){
  const m=this.match
  if(!this.bank||p.swing||!this.canChop(p))return
  const tree=this.target(p)
  if(!tree)return m.notice(p,p.woodRun?'Acércate y mira hacia el tronco de un chopo.':'Acércate al árbol y mira hacia el tronco.')
  if(!this.roomForCut(p,tree))return
  p.swing={id:tree.id,since:m.now,...(usingSaw(p)&&{chainsaw:true})}
  p.reloadAt=0
  p.input.firing=false
 }
 async strike(p,swing){
  const m=this.match,run=p.woodRun
  if(!this.canChop(p)||!!swing.chainsaw!==usingSaw(p))return
  const tree=this.target(p)
  if(!tree||tree.id!==swing.id||!this.roomForCut(p,tree))return
  this.busy.add(p.id)
  const at=m.now,yaw=p.yaw,practice=run?.practice?.[swing.id],gift=run?.cut===GOAL-1
  try{
   const result=swing.chainsaw?await this.bank.saw(swing.id,p.id,at,yaw):practice
    ?await this.bank.practiceHit(p.id,run.started+'-'+run.carId+'-'+run.cut,gift)
    :await this.bank.hit(swing.id,p.id,at,yaw,gift)
   const wood=swing.chainsaw?result?.wood:result
   if(!wood)return m.notice(p,'Ese árbol ya ha caído.')
   if(wood.rev>=(p.wood?.rev??0))p.wood=wood
   if(p.dead||!p.connected||m.players.get(p.id)!==p)return
   p.chop={id:swing.id,at,...(swing.chainsaw&&{chainsaw:true,amount:result.amount})}
   if(run&&run===p.woodRun&&run.phase==='cut'){
    if(practice)run.practice={...run.practice,[swing.id]:{hits:practice.hits+1,at,yaw}}
    run.cut++
    if(run.cut===GOAL)run.readyAt=Math.max(swing.since+CHOP_MS+2850,m.now+1200)
   }
  }catch{m.notice(p,'No se pudo confirmar el golpe. Vuelve a acercarte al tronco.')}
  finally{this.busy.delete(p.id)}
 }
 crafted(p,kind){
  if(kind==='rack'&&p.woodRun?.phase==='craft'&&p.connected&&!p.dead)this.phase(p,'made')
 }
 step(p){
  const m=this.match,s=p.swing
  if(p.woodSale){
   if(m.now-p.woodSale.since>=woodSaleMs(p.woodSale))this.release(p)
   return
  }
  if(s){
   if(m.now-s.since>=(s.chainsaw?SAW_HIT_MS:HIT_MS)&&!s.hit){s.hit=true;this.strike(p,s)}
   if(m.now-s.since>=(s.chainsaw?SAW_MS:CHOP_MS))delete p.swing
  }
  const run=p.woodRun,car=p.woodCar
  if(!run)return
  if(!run.skip&&m.now-run.since<duration(run))return
  const hens=run.kind==='hens'
  switch(run.phase){
   case 'intro':
    p.yaw=Math.atan2(p.x-car.x,p.z-car.z)
    p.pitch=-.06
    return this.phase(p,'travel')
   case 'travel':
    if(!driving(p))return
    run.rideAt??=m.now
    if(inVega(car.x,car.z)){
     if(hens)Object.assign(run,{goal:penGate,demo:DEMO})
     else run.goal=destination(this.trees,m.now,vegaEntry)
     this.phase(p,'drive')
    }
    return
   case 'drive':{
    if(hens){
     if(available(p)&&gap(car,run.goal)<14&&gap(p,run.goal)<=1.32)this.phase(p,'lesson')
     return
    }
    const g=groves.find(g=>gap(car,entrance(g))<12)
    if(!g||p.vehicle||!available(p)||gap(p,entrance(g))>4.5)return
    run.goal=entrance(g)
    this.ensurePractice(run)
    return this.phase(p,'lesson')
   }
   case 'task':
    run.index++
    return this.phase(p,['water','eggs','made'][run.index-1])
   case 'lesson':case 'water':case 'eggs':
    if(hens){
     const point=coopTask(run.demo,run.index)
     p.yaw=Math.atan2(p.x-point.x,p.z-point.z)
     p.pitch=-.27
     return this.phase(p,'work')
    }
    this.ensurePractice(run)
    p.yaw=Math.PI/2
    p.pitch=-.11
    return this.phase(p,'cut')
   case 'cut':
    if(!s&&!this.busy.has(p.id))this.ensurePractice(run)
    if(run.readyAt&&m.now>=run.readyAt&&!p.vehicle&&!p.vegaBusy&&!p.trading&&!p.vault&&!p.jump){
     delete run.practice
     this.phase(p,'gift')
    }
    return
   case 'gift':return this.phase(p,'craft')
   case 'made':
    // Desde los ponederos mira primero al portillo, no a una pared.
    p.yaw=hens?Math.atan2(p.x-penGate.x,p.z-penGate.z):Math.atan2(p.x-car.x,p.z-car.z)
    p.pitch=-.06
    return this.phase(p,'return')
   case 'return':
    if(!driving(p))return
    if(hens)delete run.demo
    run.rideAt??=m.now
    if(!inVega(p.x,p.z))this.phase(p,'home')
    return
   case 'home':
    if(driving(p)&&gap(car,run.park)<9&&Math.abs(car.speed)<1.8){
     run.delivered=m.now
     this.phase(p,'outro')
    }
    return
   case 'outro':
    this.release(p)
    Object.assign(p,TREE_VIEW)
    m.publicCoins?.mission(p,Math.max(1,run.delivered-run.started),run.kind)
  }
 }
 release(p,death=false){
  if(p.woodSale){
   delete p.woodSale
   p.cinematic=false
   p.input=still()
   return
  }
  if(!p.woodRun)return
  const m=this.match,car=p.woodCar
  if(p.vehicle===car)m.park(p,true)
  car.nico=false
  if(death){
   p.retryMission={kind:'wood',started:p.woodRun.started}
   if(p.woodRun.kind==='hens')p.retryMission.lesson='hens'
   m.missionCars.abandon(car)
  }else m.missionCars.remove(car)
  delete p.woodRun
  delete p.woodCar
  delete p.swing
  p.cinematic=false
 }
 restart(p,started){
  const kind=p.retryMission?.lesson??'wood'
  delete p.retryMission
  if((kind==='hens'?!canLearn(p):p.woodDone)||this.match.publicCoins?.savingWood?.has(p.id))return
  Object.assign(p,START,{deck:null,tunnel:false,jump:0,vy:0,vault:null,pitch:0})
  this.start(p,started,kind)
 }
}
