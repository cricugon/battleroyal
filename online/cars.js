import {createCars,drive,carBlocks,carInBounds,garageBlocked,missionVehicle} from '../shared/driving.js'

// Keep the clock running on the monotonic timer even if the device's
// wall clock changes. The shortest reply is least affected by queuing.
export function stationClock(socket){
 let offset=Date.now()-performance.now(),best=Infinity,generation=0
 function sync(time){
  const token=++generation
  offset=time-performance.now();best=Infinity
  function sample(){
   if(token!==generation||!socket.connected)return
   const sent=performance.now()
   socket.timeout(2500).emit('clock',(err,now)=>{
    if(err||token!==generation||!Number.isFinite(now))return
    const rtt=performance.now()-sent
    if(rtt<best){best=rtt;offset=now-sent-rtt/2}
   })
  }
  sample()
  setTimeout(sample,600)
  setTimeout(sample,2000)
 }
 return {sync,now:()=>performance.now()+offset}
}

// Parked transforms are reliable events, shared by reference with the
// replay buffer. Only occupied cars need a per-frame driver snapshot.
export function onlineCars(duel=false){
 const cars=createCars(duel),targets=new Map()
 let parked=[],layout
 const blocked=(x,z)=>carBlocks(cars,x,z)
 function reconcile(stops){
  if(stops===layout)return
  layout=stops
  // El minimapa y la predicción comparten el array. Las repeticiones
  // conservan su propio inventario, incluso si ya se retiró la máquina.
  const previous=new Map(cars.map(c=>[c.id,c]))
  cars.splice(0,cars.length,...stops.map(stop=>previous.get(stop.id)||
   {...stop,car:true,driver:null,speed:0,steer:0}))
 }
 function reset(list){
  parked=list
  reconcile(list)
  targets.clear()
  for(const car of cars)Object.assign(car,{radioStartedAt:undefined,cargo:undefined},list.find(c=>c.id===car.id),{driver:null,speed:0,steer:0})
 }
 function park(data){
  if(data.removed)parked=parked.filter(c=>c.id!==data.id)
  else if((data.vespino||data.montero||data.woodTruck||missionVehicle(data))&&!parked.some(c=>c.id===data.id))parked=[...parked,data]
  else parked=parked.map(c=>c.id===data.id?data:c)
 }
 function sync(players,me,stops=parked,replay=false){
  reconcile(stops)
  targets.clear()
  // Solo el conductor dicta el rumbo. La mirada del copiloto pertenece
  // a su avatar, incluso cuando se queda solo en el Montero aparcado.
  let rider
  for(const p of players)if(p.vehicle){
   const state=p.id===me?.id?me:p
   if(state.copilot)rider=state
   else targets.set(p.vehicle,state)
  }
  for(const [i,c] of cars.entries()){
   const q=targets.get(c.id)
   c.riverOwner=stops[i].riverOwner
   c.harinaRoute=q?q.harinaRoute:stops[i].harinaRoute
   if(c.crayfish)c.nico=(q||stops[i]).nico
   if(c.sphinx)c.sphinxLoaded=!!(q?.sphinxLoaded??stops[i].sphinxLoaded)
   c.cargo=stops[i].cargo
   if(stops[i].vespino){
    c.vespino=stops[i].vespino
    c.bikeParts=stops[i].bikeParts
   }
   c.cargoClaim=stops[i].cargoClaim
   if(c.woodTruck){
    c.logs=q?.logs??stops[i].logs
    c.owner=q?.owner??stops[i].owner
    if(!q){
     c.trailerYaw=stops[i].trailerYaw
     c.recoveredAt=stops[i].recoveredAt
    }
   }
   if(c.montero){
    c.expiresAt=stops[i].expiresAt
    c.extraCargo=stops[i].extraCargo
    c.huntOwner=stops[i].huntOwner
    c.passenger=stops[i].passenger
    c.rider=rider?.vehicle===c.id?rider:null
    c.copilot=c.rider?.id??null
   }
   const resumed=c.cinematic&&!q?.cinematic
   if(c.pickup||c.cupra){
    c.cinematic=!!q?.cinematic
    c.stopZ=q?.stopZ
   }
   // Las repeticiones pueden volver a antes de la primera subida.
   if(missionVehicle(c)||c.montero)c.radioStartedAt=(q||stops[i]).radioStartedAt
   if(!q){
    // The parking event may be the only update delivered on a slow link.
    const stop=stops[i]
    if(c.driver||missionVehicle(c)||c.x!==stop.x||c.z!==stop.z||c.yaw!==stop.yaw||c.integrity!==stop.integrity||c.destroyed!==stop.destroyed)
     Object.assign(c,stop,{driver:null,speed:0,steer:0})
    if(c.montero)c.copilot=c.rider?.id??null
    continue
   }
   c.integrity=q.integrity??100
   if(missionVehicle(c))c.fill=q.fill??0
   if(c.cordero||c.cupra||c.crayfish||c.investor)c.owner=q.owner
   else if(c.mini||c.pickup)c.owner=null
   c.destroyed=false
   // Una recolocación corta tampoco debe interpolarse a través de obstáculos.
   if(replay||resumed||c.driver!==q.id||c.recoveredAt!==q.recoveredAt||Math.hypot(c.x-q.x,c.z-q.z)>3){
    c.recoveredAt=q.recoveredAt
    Object.assign(c,{x:q.x,y:q.y,z:q.z,yaw:q.yaw+Math.PI,speed:q.speed,steer:q.steer,driver:q.id})
    if(c.woodTruck)c.trailerYaw=q.trailerYaw??c.yaw
   }
  }
 }
 function update(dt,age,me,command,players,traffic,homes){
  let own=null
  for(const c of cars){
   const q=targets.get(c.id)
   if(!q)continue
   const local=q.id===me.id&&c.id===me.vehicle&&!me.copilot
   if(local){
    own=c
    if(age<.32){
     const actors=players.filter(p=>!p.vehicle&&!p.dead&&p.connected).concat(traffic||[])
     drive(c,command,dt,cars,actors,undefined,duel,homes,me.homePlot)
    }
   }
   // Follow server motion between updates. Stop extrapolating if the
   // connection stalls, and reconcile angular errors across ±pi.
   const yaw=q.yaw+Math.PI,turn=yaw-c.yaw
   const ahead=Math.min(.13,age+(local?.045:.018))*q.speed
   const t=1-Math.exp(-(local?8:21)*dt)
   // Evitar que la extrapolación salte la cinta antes de que llegue la
   // siguiente posición del servidor, tanto en el arcén como en duelo.
   const x=q.x+Math.sin(yaw)*ahead,z=q.z+Math.cos(yaw)*ahead
   const extrapolate=ahead&&carInBounds(c,x,z,duel)&&!garageBlocked(c,homes,x,z,yaw,q.homePlot)
   c.x+=((extrapolate?x:q.x)-c.x)*t
   c.z+=((extrapolate?z:q.z)-c.z)*t
   c.y+=(q.y-c.y)*t
   c.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*t
   if(c.woodTruck){
    const delta=(q.trailerYaw??yaw)-c.trailerYaw
    c.trailerYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*t
   }
   c.speed+=(q.speed-c.speed)*t
   c.steer+=(q.steer-c.steer)*t
  }
  return own
 }
 return {cars,blocked,reset,park,sync,update,get parked(){return parked}}
}
