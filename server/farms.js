import {ObjectId} from 'mongodb'
import {plots,validCell,cellSize} from '../shared/vega.js'
import {farmStock} from '../shared/farmStock.js'
import {workFarm,waterUntil,advanceFarm,dayAt,flowMs} from '../shared/farming.js'
import {farmTester} from './farmTest.js'

const find=id=>plots.find(plot=>plot.id===id)
const empty=()=>({cells:{},water:null,rev:0})
const stale='La huerta ha cambiado. Revisa las casillas antes de continuar.'
const maxFlows=3
const bikeColor={$arrayElemAt:[['red','blue','black'],{$floor:{$multiply:[{$rand:{}},3]}}]}

// Propiedad, saldo, cosecha, inventario y reserva de agua viven en el
// documento de la cuenta. Las dos restricciones globales se arbitran con
// índices únicos, también si se conectan dos procesos al mismo MongoDB.
export async function setupFarms(db,clock=Date.now){
 const users=db.collection('users')
 await users.createIndex({vegaPlots:1},{unique:true,sparse:true})
 await users.createIndex({'irrigation.slot':1},{unique:true,sparse:true})
 // También reciben su moto las cuentas con escrituras anteriores al regalo.
 await users.updateMany({'vegaPlots.0':{$exists:true},vespino:null},[{$set:{vespino:bikeColor}}])
 async function catalogue(id){
  const me=await users.findOne({_id:new ObjectId(id)},{projection:{coins:1,vegaPlots:1,vespino:1,normalized:1,farmTestPlot:1}})
  const owners={}
  for await(const row of users.find({vegaPlots:{$exists:true}},{projection:{name:1,vegaPlots:1}})){
   for(const key of row.vegaPlots)owners[key]=row.name
  }
  return {owners,owned:me.vegaPlots??[],coins:me.coins??0,now:clock(),vespino:me.vespino,
   ...(me.normalized===farmTester&&{farmTest:true,testPlot:me.farmTestPlot??null})}
 }
 async function buy(id,{plot:key,price}){
  const plot=find(key),trial=price===0
  if(!plot||!trial&&price!==plot.price)return {error:'Revisa la parcela y su precio.'}
  // La oferta de cero monedas solo se acepta una vez, en la misma
  // escritura que reserva la parcela. Nunca se reintenta a precio normal.
  const conditions=trial?{normalized:farmTester,farmTestPlot:null}:{coins:{$gte:price}}
  const payment=trial?{farmTestPlot:key}:{coins:{$subtract:['$coins',price]}}
  let before
  try{
   // La escritura, el cobro y el primer color se confirman juntos, incluso
   // si la cuenta intenta comprar dos parcelas distintas a la vez.
   before=await users.findOneAndUpdate({_id:new ObjectId(id),...conditions,vegaPlots:{$ne:key}},
    [{$set:{...payment,farmVersion:{$add:[{$ifNull:['$farmVersion',0]},1]},
     vegaPlots:{$concatArrays:[{$ifNull:['$vegaPlots',[]]},[key]]},['farms.'+key]:trial?{...empty(),testDays:0}:empty(),
     vespino:{$ifNull:['$vespino',bikeColor]}}}],{projection:{vespino:1},returnDocument:'before'})
  }catch(e){if(e.code!==11000)throw e}
  const result=await catalogue(id)
  if(!before)result.error=result.owners[key]?'Esta huerta ya tiene dueño.':
   trial?'La parcela gratuita no está disponible.':'Te faltan monedas para comprar esta huerta.'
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
  const plot=find(key),skip=action==='advanceDay'
  if(!plot)return {error:'Parcela desconocida.'}
  if(action&&!skip){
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
  const user=await users.findOne({_id,vegaPlots:key},{projection:{[path]:1,irrigation:1,farmVersion:1,
   farmStock:1,farmTestStock:1,farmTestPlot:1,normalized:1,name:1}})
  if(!user)return {error:'Solo su dueño puede trabajar esta huerta.'}
  const trial=user.farmTestPlot===key
  if(trial&&user.normalized!==farmTester||skip&&!trial)return {error:'Esta huerta sigue el calendario real.'}
  const stock=trial?'farmTestStock':'farmStock'
  const farm=user.farms[key],inventory=farmStock(user[stock])
  const active=user.irrigation?.until>now?user.irrigation:null
  const result={now,farm,inventory,active,owner:user.name}
  const advanced=advanceFarm(plot,farm,now)
  if(!action)return result
  if(rev!==farm.rev)return {...result,error:stale}
  const filter={_id,vegaPlots:key,farmVersion:user.farmVersion??null}
  if(skip){
   // Terminar solo el cauce de esta finca, sin adelantar el reloj de la sala
   // ni soltar el turno si lo ocupa otra parcela del mismo propietario.
   if(farm.water)advanceFarm(plot,farm,waterUntil(farm))
   farm.testDays++
   advanceFarm(plot,farm,now)
   farm.rev++
   const update={$inc:{farmVersion:1},$set:{[path]:farm}}
   if(user.irrigation?.plot===key){
    update.$unset={irrigation:1}
    result.active=null
   }
   const r=await users.updateOne({...filter,normalized:farmTester,farmTestPlot:key},update)
   return r.modifiedCount?result:{...await field(id,{plot:key}),error:stale}
  }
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
  const update={$inc:{farmVersion:1},$set:{[path]:farm,[stock]:inventory}}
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
