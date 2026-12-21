export const CAPACITY=16,MAX_PLAYERS=24,RESPAWN=5000,SHIELD=7000,REACH=2.85
export const ITEMS={
 pistol:{name:'Pistola',type:'weapon',weight:1,ammo:'light',mag:12,auto:false,interval:240,reload:1180,range:74,zoom:1.4,info:'Semiautomática · 9 mm'},
 smg:{name:'Subfusil',type:'weapon',weight:2.6,ammo:'light',mag:30,auto:true,interval:84,reload:1650,range:98,zoom:1.65,info:'Automático · 9 mm'},
 rifle:{name:'Fusil de asalto',type:'weapon',weight:3.8,ammo:'heavy',mag:30,auto:true,interval:115,reload:1850,range:186,zoom:2,info:'Automático · 5,56 mm'},
 marksman:{name:'Fusil de tirador',type:'weapon',weight:4.15,ammo:'heavy',mag:15,auto:false,interval:325,reload:1720,range:246,zoom:3,info:'Semiautomático · Mira 3×'},
 shotgun:{name:'Escopeta',type:'weapon',weight:3.35,ammo:'shells',mag:6,auto:false,interval:790,reload:2150,range:36,zoom:1.25,info:'Corredera · Cartuchos'},
 sniper:{name:'Francotirador',type:'weapon',weight:5.25,ammo:'precision',mag:5,auto:false,interval:1100,reload:2180,range:465,zoom:5,info:'Cerrojo · Mira 5×'},
 light:{name:'9 mm',type:'ammo',weight:.012,pack:30,info:'Pistola y subfusil'},
 heavy:{name:'5,56 mm',type:'ammo',weight:.017,pack:30,info:'Fusiles de asalto y tirador'},
 shells:{name:'Cartuchos',type:'ammo',weight:.045,pack:10,info:'Escopeta'},
 precision:{name:'Munición de precisión',type:'ammo',weight:.028,pack:10,info:'Francotirador'},
 vest:{name:'Chaleco',type:'armor',weight:2.3,value:55,info:'Absorbe 55 de daño'},
 plate:{name:'Blindaje reforzado',type:'armor',weight:3.4,value:80,info:'Absorbe 80 de daño'},
 bandage:{name:'Vendaje',type:'heal',weight:.24,value:30,info:'Recupera 30 de salud'},
 medkit:{name:'Botiquín',type:'heal',weight:1.1,value:100,info:'Restaura toda la salud'}
}
export function load(p){
 const weapons=p.weapons.reduce((sum,w)=>sum+(w?ITEMS[w.id].weight:0),0)
 const goods=Object.entries(p.bag).reduce((sum,[item,n])=>sum+ITEMS[item].weight*n,0)
 const protection=p.armor?ITEMS[reinforced(p.armor)?'plate':'vest'].weight:0
 return Math.round((weapons+goods+protection)*1000)/1000
}
export function weapon(p){return p.weapons[p.slot]?.id??null}
export function reinforced(armor){return armor===80||armor===40}
export function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
