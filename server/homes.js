import {ObjectId} from 'mongodb'
import {lotById,onLot,homePlan,homeKinds,cellError,insideHome,worldPoint} from '../shared/homes.js'
import {woodStock} from '../shared/woodStore.js'
import {garageBlocked} from '../shared/driving.js'
import {trailerPoint} from '../shared/woodTruck.js'
import {materials} from './woodStore.js'
import {annotate} from './wallet.js'

const stale='La vivienda ha cambiado. Revisa el plano actualizado.'
const empty=()=>({level:0,rev:0,items:[]})
const validRot=n=>Number.isInteger(n)&&n>=0&&n<4

function edit(home,q,wood,inc){
 const {op,cell,floor,rot,kind}=q
 const items=home.items
 const index=items.findIndex(i=>i.cell===q.from&&i.floor===q.fromFloor)
 if(op==='store'){
  if(index<0)return stale
  const [item]=items.splice(index,1)
  inc['wood.'+item.kind]=1
  return
 }
 const error=cellError(home.level,floor,cell)
 if(error)return error
 if(!validRot(rot))return 'Elige una orientación.'
 if(items.some((m,i)=>m.cell===cell&&m.floor===floor&&(op!=='move'||i!==index)))return 'Ya hay un mueble ahí.'
 if(op==='move'){
  if(index<0)return stale
  Object.assign(items[index],{cell,floor,rot})
 }else if(op==='place'&&homeKinds.includes(kind)&&wood[kind]>0){
  items.push({kind,cell,floor,rot})
  inc['wood.'+kind]=-1
 }else return 'Elige un mueble disponible en tu inventario.'
}

export function homeStore(users,match,syncCargo,place){
 const projection={coins:1,boleaLots:1,boleaSales:1,wood:1,stone:1,vegaPlots:1,woodStorage:1,farms:1,farmVersion:1}
 return async function house(p,q){
  const key=q.plot,plot=lotById(key),id=p.id
  const allowed=()=>plot&&p.connected&&!p.team&&!p.bot&&!match.duel&&!p.vehicle&&!p.dead&&!p.trading&&!p.jump&&
    !p.vault&&!p.cinematic&&!p.hunt&&!p.swing&&!match.wood?.busy.has(id)&&!match.missionFor(p)&&
    p.builderDone&&p.homePlot===key&&match.players.get(id)===p&&onLot(p,plot)
  const denied='Visita tu solar a pie y completa «De piedra y madera».'
  if(!allowed())return {error:denied}
  const filter={_id:new ObjectId(id),'boleaLots.plot':key,'missions.builder.runs':{$gt:0}}
  const result=await match.publicCoins.board([id],async()=>{
   const row=await users.findOne(filter,{projection})
   if(!row||!allowed())return {receipt:{error:denied}}
   const lot=row.boleaLots.findIndex(d=>d.plot===key),path='boleaLots.'+lot+'.home'
   const current=row.boleaLots[lot].home??empty(),next=structuredClone(current)
   function state(user,error){
    const home=user.boleaLots[lot].home??empty(),wood=woodStock(user.wood)
    const sources=materials(p,user,match.cars)
    const available=wood.logs+sources.reduce((n,s)=>n+s.count,0)
    if(!(p.wood?.rev>wood.rev))p.wood=wood
    if(home.level&&(match.homes[key]?.rev??0)<home.rev){
     match.homes[key]=home
     match.emit('boleaHome',{plot:key,home})
    }
    const coins=user.coins??0
    return {coins:{[id]:coins},receipt:{plot:key,home,coins,wood,available,stone:user.stone??0,
     listed:!!user.boleaSales?.[key],...(error&&{error})}}
   }
   if(q.op==='info')return state(row)
   if(current.rev!==q.rev)return state(row,stale)
   if(q.op==='floor'){
    if(!homePlan(current.level)?.floors.includes(q.floor)||!insideHome(p,plot,current.level))
     return state(row,'Entra en la vivienda para cambiar de planta.')
    place(p,{...worldPoint(plot,0,-1.7),homeFloor:q.floor})
    return state(row)
   }
   if(row.boleaSales?.[key])return state(row,'Retira el anuncio del Ayuntamiento antes de modificar la vivienda.')
   const wood=woodStock(row.wood),inc={'wood.rev':1},update={$inc:inc,$set:{[path]:next}}
   const guard={...filter,['boleaLots.'+lot+'.plot']:key,[path+'.rev']:current.rev||null,
    ['boleaSales.'+key]:null,'wood.rev':row.wood?.rev??null}
   if(q.op==='build'){
    const plan=homePlan(current.level+1)
    if(!plan||q.level!==plan.level)return state(row,stale)
    if((row.coins??0)<plan.price)return state(row,'Te faltan monedas para la obra.')
    if((row.stone??0)<plan.stone)return state(row,'Necesitas más piedra de la cantera.')
    let remaining=plan.wood
    for(const src of [{path:'wood.logs',count:wood.logs},...materials(p,row,match.cars)]){
     const n=Math.min(remaining,src.count)
     if(!n)continue
     guard[src.path]={$gte:n}
     inc[src.path]=-n
     if(src.path.startsWith('woodStorage.'))guard.farmVersion=row.farmVersion??null
     remaining-=n
     if(!remaining)break
    }
    if(remaining)return state(row,'Faltan '+remaining+' de madera para la obra.')
    const works={[key]:{level:plan.level,items:[]}}
    if(match.cars.some(car=>{
     if(insideHome(car,plot,plan.level)&&!insideHome(car,plot,current.level))return true
     if(garageBlocked(car,works,car.x,car.z,car.yaw,key,true))return true
     if(!car.woodTruck)return false
     const {x,z}=trailerPoint(car)
     return garageBlocked({trailerBody:true},works,x,z,car.trailerYaw??car.yaw,key,true)
    }))return state(row,'Retira el vehículo o remolque que ocupa la zona de obra.')
    inc.stone=-plan.stone
    inc.coins=-plan.price
    guard.stone={$gte:plan.stone}
    guard.coins={$gte:plan.price}
    annotate(update,'Bolea · '+key+' · '+plan.name+' · Nivel '+plan.level,-plan.price)
    next.level=plan.level
    // Al abrir la cochera se recogen las piezas que ocupaban ese espacio.
    next.items=next.items.filter(item=>{
     if(!cellError(next.level,item.floor,item.cell))return true
     const slot='wood.'+item.kind
     inc[slot]=(inc[slot]??0)+1
     return false
    })
   }else{
    const problem=edit(next,q,wood,inc)
    if(problem)return state(row,problem)
   }
   next.rev++
   const saved=await users.findOneAndUpdate(guard,update,{projection,returnDocument:'after'})
   if(!saved)return {receipt:{error:stale}}
   const reply=state(saved)
   if(inc.stone)p.stone=(p.stone??row.stone)+inc.stone
   if(inc['wood.trailer'])syncCargo(match,id,p.wood)
   return reply
  })
  return result.receipt
 }
}
