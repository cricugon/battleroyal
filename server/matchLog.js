import {randomUUID} from 'node:crypto'

// The simulation keeps a player object across a short network outage. A new
// visit gets a fresh object (or a reset respawn timer) and a fresh record.
export class MatchLog{
 constructor(save){
  this.save=save
  this.entries=new Map()
  this.nextCheckpoint=0
 }
 join(p,now=p.joinedAt){
  if(p.bot)return
  const existing=this.entries.get(p)
  if(existing){
   if(p.team){
    // Si vuelve antes del final, se reanuda la misma ficha, incluso
    // cuando la salida voluntaria ya se había guardado en el historial.
    existing.row.status='active'
    existing.row.endedAt=null
    this.write(p,now)
   }
   return
  }
  const row={id:randomUUID(),userId:p.id,mode:p.team?'duel':'public',
   startedAt:p.joinedAt,endedAt:null,status:'active',durationMs:0,
   kills:0,deaths:0,bestStreak:0,weaponKills:{},events:[],...(p.team&&{team:p.team})}
  this.entries.set(p,{row,streak:0})
  this.write(p,p.joinedAt)
  if(!this.nextCheckpoint)this.nextCheckpoint=p.joinedAt+30000
 }
 bestStreak(p){
  return this.entries.get(p)?.row.bestStreak??0
 }
 // Capturar la visita al ganar la moneda. Al confirmar el abono puede
 // que el jugador ya haya salido o iniciado otra visita con la misma cuenta.
 publicReceipt(p,kind){
  const row=this.entries.get(p)?.row
  if(!row||p.team)return
  return amount=>{
   const previous=row.publicCoins?.[kind]||0
   row.publicCoins={...row.publicCoins,[kind]:previous+amount}
   this.snapshot(row)
  }
 }
 snapshot(row){
  this.save({...row,weaponKills:{...row.weaponKills},events:row.events.slice()})
 }
 write(p,now,status,result){
  const entry=this.entries.get(p)
  if(!entry)return
  const {row}=entry
  row.kills=p.kills
  row.deaths=p.deaths
  if(row.status==='active'){
   const until=p.connected||result?now:p.leftAt
   row.durationMs=Math.max(row.durationMs,until-row.startedAt,row.events.at(-1)?.at||0)
   if(status){
    row.status=status
    row.endedAt=row.startedAt+row.durationMs
   }
  }
  if(result){
   const {blue,red,winner,players}=result
   const ranking=players.map(({name,team,kills,deaths,id,awards,bestStreak})=>({
    name,team,kills,deaths,self:id===p.id,...(awards&&{awards,bestStreak})
   }))
   Object.assign(row,{blue,red,winner,ranking,rank:ranking.findIndex(r=>r.self)+1,playerCount:ranking.length})
   if(result.rewardsBlocked)row.rewardsBlocked=true
   if(row.status==='finished')row.outcome=!winner?'draw':winner===p.team?'win':'loss'
  }
  this.snapshot(row)
 }
 kill(attacker,victim,weapon,now){
  for(const p of [attacker,victim]){
   const entry=this.entries.get(p)
   if(!entry)continue
   const {row}=entry
   const kill=p===attacker
   if(kill){
    row.weaponKills[weapon]=(row.weaponKills[weapon]||0)+1
    // Duel streaks already exclude delayed kills from a previous life.
    entry.streak=p.team?p.streak:entry.streak+1
    row.bestStreak=Math.max(row.bestStreak,entry.streak)
   }else entry.streak=0
   const name=kill?victim.name:attacker?.name??(weapon==='explosion'?'':'Caída')
   row.events.push({at:Math.max(0,now-row.startedAt),kind:kill?'kill':'death',name,weapon})
   // A public session can run indefinitely. Bound the timeline, never the totals.
   if(row.events.length>100)row.events.shift()
   this.write(p,now)
  }
 }
 checkpoint(now){
  if(now<this.nextCheckpoint)return
  this.nextCheckpoint=now+30000
  for(const [p,{row}] of this.entries)if(row.status==='active'&&p.connected)this.write(p,now)
 }
 leave(p,now){
  this.write(p,now,p.team?'abandoned':'finished')
  // Departed duel members can still earn delayed kills and appear in the final ranking.
  if(!p.team)this.entries.delete(p)
 }
 finish(now,result,prizes){
  for(const [p,{row}] of this.entries){
   const reward=prizes?.get(p.id)?.reward
   if(reward)row.reward=reward
   this.write(p,now,result?'finished':'interrupted',result)
  }
  this.entries.clear()
 }
}
