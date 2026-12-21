import {randomInt} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {SKINS,TIERS} from '../shared/skins.js'

const pools=TIERS.map((_,tier)=>SKINS.filter(s=>s.tier===tier))

// The final ranking also includes leavers. They cannot fill a team or
// receive a reward. Only a completed team duel calls this function.
export function eligiblePlayers({players}){
 const present=players.filter(p=>p.connected)
 return ['red','blue'].every(team=>present.filter(p=>p.team===team).length>=2)?present:[]
}

// Integer basis points. A win contributes 35 points, kills up to 48 and
// efficiency up to 17. Even a perfect match caps legendary at 0.50%.
export function boxWeights({team,kills,deaths},winner){
 const result=winner===team?35:winner?0:15
 const efficiency=Math.min(kills*4,Math.round(17*kills/Math.max(1,kills+deaths)))
 const merit=result+4*Math.min(12,kills)+efficiency
 const legendary=10+Math.round(.4*merit)
 const epic=200+7*merit,rare=900+17*merit,uncommon=2400+16*merit
 return [10000-uncommon-rare-epic-legendary,uncommon,rare,epic,legendary]
}

export function drawReward(player,winner,owned=[],random=randomInt){
 const weights=boxWeights(player,winner)
 let roll=random(10000)
 const tier=weights.findIndex(w=>(roll-=w)<0)
 const unlocked=new Set(owned)
 const missing=pools[tier].filter(s=>!unlocked.has(s.id))
 const pool=missing.length?missing:pools[tier]
 return {tier,skinId:pool[random(pool.length)].id,duplicate:!missing.length,odds:weights.map(w=>w/100)}
}

// One account can be in just one game. Keep its last draw with the unlock
// in the same atomic write so retrying after a lost reply is safe.
export function setupRewards(db){
 const users=db.collection('users')
 return async function award(duelId,player,winner){
  const _id=new ObjectId(player.id)
  let reward
  for(let attempt=0;attempt<2;attempt++){
   try{
    const user=await users.findOne({_id},{projection:{ownedSkins:1,lastBox:1}})
    if(!user)throw new Error('Cuenta no disponible')
    if(user.lastBox?.duelId===duelId)return user.lastBox.reward
    reward??=drawReward(player,winner,user.ownedSkins)
    const update=await users.updateOne({_id,'lastBox.duelId':{$ne:duelId}},{
     $addToSet:{ownedSkins:reward.skinId},$set:{lastBox:{duelId,reward}}
    })
    if(update.matchedCount)return reward
   }catch(error){
    if(attempt)throw error
   }
  }
  throw new Error('No se pudo confirmar la caja')
 }
}
