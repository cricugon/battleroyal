import {randomInt} from 'node:crypto'
import {buildingAt,lotById,nearEstate,onLot} from '../shared/homes.js'
import {HomeVisits} from './homeVisits.js'
import {rosterPlayer} from './onlineRoster.js'
import {gestureMs} from '../shared/vegaAim.js'
import {inCubillo} from '../shared/cubillo.js'
import {inVega,plotAt} from '../shared/vega.js'
import {inNava,navaPlotAt} from '../shared/nava.js'
import {NavaLesson} from './navaLesson.js'
import {PigLesson} from './pigLesson.js'
import {BuilderLesson} from './builderLesson.js'
import {CHORE_MS} from '../shared/henLesson.js'
import {nearPigBarn} from '../shared/pigBarn.js'
import {FieldWork} from './farmTractor.js'
import {RiverTrip} from './riverTrip.js'
import {Quarry} from './quarry.js'
import {KartLesson} from './kartLesson.js'
import {Fishing} from './fishing.js'
import {Carried} from './carried.js'
import {abandonedCarMs} from './parkedFleet.js'
import {rememberTrip,resumeLocation} from './playerLocation.js'
import {inLake,inWater,onBeach} from '../shared/arquillo.js'
import {drivingLesson,fishingPose,onShore} from '../shared/fishing.js'
import {Hunting} from './hunting.js'
import {HuntMission} from './huntMission.js'
import {createMontero,monteroReturnMs,canDriveMontero,copilotYaw,copilotPitch,copilotEye,copilotWindowClear} from '../shared/montero.js'
import {returnTruck,turnTruck,resetWoodTruck,updateTrailerHeight} from './woodTruck.js'
import {roads,places,blocked,clamp,ground} from '../world.js'
import {ITEMS,baitRequirement,bestArmor,pickupPlan,KNIFE_SLOT,MAX_PLAYERS,RECONNECT_MS,RESPAWN,SHIELD,REACH,weapon,load,distance,reinforced,twoPerTeam} from '../shared/catalog.js'
import {meleeTarget} from '../shared/melee.js'
import {floorY,canMove,rayLimit,installObstacles} from '../shared/physics.js'
import {nextShotAt,shotAim,shotDirection,addShotHit,traceShot,vehicleFallHit} from '../shared/ballistics.js'
import {planVault,vaultPose,actorBlocks,settleVault} from '../shared/vault.js'
import {still,integrate,toggleStance} from '../shared/motion.js'
import {eyeHeight,resetStance,standForJump,lowered} from '../shared/stance.js'
import {createCars,nearCar,canBoardCopilot,exitPoint,drive,carBlocks,restoreCars,missionVehicle} from '../shared/driving.js'
import {damageCar,carCondition} from '../shared/carDamage.js'
import {createCrowd} from '../shared/crowd.js'
import {inBounds} from '../shared/perimeter.js'
import {encodeAvatar} from '../shared/avatar.js'
import {Streaks} from './streaks.js'
import {DuelCoins} from './coins.js'
import {PublicCoins} from './publicCoins.js'
import {MissionCars,VehicleMission,mowing,forage,fiesta,cordero,harina,crayfish,freeze} from './missions.js'
import {bikeIntroMs} from '../shared/bikeIntro.js'
import {marketIntroMs} from '../shared/marketIntro.js'
import {nearFurnitureStall} from '../shared/streetMarket.js'
import {canSeeBikeShop} from '../shared/vespino.js'
import {dogs,killDog,handsBusy} from '../shared/cordero.js'
import {HousingMission} from './housingMission.js'
import {SphinxMission} from './sphinxMission.js'
import {Birds} from './birds.js'
import {WoodLesson} from './woodLesson.js'
import {equipWeapon,removeWeapon} from './weaponSlots.js'
import {WineMission} from './wineMission.js'
import {BarTable,nearBar} from './barTable.js'
import {BoardTable} from './boardTable.js'
import {mowingState} from '../shared/mowing.js'
import {DuelActivity} from './duelActivity.js'
import {Echato,echatoRange,visible} from './echato.js'
import {storePoint} from '../shared/superM.js'
import {estancoPoint} from '../shared/estanco.js'
import {safeZone,blockedInSafeZone,shopAt} from '../shared/shops.js'
import {BLESSING_MS,blessingMessage} from '../shared/blessing.js'
import {insideBar,barPoint} from '../shared/barNuevo.js'
import {SMOKE_MS} from '../shared/smoking.js'
import {activeUpgrades,gunSpec} from '../shared/store.js'

const round=n=>Math.round(n*100)/100
const botRadius=80
const botRespawn=1500
const botTruce=30000
const rifleIds=['pistol','smg','shotgun','pistol','marksman','rifle','sniper','pistol','smg','rifle']
const pick=arr=>arr[randomInt(arr.length)]
// Tanto el dueño como el arrendatario están protegidos. El coto no cambia.
function protectedPlot(p){
 const garden=plotAt(p.x,p.z)?.id
 if(garden)return !!(p.vegaOwned?.includes(garden)||p.vegaRented?.includes(garden))
 const field=navaPlotAt(p.x,p.z)?.id
 return !!field&&!!(p.navaOwned?.includes(field)||p.navaRented?.includes(field))
}
const rentKeys=['vegaRented','navaRented','vegaLeased','navaLeased']
function syncRents(p,user){
 for(const key of rentKeys)if(user[key])p[key]=user[key]
}
const atGardens=p=>inVega(p.x,p.z)||inCubillo(p.x,p.z)||inNava(p.x,p.z)
const separateAreas=(a,b)=>inCubillo(a.x,a.z)!==inCubillo(b.x,b.z)||inVega(a.x,a.z)!==inVega(b.x,b.z)||inLake(a.x,a.z)!==inLake(b.x,b.z)||inNava(a.x,a.z)!==inNava(b.x,b.z)
const free=(x,z,duel)=>inBounds(x,z,2,duel)&&!blocked(x,z,.6)&&canMove({},x,z)
const floor=(x,z)=>({x:round(x),y:round(floorY({x,z})),z:round(z)})
const point=(p,d,a)=>floor(p.x-d*Math.sin(a),p.z-d*Math.cos(a))
function look(p,yaw,pitch){
 yaw%=2*Math.PI
 p.yaw=p.copilot?copilotYaw(p.vehicle,yaw):yaw
 p.pitch=p.copilot?copilotPitch(pitch):clamp(pitch,-1.45,1.45)
}
function spot(p,d=1.36,a=p.yaw||0,duel=!!p.team){
 if(p.deck!=null)return {x:p.x,y:floorY(p),z:p.z}
 if(!duel&&inLake(p.x,p.z)){
  // El agua y la playeta están a cota cero, fuera del perímetro del pueblo.
  const allowed=onBeach(p.x,p.z)?onBeach:inWater
  const x=round(p.x-d*Math.sin(a)),z=round(p.z-d*Math.cos(a))
  return allowed(x,z)?{x,y:0,z}:{x:p.x,y:0,z:p.z}
 }
 for(let k=0;k<16;k++){
  const q=point(p,d,k*.79+a)
  if(free(q.x,q.z,duel)&&Math.abs(q.y-floorY(p))<.8)return q
 }
 return floor(p.x,p.z)
}
// The centre lines of walkable streets give continuous, publicly accessible
// positions, without needing to spawn items on inaccessible private plots.
function streets(){
 const result=[]
 for(const r of roads){
  if(!r.name||!['residential','living_street'].includes(r.type))continue
  let next=8
  for(let i=1;i<r.pts.length;i++){
   const [x,z]=r.pts[i-1],[u,v]=r.pts[i],len=Math.hypot(u-x,v-z)
   while(next<len){
    const X=x+(u-x)*next/len,Z=z+(v-z)*next/len
    if(free(X,Z,true)&&!result.some(p=>Math.hypot(p.x-X,p.z-Z)<12))result.push({...floor(X,Z),yaw:Math.atan2(x-u,z-v)})
    next+=20+randomInt(11)
   }
   next-=len
  }
 }
 return result
}
export class Match{
 constructor({emit=()=>{},tell=()=>{},record=()=>{},history,publicRewards,now=Date.now(),duel=false,crowd=true,echato=false}={}){
  installObstacles()
  this.now=now;this.emit=emit;this.tell=tell;this.record=record
  this.history=history
  if(publicRewards)this.publicCoins=new PublicCoins(publicRewards,this)
  this.players=new Map();this.loot=new Map();this.serial=0;this.version=0;this.spawns=[]
  this.rosterVersion=0
  this.duel=duel
  if(!duel)this.hunting=new Hunting(this)
  this.cars=createCars(duel)
  if(!duel){
   this.inventory=new Carried(this)
   this.montero=createMontero()
   this.cars.push(this.montero)
   this.fishing=new Fishing(this)
   this.birds=new Birds(this)
   this.wood=new WoodLesson(this)
   this.quarry=new Quarry(this)
   this.nava=new NavaLesson(this)
   this.pigs=new PigLesson(this)
   this.builder=new BuilderLesson(this)
   this.visits=new HomeVisits(this)
   this.fieldWork=new FieldWork(this)
   this.karts=new KartLesson(this)
   this.huntMission=new HuntMission(this)
  }
  this.missionCars=new MissionCars(this)
  this.mowing=new VehicleMission(this,mowing)
  this.forage=new VehicleMission(this,forage)
  this.fiesta=new VehicleMission(this,fiesta)
  this.cordero=new VehicleMission(this,cordero)
  this.harina=new VehicleMission(this,harina)
  this.crayfish=new VehicleMission(this,crayfish)
  this.river=new RiverTrip(this)
  // La fecha pertenece a la cuenta en esta sala. Salir y volver a entrar
  // no reinicia ni cancela el plazo, aunque se cree un avatar nuevo.
  this.blessings=new Map()
  this.housing=new HousingMission(this)
  if(!duel)this.sphinx=new SphinxMission(this)
  this.wine=new WineMission(this)
  this.barTable=new BarTable(this)
  this.board=new BoardTable(this)
  this.carAt=(x,z)=>carBlocks(this.cars,x,z)
  this.traffic=crowd&&!duel?createCrowd(this.cars):null
  const streetsList=streets()
  for(const [x,z,name,yaw] of places){
   if(!free(x,z,duel))continue
   const sp={...floor(x,z),yaw}
   // En la venta hay botín, pero nadie reaparece a un kilómetro del pueblo.
   if(inBounds(x,z,2,true))this.spawns.push(sp)
   this.addLoot(spot(sp,1.77,yaw,duel),'pistol',1,12,true)
   this.addLoot(spot(sp,1.94,yaw+.81,duel),'light',24,0,true)
   this.addLoot(spot(sp,3.8,yaw-.95,duel),'knife',1,0,true)
  }
  for(const [i,p] of streetsList.entries()){
   if(i%8===3)this.addLoot(spot(p,1.3,p.yaw-1.6,duel),'knife',1,0,true)
   const q=spot(p,1.21,p.yaw+Math.PI/2,duel)
   let item=i%2===0?pick(rifleIds):pick(['vest','plate','medkit','bandage','bandage','light','heavy','vest','medkit'])
   this.addLoot(q,item,ITEMS[item].pack||1,ITEMS[item].mag||0,true)
   if(ITEMS[item].ammo){
    const ammo=ITEMS[item].ammo
    this.addLoot(spot(p,1.23,p.yaw-.84,duel),ammo,ITEMS[ammo].pack,0,true)
    if(i%4===0)this.spawns.push(p)
   }
  }
  for(const [i,item] of ['rifle','marksman','sniper','smg','shotgun','plate','vest','bandage','medkit'].entries()){
   const p=this.spawns[i]
   this.addLoot(spot(p,4.7,p.yaw-.3,duel),item,1,ITEMS[item].mag||0,true)
  }
  // La sala pública conserva una sola entidad. No tiene cuenta, socket,
  // plaza en el servidor ni derecho a recoger recompensas.
  if(echato&&!duel){
   this.botSpawns=streetsList
   this.echato={id:'bot:echato',name:'Echato',bot:true,connected:true,life:0,kills:0,deaths:0,equippedSkins:{}}
   this.spawnEchato()
  }
 }
 get online(){return [...this.players.values()].filter(p=>p.connected)}
 *combatants(){
  yield* this.players.values()
  if(this.echato)yield this.echato
 }
 nearEchato(p){
  return !!this.echato&&distance(p,this.echato)<=botRadius
 }
 // Only expose the fields used by the scoreboard. Movement snapshots and
 // private inventory keep their own, independent wire formats.
 roster(){
  return {serverTime:this.now,players:this.online.map(p=>rosterPlayer(p))}
 }
 setAvatar(p,avatar,equippedSkins){
  p.equippedSkins=equippedSkins||{}
  const code=encodeAvatar(avatar)
  if(p.avatarCode===code)return
  p.avatar=code?avatar:undefined
  p.avatarCode=code
  this.rosterVersion++
 }
 setUpgrades(p,storeUpgrades=[],disabledUpgrades=[]){
  // Un pedido puede tener reservados huecos o balas de la mochila.
  if(p.trading){p.pendingDisabled=disabledUpgrades;return}
  p.storeUpgrades=storeUpgrades
  p.activeUpgrades=activeUpgrades({storeUpgrades,disabledUpgrades})
  for(const w of p.weapons??[]){
   if(!w)continue
   const gun=gunSpec(w.id,p.activeUpgrades)
   if(!gun?.ammo||w.mag<=gun.mag)continue
   // Al quitar el cargador se conservan incluso las balas que ya no caben.
   const count=w.mag-gun.mag
   w.mag=gun.mag
   const {amount}=pickupPlan(p,{item:gun.ammo,count})
   if(amount)p.bag[gun.ammo]=(p.bag[gun.ammo]||0)+amount
   if(count>amount)this.addLoot(this.dropPoint(p),gun.ammo,count-amount)
  }
 }
 addLoot(q,item,count=1,mag=0,base=false,lot=null){
  if(!count)return
  if(this.carAt(q.x,q.z)){
   const c=this.cars.find(car=>carBlocks([car],q.x,q.z))
   if(Math.abs(q.y-c.y)<1){
    const to=exitPoint(c,this.cars,[],this.duel)
    if(to)q=floor(to.x,to.z)
   }
  }
  if(!base){
   for(const l of this.loot.values()){
    if(!lot&&!l.base&&l.item===item&&l.mag===mag&&distance(l,q)<1.2&&ITEMS[item].type!=='weapon'){
     l.count+=count;l.expires=this.now+120000;this.version++;return
    }
   }
   if(this.loot.size>720){
    const old=[...this.loot.values()].find(l=>!l.base)
    if(old)this.loot.delete(old.id)
   }
  }
  const id=(++this.serial).toString(36)
  const {x,y,z}=q
  this.loot.set(id,{id,x,y,z,item,count,mag,base,...(lot&&{lot}),expires:base?0:this.now+120000,respawn:0})
  this.version++
 }
 listLoot(){
  const items=[...this.loot.values()].filter(l=>!l.respawn).map(({id,x,y,z,item,count,mag,lot})=>({id,x,y,z,item,count,mag,...(lot&&{lot})}))
  if(this.coins?.active)for(const pile of this.coins.piles.values())items.push({...pile})
  return items
 }
 refreshCoins(){
  if(this.activity?.blocked)return
  const active=twoPerTeam(this.players.values())
  if(active&&!this.coins){
   this.coins=new DuelCoins()
   this.activity=new DuelActivity(this.now)
  }
  if(this.coins&&this.coins.active!==active){
   this.coins.active=active
   this.version++
  }
 }
 missionFor(p){
  if(p.kartTrial)return this.karts
  if(p.riverTrip)return this.river
  if(p.birdRun)return this.birds
  if(p.woodRun||p.woodSale)return this.wood
  if(p.navaRun)return this.nava
  if(p.pigRun)return this.pigs
  if(p.builderRun)return this.builder
  if(this.crayfish.owner===p)return this.crayfish
  if(p.fishing||p.lakeTrip)return this.fishing
  if(p.housing)return this.housing
  if(this.sphinx?.owner===p)return this.sphinx
  if(this.wine.owner===p)return this.wine
  if(this.mowing.owner===p)return this.mowing
  if(this.forage.owner===p)return this.forage
  if(this.fiesta.owner===p)return this.fiesta
  if(this.cordero.owner===p)return this.cordero
  if(this.harina.owner===p)return this.harina
  if(this.huntMission?.owner===p)return this.huntMission
 }
 carrying(p){
  return !!p.kartTrial||fishingPose(p.fishing)||!!p.hunt||this.cordero.owner===p&&handsBusy(this.cordero.run)||
   this.huntMission?.owner===p&&this.huntMission.run.phase==='wait'
 }
 spawn(p,first=false){
  const rivals=[...this.players.values()].filter(a=>!a.dead&&a.id!==p.id)
  const secret=this.publicCoins?.hidden.current
  const available=q=>!this.carAt(q.x,q.z)&&(!secret||distance(secret,q)>3)
  const safe=q=>available(q)&&!rivals.some(a=>distance(a,q)<32)&&
   (!this.echato||this.echato.dead||distance(this.echato,q)>=32)&&!this.traffic?.actors.some(a=>distance(a,q)<(a.car?3:1))
  const armed=this.spawns.filter(q=>safe(q)&&[...this.loot.values()].some(l=>!l.respawn&&ITEMS[l.item].type==='weapon'&&distance(q,l)<2.65))
  const candidates=armed.length?armed:this.spawns.filter(safe)
  const open=candidates.length?candidates:this.spawns.filter(available)
  const start=first&&!rivals.length&&safe(this.spawns[0])?this.spawns[0]:pick(open.length?open:this.spawns)
  this.startLife(p,start)
  if(p.retryMission)this[p.retryMission.kind].restart(p,p.retryMission.started)
  if(p.killedByEchato){
   p.echatoIgnoreUntil=this.now+botTruce
   p.killedByEchato=false
  }
 }
 spawnEchato(){
  const bot=this.echato,secret=this.publicCoins?.hidden.current
  const people=this.online.filter(p=>!p.dead)
  if(!people.length)people.push(this.spawns[0])
  // Elegir entre todas las calles seguras, sin preferir las de un jugador.
  const safe=[]
  let farthest,max=-1
  for(const q of this.botSpawns){
   if(bot.life&&distance(bot,q)<55||q===this.previousBotSpawn||this.carAt(q.x,q.z)||secret&&distance(secret,q)<3)continue
   if(this.traffic?.actors.some(a=>!a.dead&&distance(a,q)<(a.car?4:1.5)))continue
   const d=Math.min(...people.map(a=>distance(a,q)))
   if(d>max){farthest=q;max=d}
   if(d<48||people.some(p=>distance(p,q)<=botRadius&&visible(this,p,q)))continue
   safe.push(q)
  }
  const start=safe.length?pick(safe):farthest??pick(this.botSpawns)
  this.previousBotSpawn=start
  this.startLife(bot,start)
  bot.weapons[0]={id:'rifle',mag:ITEMS.rifle.mag}
  bot.bag.heavy=ITEMS.rifle.mag
  bot.shieldUntil=0
  this.echatoAI=new Echato(this,bot)
 }
 startLife(p,start){
  p.homeFloor=0
  delete p.farmPass
  resetStance(p)
  Object.assign(p,start,{hp:100,armor:0,plate:false,dead:false,fallHit:null,shieldUntil:this.now+SHIELD,immunityUntil:0,respawnAt:0,life:p.life+1,
   pitch:-.15,input:still(),jump:0,deck:null,vault:null,vehicle:null,vy:0,vx:0,vz:0,tunnel:false,holstered:false,slot:0,smoke:null,
   bag:{},weapons:[null,null],gunSlot:0,leftPunch:false,recoil:null,reloadAt:0,nextShot:0,lastUse:0,lastInput:this.now,by:null,byTeam:null,wreck:null})
 }
 join(user,device='pc',team,returning){
  const prev=this.players.get(user.id)??returning
  if(prev?.connected)throw new Error('Tu cuenta ya está en la partida.')
  if(this.online.length>=MAX_PLAYERS)throw new Error('Sala completa. Vuelve en unos instantes.')
  this.rosterVersion++
  if(prev){
   if(prev.quit){
    // A voluntary exit ends the visit, but cannot skip the respawn countdown.
    prev.priorKills+=prev.kills;prev.priorDeaths+=prev.deaths
    prev.kills=prev.deaths=0;prev.joinedAt=this.now;prev.quit=false
   }
   // The current score has already been incremented in MongoDB. Retain the
   // original baseline during the reconnect window, even on a new device.
   prev.device=device
   prev.level=user.level??1
   if(user.bigBag)prev.bigBag=true
   this.setUpgrades(prev,user.storeUpgrades,user.disabledUpgrades)
   if(!this.duel&&user.housingReservation)Object.assign(prev,{housingReserved:true,housingReservation:user.housingReservation})
   if(!this.duel&&user.sphinxPaid)prev.sphinxPaid=true
   this.wine.sync(prev,user)
   if(!this.duel&&!prev.team&&user.corderoEligible)prev.corderoEligible=true
   if(!this.duel&&!prev.team&&user.fishingDone){
    prev.fishingDone=true
    if(user.fishingRod)prev.fishingRod=true
    if(user.crayfishDone)Object.assign(prev,{crayfishDone:true,traps:user.traps??0})
   }
   this.birds?.sync(prev,user)
   this.wood?.sync(prev,user)
   this.quarry?.sync(prev,user)
   if(!prev.team&&user.henStock)prev.henStock=user.henStock
   this.nava?.sync(prev,user)
   this.pigs?.sync(prev,user)
   if(!this.duel&&!prev.team&&user.builderDone)prev.builderDone=true
   if(!this.duel&&!prev.team&&user.vegaOwned)prev.vegaOwned=user.vegaOwned
   if(!this.duel&&!prev.team)Object.assign(prev,{homePlot:user.homePlot??null,homePlots:user.homePlots,homes:this.homes})
   if(!this.duel&&!prev.team)syncRents(prev,user)
   if(!this.duel&&!prev.team)prev.hasVespino=!!(user.hasVespino||user.vespino)
   if(!this.duel&&!prev.team&&user.kartDone)prev.kartDone=true
   if(!this.duel&&!prev.team&&user.huntEligible)prev.huntEligible=true
   if(!this.duel&&!prev.team&&user.huntUnlocked)prev.huntUnlocked=true
   if(prev.huntUnlocked&&user.poachingUnlocked)prev.poachingUnlocked=true
   if(prev.poachingUnlocked&&user.ambushUnlocked)prev.ambushUnlocked=true
   if(prev.ambushUnlocked&&user.taxidermySeen)prev.taxidermySeen=true
   if(user.marketSeen)prev.marketSeen=true
   this.setAvatar(prev,user.avatar,user.equippedSkins)
   if(prev.returnSpot){
    resumeLocation(this,prev,prev.returnSpot)
    delete prev.returnSpot
   }
   // During the reconnect grace period another driver may have parked
   // over the disconnected player's last position.
   if(!prev.dead&&!prev.homeFloor&&!prev.tunnel&&prev.deck==null&&this.carAt(prev.x,prev.z)){
    const c=this.cars.find(car=>carBlocks([car],prev.x,prev.z))
    const to=this.safeDoor(c,true,false,prev)
    Object.assign(prev,to,{jump:0,vy:0,vx:0,vz:0,vault:null})
    resetStance(prev)
   }
   this.wine.reconnect(prev)
   prev.connected=true;prev.leftAt=0;prev.input=still()
   if(prev.team){
    // El asiento conserva su equipo salvo si lo dejó al pulsar Salir.
    this.players.set(prev.id,prev)
    this.refreshCoins()
   }
   return prev
  }
  const p={id:user.id,name:user.name,level:user.level??1,kills:0,deaths:0,life:0,connected:true,
   device,joinedAt:this.now,memberSince:user.memberSince??null,priorKills:user.kills??0,priorDeaths:user.deaths??0}
  if(user.bigBag)p.bigBag=true
  this.setUpgrades(p,user.storeUpgrades,user.disabledUpgrades)
  this.setAvatar(p,user.avatar,user.equippedSkins)
  if(!team&&user.housingReservation)Object.assign(p,{housingReserved:true,housingReservation:user.housingReservation})
  if(!team&&user.sphinxPaid)p.sphinxPaid=true
  if(!team)this.wine.sync(p,user)
  if(!this.duel&&!team&&user.corderoEligible)p.corderoEligible=true
  if(!this.duel&&!team&&user.fishingDone){
   p.fishingDone=true
   if(user.fishingRod)p.fishingRod=true
   if(user.crayfishDone)Object.assign(p,{crayfishDone:true,traps:user.traps??0})
  }
  this.birds?.sync(p,user)
  this.wood?.sync(p,user)
  this.quarry?.sync(p,user)
  if(!team&&user.henStock)p.henStock=user.henStock
  this.nava?.sync(p,user)
  this.pigs?.sync(p,user)
  if(!this.duel&&!team&&user.builderDone)p.builderDone=true
  if(!this.duel&&!team&&user.vegaOwned)p.vegaOwned=user.vegaOwned
  if(!this.duel&&!team)Object.assign(p,{homePlot:user.homePlot??null,homePlots:user.homePlots,homes:this.homes})
  if(!this.duel&&!team)syncRents(p,user)
  if(!this.duel&&!team)p.hasVespino=!!(user.hasVespino||user.vespino)
  if(!this.duel&&!team&&user.kartDone)p.kartDone=true
  if(!this.duel&&!team&&user.huntEligible)p.huntEligible=true
  if(!this.duel&&!team&&user.huntUnlocked)p.huntUnlocked=true
  if(p.huntUnlocked&&user.poachingUnlocked)p.poachingUnlocked=true
  if(p.poachingUnlocked&&user.ambushUnlocked)p.ambushUnlocked=true
  if(p.ambushUnlocked&&user.taxidermySeen)p.taxidermySeen=true
  if(user.marketSeen)p.marketSeen=true
  if(team){
   this.streaks??=new Streaks()
   Object.assign(p,{team,streak:0,uavs:0,airstrikes:0,coins:0})
  }
  this.spawn(p,true);this.players.set(p.id,p);this.emit('feed',{text:p.name+' ha entrado'})
  if(!team)this.inventory?.restore(p,user)
  if(p.wineEligible&&user.wineResume)this.wine.restore(p,user.wineResume)
  if(team)this.refreshCoins()
  return p
 }
 disconnect(p,reason){
  if(this.players.get(p.id)!==p)return
  this.visits?.drop(p)
  if(p.henChore)this.endHenChore(p)
  if(p.bikeIntro)this.finishBikeIntro(p)
  if(p.marketIntro)this.finishMarketIntro(p)
  rememberTrip(this,p)
  this.birds?.leave(p)
  delete p.swing
  if(p.hunt?.mode==='skin')this.hunting?.drop(p)
  this.counter?.close(p)
  this.barTable.release(p)
  this.board.release(p)
  if(p.connected&&this.players.has(p.id))this.rosterVersion++
  const mission=this.missionFor(p)
  if(mission===this.wine&&['ping timeout','transport close','transport error','server shutting down'].includes(reason)){
   this.wine.checkpoint()
  }else mission?.release(p)
  delete p.retryMission
  if(p.vehicle)this.park(p,true)
  this.storeBike(p,this.fleet?.suspend(p))
  returnTruck(this,p)
  delete p.farmPass
  p.connected=false;p.leftAt=this.now;p.input=still()
  if(!p.quit)this.inventory?.save(p)
  if(p.team)this.refreshCoins()
 }
 leave(p,voluntary=false){
  if(this.players.get(p.id)!==p)return
  this.visits?.drop(p)
  if(p.henChore)this.endHenChore(p)
  if(p.bikeIntro)this.finishBikeIntro(p)
  if(p.marketIntro)this.finishMarketIntro(p)
  rememberTrip(this,p)
  this.birds?.leave(p)
  delete p.swing
  if(voluntary||p.hunt?.mode==='skin')this.hunting?.drop(p)
  this.counter?.close(p)
  this.barTable.release(p)
  this.board.release(p)
  this.missionFor(p)?.release(p)
  delete p.retryMission
  if(p.vehicle)this.park(p,true)
  this.storeBike(p,!voluntary&&this.fleet?.suspend(p))
  returnTruck(this,p)
  this.history?.leave(p,this.now)
  this.inventory?.detach(p,voluntary)
  if(voluntary&&!p.team&&p.dead){p.quit=true;return}
  if(p.connected)this.rosterVersion++
  p.connected=false
  if(voluntary){
   if(p.trading)p.spillAfterTrade=true
   else if(!p.dead)this.spill(p)
  }
  if(this.coins?.drop(p,false))this.version++
  this.players.delete(p.id)
  if(p.team)this.refreshCoins()
  this.emit('feed',{text:p.name+' ha salido'})
 }
 input(p,v){
  if(p.kartTrial)return
  if(!p.connected||p.dead||p.vault||p.cinematic||p.trading||p.housing?.phase==='choice'||
   this.sphinx?.owner===p&&this.sphinx.run.phase==='choice'||!v||typeof v!=='object')return
  const {yaw,pitch,right,forward}=v
  if(![yaw,pitch,right,forward].every(Number.isFinite))return
  if(p.vehicle&&!p.copilot){
   p.input={right:clamp(right,-1,1),forward:clamp(forward,-1,1),brake:v.brake===true}
   p.lastInput=this.now
   return
  }
  look(p,yaw,pitch)
  if(p.barSeat!=null||p.boardSeat!=null)return
  p.input={yaw:p.yaw,pitch:p.pitch,aim:v.aim===true,firing:v.firing===true,
   right:p.copilot?0:clamp(right,-1,1),forward:p.copilot?0:clamp(forward,-1,1),run:!p.copilot&&v.run===true}
  if(safeZone(p)||p.smoke||this.carrying(p)||this.blessed(p))p.input.aim=p.input.firing=false
  p.lastInput=this.now
 }
 bless(p){
  this.blessings.set(p.id,this.now+BLESSING_MS)
  p.input.aim=p.input.firing=false
  p.reloadAt=0
  p.recoil=null
 }
 blessed(p){
  return this.blessings.get(p.id)>this.now
 }
 warnBlessed(p){
  this.notice(p,blessingMessage(this.blessings.get(p.id)-this.now))
 }
 notice(p,text,...duration){this.tell(p.id,'notice',text,...duration)}
 carState(car){
  const {id,x,y,z,yaw}=car,model=missionVehicle(car)
  return {id,x,y,z,yaw,...carCondition(car),
   ...(car.farmModel&&{farmModel:car.farmModel,farmTool:car.farmTool,farmPlot:car.farmPlot}),
   ...(car.cargo&&{cargo:car.cargo}),
   ...(car.cargoClaim&&{cargoClaim:car.cargoClaim}),
   ...(car.montero&&{montero:true,huntOwner:car.huntOwner,passenger:car.passenger,copilot:car.copilot??null,
    extraCargo:car.extraCargo,expiresAt:car.expiresAt}),
   ...(car.vespino&&{vespino:car.vespino,bikeParts:car.bikeParts??[],owner:car.owner,seed:0}),
   ...(car.woodTruck&&{woodTruck:true,owner:car.owner,logs:car.logs,trailerYaw:car.trailerYaw,
    seed:car.seed,recoveredAt:car.recoveredAt}),
   ...((car.cupra||car.crayfish||car.harinaRoute)&&{harinaRoute:car.harinaRoute||false}),
   ...(car.riverOwner!=null&&{riverOwner:car.riverOwner}),
   ...(car.crayfish&&{nico:!!car.nico}),
   ...(car.woodTrip&&{woodTrip:true}),
   ...(car.sphinx&&{sphinx:true,sphinxLoaded:car.sphinxLoaded}),
   ...(car.cordero&&{cordero:true}),
   ...(car.radioStartedAt!=null&&{radioStartedAt:car.radioStartedAt}),
   ...(model&&{[model]:true,owner:car.owner,fill:car.fill,seed:car.seed??0})}
 }
 occupants(){
  return [...this.combatants()].filter(p=>!p.dead&&!p.vehicle&&p.connected).concat(this.traffic?.actors||[])
 }
 harmCar(car,amount,attacker=null){
  if(buildingAt(this.homes,car.x,car.z))return false
  if(car.lakeOwner||car.investor||car.tractor||car.crayfish||car.cupra||car.vespino||car.montero||car.woodTruck||car.destroyed||(!attacker&&atGardens(car))||attacker&&separateAreas(car,attacker))return false
  const driver=this.players.get(car.driver)
  if(driver?.cinematic||driver?.immunityUntil>this.now)return false
  // El fuego amigo y el escudo también protegen al conductor frente a
  // otros jugadores. Los accidentes propios siguen siendo mortales.
  if(driver&&attacker&&(driver.team&&driver.team===attacker.team||this.now<driver.shieldUntil))return false
  const exploded=damageCar(car,amount)
  if(exploded){
   this.hunting?.eject(car)
   delete car.returnAt
   this.emit('carExplosion',{...this.carState(car),seed:car.seed})
   this.traffic?.panic(car.x,car.z)
   if(driver){
    driver.wreck=car.id
    // eliminate ya deja el coche aparcado y comunica su estado final.
    this.eliminate(driver,attacker,'explosion',attacker?.life)
   }
  }
  // El tráfico usa su trama compacta y los conductores su posición
  // habitual. Un coche vacío solo se transmite cuando cambia.
  if(!driver&&this.cars.includes(car))this.emit('parked',this.carState(car))
  return true
 }
 safeDoor(c,force=true,copilot=false,p){
  const to=exitPoint(c,this.cars,this.occupants(),this.duel,copilot,p)
  if(to||!force)return to
  return exitPoint(c,this.cars,[],this.duel,copilot,p)||this.spawns.find(q=>!this.carAt(q.x,q.z))||this.spawns[0]
 }
 seat(p,c){
  if(c.woodTruck)updateTrailerHeight(c)
  Object.assign(p,{x:c.x,y:c.y,z:c.z,vx:0,vz:0,vy:0,jump:0,tunnel:false})
  if(p.copilot){
   // Conservar la dirección relativa al cristal también al girar o viajar a La Vega.
   p.yaw=copilotYaw(c,p.seatedYaw==null?undefined:p.yaw+c.yaw-p.seatedYaw)
   p.seatedYaw=c.yaw
   return
  }
  p.yaw=c.yaw-Math.PI;p.pitch=0
  if(c.copilot!=null){
   const rider=this.players.get(c.copilot)
   if(rider?.copilot&&rider.vehicle===c)this.seat(rider,c)
  }
 }
 enter(p,id){
  if(this.blessed(p))return this.warnBlessed(p)
  const c=nearCar(this.cars,p)
  if(!c||c.id!==id){
   const mini=this.cars.find(car=>car.mini&&car.id===id)
   if(mini?.owner!=null&&mini.owner!==p.id&&!mini.destroyed&&distance(p,mini)<3.7)
    return this.notice(p,'Mini reservada hasta que suba el participante')
   return this.notice(p,mini?'Acércate a la mini cuando esté libre':'Acércate a un coche libre')
  }
  this.mount(p,c)
 }
 mount(p,c){
  const garage=buildingAt(this.homes,c.x,c.z)
  if(p.homeFloor||p.homeVisit||garage&&garage.plot.id!==p.homePlot)return
  if(p.swing||p.woodRun&&(p.woodCar!==c||!c.nico))return
  if(p.navaRun&&(c!==p.navaCar||!['travel','drive'].includes(p.navaRun.phase)))return
  if(c.riverOwner!=null&&c.riverOwner!==p.id||p.riverTrip&&p.riverTrip.carId!==c.id)return
  if(p.lakeTrip||c.lakeOwner||p.vehicle||c.vespino&&c.owner!==p.id)return
  if(p.fishing&&(!drivingLesson(p.fishing)||!c.investor||c.id!==p.fishing.carId||c.owner!==p.id))return
  if(this.sphinx?.owner===p&&this.sphinx.car!==c)return
  if(missionVehicle(c)&&c.owner!=null&&c.owner!==p.id)return
  if(c.woodTruck&&(c.owner!==p.id||this.duel||p.team||this.missionFor(p)||p.hunt))return
  if(c.montero&&!canDriveMontero(c,p))return
  if(c.driver!=null){
   const driver=this.players.get(c.driver)
   if(!canBoardCopilot(c,p)||!driver?.huntUnlocked||driver.vehicle!==c)return
   c.copilot=p.id;p.copilot=true;p.pitch=0
   if(p.holstered||!weapon(p)||p.slot===KNIFE_SLOT){
    const slot=p.weapons[p.gunSlot]?p.gunSlot:p.weapons.findIndex(w=>w&&w.id!=='knife')
    if(slot>=0)this.equip(p,slot)
   }
   this.emit('parked',this.carState(c))
  }else{
   c.driver=p.id
   if((c.montero||missionVehicle(c))&&c.radioStartedAt==null){
    c.radioStartedAt=this.now
    // Solo la mini y la pickup de la feria quedan libres al estrenarlas.
    if(c.mini||c.pickup&&!c.cordero)c.owner=null
    this.emit('parked',this.carState(c))
   }
  }
  if(c.vespino&&c.cargoClaim){
   delete c.cargoClaim
   this.emit('parked',this.carState(c))
  }
  resetStance(p)
  delete c.returnAt
  delete c.farmer
  p.vehicle=c;p.reloadAt=0;p.input=still()
  this.seat(p,c)
 }
 showMarketIntro(p){
  if(!this.sales||this.duel||p.team||p.bot||p.marketSeen||p.cinematic||p.crossing||p.hunt||p.vy||
   p.vegaBusy||p.barSeat!=null||p.boardSeat!=null||this.missionFor(p)||!nearFurnitureStall(p))return
  p.marketIntro={kind:'marketIntro',phase:'intro',started:this.now,since:this.now}
  freeze(p)
 }
 finishMarketIntro(p){
  delete p.marketIntro
  p.cinematic=false
  p.input=still()
  p.marketSeen=true
  this.rememberMarket?.(p.id)
 }
 showBikeIntro(p){
  p.bikeIntro={kind:'bikeIntro',phase:'intro',started:this.now,since:this.now}
  freeze(p)
 }
 finishBikeIntro(p){
  delete p.bikeIntro
  p.cinematic=false
  p.input=still()
 }
 storeBike(p,stored=false){
  const i=this.cars.findIndex(c=>c.vespino&&c.owner===p.id)
  if(i<0)return
  const [bike]=this.cars.splice(i,1)
  if(!stored)this.hunting?.eject(bike)
  this.emit('parked',{id:bike.id,removed:true})
 }
 park(p,force=false){
  const c=p.vehicle
  if(!c)return
  if(!force&&p.farmWork?.saving)return this.notice(p,'Guardando la labor…')
  if(!force&&c.farmModel&&Math.abs(c.speed)>1)return this.notice(p,'Frena para bajar del tractor')
  if(!force&&Math.abs(c.speed)>1)return this.notice(p,c.vespino?'Frena para bajar del Vespino':c.mini?'Frena para bajar de la mini':'Frena para bajar del coche')
  const to=this.safeDoor(c,force,p.copilot,p)
  if(!to)return this.notice(p,c.mini?'No hay sitio para bajar · Mueve la mini':'No hay sitio para bajar · Mueve el coche')
  if(p.copilot){
   delete c.copilot
   delete p.copilot
   delete p.seatedYaw
  }else{
   c.speed=c.steer=0;c.driver=null
  }
  // También pasan por aquí las bajas, las desconexiones y las salidas.
  if(c.driver==null&&c.copilot==null&&!p.team&&!c.destroyed&&!c.vespino&&!c.woodTruck&&!missionVehicle(c)&&
    c.riverOwner==null&&c.huntOwner==null&&c.expiresAt==null){
   c.returnAt=this.now+(c.montero?monteroReturnMs:abandonedCarMs)
   if(!force&&!c.montero&&atGardens(c))c.farmer=p.id
  }
  Object.assign(p,{...to,vehicle:null,pitch:-.08,input:still()})
  if(c.farmModel)return this.fieldWork.stop(p,c)
  // Idle cars cost no bandwidth between parking events. A reconnect
  // always gets the complete set from the room's welcome packet.
  this.emit('parked',this.carState(c))
 }
 take(p,id){
  const l=this.loot.get(id)
  if(!l||l.respawn||distance(l,p)>REACH||Math.abs(l.y-floorY(p))>1.3)return this.notice(p,'Objeto fuera de alcance')
  const y=p.y+Math.min(1.11,eyeHeight(p))
  const dx=l.x-p.x,dy=l.y+.34-y,dz=l.z-p.z,len=Math.hypot(dx,dy,dz)
  if(len>.1&&rayLimit(p.x,y,p.z,dx/len,dy/len,dz/len,len,true,!!p.team,p.harinaRoute,p.cabins,p.homes,p.homeFloor)<len-.14)return this.notice(p,'Hay un obstáculo')
  const item=ITEMS[l.item],gun=item.type==='weapon'||l.item==='knife'
  const {slot,replaced,amount,owned,locked}=pickupPlan(p,l)
  if(locked&&item.type==='lure')return this.notice(p,baitRequirement(p,l.item))
  if(locked&&(l.item==='liver'||l.item==='crayfish'))return this.notice(p,'Completa «El rey del río» para recogerlo')
  if(locked&&(l.item==='fish'||l.item==='bait'))return this.notice(p,'Aprende a pescar en la charca de Angelón')
  if(locked)return this.notice(p,'Completa «Doce puntas» para recoger lotes de caza')
  if(owned)return this.notice(p,'Ya llevas un cuchillo')
  if(amount<1)return this.notice(p,'Mochila llena · Abre el inventario')
  if(l.base){
   // A partial pickup leaves the remainder available until collected.
   l.full??=l.count
   l.count-=amount
   if(!l.count)l.respawn=this.now+(gun?43000:30000)
  }else if((l.count-=amount)<=0)this.loot.delete(id)
  if(gun){
   // El lugar de la recogida ya es alcanzable, incluso en puentes y tejados.
   if(replaced)this.addLoot(l,replaced.id,1,replaced.mag)
   p.weapons[slot]={id:l.item,mag:Math.min(l.mag,gunSpec(l.item,p.activeUpgrades).mag??0)}
   this.equip(p,slot)
  }else if(l.item==='fish'&&l.lot)(p.fishBag??=[]).push(l.lot)
  else if(l.lot)(p.gameBag??=[]).push(l.lot)
  else p.bag[l.item]=(p.bag[l.item]||0)+amount
  this.activity?.gear(p)
  this.version++;this.notice(p,l.lot?.name??item.name+(amount>1?' × '+amount:''))
 }
 consume(p,id,n){
  if((p.bag[id]-=n)===0)delete p.bag[id]
 }
 equip(p,slot){
  equipWeapon(p,slot)
 }
 drop(p,v){
  if(Number.isInteger(v.slot)&&p.weapons[v.slot]){
   const w=p.weapons[v.slot];this.addLoot(spot(p),w.id,1,w.mag)
   removeWeapon(p,v.slot)
  }else if(typeof v.item==='string'&&Object.hasOwn(p.bag,v.item)){
   if(ITEMS[v.item].type==='special')return
   const n=Math.min(ITEMS[v.item].pack||1,p.bag[v.item])
   this.addLoot(spot(p),v.item,n);this.consume(p,v.item,n)
  }
 }
 use(p,id){
  if(typeof id!=='string'||!Object.hasOwn(p.bag,id)||this.now<p.lastUse+500)return
  const item=ITEMS[id]
  if(p.smoke)return
  if(item.protectionMs){
   if(this.now<p.shieldUntil)return this.notice(p,'Ya tienes protección activa')
   if(p.hp<=item.healthCost)return this.notice(p,'Necesitas más de '+item.healthCost+' de vida')
   if(p.vehicle||p.jump||p.vault||p.cinematic||p.team)return
   p.hp-=item.healthCost
   p.smoke={kind:id,started:this.now}
   p.input.aim=p.input.firing=false
   p.reloadAt=0
   p.recoil=null
  }else if(id==='immunity'){
   if(this.now<p.shieldUntil)return this.notice(p,'Ya tienes protección activa')
   p.shieldUntil=p.immunityUntil=this.now+5000
  }else if(id==='recovery'){
   if(p.hp===100&&p.armor>=ITEMS.plate.value)return this.notice(p,'Salud y blindaje completos')
   p.hp=100;p.armor=ITEMS.plate.value;p.plate=true
  }else if(item.type==='heal'){
   if(p.hp===100)return this.notice(p,'Salud completa')
   p.hp=Math.min(100,p.hp+item.value)
  }else if(item.type==='armor'){
   if(p.armor>=item.value)return this.notice(p,'Ya tienes esa protección o una mejor')
   p.armor=item.value;p.plate=id==='plate'
  }else return
  this.consume(p,id,1);p.lastUse=this.now
  this.activity?.engage(p)
  if(item.protectionMs)return this.notice(p,item.name+' · −'+item.healthCost+' de vida · Inmunidad al terminar')
  if(item.type==='special')return this.notice(p,id==='immunity'?'Inmunidad · 5 s':'Salud y blindaje al máximo')
  this.notice(p,item.name+' · '+(item.type==='heal'?'Salud '+p.hp:'Protección '+p.armor))
 }
 endHenChore(p){
  delete p.henChore
  p.cinematic=false
  p.input=still()
 }
 action(p,v){
  if(!v||typeof v!=='object'||!p.connected||p.dead||p.vault||p.trading)return
  if(v.type==='woodTool'){
   if(!p.team&&!p.swing&&!p.cinematic&&!p.woodRun)this.wood?.select?.(p,v.tool)
   return
  }
  if(p.copilot&&!['exit','fire','equip','holster','reload','missionCancel'].includes(v.type))return
  if(v.type==='quarryStop'&&p.swing?.pickaxe){delete p.swing;return}
  if((p.smoke||p.swing)&&v.type!=='missionCancel')return
  if(this.blessed(p)&&['fire','equip','holster','reload'].includes(v.type))return this.warnBlessed(p)
  if(blockedInSafeZone(p,v.type))return
  if(p.kartTrial)return this.karts.act(p,v)
  if(v.type==='kartStart')return this.karts?.start(p)
  if(p.cinematic){
   if(p.marketIntro){
    if(v.type==='missionSkip')this.finishMarketIntro(p)
    return
   }
   if(p.bikeIntro){
    if(v.type==='missionSkip')this.finishBikeIntro(p)
    return
   }
   if(p.hunterSale){
    if(v.type==='missionSkip')this.counter.finishSale(p)
    return
   }
   if(v.type==='wineAnswer')return this.wine.answer(p,v.quiz,v.index)
   if(v.type==='harinaAnswer')return this.harina.answer(p,v.index)
   if(v.type==='fiestaPay'||v.type==='fiestaReturn')return this.fiesta.choose(p,v.type==='fiestaPay')
   if(v.type==='missionSkip'&&!p.team)this.missionFor(p)?.skip(p)
   return
  }
  if(v.type==='marketTalk')return this.showMarketIntro(p)
  if(p.lakeTrip){
   // A pie rigen los controles normales. A bordo, solo se puede recoger
   // botín entre lances, sin simultanear la pesca y el combate.
   if(p.fishing?.phase==='boat'&&v.type==='pickup')return this.take(p,v.id)
   if(p.fishing||v.type==='lakeBoard'||v.type==='lakeExit'||v.type==='missionCancel')return this.fishing.act(p,v)
  }else if(!p.team){
   if(this.sphinx?.owner===p&&this.sphinx.run.phase==='choice'){
    if(v.type==='sphinxPay'||v.type==='sphinxReject')this.sphinx.choose(p,v.type==='sphinxPay')
    return
   }
   if(fishingPose(p.fishing)||v.type==='fishingStart'||v.type==='lakeTravel')return this.fishing?.act(p,v)
   if(v.type==='hunt')return this.hunting?.action(p,v)
   if(this.huntMission?.owner===p&&this.huntMission.loaned&&['drop','pickup','reload','equip','holster'].includes(v.type))return
   if(this.carrying(p)&&!['missionCancel','corderoAct','crouch','prone','jump'].includes(v.type))return
   if(p.barSeat!=null)return this.barTable.action(p,v)
   if(p.boardSeat!=null)return this.board.action(p,v)
   if(v.type==='boardSit')return this.board.sit(p,v.seat)
   if(v.type==='barSit')return this.barTable.sit(p,v.seat)
   if(p.housing?.phase==='choice'){
    if(v.type==='housingPay'||v.type==='housingReject')this.housing.choose(p,v.type==='housingPay')
    return
   }
   if(v.type==='housingStart')return this.housing.start(p)
   if(v.type==='sphinxStart')return this.sphinx?.start(p)
   if(v.type==='birdAct')return this.birds?.act(p,v)
   if(v.type==='woodStart')return this.wood?.start(p)
   if(v.type==='hensStart')return this.wood?.start(p,undefined,'hens')
   if(v.type==='hensAct')return this.wood?.henTask(p,v.index)
   if(v.type==='navaStart')return this.nava?.start(p)
   if(v.type==='pigStart')return this.pigs?.start(p)
   if(v.type==='builderStart')return this.builder?.start(p)
   if(v.type==='pigAct')return this.pigs?.act(p,v.index,v.rev)
   if(v.type==='navaAct')return this.nava?.act(p,v.phase)
   if(v.type==='woodChop')return this.wood?.chop(p)
   if(v.type==='sphinxAct')return this.sphinx?.act(p,v.phase)
   if(v.type==='wineStart')return this.wine.start(p)
   if(v.type==='wineTalk')return this.wine.talk(p)
   if(v.type==='missionStart')return this.mowing.start(p)
   if(v.type==='missionUnload')return this.mowing.unload(p)
   if(v.type==='fiestaStart')return this.fiesta.start(p)
   if(v.type==='corderoStart')return this.cordero.start(p)
   if(v.type==='crayfishStart')return this.crayfish.start(p)
   if(v.type==='riverTravel')return this.river.start(p)
   if(v.type==='quarryTravel')return this.river.start(p,true)
   if(v.type==='quarryMine')return this.quarry?.start(p)
   if(v.type==='crayfishAct')return (p.riverTrip?this.river:this.crayfish).act(p,v)
   if(v.type==='harinaStart')return this.harina.start(p)
   if(v.type==='huntStart')return this.huntMission?.start(p)
   if(v.type==='poachingStart')return this.huntMission?.start(p,undefined,'poaching')
   if(v.type==='ambushStart')return this.huntMission?.start(p,undefined,'ambush')
   if(v.type==='corderoAct')return this.cordero.act(p,v.phase)
   if(v.type==='forageStart')return this.forage.start(p)
   if(v.type==='forageLoad')return this.forage.load(p)
   if(v.type==='forageUnload')return this.forage.unload(p)
   if(v.type==='resetWoodTruck')return this.notice(p,resetWoodTruck(this,p))
   if(v.type==='missionRecover'&&p.vehicle?.woodTruck){
    const {error}=turnTruck(this,p)
    if(error)this.notice(p,error)
    return
   }
   if(v.type==='missionRecover')return this.missionFor(p)?.recover?.(p)
   if(v.type==='missionCancel')return this.missionFor(p)?.release(p)
  }
  if(p.vehicle){
   if(v.type==='exit')return this.park(p)
   if(!p.copilot)return
  }
  switch(v.type){
   case 'enter':return this.enter(p,v.id)
   case 'uav':case 'airstrike':
    if(p.team)this.streaks.activate(this,p,v)
    return
   case 'pickup':return this.take(p,v.id)
   case 'drop':return this.drop(p,v)
   case 'use':return this.use(p,v.item)
   case 'armor':{
    const item=bestArmor(p.bag)
    if(!item)return this.notice(p,'No tienes blindaje en la mochila')
    return this.use(p,item)
   }
   case 'equip':return this.equip(p,v.slot)
   case 'holster':if(weapon(p)){p.holstered=!p.holstered;p.reloadAt=0}break
   case 'crouch':case 'prone':{
    const reason=toggleStance(p,v.type,this.carAt)
    if(reason)this.notice(p,reason)
    return
   }
   case 'jump':{
    if(p.jump||p.vy||standForJump(p))break
    // The client asks to jump. The server alone picks the wall and landing.
    const vault=planVault(p,(x,z,landingY)=>{
     for(const a of this.combatants()){
      if(a===p||!a.connected||landingY!=null&&Math.abs(a.y-landingY)>1.75)continue
      if(actorBlocks(a,x,z))return true
     }
     if(landingY!=null)return false // Apoyos elevados y rampa bajo la carretera.
     return this.carAt(x,z)||this.traffic?.actors.some(a=>actorBlocks(a,x,z))
    })
    if(!vault){p.vy=4.62;break}
    p.vault=vault;p.input=still();p.vx=p.vz=0
    break
   }
   case 'reload':{
    const w=p.weapons[p.slot],a=gunSpec(w?.id,p.activeUpgrades)
    if(!a?.ammo||p.holstered||w.mag>=a.mag||p.reloadAt)return
    if(p.bot)p.bag[a.ammo]=a.mag
    if(!p.bag[a.ammo])return this.notice(p,'Sin munición de reserva')
    p.reloadAt=this.now+a.reload;break
   }
   case 'fire':
    if(Number.isFinite(v.yaw)&&Number.isFinite(v.pitch)){
     look(p,v.yaw,v.pitch)
     this.fire(p)
    }
  }
 }
 dropPoint(p,angle=p.yaw){
  // Dentro de una zona segura no se puede recoger. Dejar el botín en la acera.
  const shop=shopAt(p)
  const origin=shop==='super'?storePoint(1.45,1.8):shop==='estanco'?estancoPoint(-1.28,1.8):insideBar(p)?barPoint(0,1.8):p
  return p.tunnel?{x:p.x,y:floorY(p),z:p.z}:spot(origin,.84,angle)
 }
 spill(p){
  this.hunting?.drop(p)
  let angle=p.yaw
  const next=()=>this.dropPoint(p,angle+=2.4)
  for(const lot of p.gameBag??[])this.addLoot(next(),'game',1,0,false,lot)
  delete p.gameBag
  for(const lot of p.fishBag??[])this.addLoot(next(),'fish',1,0,false,lot)
  delete p.fishBag
  for(const w of p.weapons)if(w)this.addLoot(next(),w.id,1,w.mag)
  for(const [id,n] of Object.entries(p.bag))if(ITEMS[id].type!=='special'||p.dead&&!p.team)this.addLoot(next(),id,n)
  const protection=reinforced(p)?'plate':'vest'
  if(p.armor===ITEMS[protection].value)this.addLoot(next(),protection)
  p.armor=0;p.plate=false;p.bag={};p.weapons=[null,null];p.reloadAt=0;p.input=still()
 }
 runOver(driver,target,amount){
  if(atGardens(driver)||atGardens(target))return
  const fallHit=vehicleFallHit(driver.vehicle,target)
  if(target===this.echato||this.players.get(target.id)===target){
   if(!this.damage(target,driver,'vehicle',driver.life,{amount,fallHit}))return
  }else{
   target.hp=Math.max(0,target.hp-amount)
   if(!target.hp)this.traffic.kill(target.id,fallHit)
   else this.traffic.panic(driver.x,driver.z)
  }
  this.emit('impact',{id:driver.id,...(target.bot&&{bot:true}),x:target.x,z:target.z,damage:amount,dead:target.dead})
 }
 damage(p,attacker,gun,life=attacker.life,impact){
  if(protectedPlot(p)||separateAreas(p,attacker))return false
  if(p.team&&(attacker.team===p.team||!p.connected))return false
  if(p.dead||p.cinematic||this.now<p.shieldUntil||safeZone(p)||safeZone(attacker))return false
  let damage,absorbed=0
  const plate=reinforced(p)
  if(gun==='knife')damage=p.hp
  else if(gun==='vehicle')damage=impact.amount
  else if(gun==='airstrike'){damage=100;p.armor=0}
  else if(gun==='dogs'){
   damage=p.armor?50:100
   p.armor=Math.floor(p.armor/2)
  }else{
   const amount=impact?.amount??ITEMS[gun].damage
   absorbed=Math.min(p.armor,impact?.torso??amount)
   p.armor-=absorbed
   damage=amount-absorbed
  }
  p.plate=plate&&p.armor>0
  p.hp=Math.max(0,p.hp-damage)
  if(p.bot)this.echatoAI.hurt(attacker)
  else this.tell(p.id,'wound',{by:attacker.name,damage,weapon:gun,...(absorbed&&{absorbed})})
  if(p.hp>0)return true
  return this.eliminate(p,attacker,gun,life,impact?.fallHit)
 }
 eliminate(p,attacker,gun,life,fallHit){
  if(attacker&&(protectedPlot(p)||separateAreas(p,attacker)))return false
  if(p.dead||p.cinematic||safeZone(p)||p.immunityUntil>this.now)return false
  if(attacker&&attacker!==p)this.blessings.delete(p.id)
  p.smoke=null
  p.hp=0
  if(p.vehicle)this.park(p,true)
  // Solo quien causó la baja puede desatar la pieza. La moto nunca cambia de dueño.
  if(attacker&&attacker!==p&&!attacker.bot){
   const bike=this.cars.find(c=>c.vespino&&c.owner===p.id&&c.cargo&&c.driver==null)
   if(bike){
    bike.cargoClaim=attacker.id
    this.emit('parked',this.carState(bike))
   }
  }
  this.barTable.release(p)
  this.board.release(p)
  this.missionFor(p)?.release(p,true)
  this.birds?.leave(p,true)
  delete p.swing
  // Keep the body and dropped items on the side reached at impact.
  if(p.vault)settleVault(p,p.vault.elapsed>=p.vault.duration/2)
  p.dead=true;p.fallHit=fallHit;p.respawnAt=this.now+(p.bot?botRespawn:RESPAWN);p.deaths++
  delete p.returnSpot
  p.by=attacker?.name??null;p.byTeam=attacker?.team??null
  if(p.team)p.streak=0
  if(attacker){
   attacker.kills++
   if(attacker===this.echato)this.echatoAI.killed(p)
   if(p.team)this.streaks.award(this,attacker,life)
   else if(!attacker.bot)this.publicCoins?.kill(attacker,p,this.now)
  }
  this.rosterVersion++
  if(!p.bot)this.spill(p)
  if(!p.bot)this.inventory?.save(p)
  if(this.coins?.drop(p,true))this.version++
  if(!p.bot)this.record(p.id,0,1)
  if(attacker&&!attacker.bot)this.record(attacker.id,1,0)
  this.history?.kill(attacker,p,gun,this.now)
  this.emit('feed',{killer:p.by,killerId:attacker?.id??null,killerTeam:p.byTeam,
   victim:p.name,victimId:p.id,victimTeam:p.team??null,weapon:gun})
  return true
 }
 melee(p){
  if(this.carrying(p))return
  if(p.dead||p.cinematic||p.smoke||p.swing||!p.connected||p.vault||p.vehicle||p.reloadAt||p.nextShot>this.now||safeZone(p)||this.blessed(p))return
  const id=p.holstered||!weapon(p)?'fists':'knife'
  const spec=ITEMS[id]
  if(!(p.immunityUntil>this.now))p.shieldUntil=0
  p.nextShot=this.now+spec.interval
  p.recoil=null
  const left=id==='fists'&&(p.leftPunch=!p.leftPunch)
  const o={x:p.x,y:p.y+eyeHeight(p),z:p.z}
  const actors=[...this.combatants()].filter(a=>a!==p&&a.connected&&!a.cinematic)
  if(this.traffic)actors.push(...this.traffic.actors)
  const {target,end,fallHit}=meleeTarget(o,p.yaw,p.pitch,id,actors,this.cars,true,!!p.team,p.harinaRoute,p.cabins,p.homes,p.homeFloor)
  let hit=false
  if(target){
   if(target===this.echato||this.players.get(target.id)===target){
    hit=this.damage(target,p,id,p.life,{amount:spec.damage,torso:spec.damage,fallHit})
    if(!hit&&target.shieldUntil>this.now)this.notice(p,'Protección de reaparición')
   }else{
    target.hp=id==='knife'?0:Math.max(0,target.hp-spec.damage)
    if(!target.hp)this.traffic.kill(target.id,fallHit)
    hit=true
   }
  }
  // Sin gasto de munición, golpear el aire en bucle no acredita actividad.
  if(hit)this.activity?.engage(p)
  this.emit('shot',{id:p.id,weapon:id,left,...o,...end,hit,kill:hit&&!!target.dead,
   ...(p.posture&&{posture:p.posture}),...(hit&&{zone:'torso'})})
 }
 fire(p,held=false){
  if(p.cinematic||p.smoke||p.swing||safeZone(p)||this.carrying(p)||this.blessed(p))return
  const w=p.weapons[p.slot]
  if(!p.bot&&(!w||p.holstered||w.id==='knife'))return this.melee(p)
  if(!w||p.dead||p.vault||p.holstered||p.reloadAt||p.nextShot>this.now||!w.mag)return
  if(p.vehicle||p.copilot){
   if(!p.copilot||!p.vehicle?.montero||p.vehicle.copilot!==p.id)return
   if(!copilotWindowClear(p.vehicle,(...args)=>rayLimit(...args,true,!!p.team,p.harinaRoute,p.cabins,p.homes,p.homeFloor)))return
  }
  const g=gunSpec(w.id,p.activeUpgrades)
  if(!(p.immunityUntil>this.now))p.shieldUntil=0
  p.nextShot=nextShotAt(this.now,p.nextShot,g.interval,held);w.mag--
  const {yaw,pitch}=shotAim(p,w.id,this.now,p.input.aim)
  const o=p.copilot?copilotEye(p.vehicle):{x:p.x,y:p.y+eyeHeight(p),z:p.z}
  const floor=p.homeFloor??0
  const actors=[...this.players.values()].filter(a=>a!==p&&!a.cinematic&&(a.homeFloor??0)===floor&&(!p.team||a.team!==p.team&&a.connected))
  if(!floor&&!p.bot&&this.echato&&!this.echato.dead){
   this.echatoAI.heard(p)
   if(this.nearEchato(p))actors.push(this.echato)
  }
  if(!floor&&this.traffic)actors.push(...this.traffic.actors)
  const pack=this.streaks?.packs.get(p.team==='blue'?'red':'blue')
  const shepherdDog=this.cordero.owner===p?dogs(this.cordero.run,this.now,ground):undefined
  let hit=false,kill=false,hitZone,mainEnd
  const targets=new Map(),hunting=inVega(p.x,p.z)&&this.hunting
  const animals=hunting&&new Map()
  for(let i=0;i<(g.pellets||1);i++){
   const d=shotDirection(yaw,pitch,i,p.input.aim,g.kick)
   const limit=rayLimit(o.x,o.y,o.z,d.x,d.y,d.z,p.bot?Math.min(echatoRange,g.range):g.range,true,!!p.team,p.harinaRoute,p.cabins,p.homes??this.homes,floor)
   const {target,distance:t,zone}=traceShot(o,d,limit,actors,floor?[]:this.cars,floor?[]:shepherdDog??pack?.dogs)
   const end=hunting?hunting.trace(animals,o,d,t,g,p):t
   if(i===0)mainEnd={endX:o.x+end*d.x,endY:o.y+end*d.y,endZ:o.z+end*d.z}
   if(end<t)continue
   if(!target||this.huntMission?.owner===p&&this.huntMission.loaned)continue
   addShotHit(targets,g,o,d,target,zone,t)
  }
  if(animals)for(const [a,impact] of animals){
   if(!hunting.hit(p,a,impact))continue
   hit=true
   kill||=a.dead
   hitZone=impact.zone
  }
  // Resolver el primer impacto antes de que el estampido espante a la bandada.
  if(hunting)hunting.wild.noise(p.x,p.z,this.now)
  if(this.huntMission?.owner===p)this.huntMission.fired(p,animals??new Map())
  // Deal a whole cartridge at once so only one wound, death and score
  // can be awarded per target, even on mixed armoured and exposed hits.
  for(const [q,impact] of targets){
   // Un peatón, un coche vacío o el tráfico pueden interponerse en el
   // disparo del bot. Detienen el proyectil y no sufren daño.
   if(p.bot){
    const human=q.car?this.players.get(q.driver):this.players.get(q.id)
    if(!this.echatoAI.canDetect(human))continue
   }
   if(q===shepherdDog?.[0]){
    if(!killDog(this.cordero.run,this.now))continue
   }else if(q.car){
    const occupied=q.driver!=null
    if(!this.harmCar(q,impact.amount,p))continue
    kill||=occupied&&q.destroyed
   }else if(q===this.echato||this.players.get(q.id)===q){
    if(!this.damage(q,p,w.id,p.life,impact)){
     if(!p.bot)this.notice(p,protectedPlot(q)?'Propietario protegido en su parcela':safeZone(q)?'Zona segura':q.immunityUntil>this.now?'Inmunidad':'Protección de reaparición')
     continue
    }
    kill||=q.dead
   }else if(!pack?.kill(q)){
    q.hp=Math.max(0,q.hp-impact.amount)
    if(!q.hp)this.traffic.kill(q.id,impact.fallHit)
   }
   if(!hit||impact.zone==='head')hitZone=impact.zone
   hit=true
  }
  if(!held||hit)this.activity?.engage(p)
  this.traffic?.panic(p.x,p.z)
  const skin=p.equippedSkins[w.id]
  const recoil=p.recoil&&{weapon:w.id,yaw:p.recoil.yaw,pitch:p.recoil.pitch}
  this.emit('shot',{id:p.id,...(p.bot&&{bot:true}),...(p.copilot&&{vehicle:p.vehicle.id}),weapon:w.id,...(recoil&&{recoil}),...(skin&&{weaponSkin:skin}),...(p.posture&&{posture:p.posture}),...o,...mainEnd,hit,kill,...(hit&&{zone:hitZone}),...(hitZone==='head'&&{headshot:true})})
 }
 carUpdateDue(now){
  return this.cars.some(c=>missionVehicle(c)?c.destroyed||c.expiresAt<=now:c.returnAt==null?c.destroyed:c.copilot==null&&c.returnAt<=now)
 }
 step(dt,now){
  this.now=now
  if(this.blessings.size)for(const [id,end] of this.blessings)if(end<=now)this.blessings.delete(id)
  if(this.carUpdateDue(now)){
   // Trabajar la huerta lleva más de dos minutos. El coche sigue siendo
   // público, pero no vuelve solo al pueblo mientras su conductor esté aquí.
   for(const c of this.cars)if(c.farmer&&c.returnAt<=now){
    const p=this.players.get(c.farmer)
    if(p?.connected&&!p.dead&&!p.vehicle&&atGardens(p))c.returnAt=now+abandonedCarMs
   }
   restoreCars(this.cars,this.occupants(),dt,c=>this.emit('parked',this.carState(c)),now)
  }
  for(const l of this.loot.values()){
   if(l.expires&&now>=l.expires){this.loot.delete(l.id);this.version++}
   if(l.respawn&&now>=l.respawn){l.respawn=0;l.count=l.full;this.version++}
  }
  const active=[]
  for(const p of this.combatants()){
   p.barGuards=!!this.wine.owner&&nearBar(p)
   // Las escrituras anteriores al límite de un solar siguen siendo válidas.
   if(p.homePlots?.length>1&&nearEstate(p.x,p.z)&&!p.builderRun){
    p.homePlot=p.homePlots.find(id=>onLot(p,lotById(id)))??p.homePlot
   }

   if(!p.connected&&now-p.leftAt>=RECONNECT_MS){this.leave(p);continue}
   if(p.dead){
    if(p.connected&&now>=p.respawnAt){
     if(p.bot)this.spawnEchato()
     else this.spawn(p)
    }
    continue
   }
   if(p.smoke&&now>=p.smoke.started+SMOKE_MS){
    const duration=ITEMS[p.smoke.kind].protectionMs
    // El efecto empieza al terminar el gesto. Un tirón no prolonga la inmunidad.
    p.shieldUntil=p.immunityUntil=p.smoke.started+SMOKE_MS+duration
    p.smoke=null
    if(p.shieldUntil>now)this.notice(p,'Inmunidad · '+duration/1000+' s')
   }
   if(p.kartTrial){this.karts.step(p);continue}
   if(p.riverTrip)this.river.step(p)
   if(p.swing?.pickaxe)this.quarry.step(p)
   else if(p.swing||p.woodRun||p.woodSale)this.wood?.step(p)
   if(p.navaRun)this.nava.step(p)
   if(p.farmPass)this.fieldWork.stepPass(p)
   if(p.pigRun)this.pigs.step(p)
   if(p.builderRun)this.builder.step(p)
   if(p.henChore&&now-p.henChore.since>=CHORE_MS)this.endHenChore(p)
   if(fishingPose(p.fishing)){this.fishing.step(p,dt);continue}
   if(p.hunterSale&&now>=p.hunterSale.since+p.hunterSale.duration)this.counter.finishSale(p)
   if(p.bikeIntro&&(!canSeeBikeShop(p)||now>=p.bikeIntro.since+bikeIntroMs))this.finishBikeIntro(p)
   if(p.marketIntro&&now>=p.marketIntro.since+marketIntroMs)this.finishMarketIntro(p)
   if(p.cinematic||p.trading||p.barSeat!=null||p.boardSeat!=null)continue
   if(p.bot){
    if(!active.length)continue
    this.echatoAI.step(dt)
   }else if(now-p.lastInput>400)p.input=p.vehicle&&!p.copilot?{...still(),brake:true}:still()
   const towerFall=p.vault?.belfry
   if(p.vehicle&&!p.copilot){
    const crash=drive(p.vehicle,p.input,dt,this.cars,this.occupants(),(target,amount)=>this.runOver(p,target,amount),!!p.team,p.homes,p.homePlot)
    this.seat(p,p.vehicle)
    if(crash){
     const {damage,other}=crash
     if(other){
      other.speed=0
      if(!atGardens(other))this.harmCar(other,crash.otherDamage,p)
     }
     this.harmCar(p.vehicle,damage)
     if(p.dead)continue
     this.emit('crash',{x:p.x,z:p.z})
    }
    if(p.farmWork)this.fieldWork.step(p)
   }else if(!p.vehicle&&integrate(p,p.input,dt,p.tunnel||p.homeFloor?null:this.carAt)){
    if(towerFall)p.immunityUntil=0
    this.eliminate(p,null,'fall')
    continue
   }
   if(p.fishing){
    this.fishing.step(p,dt)
    if(p.cinematic)continue
   }
   if(p.reloadAt&&now>=p.reloadAt){
    const w=p.weapons[p.slot]
    if(w){
     const g=gunSpec(w.id,p.activeUpgrades),n=Math.max(0,Math.min(p.bag[g.ammo]||0,g.mag-w.mag))
     if(n){w.mag+=n;this.consume(p,g.ammo,n);this.activity?.gear(p)}
    }
    p.reloadAt=0
   }
   if(p.input.firing&&(p.holstered||!weapon(p)||weapon(p)==='knife'||ITEMS[weapon(p)]?.auto))this.fire(p,true)
   if(p.connected&&!p.bot)active.push(p)
  }
  this.visits?.step()
  this.hunting?.tick(now,dt,active)
  this.huntMission?.step(now,dt)
  this.counter?.step()
  this.missionCars.step(dt)
  this.mowing.step()
  this.forage.step()
  this.fiesta.step()
  this.cordero.step()
  this.harina.step()
  this.crayfish.step()
  this.housing.step()
  this.sphinx?.step()
  this.birds?.step()
  this.wine.step()
  this.board.step()
  if(active.length)this.traffic?.step(dt,this.echato&&!this.echato.dead?[...active,this.echato]:active)
  this.streaks?.step(this,dt)
  if(this.coins){
   this.activity.update(this.players.values(),now)
   if(this.activity.blocked){
    // Discard only coins carried or dropped during this duel.
    for(const p of this.players.values())p.coins=0
    this.coins=null
    this.version++
   }
  }
  if(this.coins?.collect(active))this.version++
  this.publicCoins?.collect(active,now)
 }
 publicState(p,includeAvatar=false,showTable=true){
  const pose=vaultPose(p)
  const gun=p.holstered||p.vehicle&&!p.copilot||p.cinematic||p.smoke||p.swing||safeZone(p)||this.carrying(p)||this.blessed(p)?null:weapon(p),skin=gun&&p.equippedSkins[gun]
  return {id:p.id,name:p.name,...(p.bot&&{bot:true}),...(p.team&&{team:p.team}),x:round(p.x),y:round(p.y),z:round(p.z),yaw:round(p.yaw),pitch:round(p.pitch),weapon:gun,
   ...(skin&&{weaponSkin:skin}),
   ...(p.cinematic&&{cinematic:true}),
   ...(p.smoke&&{smoke:p.smoke}),
   ...(p.fishing?.lake&&!onShore(p.fishing)&&{pedal:{dock:p.fishing.dock,moving:p.fishing.speed<-.09?-1:p.fishing.speed>.09,
    ...(p.fishing.kind==='angling'&&{free:true}),
    ...(p.fishing.mate&&{mate:p.fishing.mate,passenger:!!p.fishing.passenger}),
    casting:!['boat','ride','return'].includes(p.fishing.phase)}}),
   ...(p.kartTrial?.phase==='drive'&&{karting:true,speed:round(this.karts.kart.speed),steer:round(this.karts.kart.steer)}),
   ...(p.hunt&&{hunt:p.hunt}),
   ...(p.swing?{farmGesture:{action:p.swing.pickaxe?'pickaxe':p.swing.chainsaw?'chainsaw':'chop',started:p.swing.since,id:p.swing.id}}:
    p.farmGesture&&this.now-p.farmGesture.started<gestureMs(p.farmGesture.action)&&{farmGesture:p.farmGesture}),
   ...(showTable&&p.barSeat!=null&&{barSeat:p.barSeat,...(p.barItem&&{barItem:p.barItem})}),
   ...(showTable&&p.boardSeat!=null&&{boardSeat:p.boardSeat}),
   ...(missionVehicle(p.vehicle)&&{fill:p.vehicle.fill}),
   ...(p.vehicle?.woodTruck&&{woodTruck:true,owner:p.vehicle.owner,logs:p.vehicle.logs,trailerYaw:round(p.vehicle.trailerYaw)}),
   ...((p.vehicle?.cupra||p.vehicle?.crayfish)&&{owner:p.vehicle.owner,...(p.vehicle.crayfish&&{nico:!!p.vehicle.nico})}),
   ...((p.vehicle?.cupra||p.vehicle?.harinaRoute)&&{harinaRoute:p.vehicle.harinaRoute||false}),
   ...(p.vehicle?.cordero&&{cordero:true,owner:p.vehicle.owner}),
   ...(p.vehicle?.investor&&{investor:true,owner:p.vehicle.owner}),
   ...(p.vehicle?.sphinx&&{sphinx:true,sphinxLoaded:p.vehicle.sphinxLoaded}),
   ...(p.vehicle?.radioStartedAt!=null&&{radioStartedAt:p.vehicle.radioStartedAt}),
   ...(p.vehicle?.recoveredAt!=null&&{recoveredAt:p.vehicle.recoveredAt}),
   ...(p.vehicle&&{vehicle:p.vehicle.id,speed:round(p.vehicle.speed),steer:round(p.vehicle.steer),
    integrity:carCondition(p.vehicle).integrity}),
   ...(p.copilot&&{copilot:true}),
   ...(p.deck!=null&&{deck:p.deck}),
   ...(p.homeFloor&&{homeFloor:p.homeFloor}),
   ...(lowered(p)&&{stance:p.stance,posture:round(p.posture)}),
   ...(p.backSlope&&{backSlope:round(p.backSlope)}),
   ...(p.dead&&p.fallHit&&{fallHit:p.fallHit}),
   ...(pose&&{vault:round(pose.progress),gap:round(pose.distance),ledge:round(pose.top-p.y)}),
   ...(pose?.grille&&{grille:true}),
   ...(pose?.correos&&{correos:true}),
   ...(p.input.aim&&!p.reloadAt&&{aim:1}),
   ...(p.avatarCode&&{avatarCode:p.avatarCode}),...(includeAvatar&&p.avatar&&{avatar:p.avatar}),
   jump:round(p.jump),armor:p.armor,...(p.plate&&{plate:true}),dead:p.dead,shield:Math.max(0,p.shieldUntil-this.now),kills:p.kills,deaths:p.deaths,connected:p.connected}
 }
 // El rótulo flota por encima de la cabeza. No debe delatar a un rival
 // oculto detrás de un banco, un coche o un murete. Reutiliza el índice
 // de cobertura del servidor para no cargar otra copia en cada tablet.
 hiddenNames(p){
  if(p.dead)return
  let hidden
  for(const a of this.combatants()){
   if(a===p||!a.posture||a.dead||(a.homeFloor??0)!==(p.homeFloor??0)||p.team&&p.team===a.team||distance(p,a)>39)continue
   const o=p.copilot?copilotEye(p.vehicle):{x:p.x,y:p.y+eyeHeight(p),z:p.z}
   const dx=a.x-o.x,dy=a.y+eyeHeight(a)-o.y,dz=a.z-o.z,len=Math.hypot(dx,dy,dz)
   if(len<.5)continue
   const d={x:dx/len,y:dy/len,z:dz/len}
   if(rayLimit(o.x,o.y,o.z,d.x,d.y,d.z,len,true,!!p.team,p.harinaRoute,p.cabins,p.homes,p.homeFloor)<len-.1||traceShot(o,d,len,[],p.homeFloor?[]:this.cars).distance<len-.1){
    hidden??=[]
    hidden.push(a.id)
   }
  }
  return hidden
 }
 privateState(p,includeAvatar=false){
  const weapons=p.weapons.map(w=>w&&p.equippedSkins[w.id]?{...w,skin:p.equippedSkins[w.id]}:w)
  const hiddenNames=this.hiddenNames(p)
  const board=this.board.snapshot(p)
  return {...this.publicState(p,includeAvatar),yaw:p.yaw,pitch:p.pitch,life:p.life,hp:p.hp,by:p.by,byTeam:p.byTeam,slot:p.slot,weapons,bag:p.bag,
   ...(hiddenNames&&{hiddenNames}),
   ...(p.vegaOwned?.length&&{vegaOwned:p.vegaOwned}),
   ...(p.homePlot&&{homePlot:p.homePlot}),
   ...this.visits?.state(p),
   ...(p.homeChange&&{homeChange:p.homeChange}),
   ...(p.vegaRented?.length&&{vegaRented:p.vegaRented}),
   ...(p.navaRented?.length&&{navaRented:p.navaRented}),
   ...(p.vegaLeased?.length&&{vegaLeased:p.vegaLeased}),
   ...(p.navaLeased?.length&&{navaLeased:p.navaLeased}),
   ...(p.hasVespino&&{hasVespino:true}),
   ...(p.bikeIntro&&{mission:p.bikeIntro}),
   ...(p.marketIntro&&{mission:p.marketIntro}),
   ...(p.marketSeen&&{marketSeen:true}),
   ...(p.vegaVisited&&{vegaVisited:true}),
   ...(p.navaUnlocked&&{navaUnlocked:true,navaOwned:p.navaOwned}),
   ...(p.farmWork&&{farmWork:this.fieldWork.snapshot(p)}),
   ...(p.farmPass&&{farmPass:p.farmPass}),
   ...(p.navaRun&&{mission:{...p.navaRun}}),
   ...(p.pigRun&&{mission:{...p.pigRun}}),
   ...(p.builderRun&&{mission:{...p.builderRun}}),
   ...(p.builderDone&&{builderDone:true}),
   ...(this.publicCoins?.savingBuilder?.has(p.id)&&{builderSaving:true}),
   ...(p.henStock&&{henStock:p.henStock}),
   ...(p.henChore&&{henChore:p.henChore}),
   ...(p.pigPen&&{pigPen:p.pigPen,...(p.pigFarm&&nearPigBarn(p.x,p.z)&&{pigFarm:p.pigFarm})}),
   ...(p.kartDone&&{kartDone:true}),
   ...(p.kartTrial&&{kartTrial:{...p.kartTrial}}),
   ...(p.bigBag&&{bigBag:true}),
   ...(p.fishBag?.length&&{fishBag:p.fishBag}),
   ...(p.crayfishDone&&{crayfishDone:true,traps:p.traps??0}),
   ...(this.crayfish.saving.has(p.id)&&{savingCrayfish:true}),
   ...(p.riverTrip&&{mission:{...p.riverTrip}}),
   ...(!this.duel&&!p.bot&&!p.team&&{stone:p.stone??0,pickaxe:!!p.pickaxe}),
   ...(this.crayfish.owner===p?{mission:{...this.crayfish.run}}:this.crayfish.owner&&!p.crayfishDone&&{crayfishBusy:true}),
   ...(p.fishingDone&&{fishingDone:true}),
   ...(p.fishingRod&&{fishingRod:true}),
   ...(p.lakeTrip&&{lakeTrip:true}),
   ...(p.lakeTrip&&inCubillo(p.lakeTrip.x,p.lakeTrip.z)&&{lakeFromCubillo:true}),
   ...(p.fishing&&{mission:{...p.fishing}}),
   ...(p.gameBag?.length&&{gameBag:p.gameBag}),
   ...(p.activeUpgrades?.length&&{storeUpgrades:p.activeUpgrades}),
   ...(p.immunityUntil>this.now&&{immunity:true}),
   ...(this.blessed(p)&&{blessedUntil:this.blessings.get(p.id)}),
   ...(this.counter?.busy(p)&&{storeBusy:true}),
   ...(this.mowing.owner===p?{mission:mowingState(this.mowing.run)}:this.mowing.owner&&{missionBusy:true}),
   ...(this.forage.owner===p?{mission:{...this.forage.run}}:this.forage.owner&&{forageBusy:true}),
   ...(this.fiesta.owner===p?{mission:{...this.fiesta.run}}:this.fiesta.owner&&{fiestaBusy:true}),
   ...(p.corderoEligible&&{corderoEligible:true}),
   ...(p.huntEligible&&!p.huntUnlocked&&!this.publicCoins?.savingHunts?.has(p.id)&&{huntEligible:true}),
   ...(p.huntUnlocked&&{huntUnlocked:true}),
   ...(p.ambushUnlocked&&{ambushUnlocked:true,level:p.level,lynxBaitMadeAt:p.lynxBaitMadeAt}),
   ...(p.taxidermySeen&&{taxidermySeen:true}),
   ...(this.hunting?.wild.lures.has(p.id)&&{huntWait:true}),
   ...(p.poachingUnlocked&&{poachingUnlocked:true}),
   ...(p.huntPermit&&{huntPermit:true}),
   ...(p.hunterSale&&{mission:p.hunterSale}),
   ...this.huntMission?.snapshot(p),
   ...(this.cordero.owner===p?{mission:{...this.cordero.run}}:this.cordero.owner&&p.corderoEligible&&{corderoBusy:true}),
   ...(this.harina.owner===p?{mission:{...this.harina.run}}:this.harina.owner&&{harinaBusy:true}),
   ...(p.vehicle?.stopZ!=null&&{stopZ:p.vehicle.stopZ}),
   ...(p.housing?{mission:{...p.housing}}:(this.housing.owner||this.sphinx?.owner)&&!p.housingReserved&&{housingBusy:true}),
   ...this.sphinx?.snapshot(p),
   ...this.birds?.snapshot(p),
   ...this.wood?.snapshot(p),
   ...(p.housingReserved&&{housingReserved:true}),
   ...(p.wineEligible&&{wineEligible:true}),
   ...(this.wine.owner===p?{mission:{...this.wine.run}}:this.wine.owner&&p.wineEligible&&{wineBusy:true}),
   ...(p.barAccess&&{barAccess:true}),
   ...(p.barTrapped&&{barTrapped:true}),
   ...(p.barPending&&{barPending:true}),
   ...(board&&{board}),
   ...(this.wine.owner&&nearBar(p)&&{barGuards:true}),
   ...(p.wreck&&{wreck:p.wreck}),
   ...(this.coins&&{coins:p.coins,coinsActive:this.coins.active}),
   ...(p.wallet!=null&&{wallet:p.wallet,dailyStreak:p.dailyStreak}),
   ...(this.now<p.rewardUntil&&p.coinReward&&{coinReward:p.coinReward}),
   ...(p.cotoNotice&&{cotoNotice:p.cotoNotice}),
   ...(p.team&&{streak:p.streak,uavs:p.uavs,airstrikes:p.airstrikes,uav:Math.max(0,this.streaks.uavUntil[p.team]-this.now)}),
   ...(p.slot===KNIFE_SLOT&&{gunSlot:p.gunSlot}),
   weight:load(p),reload:Math.max(0,p.reloadAt-this.now),respawn:Math.max(0,p.respawnAt-this.now),
   ...(p.vault&&{crossing:{...p.vault}}),jump:p.jump,vy:p.vy,vx:p.vx,vz:p.vz,tunnel:p.tunnel,holstered:p.holstered}
 }
}
