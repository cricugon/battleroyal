import {freeze} from './missions.js'
import {still} from '../shared/motion.js'
import {pigLines,taskMs} from '../shared/josua.js'
import {josuaStart,demoPen,pigPens,nearPigBarn} from '../shared/pigBarn.js'
import {besideJosua,atStation,areaLabel} from '../shared/pigVisit.js'
import {PIG_AREA} from '../shared/pigCare.js'

const unavailable={error:'Acércate a Josua a pie, dentro de la nave.'}
const failure='No se ha podido confirmar. Vuelve a consultar tu corral.'
const ready=p=>p.connected&&!p.cinematic&&!p.dead&&!p.team&&!p.bot&&!p.trading
function change(p,phase,now){
 Object.assign(p.pigRun,{phase,since:now})
 if(pigLines[phase]||phase==='task')freeze(p)
 else{
  p.cinematic=false
  p.input=still()
 }
}

export class PigLesson{
 constructor(match){this.match=match}
 sync(p,user){
  if(p.team||p.bot)return
  if(user.pigPen)p.pigPen=user.pigPen
 }
 remember(p,farm){
  if(!farm)return
  // Una lectura periódica puede terminar después de una compra.
  if(p.pigFarm&&p.pigFarm.rev>farm.rev)return
  if(farm.lost&&p.pigFarm?.lost!==farm.lost)this.match.notice(p,'Cuatro días sin atender el corral · Has perdido '+farm.lost+(farm.lost===1?' gorrino.':' gorrinos.'))
  p.pigPen=farm.id
  p.pigFarm=farm
 }
 start(p,started){
  const m=this.match
  if(!this.store||!ready(p)||!besideJosua(p)||p.vegaBusy||p.pigPen||!p.navaOwned?.length||m.missionFor(p))return
  p.pigRun={kind:'pigs',started:started??m.now,pen:0,index:0}
  change(p,'intro',m.now)
 }
 restart(p,started){
  delete p.retryMission
  if(p.pigPen||!p.navaOwned?.length)return
  Object.assign(p,{x:josuaStart.x,z:josuaStart.z-1.6,y:josuaStart.y,yaw:josuaStart.yaw,pitch:0})
  this.start(p,started)
 }
 release(p,death=false){
  if(!p.pigRun)return
  if(death&&!p.pigRun.pen)p.retryMission={kind:'pigs',started:p.pigRun.started}
  delete p.pigRun
  p.cinematic=false
  p.input=still()
 }
 skip(p){
  const phase=p.pigRun?.phase
  if(pigLines[phase])change(p,phase==='intro'?'work':'offer',this.match.now)
 }
 act(p,index,rev){
  const m=this.match,run=p.pigRun
  if(!this.store||!ready(p)||p.vegaBusy||p.savingPigs)return
  if(run?.phase==='return'){
   if(besideJosua(p)&&p.navaOwned?.length)change(p,'finish',m.now)
   return
  }
  if(!Number.isInteger(index)||index<0||index>=4)return
  if(run){
   if(run.phase!=='work'||run.index!==index||!p.navaOwned?.length||!atStation(p,demoPen.tasks[index]))return
  }else{
   const farm=p.pigFarm,pen=pigPens[p.pigPen-1]
   if(!farm||p.pigPen!==farm.id||!atStation(p,pen?.tasks[index])||m.missionFor(p))return
   if(!farm.count||farm.mask&(1<<index)||rev!==farm.rev)return m.notice(p,'Revisa las tareas que quedan en tu corral.')
   p.pigRun={kind:'pigs',pen:pen.id,started:m.now,index,rev}
  }
  change(p,'task',m.now)
 }
 step(p){
  const run=p.pigRun,m=this.match
  if(!run||p.savingPigs)return
  if(!run.pen&&(!p.navaOwned?.length||p.pigPen)){
   this.release(p)
   if(!p.pigPen)m.notice(p,'Necesitas una parcela de la Nava para hacer la lección.')
   return
  }
  const elapsed=m.now-run.since
  if(pigLines[run.phase]&&elapsed>=pigLines[run.phase].at(-1)[1]*1000)return this.skip(p)
  if(run.phase!=='task'||elapsed<taskMs)return
  if(run.pen)return this.saveTask(p,run)
  run.index++
  change(p,run.index===4?'return':'work',m.now)
 }
 async saveTask(p,run){
  const m=this.match
  const valid=()=>p.connected&&m.players.get(p.id)===p&&run===p.pigRun&&p.pigPen===run.pen&&
   atStation(p,pigPens[run.pen-1]?.tasks[run.index])
  p.savingPigs=true
  try{
   if(!valid())return
   const r=await this.store.care(p,run.index,run.rev,valid)
   this.remember(p,r.farm)
   if(r.produced)m.publicCoins?.work?.(p,'pigs',r.produced/PIG_AREA)
   if(!p.connected||m.players.get(p.id)!==p)return
   if(r.error)m.notice(p,r.error)
   else if(r.produced)m.notice(p,'Faena terminada · Purín para '+areaLabel(r.produced)+' en tus reservas.')
  }catch{if(p.connected)m.notice(p,failure)}
  finally{
   delete p.savingPigs
   if(p.pigRun===run)this.release(p)
  }
 }
 async yard(p){
  const m=this.match
  if(!this.store||!nearPigBarn(p.x,p.z)||p.readingPens||m.now<(p.nextPens??0))return {}
  p.readingPens=true
  p.nextPens=m.now+1500
  try{
   const [pens,status]=await Promise.all([this.store.list(m.now),p.pigPen&&this.store.info(p)])
   this.remember(p,status?.farm)
   return {pens}
  }finally{delete p.readingPens}
 }
 async trade(p,q){
  const m=this.match,run=p.pigRun
  const valid=()=>ready(p)&&besideJosua(p)&&m.players.get(p.id)===p&&p.pigRun===run&&!p.savingPigs
  if(!this.store||!valid())return unavailable
  if(q.op==='decline'&&run?.phase==='offer'){
   this.release(p)
   return {declined:true}
  }
  if(run?.phase==='offer'&&q.op==='accept'&&!p.pigPen&&p.navaOwned?.length){
   const r=await this.store.accept(p,run.started,()=>valid()&&!!p.navaOwned?.length)
   const current=m.players.get(p.id)
   if(r.farm&&current){
    this.remember(current,r.farm)
    if(current.pigRun===run)this.release(current)
   }
   if(!r.error&&r.reward)m.tell(p.id,'missionResult',r.reward)
   return r
  }
  if(!p.pigPen||m.missionFor(p))return unavailable
  let r
  if(q.op==='info')r=await this.store.info(p)
  else if(q.op==='buy')r=await this.store.buy(p,q.quantity,q.rev,valid)
  else return unavailable
  this.remember(p,r.farm)
  return r
 }
}
