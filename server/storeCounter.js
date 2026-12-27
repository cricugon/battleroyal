import {counterAt,shopAt} from '../shared/shops.js'
import {load} from '../shared/catalog.js'
import {still} from '../shared/motion.js'
import {huntOffers} from '../shared/hunting.js'

const unavailable='Acércate al mostrador de la tienda.'
const eligible=p=>p?.connected&&!p.dead&&!p.team&&!p.bot&&!p.vehicle&&!p.cinematic&&!p.smoke&&!p.vault&&!p.jump&&p.hunt?.mode!=='skin'&&counterAt(p)

// Un turno independiente por tienda. La reserva se adquiere antes de la primera
// espera de Mongo. Una operación ya aceptada termina aunque se cierre el menú.
export class StoreCounter{
 constructor(match,store){
  this.match=match
  this.store=store
  this.desks={super:{owner:null},estanco:{owner:null}}
 }
 busy(p){
  const shop=shopAt(p)
  return !!shop&&(!!this.desks[shop].owner||this.match.wine?.run?.phase===shop)
 }
 close(p,notice){
  const desk=Object.values(this.desks).find(d=>d.owner===p)
  if(!p||!desk)return
  desk.owner=null
  if(notice)this.match.tell(p.id,'storeClosed',notice)
 }
 step(){
  for(const [shop,{owner:p,until}] of Object.entries(this.desks)){
   if(!p||p.trading)continue
   if(eligible(p)!==shop)this.close(p,unavailable)
   else if(this.match.now>=until)this.close(p,'El tendero ha quedado libre por inactividad.')
  }
 }
 request(p,command,order,reply){
  if(command==='close'){this.close(p);return}
  if(typeof reply!=='function')return
  const shop=eligible(p),desk=this.desks[shop]
  const reject=error=>reply({error,closed:desk?.owner!==p})
  if(command!=='open'&&command!=='trade'||!desk)return reject(unavailable)
  if(this.match.wine?.run?.phase===shop||desk.owner&&desk.owner!==p)return reject('Tendero ocupado')
  if(p.trading)return reject('Espera a que termine el pedido.')
  if(command==='trade'&&desk.owner!==p)return reject('Vuelve a hablar con el tendero.')
  if(!desk.owner)this.close(p)
  desk.owner=p
  p.trading=true
  p.input=still()
  p.vx=p.vz=p.reloadAt=0
  // Serializar respecto al bono diario y a los abonos pendientes de misiones.
  // El comercio no se cuenta como premio de la partida.
  this.match.publicCoins.credit(p,'store',async token=>{
   const reward=command==='open'?await this.store.read(p.id,p):await this.store.trade(p.id,order,p,token,shop)
   return {coins:reward.coins,day:p.dailyStreak,reward}
  },result=>{
   p.trading=false
   // Un guardado desde otra pestaña pudo llegar mientras se procesaba el pedido.
   if(p.pendingDisabled){
    if(result)result.disabledUpgrades=p.pendingDisabled
    else this.match.setUpgrades(p,p.storeUpgrades,p.pendingDisabled)
    delete p.pendingDisabled
   }
   if(result)this.match.setUpgrades(p,result.storeUpgrades,result.disabledUpgrades)
   if(p.spillAfterTrade){
    delete p.spillAfterTrade
    this.match.spill(p)
   }
   if(!result){
    this.close(p)
    return reject('No se pudo confirmar la operación. Revisa tu saldo.')
   }
   if(desk.owner!==p)return reject('El mostrador se ha cerrado.')
   desk.until=this.match.now+90000
   const game=huntOffers(p)
   reply({...result,shop,bag:{...p.bag},weight:load(p),...(game.length&&{game})})
  })
 }
}
