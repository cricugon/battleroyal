import {floorY,rayLimit} from '../shared/physics.js'

// Coins have no inventory slot, weight or expiry. Keep them out of the
// normal loot map so pickup/drop actions and loot cleanup cannot affect them.
function clearPath(a,b,duel=!!a.team){
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
 const d=Math.hypot(dx,dy,dz)
 return d<.05||rayLimit(a.x,a.y+.48,a.z,dx/d,dy/d,dz/d,d,true,duel)>=d-.02
}

export function nearestCollector(players,pile){
 let nearest,best=1.5**2
 for(const p of players){
  if(p.bot||!p.connected||p.dead||p.vehicle||p.vault||Math.abs(p.y-pile.y)>1.1)continue
  const d=(p.x-pile.x)**2+(p.z-pile.z)**2
  if(d>=best||!clearPath(p,pile))continue
  nearest=p;best=d
 }
 return nearest
}

export class DuelCoins{
 active=true
 piles=new Map()
 serial=0

 drop(p,death){
  // Abandoning a match or dying while rewards are paused can only
  // redistribute carried coins. Neither event creates a new one.
  const count=p.coins+Number(death&&this.active)
  p.coins=0
  if(!count)return false
  const at={x:p.x,y:floorY(p),z:p.z}
  for(const pile of this.piles.values()){
   if(Math.hypot(at.x-pile.x,at.z-pile.z,at.y-pile.y)<.85&&clearPath(at,pile,true)){
    pile.count+=count
    return true
   }
  }
  const id='coin-'+(++this.serial)
  this.piles.set(id,{...at,id,item:'coin',count})
  return true
 }

 collect(players){
  if(!this.active||!this.piles.size)return false
  let changed=false
  for(const [id,pile] of this.piles){
   const nearest=nearestCollector(players,pile)
   if(!nearest)continue
   this.piles.delete(id)
   nearest.coins+=pile.count
   changed=true
  }
  return changed
 }
}
