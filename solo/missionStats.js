// El registro local de Individual es independiente de las victorias de la sala.
// Conservamos también los tiempos de invitados anteriores a este cambio.
const records=new Map()
export function recordSoloMowing(account,elapsed){
 const key=account?'robledo-royale-solo-mowing-'+account:'robledo-royale-guest-mowing'
 let previous=records.get(key)
 if(!previous)try{previous=JSON.parse(localStorage.getItem(key))}catch{}
 const runs=Number.isSafeInteger(previous?.runs)&&previous.runs>0?previous.runs+1:1
 const best=previous?.best>0&&Number.isFinite(previous.best)?Math.min(previous.best,elapsed):elapsed
 const record={runs,best}
 records.set(key,record)
 try{localStorage.setItem(key,JSON.stringify(record))}catch{}
 return {individual:true,first:runs===1,runs,best,elapsed}
}
