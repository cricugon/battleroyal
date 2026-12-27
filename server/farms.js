import {ObjectId} from 'mongodb'
import {plots,validCell,cellSize} from '../shared/vega.js'
import {farmStock} from '../shared/farmStock.js'
import {workFarm,waterUntil,advanceFarm,dayAt,flowMs,tools} from '../shared/farming.js'

const find=id=>plots.find(plot=>plot.id===id)
const empty=()=>({cells:{},water:null,rev:0})
const stale='La huerta ha cambiado. Revisa las casillas antes de continuar.'
const maxFlows=3
const bikeColor={$arrayElemAt:[['red','blue','black'],{$floor:{$multiply:[{$rand:{}},3]}}]}

// Retirada de la antigua prueba. La escritura y el Vespino ya eran reales.
// La propia eliminación de los campos de prueba marca la conversión hecha.
export async function retireFarmTrial(users,clock=Date.now){
 const pending={normalized:'cugon',$or:[{farmTestPlot:{$exists:true}},{farmTestStock:{$exists:true}}]}
 for(;;){
  const user=await users.findOne(pending,{projection:{farmVersion:1,farmTestStock:1,farmTestPlot:1,farms:1,vegaPlots:1}})
  if(!user)return
  const set={},key=user.farmTestPlot
  for(const tool of Object.keys(tools)){
   if(user.farmTestStock?.tools?.[tool]===true)set['farmStock.tools.'+tool]=true
  }
  const farm=user.farms?.[key]
  if(find(key)&&user.vegaPlots?.includes(key)&&farm){
   for(const [index,cell] of Object.entries(farm.cells)){
    if(cell.type==='crop'||cell.type==='dry')farm.cells[index]={type:'soil'}
   }
   delete farm.testDays
   farm.day=dayAt(clock())
   farm.rev++
   set['farms.'+key]=farm
  }
  // Invalidar también los pedidos abiertos cuando aún se ofrecían gratis.
  // Si otra instancia trabajó la tierra o movió stock, releer antes de guardar.
  const result=await users.updateOne({...pending,_id:user._id,farmVersion:user.farmVersion??null},{
   ...(Object.keys(set).length&&{$set:set}),$unset:{farmTestPlot:1,farmTestStock:1},
   $inc:{farmVersion:1,storeVersion:1}
  })
  if(result.matchedCount)return
 }
}

// Propiedad, saldo, cosecha, inventario y reserva de agua viven en el
// documento de la cuenta. Las dos restricciones globales se arbitran con
// índices únicos, también si se conectan dos procesos al mismo MongoDB.
export async function setupFarms(db,clock=Date.now,plotOwners){
 const users=db.collection('users')
 await users.createIndex({vegaPlots:1},{unique:true,sparse:true})
 await users.createIndex({'irrigation.slot':1},{unique:true,sparse:true})
 await retireFarmTrial(users,clock)
 // También reciben su moto las cuentas con escrituras anteriores al regalo.
 await users.updateMany({'vegaPlots.0':{$exists:true},vespino:null},[{$set:{vespino:bikeColor}}])
 async function ownership(){
  const owners={}
  for await(const row of users.find({vegaPlots:{$exists:true}},{projection:{name:1,vegaPlots:1}})){
   for(const key of row.vegaPlots){
    owners[key]=row.name
    plotOwners?.set(key,String(row._id))
   }
  }
  return owners
 }
 if(plotOwners)await ownership()
 async function catalogue(id){
  const me=await users.findOne({_id:new ObjectId(id)},{projection:{coins:1,vegaPlots:1,vespino:1}})
  const owners=await ownership()
  return {owners,owned:me.vegaPlots??[],coins:me.coins??0,now:clock(),vespino:me.vespino}
 }
 async function buy(id,{plot:key,price}){
  const plot=find(key)
  if(!plot||price!==plot.price)return {error:'Revisa la parcela y su precio.'}
  let before
  try{
   // La escritura, el cobro y el primer color se confirman juntos, incluso
   // si la cuenta intenta comprar dos parcelas distintas a la vez.
   before=await users.findOneAndUpdate({_id:new ObjectId(id),coins:{$gte:price},vegaPlots:{$ne:key}},
    [{$set:{coins:{$subtract:['$coins',price]},farmVersion:{$add:[{$ifNull:['$farmVersion',0]},1]},
     vegaPlots:{$concatArrays:[{$ifNull:['$vegaPlots',[]]},[key]]},['farms.'+key]:empty(),
     vespino:{$ifNull:['$vespino',bikeColor]}}}],{projection:{vespino:1},returnDocument:'before'})
  }catch(e){if(e.code!==11000)throw e}
  if(before)plotOwners?.set(key,id)
  const result=await catalogue(id)
  if(!before)result.error=result.owners[key]?'Esta huerta ya tiene dueño.':'Te faltan monedas para comprar esta huerta.'
  else if(!before.vespino)result.gift=true
  return result
 }

 // En camino, solo envía los sembrados cercanos que han cambiado desde
 // la última visita. No forma parte de los fotogramas de movimiento.
 async function nearby(z,known){
  const now=clock(),farms={},stamps={}
  const close=plots.filter(p=>Math.abs(p.gate.z-z)<190)
  if(!close.length)return {farms,stamps,now}
  const projection={name:1,vegaPlots:1}
  for(const p of close)projection['farms.'+p.id]=1
  const rows=users.find({vegaPlots:{$in:close.map(p=>p.id)}},{projection})
  for await(const row of rows)for(const plot of close){
   const f=row.farms?.[plot.id]
   if(!f)continue
   const tick=f.water?Math.min(f.water.path.length,Math.floor((now-f.water.start)/flowMs)):0
   const stamp=[f.rev,dayAt(now),tick].join('.')
   if(known?.[plot.id]===stamp)continue
   advanceFarm(plot,f,now)
   farms[plot.id]={...f,owner:row.name}
   stamps[plot.id]=stamp
  }
  return {farms,stamps,now}
 }

 async function field(id,{plot:key,action,index,crop,rev},player){
  const plot=find(key)
  if(!plot)return {error:'Parcela desconocida.'}
  if(action){
   if(!validCell(plot,index))return {error:'Esa casilla queda fuera de la parcela.'}
   // En la sala la posición procede de la simulación. Se admite medio
   // metro de margen sobre el alcance de la herramienta en pantalla.
   if(player){
    const x=plot.x+(index%plot.cols+.5)*cellSize
    const z=plot.z+(Math.floor(index/plot.cols)+.5)*cellSize
    if(!(Math.hypot(x-player.x,z-player.z)<=5))return {error:'Acércate a la casilla para trabajarla.'}
   }
  }
  const now=clock(),path='farms.'+key,_id=new ObjectId(id)
  const user=await users.findOne({_id,vegaPlots:key},{projection:{[path]:1,irrigation:1,farmVersion:1,farmStock:1,name:1}})
  if(!user)return {error:'Solo su dueño puede trabajar esta huerta.'}
  const farm=user.farms[key],inventory=farmStock(user.farmStock)
  const active=user.irrigation?.until>now?user.irrigation:null
  const result={now,farm,inventory,active,owner:user.name}
  const advanced=advanceFarm(plot,farm,now)
  if(!action)return result
  if(rev!==farm.rev)return {...result,error:stale}
  if(action==='open'&&active)return {...result,error:'Ya tienes una reguera abierta en '+active.plot+'.'}
  if(action==='close'&&farm.water&&index!==farm.water.path[0]){
   return {error:'Cierra la reguera en su boca junto al río.',now,active}
  }
  // Guardar únicamente la casilla trabajada y el avance ocurrido desde
  // la última escritura. La respuesta normal tampoco reenvía toda la huerta.
  const single=!advanced&&Number.isInteger(index)&&action!=='open'&&action!=='close'
  const problem=workFarm(plot,farm,inventory,{action,index,crop},now)
  if(problem)return {error:problem,now,active}
  farm.rev++
  const filter={_id,vegaPlots:key,farmVersion:user.farmVersion??null}
  const update={$inc:{farmVersion:1},$set:{[path]:farm,farmStock:inventory}}
  const change={now,inventory,active,rev:farm.rev,water:farm.water,day:farm.day}
  if(single){
   const cell=path+'.cells.'+index
   delete update.$set[path]
   update.$set[path+'.rev']=farm.rev
   if(farm.cells[index])update.$set[cell]=farm.cells[index]
   else update.$unset={[cell]:1}
  }
  if(action==='close'){
   update.$unset={irrigation:1}
   change.active=null
  }else if(action==='open'){
   // Una reguera finalizada no necesita un temporizador ni una sesión
   // abierta. Al pedir turno se liberan las que llegaron al final.
   await users.updateMany({'irrigation.until':{$lte:now}},{$unset:{irrigation:1}})
  }
  for(let slot=0;slot<maxFlows;slot++){
   if(action==='open')change.active=update.$set.irrigation={slot,plot:key,until:waterUntil(farm)}
   try{
    const r=await users.updateOne(filter,update)
    if(!r.modifiedCount)return {...await field(id,{plot:key}),error:stale}
    if(single)return {...change,index,cell:farm.cells[index]??null}
    return {...result,active:change.active}
   }catch(e){if(e.code!==11000||action!=='open')throw e}
  }
  return {error:'Ya hay tres vecinos regando. Espera a que se libere un turno.',now}
 }
 return {catalogue,buy,nearby,field}
}
