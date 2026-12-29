import {ObjectId} from 'mongodb'
import {barLabel,shopLabel} from './walletLabels.js'
import {missionLabel,raceLabel,walletText} from './wallet.js'
import {publicMissions} from './wineProgress.js'

// Los recibos de feria anteriores al estreno del monedero no incluían
// el importe. La multa era siempre de diez, independiente del premio.
const fairFine=10
const projection={storeReceipts:1,barReceipts:1,fiestaFines:1,'kart.results':1,vegaReturn:1,
 publicKills:1,publicEchato:1,publicSecrets:1}
for(const kind of publicMissions)projection['missions.'+kind+'.receipts']=1
const positive=n=>Number.isSafeInteger(n)&&n>0
const validTime=(at,before)=>positive(at)&&at<before

// Un reintento conserva el token. Dos compras iguales en el mismo
// milisegundo con identificadores distintos siguen siendo dos cargos.
function receipts(list,before,read,key=r=>r.token){
 if(!Array.isArray(list))return
 const seen=new Set()
 for(const r of list){
  if(!validTime(r?.at,before))continue
  const id=key(r)
  if(id!=null&&seen.has(id))continue
  seen.add(id)
  read(r)
 }
}

function accountEntries(user,before,add){
 const publicItems={kill:[],echato:[],secret:[],mission:[]}
 function reward(kind,at,label,amount){
  if(positive(amount))publicItems[kind].push({at,amount})
  add(at,label,amount)
 }
 receipts(user.storeReceipts,before,r=>add(r.at,shopLabel(r),r.delta))
 receipts(user.barReceipts,before,r=>{
  if(positive(r.price))add(r.at,barLabel(r),-r.price)
 },r=>r.token??r.operation)
 receipts(user.fiestaFines,before,r=>add(r.at,walletText.fine,-fairFine))
 receipts(user.kart?.results,before,r=>{
  if(positive(r.coins))add(r.at,raceLabel(r),r.coins)
 },r=>r.race)
 const plot=user.vegaReturn
 if(plot?.pending===false&&positive(plot.price)&&/^V\d+$/.test(plot.plot)){
  add(plot.at,'Vega · Devolución de huerta '+plot.plot,plot.price)
 }
 for(const kind of publicMissions){
  receipts(user.missions?.[kind]?.receipts,before,r=>{
   // Las aportaciones al Inversor van con signo negativo y no se
   // descontarán de los premios positivos de la misma visita.
   reward('mission',r.at,missionLabel(kind),r.reward?.coins)
  })
 }
 receipts(user.publicKills,before,r=>reward('kill',r.at,walletText.kill,1),
  r=>r.victim==null?null:r.at+':'+r.victim)
 receipts(user.publicEchato,before,r=>reward('echato',r.at,walletText.echato,1))
 receipts(user.publicSecrets,before,r=>reward('secret',r.at,walletText.secret,1))
 return publicItems
}

// El historial conserva el total de cada categoría incluso cuando los
// recibos de la cuenta han caducado. MatchLog atribuye el importe a la
// visita original aunque MongoDB conteste después de salir de ella.
async function matchEntries(db,userId,before,publicItems,add){
 const filter={userId,endedAt:{$lt:before},$or:[
  {mode:'public',publicCoins:{$exists:true}},{mode:'duel','reward.coins':{$gt:0}}
 ]}
 const projection={id:1,mode:1,startedAt:1,endedAt:1,status:1,publicCoins:1,'reward.coins':1,rewardsBlocked:1}
 const visits=db.collection('matchHistory').find(filter,{projection}).sort({startedAt:1,id:1})
 const seen=new Set()
 for await(const row of visits){
  const {startedAt,endedAt,publicCoins}=row
  if(!validTime(endedAt,before)||row.status==='active')continue
  if(row.id&&seen.has(row.id))continue
  if(row.id)seen.add(row.id)
  if(row.mode==='duel'){
   if(!row.rewardsBlocked&&positive(row.reward?.coins))add(endedAt,walletText.duel,row.reward.coins)
   continue
  }
  if(!positive(startedAt)||startedAt>endedAt)continue
  for(const kind of ['daily','kill','echato','secret','mission']){
   let remainder=publicCoins?.[kind]
   if(!positive(remainder))continue
   for(const {at,amount} of publicItems[kind]??[]){
    if(at>=startedAt&&at<=endedAt)remainder-=amount
   }
   if(remainder>0){
    const label=kind==='mission'?'Premios de misión':walletText[kind]
    add(endedAt,label+' · Agrupado al cierre',remainder)
   }
  }
 }
}

// Un bote cancelado puede haberse cerrado a mitad de las reservas. Solo
// llegar a declarar ganador o reparto acredita el cargo a todos los asientos.
async function tableEntries(db,userId,before,add){
 const filter={players:userId,state:'closed',error:{$exists:false},settledAt:{$lt:new Date(before)}}
 const projection={players:1,stake:1,game:1,createdAt:1,settledAt:1,winner:1,expulsion:1}
 for await(const round of db.collection('boardPots').find(filter,{projection}).sort({_id:1})){
  const {players,stake,winner,expulsion,game}=round
  if(!(round.createdAt instanceof Date)||!(round.settledAt instanceof Date))continue
  const start=round.createdAt.getTime(),end=round.settledAt.getTime()
  if(!validTime(start,before)||!validTime(end,before)||start>end||!positive(stake))continue
  if(!Array.isArray(players)||players.length<2||players.length>4||new Set(players).size!==players.length)continue
  if(expulsion?winner||!players.includes(expulsion.offender):!winner)continue
  const recipients=expulsion?expulsion.recipients:[winner]
  if(!Array.isArray(recipients)||!recipients.length||new Set(recipients).size!==recipients.length||
   !recipients.every(id=>players.includes(id)&&id!==expulsion?.offender))continue
  const table=game==='brisca'?'Bar Nuevo · Brisca':game==='domino'?'Bar Nuevo · Dominó':'Bar Nuevo'
  add(start,table+' · Apuesta',-stake)
  const i=recipients.indexOf(userId)
  if(i<0)continue
  // El reparto histórico da una moneda sobrante a cada uno de los
  // primeros beneficiarios, en el orden guardado por el Tabernero.
  const pot=stake*players.length,n=recipients.length
  add(end,table+(expulsion?' · Reparto del bote':' · Bote'),Math.floor(pot/n)+(i<pot%n?1:0))
 }
}

export async function legacyEntries(db,userId,before){
 const _id=ObjectId.createFromHexString(userId)
 const user=await db.collection('users').findOne({_id},{projection})
 if(!user)return []
 const entries=[]
 function add(at,label,amount){
  if(validTime(at,before)&&Number.isSafeInteger(amount)&&amount)entries.push({at,label,amount})
 }
 const publicItems=accountEntries(user,before,add)
 await matchEntries(db,userId,before,publicItems,add)
 await tableEntries(db,userId,before,add)
 return entries.sort((a,b)=>a.at-b.at)
}
