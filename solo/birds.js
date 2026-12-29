import {atAxel,freeCages,makeStick,usable,sale,describe,birdFlight,canFreeBird} from '../shared/birds.js'
import {spotFor} from '../shared/birdGround.js'
import {birdRecord} from '../shared/captures.js'
import {recordSoloCapture} from './captures.js'
import {savePractice} from './tackle.js'

export function releaseBird(p,account,id){
 const gear=p.birdGear
 if(!p.birdsDone||!gear)return false
 const index=gear.birds.findIndex(b=>b.id===id)
 if(index<0)return false
 const [bird]=gear.birds.splice(index,1)
 savePractice(p,account)
 ;(p.birdFlights??=[]).push(birdFlight(bird,'cage',p,p.birdClock??0))
 return true
}

// El material pertenece al perfil local. La entrega a Axel devuelve
// una jaula vacía sin operaciones en la cuenta pública ni en el saldo.
export function practiceBirds(p,account,v,now,message){
 if(!p.birdsDone||!p.birdGear)return
 const gear=p.birdGear,sticks=p.birdSticks??=[]
 if(v.op==='sell'){
  const bird=gear.birds[0]
  if(!bird||v.id!==bird.id||!atAxel(p))return
  gear.birds.shift()
  savePractice(p,account)
  return sale(now,bird,true)
 }
 if(v.op==='place'){
  if(!gear.bait||freeCages(gear,sticks.length)<=0)return
  const spot=spotFor(p,sticks)
  if(!spot)return message('Busca tierra libre y separa los palos.')
  const id='solo-'+Date.now()+'-'+Math.random().toString(36).slice(2)
  sticks.push({...makeStick(spot,now,id,'park'),mine:true})
  gear.bait--
  message('Palo cebado · Mira el minimapa cuando pique.')
 }else if(v.op==='free'){
  const s=sticks.find(x=>x.id===v.id)
  if(!canFreeBird(p,s,now))return
  sticks.splice(sticks.indexOf(s),1)
  ;(p.birdFlights??=[]).push(birdFlight(s.bird,'stick',s,now))
  message(s.bird.name+' en libertad · Jaula libre')
 }else if(v.op==='take'){
  const s=sticks.find(x=>x.id===v.id)
  if(!usable(p,gear,s,sticks.length,now))return
  sticks.splice(sticks.indexOf(s),1)
  gear.birds.push(s.bird)
  recordSoloCapture(account,birdRecord(s.bird,false,Date.now()))
  message(describe(s.bird)+' · Enjaulado')
 }else return
 savePractice(p,account)
}
