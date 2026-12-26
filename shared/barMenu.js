import {barLocal,barPoint,barYaw,barTables,insideBar} from './barNuevo.js'
import {ITEMS} from './catalog.js'

export const barOrderToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')

export const barMenu={
 ensaladilla:{name:'Ensaladilla rusa',price:1,hp:20,armor:0},
 tortilla:{name:'Tortilla de patatas',price:1,hp:24,armor:0},
 croquetas:{name:'Croquetas de jamón',price:2,hp:38,armor:0},
 forro:{name:'Forro a la plancha',price:2,hp:40,armor:0},
 bravas:{name:'Patatas bravas',price:2,hp:35,armor:0},
 queso:{name:'Queso manchego',price:2,hp:36,armor:0},
 magra:{name:'Magra con tomate',price:3,hp:60,armor:0},
 salmon:{name:'Salmón con arenques',price:3,hp:55,armor:0},
 beer:{name:'Cerveza',price:1,hp:-5,armor:15,drink:true},
 wine:{name:'Vino de la tierra',price:2,hp:-8,armor:27,drink:true},
 coffee:{name:'Café',price:1,hp:15,armor:0,drink:true}
}

const z=barTables[0]
export const seats=[-1,1,0].map(side=>({
 ...barPoint(1.86+side*.79,z+(side?0:.79)),yaw:barYaw+side*Math.PI/2,pitch:-.57
}))

export function canSit(p){
 if(!insideBar(p)||p.vault||p.jump||p.vy||p.dead||p.barSeat!=null||p.boardSeat!=null)return false
 const q=barLocal(p)
 return q.x>-.32&&q.x<3.36&&Math.abs(q.z-z)<1.45
}

export function standPoint(){
 return {...barPoint(.17,z+.71),yaw:barYaw-1.16,pitch:-.19}
}

export function consume(p,item){
 const {hp,armor}=barMenu[item]
 p.hp=Math.max(1,Math.min(100,(p.hp??100)+hp))
 if(armor){
  p.armor=Math.min(ITEMS.plate.value,(p.armor||0)+armor)
  if(p.armor>ITEMS.vest.value)p.plate=true
 }
}
