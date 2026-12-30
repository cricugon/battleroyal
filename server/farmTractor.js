import {newTractor} from '../shared/jules.js'
import {recoverySpace} from '../shared/driving.js'
import {furrows,farmLabels} from '../shared/navaRows.js'

export class FieldWork{
 constructor(match){
  this.match=match
  this.serial=0
 }
 start(p,t,plan,rev,began,finish){
  const m=this.match,grid=furrows(t),model=plan.field.model
  const {action,choice}=plan,plot=t.id
  const old=p.farmPaused?.[plot]
  const resume=old?.rev===rev&&old.action===action&&old.choice===choice
  const marks=resume?old.marks:Array(grid.cols).fill(0)
  const done=resume?old.done:0
  const actors=m.occupants().filter(a=>a!==p)
  const lane=marks.findIndex(bits=>bits!==(1<<grid.rows)-1)
  for(let i=0;i<grid.cols;i++)for(let end=0;end<2;end++){
   const col=(lane+i)%grid.cols,fromNorth=(col+end)%2
   const x=grid.x+col*grid.dx,z=fromNorth?t.z+8:t.z+t.depth-8
   const car=newTractor('labor-'+ ++this.serial,{x,z,yaw:fromNorth?0:Math.PI})
   car.farmPlot=plot
   car.farmModel=model
   car.farmTool=choice==='poultry'?'spreader':action
   car.owner=p.id
   if(!recoverySpace(car,m.cars,actors))continue
   m.cars.push(car)
   m.mount(p,car)
   if(p.vehicle!==car){
    m.missionCars.remove(car)
    break
   }
   p.farmWork={plot,action,choice,model,rev,marks,done,grid,car,began,finish,saving:false}
   if(old)delete p.farmPaused[plot]
   return
  }
  return 'Deja sitio para el tractor en los extremos de la parcela.'
 }
 snapshot(p){
  const {plot,action,model,marks,done,grid,saving}=p.farmWork
  return {plot,action,model,marks,done,total:grid.total,saving}
 }
 stop(p,car){
  const run=p.farmWork
  delete p.farmWork
  this.match.missionCars.remove(car)
  if(run?.done&&!run.saving&&p.navaOwned?.includes(run.plot)){
   const {plot,action,choice,rev,marks,done}=run
   ;(p.farmPaused??={})[plot]={action,choice,rev,marks,done}
   this.match.notice(p,'Labor en pausa · Elige la misma labor para seguir en esta partida')
  }
 }
 step(p){
  const run=p.farmWork
  if(run.saving)return
  if(!p.navaOwned?.includes(run.plot))return this.match.park(p,true)
  const {car,grid:g,marks}=run
  if(Math.abs(car.speed)<.12)return
  const u=(car.x-g.x)/g.dx,v=(car.z-g.z)/g.dz
  const i=Math.round(u),j=Math.round(v)
  if(i<0||j<0||i>=g.cols||j>=g.rows||Math.abs(i-u)>.36||Math.abs(j-v)>.42||marks[i]&(1<<j))return
  marks[i]|=1<<j
  if(++run.done<g.total)return
  run.saving=true
  return this.complete(p,run)
 }
 async complete(p,run){
  let message
  try{
   const result=await run.finish(run)
   message=result.error||farmLabels[run.action]+' · Labor terminada en '+run.plot
  }catch{
   message='No se pudo confirmar la labor. Comprueba la parcela.'
  }
  if(p.farmWork!==run)return
  this.match.park(p,true)
  this.match.notice(p,message)
 }
}
