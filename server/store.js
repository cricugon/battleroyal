import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {load,baitRequirement} from '../shared/catalog.js'
import {huntOffers,huntRisk,huntFine} from '../shared/hunting.js'
import {fishOffers} from '../shared/fish.js'
import {MAX_TRAPS,MAX_CAGES,birdGear,crayfishOffer,tackleOffers} from '../shared/tackle.js'
import {OFFERS,isUpgrade,ownsUpgrade,stockError} from '../shared/store.js'
import {baitOffers} from '../shared/huntBait.js'
import {lynxBaitRecipe} from '../shared/lynxBait.js'
import {farmOffers,farmSizes,farmTradeError,feedSizes,feedOffer,eggOffer,pickaxeOffer} from '../shared/farmStock.js'
import {henStock} from '../shared/henCare.js'
import {cuttingTool} from '../shared/woodLesson.js'
import {barMenu} from '../shared/barMenu.js'
import {boardDrinks,boardSeats} from '../shared/boardTable.js'
import {validBarOrder} from './barRequest.js'
import {setupBoardBank} from './boardBank.js'
import {setupCoto} from './coto.js'
import {produceFees,reserveProduceSale} from './rentProduce.js'
import {settleRent} from './rentPayments.js'
import {sellHunt,huntLimitError} from './huntSales.js'
import {taxidermyBank} from './taxidermy.js'
import {annotate} from './wallet.js'
import {barLabel,shopLabel} from './walletLabels.js'

const offers=new Map([...OFFERS,...farmOffers,feedOffer,...tackleOffers,...baitOffers].map(offer=>[offer.id,offer]))
const projection={coins:1,bigBag:1,pickaxe:1,fishingRod:1,traps:1,birdGear:1,henStock:1,storeVersion:1,storeUpgrades:1,disabledUpgrades:1,farmStock:1,farmVersion:1,rentProduce:1,rentFractions:1}
const receiptFields={...projection,'storeReceipts.token':1}
const confirmed=(account,token)=>account?.storeReceipts?.some(r=>r.token===token)

function snapshot(account,p){
 if(!account)throw new Error('Cuenta de jugador no disponible.')
 const {coins=0,storeVersion=0,storeUpgrades=[],disabledUpgrades,farmStock,farmVersion}=account
 return {coins,storeVersion,storeUpgrades,...(account.fishingRod&&{fishingRod:true}),...(account.traps&&{traps:account.traps}),
  ...(account.bigBag&&{bigBag:true}),
  ...(account.pickaxe&&{pickaxe:true}),
  ...(p?.birdsDone&&{birdGear:birdGear(account.birdGear)}),
  ...(p?.hensDone&&{henStock:henStock(account.henStock)}),
  ...(disabledUpgrades?.length&&{disabledUpgrades}),
  ...(farmStock&&{farmStock,farmVersion,...produceFees(account)})}
}

// El importe se calcula siempre con el catálogo del servidor. En las
// mejoras comprobamos también el precio que vio el jugador al confirmar.
function valid(order,offer){
 if(!offer||typeof order.sell!=='boolean')return false
 if((offer.hunt||offer.fish||offer.id==='crayfish')&&!order.sell||offer.tackle&&order.sell)return false
 if(offer.farm){
  if(offer.sell!==order.sell)return false
  if(offer.id==='henEggs'){
   if(order.quote!==offer.price||order.count!==offer.count)return false
  }else if(!(offer===feedOffer?feedSizes:farmSizes).includes(order.count)||offer.group==='tools'&&order.count!==1)return false
 }
 const fields=offer.id==='henEggs'?5:offer.farm||isUpgrade(offer)&&Object.hasOwn(order,'quote')?4:3
 return Object.keys(order).length===fields&&Number.isSafeInteger(order.version)&&
  order.version>=0&&order.version<Number.MAX_SAFE_INTEGER
}

export function setupStore(db,onCredit,clock=Date.now,random=Math.random){
 const users=db.collection('users'),pending=new Set()
 const coto=setupCoto(users,onCredit)
 const unconfirmed=new WeakMap()
 const inspections=new WeakMap()

 // Si se pierde el resultado de la escritura y también falla la lectura,
 // las reservas siguen apartadas. La siguiente consulta del mismo jugador
 // resuelve el pedido antes de aceptar otro, incluso tras una desconexión.
 async function reconcile(p){
  const previous=unconfirmed.get(p)
  const {token,settle}=previous
  const account=await users.findOne({_id:new ObjectId(p.id)},{projection:receiptFields})
  const state=snapshot(account,p),committed=confirmed(account,token)
  if(committed&&previous.fine)state.fine=previous.fine
  if(committed&&previous.rentFee)state.rentFee=previous.rentFee
  if(unconfirmed.get(p)===previous){
   unconfirmed.delete(p)
   p.storeUpgrades=state.storeUpgrades
   if(state.bigBag)p.bigBag=true
   if(state.fishingRod)p.fishingRod=true
   if(state.traps)p.traps=state.traps
   if(state.birdGear)p.birdGear=state.birdGear
   if(state.henStock)p.henStock=state.henStock
   await settle(committed)
  }
  return {state,token,committed}
 }
 async function read(userId,p){
  if(p?.id===userId&&unconfirmed.has(p))return (await reconcile(p)).state
  return snapshot(await users.findOne({_id:new ObjectId(userId)},{projection}),p)
 }

 // En Individual solo se compran mejoras permanentes. Tanto la mochila
 // como el almacén de la Vega requieren un jugador en la sala pública.
 async function trade(userId,order,p,token=randomUUID(),shop='super',dropGame,work){
  const reject=async error=>({...await read(userId),error})
  if(p&&(p.id!==userId||p.team||p.bot))return reject('No puedes comerciar ahora.')
  if(pending.has(userId))return reject('Hay una operación en curso.')
  // El lote reservado ya no está en la mochila durante un reintento.
  if(unconfirmed.has(p)){
   const previous=await reconcile(p)
   if(previous.token!==token)return {...previous.state,error:'Revisa el resultado del pedido anterior.'}
   if(previous.committed)return previous.state
  }
  if(order?.id===lynxBaitRecipe.id)return reject('El cebo de lince solo se fabrica en la mesa de trabajo de Axel.')
  const offer=order?.id==='henEggs'?eggOffer(p):order?.id==='crayfish'?crayfishOffer(p):
   offers.get(order?.id)??huntOffers(p,shop).find(o=>o.id===order?.id)??fishOffers(p).find(o=>o.id===order?.id)
  if(!valid(order,offer))return reject('Pedido no válido.')
  const lot=offer.hunt||offer.fish
  const {id,sell,version}=order
  const hunter=shop==='hunter'&&offer.hunt&&(offer.part==='whole'||offer.part==='small')
  if((!hunter&&shop!=='super'&&shop!=='estanco')||offer.shop&&offer.shop!==shop)return reject('Este artículo no se vende aquí.')
  const improvement=isUpgrade(offer)
  if(improvement&&order.quote!==offer.price)return reject('El precio ha cambiado. Recarga el juego antes de comprar.')
  if(!p&&(!improvement||sell))return reject('Solo disponible en Todos contra todos.')
  if(p&&(p.dead||p.connected===false))return reject('No puedes comerciar ahora.')

  // La simulación es la única fuente de peso y unidades. El saldo y la
  // propiedad se comprueban al escribir, no con la copia del jugador.
  const rod=id==='fishingRod',trap=id==='trap',birds=offer.group==='birds'
  const woodTool=id==='tool-axe'||id==='tool-chainsaw'
  if(offer.group==='lures'){
   const problem=baitRequirement(p,id)
   if(problem)return reject(problem)
  }
  if(woodTool&&!p.woodDone)return reject('Completa «Más madera» con Axel para comprar '+(id==='tool-axe'?'el hacha.':'la motosierra.'))
  if(offer.group==='hens'&&!p.hensDone)return reject('Completa la lección de las gallinas con Axel.')
  if(birds&&!p.birdsDone)return reject('Completa «Más vale pájaro en mano» con Axel.')
  if(offer.river&&!p.crayfishDone)return reject('Completa «El rey del río» con Axel.')
  if(offer.tackle&&!birds&&!offer.river&&!p.fishingDone)return reject('Completa «El negocio del sedal» en el parque de Angelón.')
  if(!offer.farm&&!lot&&!rod&&!trap&&!birds&&(!improvement||sell)){
   const problem=stockError({bag:p.bag,weight:load(p),bigBag:p.bigBag},offer,sell)
   if(problem)return reject(problem)
  }
  const _id=new ObjectId(userId)
  const filter={_id,storeVersion:version||{$in:[null,0]}}
  if(offer.group==='lures'){
   filter['missions.hunt.runs']={$gt:0}
   filter['missions.ambush.runs']={$gt:0}
   filter['storeReceipts.token']={$ne:token}
  }
  if(lot||offer.tackle||offer.river){
   filter['storeReceipts.token']={$ne:token}
   const mission=birds?'birds':offer.river?'crayfish':offer.hunt?'hunt':'fishing'
   filter['missions.'+mission+'.runs']={$gt:0}
   if(offer.illegal)filter['missions.poaching.runs']={$gt:0}
  }
  // El servidor decide una vez por intento. Un reintento de la misma
  // escritura conserva tanto el sorteo como el identificador de recibo.
  let fine=0
  if(hunter&&offer.illegal){
   if(inspections.get(p)?.token!==token)inspections.set(p,{token,caught:random()<huntRisk/100})
   if(inspections.get(p).caught)fine=huntFine
  }
  const delta=fine?-fine:id==='henEggs'?offer.price:offer.farm?(sell?1:-1)*order.count*offer.price:sell?offer.sellPrice:-offer.price
  if(!sell)filter.coins={$gte:-delta}
  if(offer.upgrade)filter.storeUpgrades={$ne:id}
  const receipt={token,id,shop,sell,delta,at:clock(),...(fine&&{fine,species:p.hunt.animal.species})}
  const update={
   $inc:{coins:delta,storeVersion:1},
   // Conservar también el recibo de una venta si, tras salir de la sala,
   // el jugador adquiere los 24 accesorios en modo Individual.
   $push:{storeReceipts:{$each:[receipt],$slice:-32}},
   ...(offer.upgrade&&{$addToSet:{storeUpgrades:id}})
  }
  if(id==='bigBag'){
   filter.bigBag={$ne:true}
   update.$set={bigBag:true}
  }
  if(rod){
   filter.fishingRod={$ne:true}
   update.$set={fishingRod:true}
  }
  if(trap){
   filter.$or=[{traps:{$exists:false}},{traps:{$gte:0,$lt:MAX_TRAPS}}]
   update.$inc.traps=1
  }
  if(birds){
   filter['missions.crayfish.runs']={$gt:0}
   const key='birdGear.'+offer.item
   if(id==='birdCage')filter.$or=[{[key]:{$exists:false}},{[key]:{$gte:0,$lt:MAX_CAGES}}]
   update.$inc[key]=offer.count
   receipt.count=offer.count
  }
  if(offer.river)receipt.count=sell?offer.sellCount:offer.count
  if(offer.fee)coto.reserve(update,receipt,offer)
  if(offer.group==='hens'){
   filter['missions.hens.runs']={$gt:0}
   filter['storeReceipts.token']={$ne:token}
   receipt.count=order.count
   if(sell){
    // Comparar en la misma escritura el número y la tasación del lote.
    // Si hay huevos nuevos se vuelve a ofrecer el precio actualizado.
    filter['henStock.eggs']=offer.count
    filter['henStock.value']=offer.price
    update.$set={'henStock.eggs':0,'henStock.value':0}
   }else update.$inc['henStock.feed']=order.count
  }else if(offer===pickaxeOffer){
   filter.pickaxe={$ne:true}
   filter['storeReceipts.token']={$ne:token}
   update.$set={pickaxe:true}
  }else if(offer.farm){
   // Solo se toca el producto elegido. El trabajo en la parcela usa
   // farmVersion para detectar una compra o venta en paralelo.
   const key='farmStock.'+offer.group+'.'+offer.item
   receipt.count=order.count
   filter['storeReceipts.token']={$ne:token}
   update.$inc.farmVersion=1
   if(offer.group==='tools'){
    filter[key]={$ne:true}
    update.$set={[key]:true}
    if(woodTool){
     filter['missions.wood.runs']={$gt:0}
     // La primera se equipa sola. Comprar la otra respeta la selección.
     update.$set.woodTool=cuttingTool(p)??offer.item
    }
   }else{
    if(sell)filter[key]={$gte:order.count}
    update.$inc[key]=sell?-order.count:order.count
   }
  }

  annotate(update,shopLabel(receipt,offer),delta,receipt.at)

  // Mientras MongoDB contesta, la sala mantiene inmóvil al cliente del
  // mostrador. Apartar el lote impide usarlo o soltarlo a la vez que se vende.
  pending.add(userId)
  const bag=p?.bag,lots=offer.fish?p?.fishBag:p?.gameBag
  let reservation,lotIndex
  if(lot){
   if(offer.part==='whole'){
    reservation=p.hunt
    delete p.hunt
   }else{
    lotIndex=lots.findIndex(entry=>entry.id===id)
    reservation=lots.splice(lotIndex,1)[0]
   }
  }else if(sell&&!offer.farm){
   bag[offer.item]-=offer.sellCount
   if(!bag[offer.item])delete bag[offer.item]
  }
  function settle(committed){
   // También pasa por aquí una venta recuperada tras perder la respuesta.
   // Cuenta el producto entregado, nunca el número de clics en Vender.
   if(committed&&sell&&delta>0){
    if(offer.hunt)work?.(offer.part==='whole'?'sellGame':'sellPart')
    else if(offer.fish)work?.('sellFish')
    else if(id==='crayfish')work?.('sellCrayfish',offer.sellCount)
    else if(offer.farm&&offer.group==='produce')work?.('sellCrop',receipt.count)
   }
   if(offer===pickaxeOffer&&committed)p.pickaxe=true
   if(woodTool&&committed){
    p[offer.item]=true
    p.woodTool=update.$set.woodTool
   }
   if(trap||birds)return
   if(committed&&receipt.rentFee){
    // El cobro ya es firme. Un fallo de la segunda cuenta deja su abono
    // en rentPending para recuperarlo sin repetir la venta ni la experiencia.
    return settleRent(users,userId,onCredit).catch(error=>console.error('Comisión de huerta pendiente',error.name))
   }
   if(committed&&offer.fee)return coto.settle(userId,offer.coto.owner)
   if(rod){
    if(committed)p.fishingRod=true
    return
   }
   if(!p||improvement||offer.farm)return
   if(p.bag!==bag){
    // Murió con la pieza apartada. Solo pasa al botín si el cobro falló.
    if(!committed&&offer.hunt&&offer.part!=='whole')dropGame?.(reservation)
    return
   }
   if(lot){
    if(!committed){
     if(offer.part==='whole')p.hunt=reservation
     else lots.splice(lotIndex,0,reservation)
    }
    return
   }
   if(sell&&!committed)bag[offer.item]=(bag[offer.item]??0)+offer.sellCount
   if(!sell&&committed)bag[offer.item]=(bag[offer.item]??0)+offer.count
  }
  try{
   let account
   try{
    const options={projection,returnDocument:'after'}
    if(offer.hunt)account=await sellHunt(users,offer,receipt.at,filter,update,options)
    else if(offer.group!=='produce'||await reserveProduceSale(users,filter,update,receipt,offer.item)){
     account=await users.findOneAndUpdate(filter,update,options)
    }
   }catch(error){
    // Si solo se perdió la respuesta, el recibo de esta llamada confirma
    // el movimiento. Otra petición, aunque sea idéntica, no recibe el lote.
    if(p){
     if(offer.fee)coto.schedule()
     unconfirmed.set(p,{token,settle,fine,rentFee:receipt.rentFee})
     const checked=await reconcile(p)
     if(!checked.committed)throw error
     return checked.state
    }
    account=await users.findOne({_id},{projection:receiptFields})
    if(!confirmed(account,token))throw error
   }
   await settle(!!account)
   if(!account){
    if(offer.hunt&&offer.part!=='small'){
     const current=await users.findOne({_id},{projection:{...projection,huntSales:1}})
     const problem=huntLimitError(current?.huntSales,offer,clock())??{error:'No se pudo vender la pieza. Vuelve a intentarlo.'}
     return {...snapshot(current),...problem}
    }
    const state=await read(userId,p)
    if(offer.part==='small')return {...state,error:'No se pudo vender la pieza. Revisa la mochila.'}
    if(trap&&state.traps>=MAX_TRAPS)return {...state,error:'Ya tienes las tres cangrejeras.'}
    if(id==='crayfish')return {...state,error:'No se pudo vender el lote de cangrejos. Revisa el saldo y la mochila.'}
    if(rod&&state.fishingRod)return {...state,error:'Ya tienes la caña de pescar.'}
    if(id==='birdCage'&&state.birdGear.cages>=MAX_CAGES)return {...state,error:'Ya tienes las tres jaulas.'}
    if(birds&&state.coins>=offer.price&&state.storeVersion===version)return {...state,error:'No se pudo confirmar la compra de aves. Vuelve a abrir la tienda.'}
    if(offer.tackle&&state.coins>=offer.price&&state.storeVersion===version)return {...state,error:'No se pudo confirmar la compra de pesca. Vuelve a abrir la tienda.'}
    if(offer.fish)return {...state,error:'No se pudo vender el pez. Revisa el saldo y la mochila.'}
    if(offer.group==='lures'&&state.coins>=offer.price&&state.storeVersion===version)return {...state,error:'No se pudo confirmar la compra de cebo. Vuelve a abrir la tienda.'}
    if(offer.group==='hens')return {...state,error:!sell&&state.coins< -delta?'No tienes suficientes monedas.':
     'El pedido ha cambiado. Revisa las raciones y los huevos.'}
    if(offer===pickaxeOffer&&state.pickaxe)return {...state,error:'Ya tienes el pico de cantera.'}
    if(offer.farm)return {...state,error:farmTradeError(state.farmStock,state.coins,offer,order.count)||
     'El pedido ha cambiado. Revisa el saldo y el almacén.'}
    const error=state.storeVersion!==version?'El pedido ha cambiado. Revisa el saldo y la mochila.':
     ownsUpgrade(state,offer)?'Ya tienes esta mejora.':'No tienes suficientes monedas.'
    return {...state,error}
   }
   if(trap)p.traps=account.traps
   if(p&&account.bigBag)p.bigBag=true
   if(p)p.storeUpgrades=account.storeUpgrades??[]
   const state=snapshot(account,p)
   if(receipt.rentFee)state.rentFee=receipt.rentFee
   if(birds)p.birdGear=state.birdGear
   if(state.henStock)p.henStock=state.henStock
   return fine?{...state,fine}:state
  }finally{
   pending.delete(userId)
  }
 }
 // Las consumiciones solo descuentan saldo. El precio y la identidad del
 // artículo proceden de la carta del servidor, tanto en sala como en Individual.
 async function barOrder(userId,item,token,board=false,quantity=1){
  if(!validBarOrder(item,token,board)||!Number.isInteger(quantity)||quantity<1||quantity>(board?boardSeats.length:1)){
   return {coins:(await read(userId)).coins,error:'Pedido no válido.'}
  }
  const _id=ObjectId.createFromHexString(userId)
  token=token.replaceAll('-','').toLowerCase()
  // La ronda se cobra entera al jugador que invita en una sola escritura.
  const price=(board?boardDrinks:barMenu)[item].price*quantity
  const receipt={token,item,quantity,price,at:Date.now(),operation:randomUUID()}
  const update={$inc:{coins:-price},$push:{barReceipts:{$each:[receipt],$slice:-64}}}
  let failure
  try{
   const paid=await users.findOneAndUpdate({_id,coins:{$gte:price},'barReceipts.token':{$ne:token}},
    annotate(update,barLabel(receipt),-price,receipt.at),
    {projection:{coins:1},returnDocument:'after'})
   if(paid)return {coins:paid.coins}
  }catch(error){failure=error}

  // Si se perdió la respuesta, distinguir la escritura de esta llamada de
  // una repetición. En la sala solo la primera debe servir la consumición.
  const account=await users.findOne({_id},{projection:{coins:1,barReceipts:{$elemMatch:{token}}}})
  if(!account)throw new Error('Cuenta de jugador no disponible.')
  const {coins=0}=account,previous=account.barReceipts?.[0]
  if(previous){
   // Antes de las rondas, cada recibo correspondía a una sola consumición.
   if(previous.item!==item||(previous.quantity??1)!==quantity)return {coins,error:'Ese recibo pertenece a otro pedido.'}
   return previous.operation===receipt.operation?{coins}:{coins,repeated:true}
  }
  if(failure)throw failure
  return {coins,error:'No tienes suficientes monedas.'}
 }
 return {read,trade,barOrder,recoverCotos:coto.recoverCotos,retryCotos:coto.retryCotos,...setupBoardBank(db),...taxidermyBank(users,clock)}
}
