const period=5000, lifetime=2000

// Use the room clock for the cadence, then the monotonic client clock for
// both maps. Opening the map or switching tabs must not trigger a new scan.
export function createRadar(){
 const rivals=new Map(),allies=[]
 let next=Infinity,last=-Infinity,revision=0
 function sync({me,players,serverTime},now){
  if(serverTime!==undefined){
   rivals.clear()
   revision++
   last=-Infinity
   next=now+(period-serverTime%period)%period
  }
  const scan=now>=next
  if(scan){
   revision++
   last=now-(now-next)%period
   next=last+period
  }
  // Disconnected bodies remain in the world for 25 s. Drop their echoes
  // immediately, including when a player leaves without a final state.
  for(const entry of rivals.values())entry.present=false
  let count=0
  if(!me.dead)for(const p of players){
   if(p.id===me.id||p.dead||!p.connected)continue
   // Teammates have live positions, never enter the shot detector and
   // reuse their markers across the 20 Hz player snapshots.
   if(me.team&&p.team===me.team){
    const ally=allies[count]??={ally:true,shot:false}
    if(ally.x!==p.x||ally.z!==p.z)revision++
    ally.x=p.x;ally.z=p.z
    count++
    continue
   }
   let entry=rivals.get(p.id)
   if(!entry){entry={};rivals.set(p.id,entry)}
   entry.present=true
   if(scan)entry.ping={x:p.x,z:p.z,shot:false,time:last}
  }
  if(count!==allies.length){allies.length=count;revision++}
  for(const [id,entry] of rivals)if(!entry.present)rivals.delete(id)
 }
 function shot({id,x,z},now){
  const entry=rivals.get(id)
  if(!entry)return
  revision++
  entry.ping=null
  entry.fire={x,z,shot:true,time:now}
 }
 function each(now,draw){
  for(const ally of allies)draw(ally,1)
  for(const entry of rivals.values()){
   // A burst refreshes one marker. A subsequent scan can outlive the
   // shot, but never show two opponents for one player.
   const mark=entry.fire&&now-entry.fire.time<lifetime?entry.fire:entry.ping
   if(!mark)continue
   const age=Math.max(0,now-mark.time)/lifetime
   if(age<1)draw(mark,1-age*age)
  }
 }
 return {sync,shot,each,get revision(){return revision},sweep:now=>rivals.size?(now-last)/850:Infinity}
}
