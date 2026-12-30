// El registro local de Individual es independiente de las victorias de la sala.
// Conservamos también los tiempos de invitados anteriores a este cambio.
const session=new Map()
const keyFor=(kind,account)=>account?'robledo-royale-solo-'+kind+'-'+account:'robledo-royale-guest-'+kind
const validTime=n=>Number.isSafeInteger(n)&&n>0
const validDate=n=>validTime(n)&&n<=8640000000000000
const limit=32

function read(key){
 let data=session.get(key)
 if(!data)try{data=JSON.parse(localStorage.getItem(key))}catch{}
 const runs=validTime(data?.runs)?data.runs:0
 const best=runs&&validTime(data.best)?data.best:null
 const bestAt=best&&validDate(data.bestAt)?data.bestAt:null
 const recent=Array.isArray(data?.recent)?data.recent.slice(0,Math.min(limit,runs))
  .filter(r=>validTime(r?.elapsed)&&validDate(r.at)).map(({at,elapsed})=>({at,elapsed})):[]
 return {runs,best,bestAt,recent}
}

export const readSoloFiesta=account=>read(keyFor('fiesta',account))
export const readSoloHarina=account=>read(keyFor('harina',account))
export const recordSoloHarina=(account,elapsed,at)=>({kind:'harina',...record(keyFor('harina',account),elapsed,at)})
export const recordSoloFiesta=(account,elapsed,at)=>({kind:'fiesta',...record(keyFor('fiesta',account),elapsed,at)})
function record(key,elapsed,at=Date.now()){
 const previous=read(key)
 const runs=previous.runs+1,record=!previous.best||elapsed<previous.best
 const best=record?elapsed:previous.best,bestAt=record?at:previous.bestAt
 const recent=[{at,elapsed},...previous.recent.slice(0,limit-1)]
 const data={runs,best,bestAt,recent}
 try{localStorage.setItem(key,JSON.stringify(data));session.delete(key)}catch{session.set(key,data)}
 return {individual:true,first:runs===1,runs,best,elapsed}
}

export const readSoloMowing=account=>read(keyFor('mowing',account))
export const readSoloForage=account=>read(keyFor('forage',account))
export const recordSoloMowing=(account,elapsed,at)=>record(keyFor('mowing',account),elapsed,at)
export const recordSoloForage=(account,elapsed,at)=>({kind:'forage',...record(keyFor('forage',account),elapsed,at)})

export const readSoloCrayfish=account=>read(keyFor('crayfish',account))
export function recordSoloCrayfish(account,elapsed,at){
 if(!readSoloFishing(account).runs||readSoloCrayfish(account).runs)return null
 return {kind:'crayfish',...record(keyFor('crayfish',account),elapsed,at)}
}

export const soloNavaKey=account=>keyFor('nava',account)
export const readSoloNava=account=>read(soloNavaKey(account))
export function recordSoloNava(account,elapsed,at){
 if(readSoloNava(account).runs)return null
 return {kind:'nava',...record(soloNavaKey(account),elapsed,at)}
}
export const soloVegaVisited=account=>read(keyFor('vegaVisit',account)).runs>0
export function visitSoloVega(account){
 if(!soloVegaVisited(account))record(keyFor('vegaVisit',account),1)
}
export const readSoloBirds=account=>read(keyFor('birds',account))
export function recordSoloBirds(account,elapsed,at){
 if(!readSoloCrayfish(account).runs||readSoloBirds(account).runs)return null
 return {kind:'birds',...record(keyFor('birds',account),elapsed,at)}
}

export const readSoloFishing=account=>read(keyFor('fishing',account))
export function recordSoloFishing(account,elapsed,at){
 if(readSoloFishing(account).runs)return null
 return {kind:'fishing',...record(keyFor('fishing',account),elapsed,at)}
}

export const readSoloWine=account=>read(keyFor('wine',account))
export const readSoloCordero=account=>read(keyFor('cordero',account))
export const soloCorderoEligible=account=>readSoloWine(account).runs>0&&readSoloFiesta(account).runs>0
export function recordSoloCordero(account,elapsed,at){
 if(!soloCorderoEligible(account))return null
 return {kind:'cordero',...record(keyFor('cordero',account),elapsed,at)}
}
export function soloWineProgress(account){
 const wineDone=readSoloWine(account).runs>0
 const wineEligible=!wineDone&&[readSoloMowing,readSoloForage,readSoloFiesta].every(get=>get(account).runs>0)
 return {wineEligible,wineDone,barAccess:wineDone}
}
export function recordSoloWine(account,elapsed,at){
 if(!soloWineProgress(account).wineEligible)return null
 return {kind:'wine',...record(keyFor('wine',account),elapsed,at)}
}
