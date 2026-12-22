import {ObjectId} from 'mongodb'

const dailyCoins=[1,1,2,1,1,1,4]
const madrid=new Intl.DateTimeFormat('es-ES',{
 timeZone:'Europe/Madrid',year:'numeric',month:'numeric',day:'numeric'
})

// Compare local calendar dates even on days with 23 or 25 hours.
export function madridDay(now){
 const parts=Object.fromEntries(madrid.formatToParts(now).map(p=>[p.type,p.value]))
 return Date.UTC(parts.year,parts.month-1,parts.day)/86400000
}

export function setupPublicRewards(db){
 const users=db.collection('users')
 const projection={coins:1,'publicDaily.day':1}

 // The eligibility check, receipt and balance change share one atomic write
 // with the same account used for purchases and duel rewards.
 async function grant(id,filter,update,isDaily=false){
  const _id=ObjectId.createFromHexString(id)
  const updated=filter&&await users.findOneAndUpdate({_id,...filter},update,
   {projection,returnDocument:'after'})
  const user=updated??await users.findOne({_id},{projection})
  if(!user)throw new Error('Cuenta de jugador no disponible.')
  const day=user.publicDaily?.day??0
  const amount=isDaily?dailyCoins[day-1]:1
  return {coins:user.coins??0,day,amount:updated?amount:0}
 }

 async function daily(id,now){
  const date=madridDay(now)
  const filter={$or:[{'publicDaily.date':{$exists:false}},{'publicDaily.date':{$lt:date}}]}
  const next={$add:[{$mod:['$publicDaily.day',dailyCoins.length]},1]}
  const day={$cond:[{$eq:['$publicDaily.date',date-1]},next,1]}
  const amount={$arrayElemAt:[dailyCoins,{$subtract:['$publicDaily.day',1]}]}
  return grant(id,filter,[
   {$set:{publicDaily:{date,day}}},
   {$set:{coins:{$add:[{$ifNull:['$coins',0]},amount]}}}
  ],true)
 }

 async function kill(id,victimId,now){
  const victim=ObjectId.createFromHexString(victimId)
  if(victim.equals(id))return grant(id,null)
  const cutoff=now-3600000
  const filter={publicKills:{$not:{$elemMatch:{victim,at:{$gt:cutoff}}}}}
  const recent={$filter:{input:{$ifNull:['$publicKills',[]]},cond:{$gt:['$$this.at',cutoff]}}}
  return grant(id,filter,[{$set:{
   publicKills:{$concatArrays:[recent,[{victim,at:now}]]},
   coins:{$add:[{$ifNull:['$coins',0]},1]}
  }}])
 }

 // Los recibos de Echato y de los escondites son independientes de la
 // ventana de una hora entre dos cuentas. Cada recibo solo suma una vez.
 async function singleCoin(field,id,now,token){
  if(typeof token!=='string'||!token)throw new TypeError('Recibo de moneda inválido.')
  return grant(id,{[field+'.token']:{$ne:token}},{
   $inc:{coins:1},
   $push:{[field]:{$each:[{token,at:now}],$slice:-32}}
  })
 }

 return {daily,kill,
  secret:(id,now,token)=>singleCoin('publicSecrets',id,now,token),
  echato:(id,now,token)=>singleCoin('publicEchato',id,now,token)
 }
}
