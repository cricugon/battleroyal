import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {bagCapacity,ITEMS,freeWeaponSlot,load,baitRequirement} from '../shared/catalog.js'
import {AVIARY_CAPACITY,publicBirds} from '../shared/aviary.js'
import {freeCages} from '../shared/birds.js'
import {birdGear} from '../shared/tackle.js'
import {gunSpec} from '../shared/store.js'
import {xpForLevel,levelForXp} from '../shared/levels.js'
import {lynxBaitRecipe,lynxBaitState,lynxBaitUnlocked} from '../shared/lynxBait.js'
import {equipWeapon,removeWeapon} from './weaponSlots.js'
import {boot,restoreLot} from './huntLots.js'
import {henSnapshot} from './henFarm.js'
import {moveProduceLots} from './rentProduce.js'
import {cabinRoom,editCabin} from './cabinStore.js'
import {roomOccupied} from '../shared/taxidermy.js'
import {advanceFarm,crops} from '../shared/farming.js'
import {illegalGame} from '../shared/hunting.js'
import {plots,plotAt,validCell} from '../shared/vega.js'
import {truckFor,atTrailer} from '../shared/woodTruck.js'
import {ARMORY_KG,SHED_KG,furniture,nearFurniture,placementError,woodStock} from '../shared/woodStore.js'

const stale='El inventario ha cambiado. Vuelve a abrirlo.'
const denied='Solo puedes gestionar los muebles de tus huertas.'
const unavailable='Ahora no puedes usar la mesa ni el almacén.'
const harvestKg={beans:.1,lettuce:.4,cucumber:.25,potato:.15,zucchini:.3,tomato:.15,melon:2,watermelon:5}
const kg=n=>Math.round(n*1000)/1000
const bagKg=p=>load({...p,weapons:p.weapons??[],bag:p.bag??{}})
const used=rows=>kg(rows.reduce((sum,r)=>sum+r.weight*r.count,0))
const positive=n=>Number.isSafeInteger(n)&&n>0

// Comprobar el contenido real, incluso si hay algún objeto que ya no
// figura en el catálogo o que el jugador no puede retirar en este momento.
function occupied(stock){
 if(roomOccupied(stock?.room))return true
 if(stock?.hens){
  const {count,eggs}=henSnapshot(stock.hens,Date.now())
  if(count||eggs)return true
 }
 return stock?.birds?.length>0||stock?.logs>0||stock?.weapons?.length>0||stock?.gameBag?.length>0||stock?.fishBag?.length>0||
  [stock?.bag,stock?.seeds,stock?.produce].some(group=>group&&Object.values(group).some(n=>n>0))
}

function storedStock(raw={}){
 const {logs=0,bag={},seeds={},produce={},fishBag=[],weapons=[]}=raw
 const gameBag=(raw.gameBag??[]).map(restoreLot)
 return {logs,bag,seeds,produce,fishBag,gameBag,weapons,...(raw.rentProduce&&{rentProduce:raw.rentProduce})}
}

// La selección del cliente es solo un identificador y una cantidad. Los
// datos del ejemplar proceden de la mochila de la sala o del almacén privado.
function items(stock,kind,stored=false){
 const rows=[]
 function add(id,name,count,weight,group,key,detail){
  if(positive(count)&&weight>0)rows.push({id,name,count,weight,group,key,...(detail&&{detail})})
 }
 const armory=kind==='armory'
 if(armory){
  for(const [i,w] of stock.weapons.entries()){
   if(!w)continue
   const item=ITEMS[w.id]
   if(item?.type!=='weapon'&&w.id!=='knife')continue
   const detail=item.ammo?(stored?'':'Ranura '+(i+1)+' · ')+(w.mag??0)+' en el cargador · '+ITEMS[item.ammo].name:'Funda de cuchillo'
   add('weapon-'+i+'-'+w.id+'-'+(w.mag??0),item.name,1,item.weight,'weapons',i,detail)
  }
 }else add('logs','Leña',stock.logs,1,'logs')
 if(kind==='rack')return rows
 for(const [key,n] of Object.entries(stock.bag??{})){
  const item=ITEMS[key]
  if(!item||item.type==='weapon'||item.type==='melee')continue
  // La munición de cobertizos anteriores solo se puede sacar.
  if(armory&&item.type!=='ammo')continue
  if(!armory&&item.type==='ammo'&&!stored)continue
  add('bag-'+key,item.name,n,item.weight,'bag',key)
 }
 if(armory)return rows
 for(const [key,crop] of Object.entries(crops)){
  add('seed-'+key,'Semilla · '+crop.name,stock.seeds?.[key],.05,'seeds',key)
  add('produce-'+key,crop.name,stock.produce?.[key],harvestKg[key],'produce',key)
 }
 for(const group of ['fishBag','gameBag']){
  for(const [i,lot] of (stock[group]??[]).entries()){
   if(group==='gameBag'&&(illegalGame(lot)||lot.part==='whole'))continue
   add(lot.id,lot.name,1,lot.weight,group,i,lot.detail)
  }
 }
 return rows
}
function weaponBlock(p,w){
 if(freeWeaponSlot(p,w.id)<0)return w.id==='knife'?'Ya llevas un cuchillo.':'Deja libre una ranura de arma.'
}
const display=(rows,p,inside)=>rows.map(({group,key,...item})=>{
 if(group==='bag'&&ITEMS[key]?.type==='lure'){
  const reason=baitRequirement(p,key)
  if(reason)item.blocked=reason
 }
 if(group==='weapons'&&inside){
  const w=inside.weapons[key],blocked=weaponBlock(p,w)
  if(blocked)item.blocked=blocked
  const mag=gunSpec(w.id,p.activeUpgrades).mag
  if(w.mag>mag)item.detail+=' · Quedarán '+(w.mag-mag)+' en el armero'
 }
 return item
})
const allowed=(p,{group,key})=>{
 if(group==='bag'&&ITEMS[key]?.type==='lure')return !baitRequirement(p,key)
 if(group==='gameBag')return p.huntUnlocked&&!p.huntPermit
 if(group==='fishBag'||key==='bait')return p.fishingDone
 if(key==='crayfish'||key==='liver')return p.crayfishDone
 return true
}

function move(from,to,{group,key},count){
 if(group==='logs'){
  to.logs+=count
  from.logs-=count
 }else if(group==='fishBag'||group==='gameBag'){
  const [lot]=from[group].splice(key,1)
  to[group].push(lot)
 }else{
  if(group==='produce')moveProduceLots(from,to,key,count)
  to[group][key]=(to[group][key]??0)+count
  from[group][key]-=count
  if(!from[group][key])delete from[group][key]
 }
}

// En la mochila las posiciones son fijas. El armero conserva cada arma
// por separado, incluso dos del mismo modelo con cargadores distintos.
function moveWeapon(p,inside,key,deposit){
 if(deposit){
  const {id,mag=0}=p.weapons[key]
  const w={id,mag}
  inside.weapons.push(w)
  return w
 }
 const [w]=inside.weapons.splice(key,1)
 const spec=gunSpec(w.id,p.activeUpgrades)
 // Si desactivó el cargador ampliado, las balas sobrantes se quedan aquí.
 if(spec.ammo&&w.mag>spec.mag){
  inside.bag[spec.ammo]=(inside.bag[spec.ammo]??0)+w.mag-spec.mag
  w.mag=spec.mag
 }
 return w
}

// Solo se reserva el artículo elegido. Si se perdieron tanto la escritura
// como su comprobación, al volver no se debe restaurar una mochila antigua
// encima de lo que el jugador haya recogido o gastado desde entonces.
function reserve(p,{group,key,weight},count,deposit,lot){
 const bag=p.bag
 if(deposit){
  if(group==='bag'){
   bag[key]-=count
   if(!bag[key])delete bag[key]
  }else if(group==='weapons')removeWeapon(p,key)
  else p[group].splice(key,1)
 }
 return committed=>{
  if(committed===deposit||p.bag!==bag)return true
  if(kg(bagKg(p)+weight*count)>bagCapacity(p))return false
  if(group==='weapons'){
   const slot=deposit&&!p.weapons[key]?key:freeWeaponSlot(p,lot.id)
   if(slot<0)return false
   p.weapons[slot]=lot
   if(!deposit||!p.weapons[p.slot])equipWeapon(p,slot)
  }else if(group==='bag')bag[key]=(bag[key]??0)+count
  else (p[group]??=[]).splice(deposit?key:p[group].length,0,lot)
  return true
 }
}

// Las recetas grandes no caben en una mochila. Mostrar al dueño las
// reservas utilizables y volver a comprobarlas en la misma escritura.
export function materials(p,user,cars){
 const sources=[]
 if(user.wood?.trailer&&atTrailer(p,truckFor(cars,p.id))){
  sources.push({path:'wood.trailer',count:user.wood.trailer})
 }
 for(const plot of plots){
  const {id}=plot
  if(!user.vegaPlots?.includes(id))continue
  for(const {kind,cell} of user.farms?.[id]?.furniture??[]){
   if(kind!=='rack'&&kind!=='shed'||!validCell(plot,cell))continue
   const count=user.woodStorage?.[id]?.[cell]?.logs
   if(positive(count))sources.push({path:'woodStorage.'+id+'.'+cell+'.logs',count})
  }
 }
 return sources
}

export function setupWoodStore(db,counter,{birds,players,cars=[]}={}){
 const users=db.collection('users'),pending=new Set()
 const unconfirmed=new WeakMap()
 function sync(p,wood){
  if(!(p.wood?.rev>wood.rev))p.wood=wood
  return p.wood
 }

 // Una respuesta perdida no debe devolver al jugador una captura que se
 // guardó, ni descontarla dos veces. El recibo comparte la escritura con
 // ambas existencias permanentes y la revisión que vio el dueño.
 async function reconcile(p){
  const op=unconfirmed.get(p)
  const saved=await users.findOne({_id:op._id,woodReceipts:op.token},{projection:{wood:1,birdGear:1}})
  if(op.settle&&!op.settle(!!saved,saved))return false
  unconfirmed.delete(p)
  if(saved)sync(p,woodStock(saved.wood))
  return saved
 }
 async function commit(p,filter,update,settle,lesson){
  const token=randomUUID()
  update.$push={woodReceipts:{$each:[token],$slice:-32}}
  update.$inc??={}
  update.$inc['wood.rev']=1
  let saved
  try{
   saved=await users.findOneAndUpdate(filter,update,{projection:{wood:1},returnDocument:'after'})
  }catch(error){
   unconfirmed.set(p,{_id:filter._id,token,settle,lesson})
   saved=await reconcile(p)
   if(!saved)throw error
   return true
  }
  settle?.(!!saved)
  if(saved)sync(p,woodStock(saved.wood))
  else sync(p,woodStock((await users.findOne({_id:filter._id},{projection:{wood:1}}))?.wood))
  return !!saved
 }

 // Las jaulas de mano y las del expositor son permanentes. La misma
 // escritura mueve el ejemplar completo y actualiza su aspecto público.
 async function aviary(p,q,user,storage,filter,reject){
  if(birds?.pending.has(p.id))return reject('Espera a que termine la operación con los pájaros.')
  const {op,plot,cell}=q,gear=birdGear(user.birdGear),reserved=birds?.count(p.id)??0
  const raw=user.woodStorage?.[plot]?.[cell]?.birds??[]
  const inside=birdGear({cages:AVIARY_CAPACITY,birds:raw}).birds,outside=gear.birds
  const ids=[...inside,...outside].map(b=>b.id)
  if(inside.length!==raw.length||outside.length!==(user.birdGear?.birds?.length??0)||
   new Set(ids).size!==ids.length||ids.includes('lesson'))return reject('No se han podido comprobar las jaulas.')
  const full=()=>inside.length>=AVIARY_CAPACITY?'Las tres jaulas del expositor están ocupadas.':null
  const noCage=()=>freeCages(gear,reserved)>0?null:reserved?
   'Necesitas una jaula libre. Cada palo de liga reserva una.':'Necesitas una jaula de mano libre.'
  if(op!=='open'){
   const deposit=op==='deposit',from=deposit?outside:inside,to=deposit?inside:outside
   const index=from.findIndex(b=>b.id===q.id)
   if(index<0||q.count!==1)return reject('Elige un pájaro de tus jaulas.')
   const reason=deposit?full():noCage()
   if(reason)return reject(reason)
   to.push(from.splice(index,1)[0])
   const farm='farms.'+plot,slot=user.farms[plot].furniture.findIndex(m=>m.cell===cell)
   // Una venta, liberación, captura o compra concurrente cambia birdGear.
   // El traslado de la pieza y el plano se protegen con las dos revisiones.
   filter.birdGear=user.birdGear
   const update={$inc:{farmVersion:1,[farm+'.rev']:1},$set:{
    birdGear:gear,[storage+'.birds']:inside,[farm+'.furniture.'+slot+'.birds']:publicBirds(inside)
   }}
   const settle=(saved,latest)=>{
    if(saved){
     p.birdGear=latest?birdGear(latest.birdGear):gear
     const current=players?.get(p.id)
     if(current)current.birdGear=p.birdGear
    }
    return true
   }
   if(!await commit(p,filter,update,settle))return reject(stale)
  }
  const list=(items,blocked)=>items.map(b=>({...b,count:1,...(blocked&&{blocked})}))
  return {wood:p.wood,plot,cell,kind:'aviary',capacity:AVIARY_CAPACITY,cages:gear.cages,reserved,
   inside:list(inside,noCage()),outside:list(outside,full())}
 }

 // El plano del dueño indica qué muebles están llenos sin exponer los
 // artículos. Para abrirlos o hacer traslados sigue haciendo falta ir allí.
 async function arrange(p,q,plot,user,filter,reject){
  const {op,kind,cell,rot=0}=q,key=plot.id,path='farms.'+key,storage='woodStorage.'+key+'.'
  const farm={rev:0,cells:{},water:null,furniture:[],...user.farms?.[key]}
  const contents=user.woodStorage?.[key]??{}
  function plan(){
   advanceFarm(plot,farm,Date.now())
   const filled=farm.furniture.filter(m=>occupied(contents[m.cell])).map(m=>m.cell)
   const furniture=farm.furniture.map(piece=>{
    if(piece.kind!=='coop')return piece
    const {count,mask,eggs}=henSnapshot(contents[piece.cell]?.hens,Date.now())
    return {...piece,count,mask,eggs}
   })
   return {wood:p.wood,plot:key,farm:{...farm,furniture,owner:user.name},filled}
  }
  if(op==='plan')return plan()

  const from=op==='move'?q.from:cell
  const piece=farm.furniture.find(m=>m.cell===from)
  const update={$inc:{farmVersion:1},$set:{}}
  if(op==='room'||op==='furnish'){
   if(piece?.kind!=='cabin')return reject('Elige una cabaña de tu huerta.')
   const room=cabinRoom(contents[cell]?.room),trophies=user.trophies??[]
   if(op==='furnish'){
    const error=editCabin(q,room,trophies,p.wood,piece,storage+cell,update)
    if(error)return reject(error)
    // Los encargos al cazador incrementan wood.rev en la misma escritura
    // que añade el trofeo. La revisión también protege muebles y traslados.
    update.$inc[path+'.rev']=1
    update.$set[path+'.furniture']=farm.furniture
    if(!await commit(p,filter,update))return reject(stale)
    farm.rev++
    contents[cell]={...contents[cell],room}
   }
   return {...plan(),room,trophies}
  }
  if(op!=='place'){
   if(!piece||op==='move'&&piece.kind!==kind)return reject(stale)
   farm.furniture=farm.furniture.filter(m=>m!==piece)
  }
  if(op==='pack'){
   if(piece.kind==='cabin'&&occupied(contents[cell]))return reject('Retira los trofeos y muebles antes de guardar la cabaña.')
   if(occupied(contents[cell]))return reject(piece.kind==='coop'?'No puedes guardar el gallinero con gallinas o huevos. Puedes moverlo.':'Vacía el mueble antes de recogerlo.')
   update.$inc['wood.'+piece.kind]=1
   update.$unset={[storage+cell]:1}
  }else{
   if(user.vegaSales?.[key]||user.rentOffers?.[key])return reject('Retira el anuncio de la huerta antes de colocar muebles.')
   if(user.vegaReturn?.pending)return reject('Elige primero qué huerta devolver al Ayuntamiento.')
   filter['vegaSales.'+key]=null
   filter['rentOffers.'+key]=null
   filter['vegaReturn.pending']={$ne:true}
   // La nueva huella puede solaparse con la original, pero no con otro mueble.
   const problem=placementError(plot,farm,kind,cell,rot)
   if(problem)return reject(problem)
   if(op==='place'||from!==cell){
    if(Object.hasOwn(contents,cell))return reject('Ya hay un almacén en esa casilla.')
    filter[storage+cell]={$exists:false}
   }
   if(op==='place'){
    if(!user.wood?.[kind])return reject('Necesitas un mueble guardado. Puedes fabricarlo o comprarlo en Mayor.')
    filter['wood.'+kind]={$gt:0}
    update.$inc['wood.'+kind]=-1
   }else if(from!==cell&&Object.hasOwn(contents,from)){
    // Cambiar el ancla y el almacén en la misma escritura. Se conservan
    // intactos los identificadores de capturas, precios y metadatos de origen.
    update.$rename={[storage+from]:storage+cell}
    contents[cell]=contents[from]
   }
   farm.furniture.push({...piece,kind,cell,rot})
  }
  farm.rev++
  if(!user.farms?.[key]?.cells)update.$set[path]=farm
  else{
   update.$inc[path+'.rev']=1
   update.$set[path+'.furniture']=farm.furniture
  }
  if(!await commit(p,filter,update))return reject(stale)
  return plan()
 }

 async function perform(p,q){
  const {op,kind,cell}=q,_id=new ObjectId(p.id),lesson=p.woodRun
  const local=op==='open'||op==='deposit'||op==='withdraw'
  const fields={wood:1},filter={_id}
  if(op==='craft')fields.xp=1
  const reserves=q.useStock===true&&!lesson&&(op==='list'||op==='craft'&&kind!==lynxBaitRecipe.id)
  if(reserves)Object.assign(fields,{vegaPlots:1,farms:1,woodStorage:1,farmVersion:1})
  if(op==='craft'&&kind===lynxBaitRecipe.id)Object.assign(fields,{birdGear:1,lynxBaitMadeAt:1,'missions.ambush.runs':1})
  let plot,storage
  if(op==='room'||op==='furnish')fields.trophies=1
  if(op==='collection')Object.assign(fields,{trophies:1,farms:1,vegaPlots:1})
  if(op!=='list'&&op!=='craft'&&op!=='collection'){
   plot=plots.find(m=>m.id===q.plot)
   if(!plot||op!=='plan'&&!validCell(plot,cell)||op==='move'&&!validCell(plot,q.from))return {error:denied}
   if(local&&plotAt(p.x,p.z)!==plot)return {error:'Acércate al mueble de tu huerta.'}
   filter.vegaPlots=plot.id
   storage='woodStorage.'+plot.id+(local?'.'+cell:'')
   Object.assign(fields,{['farms.'+plot.id]:1,[storage]:1,farmVersion:1})
   if(local)Object.assign(fields,{farmStock:1,birdGear:1,rentProduce:1})
   else Object.assign(fields,{name:1,['vegaSales.'+plot.id]:1,['rentOffers.'+plot.id]:1,'vegaReturn.pending':1})
  }
  const user=await users.findOne(filter,{projection:fields})
  if(!user)return {error:denied}
  const wood=woodStock(user.wood)
  sync(p,wood)
  const reject=error=>({wood:p.wood,error})
  if(plot&&user.rentOffers?.[plot.id]?.tenant)return reject('Esta huerta está cedida a rento.')
  const sources=reserves?materials(p,user,cars):[]
  function extra(){
   if(!reserves)return {}
   const trailer=sources.find(s=>s.path==='wood.trailer')?.count??0
   return {nearbyLogs:trailer,storedLogs:sources.reduce((sum,s)=>sum+s.count,0)-trailer}
  }
  if(op==='list')return {wood:p.wood,...extra()}
  if(op==='collection'){
   const homes=[]
   for(const plot of user.vegaPlots??[])for(const piece of user.farms?.[plot]?.furniture??[]){
    if(piece.kind==='cabin')homes.push({plot,cell:piece.cell})
   }
   return {wood:p.wood,trophies:user.trophies??[],homes}
  }
  if(op!=='open'&&op!=='plan'&&op!=='room'&&q.rev!==wood.rev)return reject(stale)
  if(p.dead||p.connected===false||p.vehicle||p.cinematic||p.team||p.bot||p.jump||p.vault||p.smoke||
   p.woodRun!==lesson||p.hunt?.mode==='skin')return reject(unavailable)
  filter['wood.rev']=user.wood?.rev??null
  if(p.woodRun){
   if(op!=='craft'||kind!=='rack'||p.woodRun.phase!=='craft')return reject('Sigue la lección de Axel.')
  }else if(op==='craft'){
   // La mesa desbloquea la fabricación. Las piezas adquiridas en Mayor
   // se colocan, recuperan y usan con los mismos permisos de propiedad.
   if(!wood.bench)return reject('Necesitas la mesa de trabajo de Axel.')
   filter['wood.bench']=true
  }
  if(op==='craft'){
   if(kind===lynxBaitRecipe.id){
    if(!lynxBaitUnlocked(p)||!(user.missions?.ambush?.runs>0))return reject(lynxBaitRecipe.missionNote)
    const now=Date.now(),weight=ITEMS[kind].weight
    const state=lynxBaitState({...p,level:levelForXp(user.xp),birdGear:user.birdGear,lynxBaitMadeAt:user.lynxBaitMadeAt},now)
    if(state.error)return reject(state.error)
    if(kg(bagKg(p)+weight)>bagCapacity(p))return reject('Haz hueco en la mochila para el cebo.')
    // Se toman plumas sin sacar las aves de sus jaulas. Si se vendió o
    // soltó alguna mientras tanto, la misma escritura cancela la receta.
    filter.xp={$gte:xpForLevel(lynxBaitRecipe.level)}
    filter['missions.ambush.runs']={$gt:0}
    filter.birdGear=user.birdGear
    filter.lynxBaitMadeAt=user.lynxBaitMadeAt??null
    const deliver=reserve(p,{group:'bag',key:kind,weight},1,false)
    const settle=saved=>{
     if(saved)p.lynxBaitMadeAt=now
     return deliver(saved)
    }
    if(!await commit(p,filter,{$set:{lynxBaitMadeAt:now}},settle))return reject(stale)
    return {wood:p.wood,crafted:kind}
   }
   if(typeof kind!=='string'||!Object.hasOwn(furniture,kind))return reject('Elige un mueble.')
   // La lección admite únicamente el leñero de Axel. El nivel se exige
   // al fabricar por libre, nunca para recuperar un mueble ya adquirido.
   const {cost,level}=furniture[kind]
   if(!lesson&&level>1){
    const min=xpForLevel(level)
    if((user.xp??0)<min)return reject('Necesitas el nivel '+level+' para fabricar este mueble.')
    filter.xp={$gte:min}
   }
   const update={$inc:{['wood.'+kind]:1}}
   let missing=cost
   for(const source of [{path:'wood.logs',count:wood.logs},...sources]){
    const take=Math.min(missing,source.count)
    if(!take)continue
    if(source.path.startsWith('woodStorage.'))filter.farmVersion=user.farmVersion??null
    filter[source.path]={$gte:take}
    update.$inc[source.path]=-take
    missing-=take
    source.count-=take
    if(!missing)break
   }
   if(missing)return reject('Necesitas '+cost+' unidades de leña.')
   if(!await commit(p,filter,update,null,lesson))return reject(stale)
   return {wood:p.wood,crafted:kind,...extra()}
  }

  filter.farmVersion=user.farmVersion??null
  if(!local)return arrange(p,q,plot,user,filter,reject)
  const piece=user.farms?.[plot.id]?.furniture?.find(m=>m.cell===cell)
  if(piece?.kind==='coop')return reject('Entra por la cancela para atender las gallinas.')
  if(piece?.kind==='cabin')return reject('Entra en la cabaña por la puerta.')
  if(!piece||plotAt(p.x,p.z)!==plot||p.deck!=null||Math.abs(p.y??0)>1||!nearFurniture(p,plot,piece)){
   return reject('Acércate al mueble de tu huerta.')
  }
  if(piece.kind==='aviary')return aviary(p,q,user,storage,filter,reject)
  const inside=storedStock(user.woodStorage?.[plot.id]?.[cell])
  const outside=storedStock({logs:wood.logs,seeds:user.farmStock?.seeds,produce:user.farmStock?.produce,rentProduce:user.rentProduce,
   weapons:p.weapons,bag:{...p.bag},fishBag:[...p.fishBag??[]],gameBag:[...p.gameBag??[]]})
  const capacity=piece.kind==='rack'?null:piece.kind==='armory'?ARMORY_KG:SHED_KG
  if(op!=='open'){
   const deposit=op==='deposit',from=deposit?outside:inside,to=deposit?inside:outside
   const row=items(from,piece.kind,!deposit).find(r=>r.id===q.id)
   if(!row||!positive(q.count)||q.count>row.count||!allowed(p,row))return reject('Revisa el artículo y la cantidad.')
   const {group}=row,carried=group==='bag'||group==='gameBag'||group==='fishBag'||group==='weapons'
   if(!deposit&&(carried||group==='logs')&&kg(bagKg(p)+row.weight*q.count)>bagCapacity(p))return reject('No cabe en la mochila.')
   if((group==='fishBag'||group==='gameBag')&&to[group].some(l=>l.id===q.id))return reject(stale)
   let lot
   if(group==='weapons'){
    const blocked=!deposit&&weaponBlock(p,inside.weapons[row.key])
    if(blocked)return reject(blocked)
    lot=moveWeapon(p,inside,row.key,deposit)
   }else{
    if(group==='fishBag'||group==='gameBag')lot=from[group][row.key]
    move(from,to,row,q.count)
   }
   if(capacity&&used(items(inside,piece.kind,true))>capacity)return reject('El '+furniture[piece.kind].name.toLowerCase()+' admite hasta '+capacity+' kg.')
   if(!Number.isSafeInteger(to.logs))return reject('Revisa la cantidad de leña.')
   const stored={...inside,gameBag:inside.gameBag.map(lot=>({...lot,boot}))}
   const update={$set:{[storage]:stored}}
   if(group==='logs')update.$set['wood.logs']=outside.logs
   if(group==='seeds'||group==='produce'){
    update.$set['farmStock.'+group]=outside[group]
    if(group==='produce'&&outside.rentProduce)update.$set.rentProduce=outside.rentProduce
    update.$inc={farmVersion:1}
   }
   // La mochila es de la partida. Se aparta el depósito antes de escribir
   // y solo se entrega una retirada tras confirmarla. El mostrador bloquea
   // las demás acciones y aplaza el botín al desconectar durante el traslado.
   const settle=carried?reserve(p,row,q.count,deposit,lot):null
   if(!await commit(p,filter,update,settle))return reject(stale)
  }
  const storedItems=items(inside,piece.kind,true)
  return {wood:p.wood,plot:q.plot,cell,kind:piece.kind,capacity,kg:used(storedItems),bagKg:bagKg(p),bigBag:!!p.bigBag,
   inside:display(storedItems,p,inside),outside:display(items(outside,piece.kind),p)}
 }

 async function request(p,q){
  if(!p||!ObjectId.isValid(p.id)||p.connected===false||p.team||p.bot||p.dead||p.vehicle||p.cinematic||
   p.trading||!['list','craft','plan','place','pack','move','open','deposit','withdraw','room','furnish','collection'].includes(q?.op))return {error:unavailable}
  if(pending.has(p.id))return {error:'Espera a que termine la operación anterior.'}
  const trade=q.op==='deposit'||q.op==='withdraw'||unconfirmed.has(p)||
   q.op==='craft'&&q.kind===lynxBaitRecipe.id&&lynxBaitUnlocked(p)
  pending.add(p.id)
  try{
   if(trade)counter?.beginTrade(p)
   if(unconfirmed.has(p)){
    const {lesson}=unconfirmed.get(p)
    const saved=await reconcile(p)
    if(saved===false)return {error:'Haz hueco en la mochila para terminar el traslado anterior.'}
    // Axel sigue esperando la confirmación del primer leñero.
    if(saved&&lesson&&p.woodRun===lesson)return {wood:p.wood,crafted:'rack'}
   }
   return await perform(p,q)
  }finally{
   pending.delete(p.id)
   if(trade)counter?.endTrade(p)
  }
 }
 return {request}
}
