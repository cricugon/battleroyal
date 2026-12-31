import {boot,restoreLot} from './huntLots.js'
import {playerLocation,resumeLocation} from './playerLocation.js'
import {pausedWork} from './farmTractor.js'
import {canFarmNava} from '../shared/nava.js'

// Solo la sala pública puede escribir esta reserva. Ni el cliente ni las
// otras modalidades aportan cantidades, piezas ni cargadores.
function contents(p,lesson){
 if(p.dead)return null
 const loan=lesson?.owner===p&&lesson.loaned
 const weapons=loan?[loan.original,...p.weapons.slice(1)]:p.weapons
 const animal=!p.huntPermit&&p.hunt?.mode==='carry'?p.hunt.animal:null
 if(!animal&&!p.armor&&!p.fishBag?.length&&!p.gameBag?.length&&
  !weapons.some(Boolean)&&!Object.keys(p.bag).length)return null
 return {bag:p.bag,weapons,slot:loan?loan.slot:p.slot,gunSlot:p.gunSlot,
  holstered:loan?loan.holstered:p.holstered,armor:p.armor,plate:p.plate,
  ...(p.fishBag?.length&&{fishBag:p.fishBag}),
  ...(p.gameBag?.length&&{gameBag:p.gameBag.map(lot=>({...lot,boot}))}),
  ...(animal&&{animal,boot})}
}

export class Carried{
 constructor(match){
  this.match=match
  this.recent=new Map()
  this.pending=new Map()
  this.trades=new Map()
 }
 restore(p,user){
  const cached=this.recent.get(p.id)
  const row=cached&&cached.at>=(user.carried?.at??0)?cached:user.carried
  p.carriedAt=row?.at??0
  p.lastBag=JSON.stringify(row?.stock??null)
  p.lastSpot=JSON.stringify(row?.location??null)
  p.lastWork=JSON.stringify(row?.work??null)
  if(row?.work&&p.navaUnlocked){
   p.farmPaused=Object.fromEntries(Object.entries(structuredClone(row.work)).filter(([id])=>canFarmNava(p,id)))
  }
  if(row?.logsRev>p.wood?.rev)Object.assign(p.wood,{logs:0,rev:row.logsRev})
  resumeLocation(this.match,p,row?.location)
  if(!row?.stock)return
  const {animal,boot:origin,gameBag,...gear}=structuredClone(row.stock)
  Object.assign(p,gear)
  if(gameBag)p.gameBag=gameBag.map(restoreLot)
  if(animal){
   if(origin!==boot)animal.id=this.match.hunting.wild.nextId()
   p.hunt={mode:'carry',animal,started:this.match.now}
  }
  this.match.setUpgrades(p,user.storeUpgrades,user.disabledUpgrades)
 }
 save(p,quit=false,periodic=false){
  if(p.team||p.bot||p.trading&&!quit&&!p.dead)return
  const data=quit?'null':JSON.stringify(contents(p,this.match.huntMission))
  const logsRev=quit&&p.wood?.logs?p.wood.rev+1:0
  if(periodic&&!p.vehicle&&data===p.lastBag&&this.match.now<p.nextSpot)return
  const location=playerLocation(this.match,p)??null
  const place=JSON.stringify(location),work=JSON.stringify(quit?null:pausedWork(p))
  p.nextSpot=this.match.now+5000
  if(data===p.lastBag&&place===p.lastSpot&&work===p.lastWork&&!logsRev)return
  p.lastWork=work
  p.lastSpot=place
  p.lastBag=data
  const id=p.id,at=p.carriedAt=Math.max(Date.now(),(p.carriedAt??0)+1)
  const row={at,stock:JSON.parse(data),location,...(logsRev&&{logsRev})}
  if(work!=='null')row.work=JSON.parse(work)
  this.recent.set(id,row)
  if(!this.write)return
  // El ingreso puede haber leído Mongo justo antes de completarse el
  // guardado. Conservar brevemente la copia más reciente de esta sala.
  const previous=this.pending.get(id)??Promise.resolve()
  const task=previous.then(async()=>{
   for(let n=0;n<3;n++)try{
    await this.write(id,row)
    const timer=setTimeout(()=>{if(this.recent.get(id)===row)this.recent.delete(id)},60000)
    timer.unref()
    return
   }catch(error){
    if(n===2){
     console.error('No se pudo guardar la mochila',error.name)
     if(this.recent.get(id)===row)p.lastBag=undefined
    }
   }
  }).finally(()=>{if(this.pending.get(id)===task)this.pending.delete(id)})
  this.pending.set(id,task)
 }
 // Una venta o una retirada pueden estar a mitad de camino. La reserva
 // se toma después del recibo, sin copiar el lote apartado por la tienda.
 detach(p,quit){
  if(!p.trading)return this.save(p,quit)
  const {promise,resolve}=Promise.withResolvers()
  this.trades.set(p.id,promise)
  p.afterInventoryTrade=()=>{
   this.save(p,quit)
   this.trades.delete(p.id)
   resolve()
  }
 }
 async flush(){
  await Promise.all(this.trades.values())
  await Promise.all(this.pending.values())
 }
}
