import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {CAPACITY,ITEMS,load} from '../shared/catalog.js'
import {advanceFarm,crops} from '../shared/farming.js'
import {illegalGame} from '../shared/hunting.js'
import {plotAt,validCell} from '../shared/vega.js'
import {SHED_KG,furniture,nearFurniture,nearPlacement,placementError,woodStock} from '../shared/woodStore.js'

const stale='El inventario ha cambiado. Vuelve a abrirlo.'
const denied='Solo puedes usar tus propios muebles dentro de tu huerta.'
const unavailable='Ahora no puedes usar la mesa ni el almacén.'
const harvestKg={beans:.1,lettuce:.4,cucumber:.25,potato:.15,zucchini:.3,tomato:.15,melon:2,watermelon:5}
const kg=n=>Math.round(n*1000)/1000
const bagKg=p=>load({weapons:p.weapons??[],bag:p.bag??{},armor:p.armor,plate:p.plate,gameBag:p.gameBag,fishBag:p.fishBag})
const used=rows=>kg(rows.reduce((sum,r)=>sum+r.weight*r.count,0))
const positive=n=>Number.isSafeInteger(n)&&n>0
const boot=randomUUID()

// Los números de animales vuelven a empezar en cada arranque. Las partes
// de una misma pieza deben seguir compartiendo cupo al sacarlas juntas.
function storedStock(raw={}){
 const {logs=0,bag={},seeds={},produce={},fishBag=[]}=raw
 const gameBag=(raw.gameBag??[]).map(({boot:origin,...lot})=>{
  if(origin&&origin!==boot&&/^hunt-\d+-/.test(lot.id))lot.id='hunt-'+origin+'-'+lot.id.slice(5)
  return lot
 })
 return {logs,bag,seeds,produce,fishBag,gameBag}
}

// La selección del cliente es solo un identificador y una cantidad. Los
// datos del ejemplar proceden de la mochila de la sala o del almacén privado.
function items(stock,kind){
 const rows=[]
 function add(id,name,count,weight,group,key,detail){
  if(positive(count)&&weight>0)rows.push({id,name,count,weight,group,key,...(detail&&{detail})})
 }
 add('logs','Leña',stock.logs,1,'logs')
 if(kind==='rack')return rows
 for(const [key,n] of Object.entries(stock.bag??{})){
  const item=ITEMS[key]
  if(item&&item.type!=='weapon'&&item.type!=='melee')add('bag-'+key,item.name,n,item.weight,'bag',key)
 }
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
const display=rows=>rows.map(({group,key,...item})=>item)
const allowed=(p,{group,key})=>{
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
  to[group][key]=(to[group][key]??0)+count
  from[group][key]-=count
  if(!from[group][key])delete from[group][key]
 }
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
  }else p[group].splice(key,1)
 }
 return committed=>{
  if(committed===deposit||p.bag!==bag)return true
  if(kg(bagKg(p)+weight*count)>CAPACITY)return false
  if(group==='bag')bag[key]=(bag[key]??0)+count
  else (p[group]??=[]).splice(deposit?key:p[group].length,0,lot)
  return true
 }
}

export function setupWoodStore(db,counter){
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
  const saved=await users.findOne({_id:op._id,woodReceipts:op.token},{projection:{wood:1}})
  if(op.settle&&!op.settle(!!saved))return false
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

 async function perform(p,q){
  const {op,kind,cell,rot=0}=q,_id=new ObjectId(p.id),lesson=p.woodRun
  const local=op!=='list'&&op!=='craft',plot=local&&plotAt(p.x,p.z)
  if(local&&(!plot||plot.id!==q.plot||!validCell(plot,cell)))return {error:denied}
  const path='farms.'+q.plot,storage='woodStorage.'+q.plot+'.'+cell
  const fields={wood:1}
  if(local)Object.assign(fields,{name:1,[path]:1,[storage]:1,farmVersion:1,farmStock:1,
   ['vegaSales.'+q.plot]:1,'vegaReturn.pending':1})
  const filter={_id,...(local&&{vegaPlots:q.plot})}
  const user=await users.findOne(filter,{projection:fields})
  if(!user)return {error:denied}
  const wood=woodStock(user.wood)
  sync(p,wood)
  const reject=error=>({wood:p.wood,error})
  if(op==='list')return {wood:p.wood}
  if(op!=='open'&&q.rev!==wood.rev)return reject(stale)
  if(p.dead||p.connected===false||p.vehicle||p.cinematic||p.team||p.bot||p.jump||p.vault||p.smoke||
   p.woodRun!==lesson||p.hunt?.mode==='skin')return reject(unavailable)
  filter['wood.rev']=user.wood?.rev??null
  if(p.woodRun){
   if(op!=='craft'||kind!=='rack'||p.woodRun.phase!=='craft')return reject('Sigue la lección de Axel.')
  }else{
   if(!wood.bench)return reject('Necesitas la mesa de trabajo de Axel.')
   filter['wood.bench']=true
  }
  if(op==='craft'){
   if(typeof kind!=='string'||!Object.hasOwn(furniture,kind))return reject('Elige un mueble.')
   const {cost}=furniture[kind]
   if(wood.logs<cost)return reject('Necesitas '+cost+' unidades de leña.')
   filter['wood.logs']={$gte:cost}
   const update={$inc:{'wood.logs':-cost,['wood.'+kind]:1}}
   if(!await commit(p,filter,update,null,lesson))return reject(stale)
   return {wood:p.wood,crafted:kind}
  }

  const farm=user.farms?.[q.plot]
  if(!farm||plotAt(p.x,p.z)!==plot||p.deck!=null||Math.abs(p.y??0)>1)return reject(denied)
  const pieces=farm.furniture??=[],piece=pieces.find(m=>m.cell===cell)
  const inside=storedStock(user.woodStorage?.[q.plot]?.[cell])
  filter.farmVersion=user.farmVersion??null
  if(op!=='place'&&(!piece||!nearFurniture(p,plot,piece)))return reject('Acércate al mueble de tu huerta.')
  if(op==='place'||op==='pack'){
   let item
   if(op==='place'){
    if(!nearPlacement(p,plot,cell))return reject('Acércate a la casilla para colocar el mueble.')
    if(user.vegaSales?.[q.plot])return reject('Retira el anuncio de la huerta antes de colocar muebles.')
    if(user.vegaReturn?.pending)return reject('Elige primero qué huerta devolver al Ayuntamiento.')
    const problem=placementError(plot,farm,kind,cell,rot)
    if(problem)return reject(problem)
    if(!wood[kind])return reject('Primero fabrica ese mueble en la mesa de trabajo.')
    item=kind
    filter['vegaSales.'+q.plot]=null
    filter['vegaReturn.pending']={$ne:true}
    filter['wood.'+item]={$gt:0}
    pieces.push({kind,cell,rot})
   }else{
    if(items(inside,'shed').length)return reject('Vacía el mueble antes de recogerlo.')
    item=piece.kind
    pieces.splice(pieces.indexOf(piece),1)
   }
   const inc={farmVersion:1,[path+'.rev']:1,['wood.'+item]:op==='place'?-1:1}
   const update={$inc:inc,$set:{[path+'.furniture']:pieces},...(op==='pack'&&{$unset:{[storage]:1}})}
   if(!await commit(p,filter,update))return reject(stale)
   advanceFarm(plot,farm,Date.now())
   return {wood:p.wood,plot:q.plot,farm:{...farm,owner:user.name,rev:farm.rev+1,furniture:pieces}}
  }

  const outside=storedStock({logs:wood.logs,seeds:user.farmStock?.seeds,produce:user.farmStock?.produce,
   bag:{...p.bag},fishBag:[...p.fishBag??[]],gameBag:[...p.gameBag??[]]})
  const capacity=piece.kind==='rack'?null:SHED_KG
  if(op!=='open'){
   const deposit=op==='deposit',from=deposit?outside:inside,to=deposit?inside:outside
   const row=items(from,piece.kind).find(r=>r.id===q.id)
   if(!row||!positive(q.count)||q.count>row.count||!allowed(p,row))return reject('Revisa el artículo y la cantidad.')
   const {group}=row,carried=group==='bag'||group==='gameBag'||group==='fishBag'
   if(!deposit&&carried&&kg(bagKg(p)+row.weight*q.count)>CAPACITY)return reject('No cabe en la mochila.')
   if((group==='fishBag'||group==='gameBag')&&to[group].some(l=>l.id===q.id))return reject(stale)
   const lot=group==='fishBag'||group==='gameBag'?from[group][row.key]:null
   move(from,to,row,q.count)
   if(capacity&&used(items(inside,piece.kind))>capacity)return reject('El cobertizo admite hasta '+SHED_KG+' kg.')
   if(!Number.isSafeInteger(to.logs))return reject('Revisa la cantidad de leña.')
   const stored={...inside,gameBag:inside.gameBag.map(lot=>({...lot,boot}))}
   const update={$set:{[storage]:stored}}
   if(group==='logs')update.$set['wood.logs']=outside.logs
   if(group==='seeds'||group==='produce'){
    update.$set['farmStock.'+group]=outside[group]
    update.$inc={farmVersion:1}
   }
   // La mochila es de la partida. Se aparta el depósito antes de escribir
   // y solo se entrega una retirada tras confirmarla. El mostrador bloquea
   // las demás acciones y aplaza el botín al desconectar durante el traslado.
   const settle=carried?reserve(p,row,q.count,deposit,lot):null
   if(!await commit(p,filter,update,settle))return reject(stale)
  }
  const storedItems=items(inside,piece.kind)
  return {wood:p.wood,plot:q.plot,cell,kind:piece.kind,capacity,kg:used(storedItems),bagKg:bagKg(p),
   inside:display(storedItems),outside:display(items(outside,piece.kind))}
 }

 async function request(p,q){
  if(!p||!ObjectId.isValid(p.id)||p.connected===false||p.team||p.bot||p.dead||p.vehicle||p.cinematic||
   p.trading||!['list','craft','place','pack','open','deposit','withdraw'].includes(q?.op))return {error:unavailable}
  if(pending.has(p.id))return {error:'Espera a que termine la operación anterior.'}
  const trade=q.op==='deposit'||q.op==='withdraw'||unconfirmed.has(p)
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
