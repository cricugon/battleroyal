// El registro local de Individual es independiente de las victorias de la sala.
// Conservamos también los tiempos de invitados anteriores a este cambio.
const session=new Map()
const keyFor=account=>account?'robledo-royale-solo-mowing-'+account:'robledo-royale-guest-mowing'
const validTime=n=>Number.isSafeInteger(n)&&n>0
const validDate=n=>validTime(n)&&n<=8640000000000000
const limit=32

export function readSoloMowing(account){
 const key=keyFor(account)
 let data=session.get(key)
 if(!data)try{data=JSON.parse(localStorage.getItem(key))}catch{}
 const runs=validTime(data?.runs)?data.runs:0
 const best=runs&&validTime(data.best)?data.best:null
 const bestAt=best&&validDate(data.bestAt)?data.bestAt:null
 const recent=Array.isArray(data?.recent)?data.recent.slice(0,Math.min(limit,runs))
  .filter(r=>validTime(r?.elapsed)&&validDate(r.at)).map(({at,elapsed})=>({at,elapsed})):[]
 return {runs,best,bestAt,recent}
}

export function recordSoloMowing(account,elapsed,at=Date.now()){
 const key=keyFor(account),previous=readSoloMowing(account)
 const runs=previous.runs+1,record=!previous.best||elapsed<previous.best
 const best=record?elapsed:previous.best,bestAt=record?at:previous.bestAt
 const recent=[{at,elapsed},...previous.recent.slice(0,limit-1)]
 const data={runs,best,bestAt,recent}
 try{localStorage.setItem(key,JSON.stringify(data));session.delete(key)}catch{session.set(key,data)}
 return {individual:true,first:runs===1,runs,best,elapsed}
}
