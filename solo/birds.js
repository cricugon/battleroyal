import {atAxel,freeCages,makeStick,usable,sale,describe} from '../shared/birds.js'
import {spotFor} from '../shared/birdGround.js'
import {birdRecord} from '../shared/captures.js'
import {recordSoloCapture} from './captures.js'
import {savePractice} from './tackle.js'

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
