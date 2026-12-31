import {floorSlots,wallSlots,roomOccupied,publicRoom,trophyFits} from '../shared/taxidermy.js'
import {furniture} from '../shared/furniture.js'

// Este plano privado viaja con la cabaña al cambiarla de casilla. Las
// posiciones son índices de huecos fijos, nunca coordenadas del cliente.
export function cabinRoom(raw){
 return raw??{walls:wallSlots.map(()=>null),floor:floorSlots.map(()=>null)}
}

export function editCabin(q,room,trophies,wood,piece,path,update){
 const {area,slot,action,to,kind}=q
 if(area!=='walls'&&area!=='floor')return 'Elige una pared o un sitio para un mueble.'
 const items=room[area],wall=area==='walls'
 const valid=i=>Number.isInteger(i)&&i>=0&&i<items.length
 if(!valid(slot))return 'Esa posición no está en la cabaña.'
 const item=items[slot],trophy=wall?item:item?.trophy
 if(action==='place'){
  if(wall||item||typeof kind!=='string'||!Object.hasOwn(furniture,kind)||!furniture[kind].indoor)return 'Elige un espacio libre para un mueble de interior.'
  if(!wood[kind])return 'Necesitas un mueble guardado. Puedes fabricarlo o comprarlo en Mayor.'
  update.$inc['wood.'+kind]=-1
  items[slot]={kind,trophy:null}
 }else if(action==='pack'){
  if(!item||wall)return 'Elige un mueble de la cabaña.'
  if(trophy)return 'Retira el trofeo antes de guardar el mueble.'
  update.$inc['wood.'+item.kind]=1
  items[slot]=null
 }else if(action==='move'){
  if(!item||!valid(to)||items[to])return 'Elige otro hueco libre.'
  items[to]=item
  items[slot]=null
 }else if(action==='mount'){
  if(trophy)return 'Retira primero el trofeo que ya está colocado.'
  const index=trophies.findIndex(t=>t.id===q.id)
  if(index<0)return 'Ese trofeo ya no está en tu colección.'
  if(!trophyFits(trophies[index],wall?'wall':item?.kind))return 'Esa pieza necesita otro soporte.'
  const [picked]=trophies.splice(index,1)
  if(wall)items[slot]=picked
  else item.trophy=picked
  update.$set.trophies=trophies
 }else if(action==='take'){
  if(!trophy||q.id!==trophy.id||trophies.some(t=>t.id===trophy.id))return 'Comprueba el trofeo que quieres recuperar.'
  if(wall)items[slot]=null
  else item.trophy=null
  trophies.push(trophy)
  update.$set.trophies=trophies
 }else return 'Elige cómo decorar la cabaña.'

 if(roomOccupied(room)){
  piece.room=publicRoom(room)
  update.$set[path+'.room']=room
 }else{
  delete piece.room
  update.$unset={[path+'.room']:1}
 }
}
