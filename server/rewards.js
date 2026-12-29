import {randomInt} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {SKINS,TIERS} from '../shared/skins.js'
import {twoPerTeam} from '../shared/catalog.js'
import {killDeathRatio} from '../shared/duelAwards.js'
import {duelExperience,unlockedRewards} from '../shared/levels.js'
import {ledger,walletText} from './wallet.js'

const pools=TIERS.map((_,tier)=>SKINS.filter(s=>s.tier===tier))

// The final ranking also includes leavers. They cannot fill a team or
// receive a reward. Only a completed team duel calls this function.
export function eligiblePlayers({players,rewardsBlocked}){
 return !rewardsBlocked&&twoPerTeam(players)?players.filter(p=>p.connected):[]
}

// Annotate only the public snapshot. The carried coins and the box remain
// private. Resolve ties across both teams before any account is credited.
export function assignDuelAwards(result){
 const players=eligiblePlayers(result)
 if(!players.length)return players
 const mostKills=Math.max(...players.map(p=>p.kills))
 const longest=Math.max(...players.map(p=>p.bestStreak))
 const bestRatio=Math.max(...players.map(killDeathRatio))
 const fewestDeaths=Math.min(...players.map(p=>p.deaths))
 const hasDeaths=players.some(p=>p.deaths>0)
 for(const p of players){
  const team=p.team===result.winner?2:1,medals=[]
  if(longest>0&&p.bestStreak===longest)medals.push('streak')
  if(bestRatio>0&&killDeathRatio(p)===bestRatio)medals.push('ratio')
  if(hasDeaths&&p.deaths===fewestDeaths)medals.push('survivor')
  if(mostKills>0&&p.kills===mostKills)medals.push('kills')
  p.awards={team,medals,total:team+medals.length}
 }
 return players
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

// Every skin in the selected tier can drop, even if it is already owned.
export function openBox(tier,random=randomInt){
 const pool=pools[tier]
 return {tier,skinId:pool[random(pool.length)].id}
}

export function drawReward(player,winner,random=randomInt){
 const weights=boxWeights(player,winner)
 let roll=random(10000)
 const tier=weights.findIndex(w=>(roll-=w)<0)
 return {...openBox(tier,random),odds:weights.map(w=>w/100)}
}

// MongoDB applies all stages to a single document atomically. Legacy
// accounts have a list of unlocks but no counts, i.e. one copy per skin.
// The receipt captures the actual copy number, even on concurrent grants.
export function addSkin(skinId,fields){
 const owned={$ifNull:['$ownedSkins',[]]},has={$in:[skinId,owned]}
 const path='skinCounts.'+skinId
 const previous={$ifNull:['$'+path,{$cond:[has,1,0]}]}
 return {$set:{...fields,ownedSkins:{$cond:[has,owned,{$concatArrays:[owned,[skinId]]}]},
  [path]:{$add:[previous,1]}}}
}
function grant(reward,fields,key,receipt){
 const path='skinCounts.'+reward.skinId
 return [
  addSkin(reward.skinId,fields),
  {$set:{[key]:{...receipt,reward:{...reward,copies:'$'+path,duplicate:{$gt:['$'+path,1]}}}}}
 ]
}

// One account can be in just one game. Keep its last draw with the unlock
// in the same atomic write so retrying after a lost reply is safe.
export function setupRewards(db){
 const users=db.collection('users')
 return async function award(duelId,player,winner,collected=0){
  const _id=new ObjectId(player.id)
  const {awards}=player
  const coins=collected+(awards?.total??0)
  const reward={...drawReward(player,winner),coins,...(awards&&{collected,awards})}
  const projection={lastBox:1,xp:1}
  for(let attempt=0;attempt<3;attempt++){
   try{
    const current=await users.findOne({_id},{projection})
    if(!current)break
    if(current.lastBox?.duelId===duelId)return current.lastBox.reward
    const xp=duelExperience(player,winner,current.xp??0)
    // Apply level unlocks before the draw, even when both give the same
    // finish. Compare the starting XP so concurrent grants cannot skip a level.
    const update=unlockedRewards(xp).filter(r=>r.field==='skin').map(r=>addSkin(r.id))
    const fields={coins:{$add:[{$ifNull:['$coins',0]},coins]},xp:xp.total,...ledger(walletText.duel,coins)}
    update.push(...grant({...reward,xp},fields,'lastBox',{duelId}))
    const user=await users.findOneAndUpdate({_id,xp:current.xp??null,'lastBox.duelId':{$ne:duelId}},
     update,{projection,returnDocument:'after'})
    if(user)return user.lastBox.reward
   }catch(error){
    if(attempt===2)throw error
   }
  }
  throw new Error('No se pudo confirmar la caja')
 }
}

// Compare the shop version as well as the balance. A second tab or a
// replay of a previous request cannot spend even if there is enough left.
export async function purchaseBox(users,_id,order,fields){
 const {tier,version,orderId}=order??{}
 if(!Number.isInteger(tier)||tier<0||tier>=TIERS.length||
    !Number.isSafeInteger(version)||version<0||version>=Number.MAX_SAFE_INTEGER||
    typeof orderId!=='string'||!/^[a-f0-9]{32}$/.test(orderId)||Object.keys(order).length!==3){
  return {status:400,error:'Pedido de caja inválido.'}
 }
 const price=TIERS[tier].price
 const filter={_id,coins:{$gte:price},'lastPurchase.orderId':{$ne:orderId},shopVersion:version||{$in:[null,0]}}
 const update=grant(openBox(tier),{coins:{$subtract:['$coins',price]},shopVersion:version+1,
  ...ledger('Tienda · Caja '+TIERS[tier].name.toLowerCase(),-price)},
  'lastPurchase',{version,orderId})
 const projection={...fields,lastPurchase:1}
 const account=await users.findOneAndUpdate(filter,update,{projection,returnDocument:'after'})
  ??await users.findOne({_id},{projection})
 if(!account)return {status:401,error:'Vuelve a iniciar sesión.'}
 const last=account.lastPurchase
 if(last?.version===version&&last.orderId===orderId&&last.reward.tier===tier){
  return {account,reward:last.reward}
 }
 if((account.shopVersion??0)!==version||last?.orderId===orderId){
  return {status:409,error:'El saldo ha cambiado. Revisa la tienda antes de comprar.'}
 }
 return {status:409,error:'No tienes suficientes monedas.'}
}
