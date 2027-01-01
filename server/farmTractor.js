import {newTractor} from '../shared/jules.js'
import {recoverySpace} from '../shared/driving.js'
import {furrows,farmLabels} from '../shared/navaRows.js'
import {navaPlotAt,canFarmNava,navaPlots,navaWorkExit,navaHeight,workPlotAt} from '../shared/nava.js'
import {canMove} from '../shared/physics.js'
import {placeAtTable} from './barTable.js'

// El cierre que cobra la labor solo vive en esta partida. Al volver,
// la parcela, su revisión y el equipo vuelven a validarse antes de montar.
function progress({action,choice,rev,marks,done,car:{x,z,yaw}}){
 return {action,choice,rev,marks,done,position:{x,z,yaw}}
}
export function pausedWork(p){
 const paused={...p.farmPaused},run=p.farmWork
 if(run&&!run.saving)paused[run.plot]=progress(run)
 return Object.keys(paused).length?paused:null
}

export class FieldWork{
 constructor(match){
  this.match=match
  this.serial=0
 }
 exit(p,plot){
  const m=this.match,at=navaWorkExit(plot),actors=m.occupants().filter(a=>a!==p)
  // Si alguien aparcó en la rodada, buscar un hueco libre junto a ella
  // sin sacar al agricultor del alcance de la siguiente labor.
  for(let r=0;r<=4.5;r+=.9)for(let i=0;i<(r?12:1);i++){
   const x=at.x+r*Math.sin(i*Math.PI/6),z=at.z-r*Math.cos(i*Math.PI/6)
   if(!canMove(at,x,z)||m.carAt(x,z)||actors.some(a=>Math.hypot(a.x-x,a.z-z)<.85))continue
   placeAtTable(p,{x,z,y:navaHeight(x,z),yaw:at.yaw,pitch:-.08,deck:null,vault:null,tunnel:false})
   return
  }
 }
 stepPass(p){
  const {plot,until}=p.farmPass
  // Una pasada no inmoviliza al jugador. Si se marcha no lo traemos
  // de vuelta, aunque la maquinaria termine su trabajo normalmente.
  const t=workPlotAt(p.x,p.z)
  if(p.connected&&!p.vehicle&&!p.cinematic&&!p.trading&&!p.vault&&!this.match.missionFor(p)&&
    t?.id===plot&&canFarmNava(p,plot)){
   if(this.match.now<until)return
   this.exit(p,t)
  }
  delete p.farmPass
 }
 start(p,t,plan,rev,began,finish){
  const m=this.match,grid=furrows(t),model=plan.field.model
  const {action,choice}=plan,plot=t.id
  const old=p.farmPaused?.[plot]
  const resume=old?.rev===rev&&old.action===action&&old.choice===choice&&old.marks.length===grid.cols
  const marks=resume?old.marks:Array(grid.cols).fill(0)
  const done=resume?old.done:0
  const actors=m.occupants().filter(a=>a!==p)
  const lane=marks.findIndex(bits=>bits!==(1<<grid.rows)-1)
  const spots=[]
  const at=resume&&old.position
  if(at&&navaPlotAt(at.x,at.z)?.id===plot)spots.push(at)
  for(let i=0;i<grid.cols;i++)for(let end=0;end<2;end++){
   const col=(lane+i)%grid.cols,fromNorth=(col+end)%2
   spots.push({x:grid.x+col*grid.dx,z:fromNorth?t.z+8:t.z+t.depth-8,yaw:fromNorth?0:Math.PI})
  }
  for(const spot of spots){
   const car=newTractor('labor-'+ ++this.serial,spot)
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
  if(run&&!run.saving&&canFarmNava(p,run.plot)){
   ;(p.farmPaused??={})[run.plot]=progress(run)
   this.match.notice(p,'Labor en pausa · Elige la misma labor para continuar')
  }
 }
 step(p){
  const run=p.farmWork
  if(run.saving)return
  if(!canFarmNava(p,run.plot))return this.match.park(p,true)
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
  let message,completed=false
  try{
   const result=await run.finish(run)
   completed=!result.error
   message=result.error||farmLabels[run.action]+' · Labor terminada en '+run.plot
  }catch{
   message='No se pudo confirmar la labor. Comprueba la parcela.'
  }
  if(p.farmWork!==run)return
  this.match.park(p,true)
  if(completed&&!p.vehicle&&canFarmNava(p,run.plot))this.exit(p,navaPlots.find(t=>t.id===run.plot))
  this.match.notice(p,message)
 }
}
