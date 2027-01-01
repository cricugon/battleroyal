import {atBuilder,builderEntry,filmMs} from '../shared/builder.js'
import {ground} from '../world.js'
import {still} from '../shared/motion.js'
import {freeze} from './missions.js'

export class BuilderLesson{
 constructor(match){this.match=match}
 start(p,started){
  const m=this.match,entry=builderEntry(p.homePlot)
  if(!entry||!p.connected||p.trading||p.cinematic||p.vegaBusy||p.builderDone||
   m.duel||m.missionFor(p)||m.publicCoins?.savingBuilder?.has(p.id)||
   !atBuilder(p,{...entry,y:ground(entry.x,entry.z)}))return
  p.builderRun={kind:'builder',phase:'intro',plot:p.homePlot,started:started??m.now,since:m.now}
  freeze(p)
 }
 step(p){
  const run=p.builderRun
  if(p.homePlot!==run.plot)return this.release(p)
  if(this.match.now-run.since>=filmMs)this.skip(p)
 }
 skip(p){
  const run=p.builderRun,m=this.match
  if(!run)return
  this.release(p)
  if(p.homePlot===run.plot)m.publicCoins?.mission(p,Math.max(1,m.now-run.started),'builder',run.plot)
 }
 release(p,death=false){
  if(!p.builderRun)return
  if(death)p.retryMission={kind:'builder',started:p.builderRun.started,plot:p.builderRun.plot}
  delete p.builderRun
  p.cinematic=false
  p.input=still()
 }
 restart(p,started){
  const {plot}=p.retryMission
  delete p.retryMission
  if(p.homePlot!==plot||p.builderDone)return
  const entry=builderEntry(plot)
  Object.assign(p,entry,{pitch:0,y:ground(entry.x,entry.z)})
  this.start(p,started)
 }
}
