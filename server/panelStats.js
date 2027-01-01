import {ObjectId} from 'mongodb'
import {levelForXp} from '../shared/levels.js'
import {MEDAL_LABELS} from '../shared/duelAwards.js'
import {missionBestAt} from './publicRewards.js'
import {available as sphinxAvailable} from '../shared/sphinx.js'
import {publicMissions as jobs,soloMissionKinds,wineProgress,poachingDone,knowsVega} from './wineProgress.js'

const modes=['public','duel','solo']
const medals=Object.keys(MEDAL_LABELS)
const orderBy=['lastSeenAt','name','durationMs','matches','kills','level','missions']
const names=new Intl.Collator('es',{sensitivity:'base',numeric:true})
const search=s=>s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'')
const soloLiveMs=100000
const dayMs=86400000
const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid'})
const userFields={name:1,createdAt:1,lastSeenAt:1,kills:1,deaths:1,coins:1,xp:1,
 'housingReservation.flat':1,'housingReservation.at':1}
const detailFields={'publicDaily.day':1,shopVersion:1,ownedSkins:1,storeUpgrades:1,barUnlockedAt:1,
 'housingReservation.mode':1,sphinxPaid:1,vegaVisited:1,vegaPlots:1,navaOwned:1,'boleaLots.plot':1}
for(const job of jobs){
 const path='missions.'+job+'.'
 userFields[path+'runs']=1
 for(const field of ['best','bestAt','receipts.at','receipts.reward.elapsed','receipts.reward.coins',
  'receipts.reward.xp','receipts.reward.flat','receipts.reward.paid','receipts.reward.fined'])detailFields[path+field]=1
}

function options(query,listing){
 const {q='',mode='all',housing='all',page='1',sort='lastSeenAt',dir='desc'}=query
 if(!['string','number'].includes(typeof page)||!/^\d{1,8}$/.test(page)||Number(page)<1||
  !(mode==='all'||modes.includes(mode)||listing&&mode==='online')||
  !(housing==='all'||listing&&['paid','unpaid','declined','pending'].includes(housing))||
  typeof q!=='string'||q.length>64||!orderBy.includes(sort)||!['asc','desc'].includes(dir)){
  throw Object.assign(new Error('Filtro, orden o página no válidos.'),{status:400})
 }
 return {q:search(q.trim()),mode,housing,page:Number(page),pageSize:listing?25:10,sort,dir}
}

// Las sesiones de Individual no forman parte del historial competitivo. Solo
// se combinan aquí, usando el tiempo de juego notificado, sin sumar las pausas.
const counted=condition=>({$sum:{$cond:[condition,1,0]}})
const totals={
 _id:{user:'$userId',mode:'$mode'},
 matches:{$sum:1},durationMs:{$sum:'$durationMs'},kills:{$sum:'$kills'},deaths:{$sum:'$deaths'},
 bestKills:{$max:'$kills'},bestStreak:{$max:'$bestStreak'},missions:{$sum:{$size:{$ifNull:['$missions',[]]}}},
 wins:counted({$eq:['$outcome','win']}),losses:counted({$eq:['$outcome','loss']}),
 draws:counted({$eq:['$outcome','draw']}),abandoned:counted({$eq:['$status','abandoned']}),
 lastAt:{$max:{$ifNull:['$lastAt','$endedAt',{$add:['$startedAt','$durationMs']},'$startedAt']}},
 activeAt:{$max:{$cond:[{$eq:['$status','active']},'$lastAt',null]}}
}
const ownMedals={$ifNull:['$reward.awards.medals',{$let:{
 vars:{self:{$arrayElemAt:[{$filter:{input:'$ranking',cond:'$$this.self'}},0]}},
 in:{$ifNull:['$$self.awards.medals',[]]}
}}]}

function activity(userId){
 const filter=userId?{userId}:{}
 // Filtrar por cuenta antes del $unionWith para aprovechar los dos índices.
 return [
  {$match:{...filter,mode:{$in:['public','duel']}}},
  {$project:{userId:1,mode:1,startedAt:1,endedAt:1,durationMs:1,status:1,kills:1,deaths:1,bestStreak:1,outcome:1,
   ...(userId&&{team:1,blue:1,red:1,rank:1,playerCount:1,weaponKills:1,medals:ownMedals,
    'reward.skinId':1,'reward.coins':1,'reward.xp.earned':1,publicCoins:1})}},
  {$unionWith:{coll:'soloActivity',pipeline:[
   {$match:filter},
   {$project:{userId:1,mode:{$literal:'solo'},startedAt:1,endedAt:1,lastAt:1,durationMs:1,status:1,missions:1}}
  ]}}
 ]
}

function emptyMode(){
 return {matches:0,durationMs:0,kills:0,deaths:0,bestStreak:0,bestKills:0,wins:0,losses:0,draws:0,abandoned:0,missions:0,lastAt:null}
}
function player(user,rows,client,now){
 const split={public:emptyMode(),duel:emptyMode(),solo:emptyMode()}
 let online=client?(client.data.room?.id?'duel':client.data.room?'public':'queue'):null
 for(const {_id,activeAt,...values} of rows){
  if(_id.mode==='solo'&&activeAt>now-soloLiveMs&&!online)online='solo'
  const m=split[_id.mode]
  for(const field in m)if(values[field]!=null)m[field]=values[field]
 }
 const all=Object.values(split)
 const sum=field=>all.reduce((total,row)=>total+row[field],0)
 split.public.missions=jobs.reduce((total,kind)=>total+(user.missions?.[kind]?.runs??0),0)
 const createdAt=Number(user.createdAt)||null
 // Rechazar la oferta también suma una misión. Solo la reserva acredita el pago.
 const {at,flat}=user.housingReservation??{}
 return {
  id:user._id.toHexString(),name:user.name,createdAt,online,estimated:!user.lastSeenAt,
  housingStatus:flat?'paid':user.missions?.housing?.runs>0?'declined':'pending',
  housingReservation:flat?{at,flat}:null,
  lastSeenAt:Math.max(createdAt,user.lastSeenAt??0,...all.map(m=>m.lastAt))||null,
  matches:sum('matches'),durationMs:sum('durationMs'),missions:sum('missions'),modes:split,
  xp:user.xp??0,level:levelForXp(user.xp),coins:user.coins??0,
  // La cuenta también incluye las bajas anteriores a la creación del historial.
  kills:user.kills??sum('kills'),deaths:user.deaths??sum('deaths'),
  bestKills:Math.max(...all.map(m=>m.bestKills)),bestStreak:Math.max(...all.map(m=>m.bestStreak))
 }
}

function publicMissions(user){
 const {wineEligible,wineDone}=wineProgress(user)
 return Object.fromEntries(jobs.map(kind=>{
  const record=user.missions?.[kind]
  const recent=(record?.receipts??[]).slice(-32).map(({at,reward:{elapsed,coins,xp,paid,flat,fined}})=>({
   at,elapsed,coins,xp,...((kind==='housing'||kind==='sphinx')&&{paid,flat}),...(kind==='cordero'&&{fined})
  })).sort((a,b)=>b.at-a.at)
  const bestAt=missionBestAt(record)
  return [kind,{runs:record?.runs??0,best:record?.best??null,bestAt,recent,
   ...(kind==='poaching'&&{eligible:user.missions?.hunt?.runs>0&&!record?.runs}),
   ...(kind==='ambush'&&{eligible:poachingDone(user)&&!record?.runs}),
   ...(kind==='birds'&&{eligible:user.missions?.crayfish?.runs>0&&!record?.runs}),
   ...(kind==='wood'&&{eligible:user.missions?.birds?.runs>0&&!record?.runs}),
   ...(kind==='hens'&&{eligible:user.missions?.wood?.runs>0&&!!user.vegaPlots?.length&&!record?.runs}),
   ...(kind==='nava'&&{eligible:knowsVega(user)&&!record?.runs}),
   ...(kind==='pigs'&&{eligible:!!user.navaOwned?.length&&!record?.runs}),
   ...(kind==='builder'&&{eligible:!!user.boleaLots?.length&&!record?.runs}),
   ...(kind==='sphinx'&&{eligible:sphinxAvailable(user.housingReservation,user.sphinxPaid,Date.now())}),
   ...(kind==='wine'&&{eligible:wineEligible,barUnlockedAt:wineDone?bestAt??user.barUnlockedAt??null:null})}]
 }))
}

const soloMissions=[
 {$unwind:'$missions'},
 {$match:{'missions.kind':{$in:soloMissionKinds}}},
 {$group:{
  _id:'$missions.kind',runs:{$sum:1},best:{$min:'$missions.elapsed'},
  bestAt:{$top:{sortBy:{'missions.elapsed':1,'missions.at':1},output:'$missions.at'}},
  recent:{$topN:{n:32,sortBy:{'missions.at':-1},output:{at:'$missions.at',elapsed:'$missions.elapsed',coins:0,xp:0}}}
 }}
]

function match(row,now){
 const {mode,startedAt,durationMs,kills=0,deaths=0,bestStreak=0,reward,publicCoins={}}=row
 let {status,endedAt=null}=row
 const solo=mode==='solo',last=solo?row.lastAt:startedAt+durationMs
 if(status==='active'&&now-last>=(solo?soloLiveMs:120000)){
  status='interrupted'
  endedAt=last
 }
 const coins=mode==='public'?['daily','kill','echato','secret','mission'].reduce((n,k)=>n+(publicCoins[k]??0),0):reward?.coins??0
 return {mode,startedAt,endedAt,durationMs,status,kills,deaths,bestStreak,
  team:row.team,blue:row.blue,red:row.red,outcome:row.outcome,rank:row.rank,playerCount:row.playerCount,
  ...(solo&&{missions:row.missions?.length??0}),
  reward:{coins,xp:reward?.xp?.earned??0,skinId:reward?.skinId,medals:(row.medals??[]).filter(key=>medals.includes(key))}}
}

export function setupPanelStats(db,clients=new Map()){
 const users=db.collection('users'),history=db.collection('matchHistory')

 async function list(query={}){
  const {q,mode,housing,page,pageSize,sort,dir}=options(query,true)
  // Dos lecturas acotadas por número de usuarios, sin cargar los eventos,
  // las clasificaciones, los recibos de misión ni las credenciales de las cuentas.
  const [accounts,byMode]=await Promise.all([
   users.find({},{projection:userFields}).toArray(),
   history.aggregate([...activity(),{$group:totals}]).toArray()
  ])
  const grouped=Map.groupBy(byMode,row=>row._id.user)
  const now=Date.now(),players=[]
  const summary={players:accounts.length,online:0,matches:0,durationMs:0,missions:0,
   housing:{paid:0,declined:0,pending:0},
   modes:Object.fromEntries(modes.map(key=>[key,{matches:0,durationMs:0}]))}
  for(const account of accounts){
   const id=account._id.toHexString()
   const p=player(account,grouped.get(id)??[],clients.get(id),now)
   if(p.online)summary.online++
   summary.housing[p.housingStatus]++
   for(const k of ['matches','durationMs','missions'])summary[k]+=p[k]
   for(const k of modes){
    summary.modes[k].matches+=p.modes[k].matches
    summary.modes[k].durationMs+=p.modes[k].durationMs
   }
   if(q&&!search(p.name).includes(q))continue
   if(housing==='unpaid'?p.housingStatus==='paid':housing!=='all'&&p.housingStatus!==housing)continue
   if(mode==='online'?!p.online:mode!=='all'&&!p.modes[mode].matches&&p.online!==mode)continue
   players.push(p)
  }
  const sign=dir==='desc'?-1:1
  players.sort((a,b)=>{
   const delta=sort==='name'?names.compare(a.name,b.name):a[sort]-b[sort]
   return sign*delta||names.compare(a.name,b.name)||a.id.localeCompare(b.id)
  })
  return {players:players.slice((page-1)*pageSize,page*pageSize),total:players.length,page,pageSize,summary}
 }

 async function detail(id,query={}){
  const {mode,page,pageSize}=options(query,false)
  if(typeof id!=='string'||!ObjectId.isValid(id))return null
  const _id=ObjectId.createFromHexString(id)
  const user=await users.findOne({_id},{projection:{...userFields,...detailFields}})
  if(!user)return null
  id=_id.toHexString()
  const now=Date.now(),client=clients.get(id)
  const stats=await history.aggregate([...activity(id),{$facet:{
   byMode:[{$group:totals}],
   // Un margen de un día cubre la medianoche local y el cambio de hora.
   week:[
    {$match:{startedAt:{$gte:now-8*dayMs}}},
    {$group:{_id:{$dateToString:{date:{$toDate:'$startedAt'},format:'%Y-%m-%d',timezone:'Europe/Madrid'}},
     matches:{$sum:1},durationMs:{$sum:'$durationMs'}}}
   ],
   soloMissions,
   medals:[{$unwind:'$medals'},{$group:{_id:'$medals',n:{$sum:1}}}],
   weapons:[
    {$project:{weapon:{$objectToArray:'$weaponKills'}}},{$unwind:'$weapon'},
    {$group:{_id:'$weapon.k',kills:{$sum:'$weapon.v'}}},{$sort:{kills:-1,_id:1}}
   ],
   recent:[
    ...(mode==='all'?[]:[{$match:{mode}}]),
    {$sort:{startedAt:-1,_id:-1}},{$skip:(page-1)*pageSize},{$limit:pageSize}
   ]
  }}]).next()
  // Avanzar por fechas de calendario, sin restar 24 h a la hora local.
  const today=Date.parse(calendar.format(now))
  const week=Array.from({length:7},(_,i)=>{
   const day=new Date(today-i*dayMs).toISOString().slice(0,10)
   const row=stats.week.find(r=>r._id===day)
   return {day,matches:row?.matches??0,durationMs:row?.durationMs??0}
  })
  const p=player(user,stats.byMode,client,now)
  const earned=Object.fromEntries(medals.map(key=>[key,stats.medals.find(m=>m._id===key)?.n??0]))
  const solo=Object.fromEntries(soloMissionKinds.map(kind=>{
   const {_id,...record}=stats.soloMissions.find(row=>row._id===kind)??{runs:0,best:null,bestAt:null,recent:[]}
   return [kind,record]
  }))
  return {
   player:{...p,medals:Object.values(earned).reduce((a,b)=>a+b,0),dailyStreak:user.publicDaily?.day??0,
    skins:user.ownedSkins?.length??0,boxesBought:user.shopVersion??0,device:client?.data.device??null},
   week,storeUpgrades:user.storeUpgrades??[],missions:{public:publicMissions(user),solo},medals:earned,
   weapons:stats.weapons.map(({_id,kills})=>({id:_id,kills})),
   matches:stats.recent.map(row=>match(row,now)),total:mode==='all'?p.matches:p.modes[mode].matches,page,pageSize
  }
 }
 return {list,detail}
}
