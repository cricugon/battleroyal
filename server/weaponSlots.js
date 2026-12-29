import {KNIFE_SLOT} from '../shared/catalog.js'

// El botín y el armero comparten las dos ranuras de fuego y la funda.
export function equipWeapon(p,slot){
 if(!Number.isInteger(slot)||!p.weapons[slot])return
 if(slot!==KNIFE_SLOT)p.gunSlot=slot
 p.slot=slot;p.holstered=false;p.reloadAt=0
}

export function removeWeapon(p,slot){
 if(slot===KNIFE_SLOT)p.weapons.pop()
 else p.weapons[slot]=null
 if(slot===p.slot){
  const next=p.weapons[p.gunSlot]?p.gunSlot:p.weapons.findIndex(Boolean)
  p.slot=Math.max(0,next);p.reloadAt=0
  if(p.slot!==KNIFE_SLOT)p.gunSlot=p.slot
  if(next<0)p.holstered=false
 }
}
