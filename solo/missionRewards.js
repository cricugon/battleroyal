import {MISSION_COINS,MISSION_XP} from '../shared/mowing.js'
import {levelForXp} from '../shared/levels.js'

const key='robledo-royale-guest-mowing'
let guest={}
try{guest=JSON.parse(localStorage.getItem(key))||{}}catch{}
function guestReward(elapsed){
 const first=!guest.runs,level=levelForXp(MISSION_XP)
 const runs=(guest.runs||0)+1,best=Math.min(guest.best||elapsed,elapsed)
 guest={runs,best,level,coins:runs*MISSION_COINS,xp:MISSION_XP}
 let stored=true
 try{localStorage.setItem(key,JSON.stringify(guest))}catch{stored=false}
 return {first,runs,best,elapsed,level,coins:MISSION_COINS,xp:first?MISSION_XP:0,guest:true,stored,balance:guest.coins}
}

async function request(data){
 const r=await fetch('/api/missions/mowing',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify(data),signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error('No se pudo confirmar el premio')
 return r.json()
}

// La versión descargada y los invitados conservan un marcador local.
// Las partidas con sesión usan el mismo recibo y saldo que la sala pública.
export function soloRewards(account){
 const token=account?request({action:'start'}).then(r=>r.token,()=>null):null
 const path=[]
 return {
  mark(m,car,now){if(token)path.push([now-m.started,car.x,car.z])},
  async finish(elapsed,skipped){
   if(!account)return guestReward(Math.round(elapsed))
   const id=await token
   if(id)for(let attempt=0;attempt<3;attempt++){
    try{return await request({token:id,path,elapsed,skipped})}catch{}
   }
   return {error:true,elapsed}
  }
 }
}
