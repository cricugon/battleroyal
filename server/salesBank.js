import {randomUUID} from 'node:crypto'
import {ObjectId} from 'mongodb'
import {validBird} from '../shared/birdSpecies.js'
import {describe,freeCages} from '../shared/birds.js'
import {birdGear} from '../shared/tackle.js'
import {annotate} from './wallet.js'

const changed='El anuncio o la oferta ha cambiado. Vuelve a abrir el tablón.'
const unavailable='Ahora no puedes usar el tablón de ventas.'
const busy='Hay otra operación con las jaulas en curso. Inténtalo de nuevo.'
const positive=n=>Number.isSafeInteger(n)&&n>0
const identifier=id=>typeof id==='string'&&id.length===36
const fields={name:1,coins:1,birdGear:1,'missions.fishing.runs':1,'missions.crayfish.runs':1,'missions.birds.runs':1}
const money=n=>n+(n===1?' moneda':' monedas')
const own=['list','withdraw','reject','accept','mine']

// El comprador solo ve su propuesta y el vendedor recibe los nombres,
// nunca los identificadores de cuenta de quienes han hecho una oferta.
function visible({_id:id,sellerId,seller,bird,price,offers},viewer){
 const mine=sellerId===viewer,listing={id,bird,seller,mine,price}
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

export async function setupSalesBank(db,match,clock=Date.now){
 const users=db.collection('users'),sales=db.collection('birdListings')
 await sales.createIndex({'bird.id':1},{unique:true})
 await sales.createIndex({sellerId:1,createdAt:-1})
 const free=(id,gear)=>Math.max(0,freeCages(gear,match.birds.count(id)))

 async function summary(sellerId,session){
  const rows=await sales.find({sellerId},{projection:{'offers.id':1},session}).toArray()
  return rows.reduce((total,row)=>total+row.offers.length,0)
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
    users.findOne({_id:new ObjectId(id)},{projection:{birdGear:1,coins:1}}),summary(id)
   ])
   if(!user||match.players.get(id)!==p)return {}
   p.saleOffers=count
   if(p.trading||match.birds.pending.has(id)||p.birdGear!==before)return {}
   p.birdGear=birdGear(user.birdGear)
   return {coins:{[id]:user.coins??0}}
  })
 }
 async function catalogue(p,mine,message){
  const rows=await sales.find(mine?{sellerId:p.id}:{}).sort({createdAt:-1}).toArray()
  return {listings:rows.map(row=>visible(row,p.id)),free:free(p.id,p.birdGear),coins:p.wallet??0,birdsDone:!!p.birdsDone,
   ...(message&&{message})}
 }

 // La lectura previa sirve solo para reservar los turnos de ambas cuentas.
 // Volvemos a leer el anuncio dentro de la transacción, incluida la versión
 // exacta de la oferta, por si se modificó o se vendió mientras tanto.
 async function participants(id,{action,listing,offer}){
  if(action==='list')return {sellerId:id,holder:id}
  check(identifier(listing))
  const ad=await sales.findOne({_id:listing},{projection:{sellerId:1,'offers.id':1,'offers.buyerId':1}})
  check(ad&&own.includes(action)===(ad.sellerId===id))
  const sellerId=ad.sellerId
  if(action==='withdraw')return {sellerId,holder:id}
  if(action==='offer'||action==='buy')return {sellerId,buyerId:id,holder:id}
  check(identifier(offer))
  const bid=ad.offers.find(o=>o.id===offer)
  check(bid&&bid.buyerId!==sellerId&&(action!=='cancel'||bid.buyerId===id))
  return {sellerId,buyerId:bid.buyerId,holder:action==='accept'?bid.buyerId:null}
 }

 async function change(session,q,{sellerId,buyerId,holder},valid){
  const {action,listing,offer,price,birdId}=q
  const ad=action==='list'?null:await sales.findOne({_id:listing,sellerId},{session})
  if(action!=='list')check(ad&&validBird(ad.bird)&&ad.bird.id!=='lesson'&&positive(ad.price))
  const bid=ad?.offers.find(o=>o.buyerId===buyerId)
  if(action==='accept'||action==='reject'||action==='cancel')check(bid&&bid.id===offer)
  if(action==='buy')check(price===ad.price)
  if(action==='offer')check(price<ad.price,'La oferta tiene que ser inferior al precio anunciado.')
  const notices=[],coins={}
  const account=async id=>{
   const row=await users.findOne({_id:new ObjectId(id)},{session,projection:fields})
   check(row,'No se ha podido comprobar la cuenta.')
   coins[id]=row.coins??0
   return row
  }
  const save=async(row,update)=>{
   const result=await users.updateOne({_id:row._id},update,{session})
   check(result.matchedCount)
  }
  const user=holder&&await account(holder)
  const gear=user&&birdGear(user.birdGear)
  if(user){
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
  if(transfer||action==='offer'){
   check(positive(amount)&&(action!=='accept'||amount<ad.price))
   check(Number.isSafeInteger(coins[buyerId])&&coins[buyerId]>=amount,
    action==='accept'?'El comprador ya no tiene suficientes monedas.':'No tienes suficientes monedas.')
  }
  const seller=transfer&&await account(sellerId)
  check(valid(),unavailable)
  const now=clock()
  let message
  if(action==='list'){
   const index=gear.birds.findIndex(b=>b.id===birdId)
   check(index>=0,'Ese pájaro ya no está en tus jaulas.')
   const [bird]=gear.birds.splice(index,1)
   await save(user,{$set:{birdGear:gear}})
   await sales.insertOne({_id:randomUUID(),bird,sellerId,seller:user.name,price,offers:[],createdAt:now},{session})
   message=bird.name+' en venta por '+money(price)+' · Jaula libre'
  }else if(transfer||action==='withdraw'){
   const bird=ad.bird
   gear.birds.push(bird)
   const update={$set:{birdGear:gear}}
   if(transfer){
    check(Number.isSafeInteger(coins[sellerId]+amount),'No se puede ingresar ese importe en la cuenta del vendedor.')
    const item=describe(bird)
    coins[buyerId]-=amount
    coins[sellerId]+=amount
    update.$inc={coins:-amount}
    annotate(update,'Bar Nuevo · Compra a '+seller.name+' · '+item,-amount,now)
    await save(seller,annotate({$inc:{coins:amount}},'Bar Nuevo · Venta a '+user.name+' · '+item,amount,now))
    const sale=user.name+' ha comprado tu '+bird.name.toLowerCase()+' por '+money(amount)+'.'
    const purchase=bird.name+' en tu jaula · −'+money(amount)
    if(action==='buy'){
     notices.push([sellerId,sale])
     message=purchase
    }else{
     notices.push([buyerId,seller.name+' ha aceptado tu oferta · '+purchase])
     message=sale
    }
   }else message=bird.name+' de vuelta en tu jaula.'
   await save(user,update)
   check((await sales.deleteOne({_id:listing},{session})).deletedCount)
   for(const o of ad.offers)if(o.buyerId!==buyerId){
    notices.push([o.buyerId,'El anuncio de '+ad.seller+' · '+bird.name+' ya no está disponible.'])
   }
  }else{
   const offers=ad.offers.filter(o=>o.buyerId!==buyerId)
   const name=ad.bird.name.toLowerCase()
   if(action==='offer'){
    if(bid?.price===price)return {coins,gear,message:'Ya tienes esa oferta en el tablón.'}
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
  return {coins,gear,notices,message,count:await summary(sellerId,session)}
 }

 async function execute(q,parties,valid){
  const {holder,sellerId}=parties
  const player=holder&&match.players.get(holder)
  if(!valid())return {error:unavailable}
  if(holder&&(player?.trading||match.birds.pending.has(holder)))return {error:busy}
  // Reservar también las acciones fuera de la cola de monedas (expositor,
  // palos). Una oferta no retiene ni la jaula ni el dinero al terminar.
  const session=db.client.startSession()
  if(holder)match.birds.pending.add(holder)
  try{
   if(player)match.counter.beginTrade(player)
   const result=await session.withTransaction(()=>change(session,q,parties,valid),
    {readConcern:{level:'snapshot'},writeConcern:{w:'majority'}})
   // El driver puede reintentar la transacción. Solo aplicar sus efectos
   // en la sala una vez confirmadas todas las escrituras.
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
   if(holder)match.birds.pending.delete(holder)
   if(player)match.counter.endTrade(player)
   await session.endSession()
  }
 }

 async function request(p,q,valid){
  const action=q?.action
  if(!p||match.duel||p.team||p.bot||!match.publicCoins||!ObjectId.isValid(p.id)||!valid())return {error:unavailable}
  if(action==='board'||action==='mine'){
   await match.publicCoins.pending.get(p.id)
   return valid()?catalogue(p,action==='mine'):{error:unavailable}
  }
  if(!['list','withdraw','buy','offer','accept','reject','cancel'].includes(action))return {error:unavailable}
  if(['list','buy','offer'].includes(action)&&!positive(q.price))return {error:'Indica un precio en monedas enteras mayor que cero.'}
  if(action==='list'&&(typeof q.birdId!=='string'||!q.birdId||q.birdId.length>64))return {error:changed}
  try{
   const parties=await participants(p.id,q)
   const ids=[parties.sellerId]
   if(parties.buyerId)ids.push(parties.buyerId)
   const result=await match.publicCoins.board(ids,()=>execute(q,parties,valid))
   if(result.error)return result
   return catalogue(p,own.includes(action),result.message)
  }catch(error){
   if(error instanceof SaleError)return {error:error.message}
   throw error
  }
 }
 return {request,summary,sync}
}
