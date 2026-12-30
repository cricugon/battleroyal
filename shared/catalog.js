import {fishWeight} from './fish.js'

export const CAPACITY=16,MAX_PLAYERS=24,RESPAWN=5000,SHIELD=7000,REACH=2.85
export const EXPANDED_CAPACITY=30
export const bagCapacity=p=>p?.bigBag===true?EXPANDED_CAPACITY:CAPACITY
export const RECONNECT_MS=25000
export const PLAYER_HEIGHT=1.829,EYE_HEIGHT=1.62
export const LYNX_BAIT_LEVEL=15
export const CRAYFISH_PRICE=2
export const baitMission='Completa «A la espera» con el Cazador.'
export const ITEMS={
 coin:{name:'Moneda',type:'coin',weight:0},
 fists:{name:'Puños',type:'melee',damage:50,range:1.55,interval:550,info:'Golpes alternos · 50 de daño'},
 knife:{name:'Cuchillo',type:'melee',weight:.35,damage:100,range:1.8,interval:950,info:'Ejecución · Ignora el blindaje'},
 // Damage is per projectile. Beyond effective range it tapers to a fraction
 // of the close hit at the range limit. Distances are in world metres.
 pistol:{name:'Pistola',type:'weapon',weight:1,ammo:'light',mag:12,auto:false,interval:240,reload:1180,zoom:1.4,info:'Semiautomática · 9 mm',
  damage:34,head:3,effective:8,range:48,falloff:.30},
 smg:{name:'Subfusil',type:'weapon',weight:2.6,ammo:'light',mag:30,auto:true,interval:75,reload:1650,zoom:1.65,info:'Automático · 9 mm',
  damage:25,head:2.2,effective:11,range:66,falloff:.30,recoil:.074},
 rifle:{name:'Fusil de asalto',type:'weapon',weight:3.8,ammo:'heavy',mag:30,auto:true,interval:115,reload:1850,zoom:2,info:'Automático · 5,56 mm',
  damage:36,head:2.86,effective:14,range:148,falloff:.38,recoil:.058},
 marksman:{name:'Fusil de tirador',type:'weapon',weight:4.15,ammo:'heavy',mag:15,auto:false,interval:325,reload:1720,zoom:3,info:'Semiautomático · Mira 3×',
  damage:64,head:1.75,effective:53,range:230,falloff:.48},
 shotgun:{name:'Escopeta',type:'weapon',weight:3.35,ammo:'shells',mag:6,auto:false,interval:790,reload:2150,zoom:1.25,info:'Corredera · Cartuchos',
  damage:17,pellets:7,head:1.5,effective:8,range:31,falloff:.21},
 sniper:{name:'Francotirador',type:'weapon',weight:5.25,ammo:'precision',mag:5,auto:false,interval:1100,reload:2180,zoom:5,info:'Cerrojo · Mira 5×',
  damage:110,head:2,effective:175,range:440,falloff:.72},
 light:{name:'9 mm',type:'ammo',weight:.012,pack:30,info:'Pistola y subfusil'},
 heavy:{name:'5,56 mm',type:'ammo',weight:.017,pack:30,info:'Fusiles de asalto y tirador'},
 shells:{name:'Cartuchos',type:'ammo',weight:.045,pack:10,info:'Escopeta'},
 precision:{name:'Munición de precisión',type:'ammo',weight:.028,pack:10,info:'Francotirador'},
 vest:{name:'Chaleco',type:'armor',weight:2.3,value:55,info:'Absorbe 55 de daño'},
 plate:{name:'Blindaje reforzado',type:'armor',weight:3.4,value:80,info:'Absorbe 80 de daño'},
 bandage:{name:'Vendaje',type:'heal',weight:.24,value:30,info:'Recupera 30 de salud'},
 medkit:{name:'Botiquín',type:'heal',weight:1.1,value:100,info:'Restaura toda la salud'},
 game:{name:'Lote de caza',type:'game',info:'Despiece de la Vega'},
 fish:{name:'Pez',type:'fish',info:'Pez entero'},
 bait:{name:'Cebo de pesca',type:'bait',weight:.01,pack:5,info:'Se gasta uno al lanzar la caña en el Arquillo.'},
 boarBait:{name:'Cebo de jabalí',type:'lure',species:'boar',weight:.1,info:'Maíz para la Vega · 1–2 min. Un 10 % de probabilidad de atraer un jabalí especial de hasta 1.000 monedas. Mejores trofeos en torreta.'},
 deerBait:{name:'Cebo de ciervo',type:'lure',species:'deer',weight:.1,info:'Manzanas para la Vega · 1–2 min. Un 10 % de probabilidad de atraer un ciervo especial de hasta 1.000 monedas. Mejores trofeos en torreta.'},
 lynxBait:{name:'Cebo de lince',type:'lure',species:'lynx',weight:.1,info:'Solo se fabrica en la mesa de trabajo de Axel. Puedes poner un reclamo al día en la Vega.'},
 liver:{name:'Hígado de cerdo',type:'bait',weight:.02,pack:5,info:'Una porción por cada cangrejera que dejes en el río.'},
 crayfish:{name:'Cangrejo de río',type:'crayfish',weight:.05,pack:5,info:'Súper M y el estanco pagan '+CRAYFISH_PRICE+' monedas por unidad.'},
 recovery:{name:'Kit integral',type:'special',weight:3.4,info:'Restaura la salud a 100 y el blindaje a 80'},
 immunity:{name:'Inmunidad',type:'special',weight:.3,info:'Evita todo el daño durante 5 segundos'},
 cigarette:{name:'Cigarrillo',type:'special',weight:.01,healthCost:10,protectionMs:5000,info:'−10 de vida · 5 s de inmunidad al terminar de fumar'},
 cigar:{name:'Puro',type:'special',weight:.03,healthCost:10,protectionMs:10000,info:'−10 de vida · 10 s de inmunidad al terminar de fumar'}
}
export function load(p){
 const weapons=p.weapons.reduce((sum,w)=>sum+(w?ITEMS[w.id].weight:0),0)
 const goods=Object.entries(p.bag).reduce((sum,[item,n])=>sum+ITEMS[item].weight*n,0)
 const protection=p.armor?ITEMS[reinforced(p)?'plate':'vest'].weight:0
 const game=p.gameBag?.reduce((sum,lot)=>sum+lot.weight,0)??0
 // Cada tronco suelto pesa un kilo. Durante el curso, las veinte piezas
 // que Axel aparta para el primer leñero no ocupan la mochila.
 const practice=p.woodRun?.kind==='wood'?p.woodRun.cut:0
 const logs=Math.max(0,(p.wood?.logs??0)-(practice??0))
 return Math.round((weapons+goods+protection+game+fishWeight(p)+logs)*1000)/1000
}
export const logSpace=p=>Math.max(0,Math.floor(bagCapacity(p)-load(p)+.0001))
export function weapon(p){return p.weapons[p.slot]?.id??null}
export const KNIFE_SLOT=2
export function freeWeaponSlot(p,id){
 if(id==='knife')return p.weapons[KNIFE_SLOT]?-1:KNIFE_SLOT
 return !p.weapons[0]?0:!p.weapons[1]?1:-1
}
export function bestArmor(bag){
 return bag.plate?'plate':bag.vest?'vest':null
}
// También se aplica a paquetes comprados antes de la lección de espera.
export function baitPermit(p,id){
 return p.ambushUnlocked===true&&!!p.huntUnlocked&&!p.team&&!p.huntPermit&&
  (id!=='lynxBait'||!!p.poachingUnlocked)
}
export function baitRequirement(p,id){
 if(p.huntPermit)return 'Termina el encargo de caza.'
 if(!baitPermit(p,id))return baitMission
 if(id==='lynxBait'&&(p.level??1)<LYNX_BAIT_LEVEL)return 'Necesitas el nivel '+LYNX_BAIT_LEVEL+' para el cebo de lince.'
}
// El HUD y el servidor calculan el peso tras liberar la ranura seleccionada.
export function pickupPlan(p,loot,weight=load(p)){
 const item=ITEMS[loot.item]
 const capacity=bagCapacity(p)
 if(loot.item==='game'||loot.item==='fish'){
  const locked=loot.item==='fish'?!p.fishingDone||!!p.team:!p.huntUnlocked||p.huntPermit
  return {locked,amount:!locked&&weight+loot.lot?.weight<=capacity+.0001?1:0}
 }
 if(loot.item==='bait'&&(!p.fishingDone||p.team))return {locked:true,amount:0}
 if(item.type==='lure'&&baitRequirement(p,loot.item))return {locked:true,amount:0}
 if((loot.item==='liver'||loot.item==='crayfish')&&(!p.crayfishDone||p.team))return {locked:true,amount:0}
 if(loot.item==='knife'){
  const owned=freeWeaponSlot(p,loot.item)<0
  return {slot:KNIFE_SLOT,replaced:null,owned,amount:!owned&&weight+item.weight<=capacity+.0001?1:0}
 }
 if(item.type==='weapon'){
  // El cuchillo tiene su propia funda. Si está en la mano se cambia la
  // última arma de fuego seleccionada, que también se indica en el HUD.
  const empty=freeWeaponSlot(p,loot.item)
  const slot=empty>=0?empty:p.slot===KNIFE_SLOT?(p.gunSlot??0):p.slot
  const replaced=p.weapons[slot]
  const total=weight+item.weight-(replaced?ITEMS[replaced.id].weight:0)
  return {slot,replaced,amount:total<=capacity+.0001?1:0}
 }
 const room=Math.floor((capacity-weight+.0001)/item.weight)
 return {slot:null,replaced:null,amount:Math.max(0,Math.min(loot.count??1,room))}
}
export function twoPerTeam(players){
 let red=0,blue=0
 for(const p of players){
  if(!p.connected)continue
  if(p.team==='red')red++
  if(p.team==='blue')blue++
  if(red>=2&&blue>=2)return true
 }
 return false
}
export function rate(gun){return Math.round(60000/gun.interval)+' disp/min'}
export function reinforced(p){return !!p.plate||p.armor===ITEMS.plate.value}
export function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
