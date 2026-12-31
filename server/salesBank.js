import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {validBird} from '../shared/birdSpecies.js'
import {describe,freeCages} from '../shared/birds.js'
import {birdGear} from '../shared/tackle.js'
import {furniture,furniturePrice} from '../shared/furniture.js'
import {woodStock} from '../shared/woodStore.js'
import {annotate} from './wallet.js'

const changed='El anuncio o la oferta ha cambiado. Vuelve a consultar las ventas.'
const unavailable='Ahora no puedes gestionar las ventas.'
const busy='Hay otra operación con el inventario en curso. Inténtalo de nuevo.'
const positive=n=>Number.isSafeInteger(n)&&n>0
const identifier=id=>typeof id==='string'&&id.length===36
const isFurniture=kind=>typeof kind==='string'&&Object.hasOwn(furniture,kind)
const fields={name:1,coins:1,birdGear:1,'missions.fishing.runs':1,'missions.crayfish.runs':1,'missions.birds.runs':1}
const money=n=>n+(n===1?' moneda':' monedas')
const own=['list','withdraw','reject','accept','mine']

// El comprador solo ve su propuesta y el vendedor recibe los nombres,
// nunca los identificadores de cuenta de quienes han hecho una oferta.
function visible({_id:id,sellerId,seller,bird,kind,price,offers},viewer){
 const mine=sellerId===viewer,listing={id,...(kind?{kind}:{bird}),seller,mine,price}
 if(mine)listing.offers=offers.map(({id,buyer,price})=>({id,buyer,price}))
 else{
  const offer=offers.find(o=>o.buyerId===viewer)
  if(offer)listing.myOffer={id:offer.id,price:offer.price}
 }
 return listing
}

class SaleError extends Error{}
function check(condition,message=changed){
 if(!condition)throw new SaleError(message)
}

function syncStock(player,wood){
 if(player&&wood&&!(player.wood?.rev>wood.rev))player.wood=wood
}

export async function setupSalesBank(db,match,clock=Date.now){
 // El índice de capturas es único. Dos leñeros del mismo dueño, en cambio,
 // pueden anunciarse por separado, cada uno a su precio y con sus ofertas.
 const users=db.collection('users'),birds=db.collection('birdListings'),stalls=db.collection('furnitureListings')
 await birds.createIndex({'bird.id':1},{unique:true})
 for(const sales of [birds,stalls])await sales.createIndex({sellerId:1,createdAt:-1})
 const free=(id,gear)=>Math.max(0,freeCages(gear,match.birds.count(id)))

 async function summary(sellerId,session){
  let count=0
  for(const sales of [birds,stalls]){
   const rows=await sales.find({sellerId},{projection:{'offers.id':1},session}).toArray()
   for(const row of rows)count+=row.offers.length
  }
  return count
 }
 // La autenticación puede haber leído las jaulas antes de que terminase
 // una venta mientras se reconectaba el comprador. Releer en su turno,
 // respetando el expositor y la tienda si ya han empezado otra operación.
 async function sync(p){
  const {id}=p
  await match.publicCoins.board([id],async()=>{
   if(match.players.get(id)!==p)return {}
   const before=p.birdGear
   const [user,count]=await Promise.all([
    users.findOne({_id:new ObjectId(id)},{projection:{birdGear:1,wood:1,coins:1}}),summary(id)
   ])
   if(!user||match.players.get(id)!==p)return {}
   p.saleOffers=count
   syncStock(p,woodStock(user.wood))
   if(p.trading||match.birds.pending.has(id)||p.birdGear!==before)return {}
   if(p.birdsDone)p.birdGear=birdGear(user.birdGear)
   return {coins:{[id]:user.coins??0}}
  })
 }
 async function catalogue(p,mine,market,message){
  const rows=mine?(await Promise.all([birds,stalls].map(sales=>sales.find({sellerId:p.id}).toArray())))
   .flat().sort((a,b)=>b.createdAt-a.createdAt):await (market?stalls:birds).find({}).sort({createdAt:-1}).toArray()
  return {listings:rows.map(row=>visible(row,p.id)),free:free(p.id,p.birdGear),coins:p.wallet??0,birdsDone:!!p.birdsDone,
   ...(market&&{market:true}),...((market||mine)&&{wood:p.wood}),
   ...(message&&{message})}
 }

 // La lectura previa sirve solo para reservar los turnos de ambas cuentas.
 // Volvemos a leer el anuncio dentro de la transacción, incluida la versión
 // exacta de la oferta, por si se modificó o se vendió mientras tanto.
 async function participants(id,{action,listing,offer,market,kind,birdId,price}){
  if(action==='retail'){
   check(isFurniture(kind)&&price===furniturePrice(kind))
   return {buyerId:id,holder:id,market:true}
  }
  if(action==='list'){
   if(kind!==undefined)check(isFurniture(kind)&&birdId===undefined)
   else check(typeof birdId==='string'&&birdId&&birdId.length<=64)
   return {sellerId:id,holder:id,market:kind!==undefined}
  }
  check(identifier(listing))
  // El comprador solo puede buscar en el catálogo del punto validado por
  // la sala. El dueño puede retirar o resolver ofertas de los dos desde casa.
  const lookup=sales=>sales.findOne({_id:listing},{projection:{sellerId:1,'offers.id':1,'offers.buyerId':1}})
  market=market===true
  let ad=await lookup(market?stalls:birds)
  if(!ad&&own.includes(action)){
   market=!market
   ad=await lookup(market?stalls:birds)
  }
  check(ad&&own.includes(action)===(ad.sellerId===id))
  const sellerId=ad.sellerId
  if(action==='withdraw')return {sellerId,holder:id,market}
  if(action==='offer'||action==='buy')return {sellerId,buyerId:id,holder:id,market}
  check(identifier(offer))
  const bid=ad.offers.find(o=>o.id===offer)
  check(bid&&bid.buyerId!==sellerId&&(action!=='cancel'||bid.buyerId===id))
  return {sellerId,buyerId:bid.buyerId,holder:action==='accept'?bid.buyerId:null,market}
 }

 async function change(session,q,{sellerId,buyerId,holder,market,token},valid){
  const {action,listing,offer,price,birdId}=q
  const sales=market?stalls:birds,retail=action==='retail'
  const notices=[],coins={}
  const account=async id=>{
   const projection=market?{name:1,coins:1,wood:1,furnitureSaleId:1}:fields
   const row=await users.findOne({_id:new ObjectId(id)},{session,projection})
   check(row,'No se ha podido comprobar la cuenta.')
   coins[id]=row.coins??0
   return row
  }
  const save=async(row,update,filter={})=>{
   const result=await users.updateOne({_id:row._id,...filter},update,{session})
   check(result.matchedCount)
  }
  const user=holder&&await account(holder)
  const wood=user&&market&&woodStock(user.wood)
  // La cola puede reintentar después de perder la confirmación de Mongo.
  // El mismo pedido del puesto nunca cobra ni entrega una segunda unidad.
  if(wood&&user.furnitureSaleId===token){
   if(buyerId&&sellerId)await account(sellerId)
   return {coins,wood,message:'Operación confirmada.',count:sellerId&&await summary(sellerId,session)}
  }
  const ad=action==='list'||retail?null:await sales.findOne({_id:listing,sellerId},{session})
  if(action!=='list'&&!retail){
   check(ad&&positive(ad.price)&&(market?isFurniture(ad.kind):validBird(ad.bird)&&ad.bird.id!=='lesson'))
  }
  const bid=ad?.offers.find(o=>o.buyerId===buyerId)
  if(action==='accept'||action==='reject'||action==='cancel')check(bid&&bid.id===offer)
  if(action==='buy')check(price===ad.price)
  if(action==='offer')check(price<ad.price,'La oferta tiene que ser inferior al precio anunciado.')
  const kind=ad?ad.kind:q.kind
  const gear=user&&!market&&birdGear(user.birdGear)
  if(gear){
   check(user.missions?.birds?.runs>0&&user.missions?.crayfish?.runs>0&&user.missions?.fishing?.runs>0,
    'Completa «Más vale pájaro en mano» con Axel.')
   check(gear.birds.length===(user.birdGear?.birds?.length??0)&&!gear.birds.some(b=>b.id==='lesson'),
    'No se han podido comprobar las jaulas.')
   if(action!=='list'){
    check(free(holder,gear)>0,action==='accept'?'El comprador ya no tiene una jaula libre.':
     'Necesitas una jaula libre. Cada palo de liga reserva una.')
    check(!gear.birds.some(b=>b.id===ad.bird.id))
   }
  }
  const transfer=action==='accept'||action==='buy'
  const amount=action==='accept'?bid.price:price
  if(transfer||retail||action==='offer'){
   check(positive(amount)&&(action!=='accept'||amount<ad.price))
   check(Number.isSafeInteger(coins[buyerId])&&coins[buyerId]>=amount,
    action==='accept'?'El comprador ya no tiene suficientes monedas.':'No tienes suficientes monedas.')
  }
  const seller=transfer&&await account(sellerId)
  check(valid(),unavailable)
  const now=clock()
  // Los muebles colocados solo existen en el plano. Al vender se aparta
  // una unidad del inventario y se invalida la revisión de mesa y plano.
  async function inventory(delta,update={}){
   if(!market)return save(user,{...update,$set:{birdGear:gear}})
   const path='wood.'+kind
   if(delta<0)check(wood[kind]>0,'No te queda ese mueble guardado. Recógelo antes de venderlo.')
   check((user.wood?.[kind]??0)===wood[kind]&&(user.wood?.rev??0)===wood.rev&&
    Number.isSafeInteger(wood[kind]+delta)&&Number.isSafeInteger(wood.rev+1),'Revisa tu inventario de muebles.')
   update.$inc={...update.$inc,[path]:delta,'wood.rev':1}
   update.$set={furnitureSaleId:token}
   const filter={'wood.rev':user.wood?.rev??null}
   if(delta<0)filter[path]={$gt:0}
   await save(user,update,filter)
   wood[kind]+=delta
   wood.rev++
  }
  let message
  if(retail){
   const name=furniture[kind].name
   coins[buyerId]-=price
   await inventory(1,annotate({$inc:{coins:-price}},'Mercadillo · '+name,-price,now))
   message=name+' en tu inventario · −'+money(price)
  }else if(action==='list'){
   const entry={_id:token,sellerId,seller:user.name,price,offers:[],createdAt:now}
   if(market)entry.kind=kind
   else{
    const index=gear.birds.findIndex(b=>b.id===birdId)
    check(index>=0,'Ese pájaro ya no está en tus jaulas.')
    entry.bird=gear.birds.splice(index,1)[0]
   }
   await inventory(-1)
   await sales.insertOne(entry,{session})
   message=(market?furniture[kind]:entry.bird).name+' en venta por '+money(price)+(market?'':' · Jaula libre')
  }else if(transfer||action==='withdraw'){
   const {name}=market?furniture[kind]:ad.bird
   const place=market?'tu inventario':'tu jaula'
   if(!market)gear.birds.push(ad.bird)
   const update={}
   if(transfer){
    check(Number.isSafeInteger(coins[sellerId]+amount),'No se puede ingresar ese importe en la cuenta del vendedor.')
    const item=market?name:describe(ad.bird)
    const venue=market?'Mercadillo':'Bar Nuevo'
    coins[buyerId]-=amount
    coins[sellerId]+=amount
    update.$inc={coins:-amount}
    annotate(update,venue+' · Compra a '+seller.name+' · '+item,-amount,now)
    await save(seller,annotate({$inc:{coins:amount}},venue+' · Venta a '+user.name+' · '+item,amount,now))
    const sale=user.name+' ha comprado tu '+name.toLowerCase()+' por '+money(amount)+'.'
    const purchase=name+' en '+place+' · −'+money(amount)
    if(action==='buy'){
     notices.push([sellerId,sale])
     message=purchase
    }else{
     notices.push([buyerId,seller.name+' ha aceptado tu oferta · '+purchase])
     message=sale
    }
   }else message=name+' de vuelta en '+place+'.'
   await inventory(1,update)
   check((await sales.deleteOne({_id:listing},{session})).deletedCount)
   for(const o of ad.offers)if(o.buyerId!==buyerId){
    notices.push([o.buyerId,'El anuncio de '+ad.seller+' · '+name+' ya no está disponible.'])
   }
  }else{
   const offers=ad.offers.filter(o=>o.buyerId!==buyerId)
   const name=(market?furniture[kind]:ad.bird).name.toLowerCase()
   if(action==='offer'){
    if(bid?.price===price)return {coins,gear,wood,message:'Ya tienes esa oferta en el anuncio.'}
    offers.push({id:randomUUID(),buyerId,buyer:user.name,price})
    notices.push([sellerId,user.name+' ofrece '+money(price)+' por tu '+name+'.'])
    message='Oferta enviada · '+money(price)
   }else if(action==='cancel'){
    notices.push([sellerId,bid.buyer+' ha retirado su oferta por tu '+name+'.'])
    message='Oferta retirada.'
   }else{
    notices.push([buyerId,ad.seller+' ha rechazado tu oferta por su '+name+'.'])
    message='Oferta rechazada.'
   }
   check((await sales.updateOne({_id:listing},{$set:{offers}},{session})).matchedCount)
  }
  return {coins,gear,wood,notices,message,count:sellerId&&await summary(sellerId,session)}
 }

 async function execute(q,parties,valid){
  const {holder,sellerId,market}=parties
  const player=holder&&match.players.get(holder)
  if(!valid())return {error:unavailable}
  if(holder&&(player?.trading||!market&&match.birds.pending.has(holder)))return {error:busy}
  // Reservar también las acciones fuera de la cola de monedas (expositor,
  // palos). Una oferta no retiene ni la jaula ni el dinero al terminar.
  const session=db.client.startSession()
  if(holder&&!market)match.birds.pending.add(holder)
  try{
   if(player)match.counter.beginTrade(player)
   const result=await session.withTransaction(()=>change(session,q,parties,valid),
    {readConcern:{level:'snapshot'},writeConcern:{w:'majority'}})
   // El driver puede reintentar la transacción. Solo aplicar sus efectos
   // en la sala una vez confirmadas todas las escrituras.
   syncStock(player,result.wood)
   syncStock(match.players.get(holder),result.wood)
   if(result.gear){
    if(player)player.birdGear=result.gear
    const current=match.players.get(holder)
    if(current)current.birdGear=result.gear
   }
   const seller=match.players.get(sellerId)
   if(seller&&result.count!=null)seller.saleOffers=result.count
   for(const [id,message] of result.notices??[]){
    const recipient=match.players.get(id)
    if(recipient?.connected){
     match.notice(recipient,message)
     match.tell?.(id,'salesChanged')
    }
   }
   return result
  }catch(error){
   if(error instanceof SaleError)return {error:error.message}
   if(error.code===11000)return {error:changed}
   if(error.code===20)return {error:'El servidor no admite transacciones para las ventas.'}
   throw error
  }finally{
   if(holder&&!market)match.birds.pending.delete(holder)
   if(player)match.counter.endTrade(player)
   await session.endSession()
  }
 }

 async function request(p,q,valid){
  const action=q?.action
  if(!p||match.duel||p.team||p.bot||!match.publicCoins||!ObjectId.isValid(p.id)||!valid())return {error:unavailable}
  if(action==='board'||action==='market'||action==='mine'){
   await match.publicCoins.pending.get(p.id)
   return valid()?catalogue(p,action==='mine',action==='market'):{error:unavailable}
  }
  if(!['retail','list','withdraw','buy','offer','accept','reject','cancel'].includes(action))return {error:unavailable}
  if(['list','retail','buy','offer'].includes(action)&&!positive(q.price))return {error:'Indica un precio en monedas enteras mayor que cero.'}
  try{
   const parties=await participants(p.id,q)
   parties.token=randomUUID()
   const ids=[parties.sellerId,parties.buyerId].filter(Boolean)
   const result=await match.publicCoins.board(ids,()=>execute(q,parties,valid))
   if(result.error)return result
   return catalogue(p,own.includes(action),parties.market,result.message)
  }catch(error){
   if(error instanceof SaleError)return {error:error.message}
   throw error
  }
 }
 return {request,summary,sync}
}
