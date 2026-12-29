import {PAGE_SIZE,addCapture,emptySummary} from '../shared/captures.js'
import {validBird} from '../shared/birdSpecies.js'

// Individual conserva el libro en este dispositivo, separado por cuenta.
const session=new Map()
const keyFor=account=>account?'robledo-royale-solo-captures-'+account:'robledo-royale-guest-captures'
export const SOLO_CAPTURE_LIMIT=500

function valid(row){
 if(!Number.isSafeInteger(row?.at)||row.at<=0||row.at>8640000000000000)return false
 if(row.kind==='birds')return !row.loot&&validBird({...row,id:'history'})
 if(!Number.isFinite(row.weight)||row.weight<=0)return false
 if(row.kind==='fish')return typeof row.species==='string'&&Number.isFinite(row.price)
 return row.kind==='crayfish'&&Number.isInteger(row.count)&&row.count>=5&&row.count<=20
}

function read(key){
 let saved=session.get(key)
 if(!saved)try{saved=JSON.parse(localStorage.getItem(key))}catch{}
 const captures=Array.isArray(saved?.captures)?saved.captures.filter(valid).slice(0,SOLO_CAPTURE_LIMIT):[]
 const summary=emptySummary()
 for(const field of Object.keys(summary)){
  const n=saved?.summary?.[field]
  if(Number.isFinite(n)&&n>=0)summary[field]=n
 }
 return {captures,summary}
}

export function recordSoloCapture(account,row){
 if(!valid(row))return
 const key=keyFor(account),book=read(key)
 // Los récords y contadores sobreviven al recorte de las fichas antiguas.
 addCapture(book.summary,row)
 book.captures.unshift(row)
 if(book.captures.length>SOLO_CAPTURE_LIMIT)book.captures.pop()
 try{localStorage.setItem(key,JSON.stringify(book));session.delete(key)}catch{session.set(key,book)}
}

export function readSoloCaptures(account,kind='all',page=1){
 const {captures,summary}=read(keyFor(account))
 const rows=kind==='all'?captures:captures.filter(row=>row.kind===kind)
 const start=(page-1)*PAGE_SIZE
 return {captures:rows.slice(start,start+PAGE_SIZE),page,pageSize:PAGE_SIZE,total:rows.length,summary}
}
