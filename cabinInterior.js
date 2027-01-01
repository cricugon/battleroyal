import * as T from 'three'
import {piece} from './corderoModel.js'
import {homeSeat} from './homeSeating.js'
import {trophyModel} from './trophyModel.js'
import {furniture} from './shared/furniture.js'
import {floorSlots,roomSizes,wallSlots} from './shared/taxidermy.js'
import {cabinSurfaces as supports} from './shared/cabin.js'

const pine=0xc08449,honey=0xdfa658,walnut=0x66371f,oak=0x97542d
const iron=0x343737,brass=0xe6b14f,green=0x284f43,trim=0x50876d
const sides=[-1,1]
const glass=new T.MeshStandardMaterial({color:0xb8ebe4,roughness:.18,transparent:true,
 opacity:.145,side:T.DoubleSide,depthWrite:false})

// Las piezas fijas de un mueble comparten una malla. El cristal se pinta
// aparte para ver las aves y el pelaje a través de las puertas y costados.
function table({box,rod,part},{width:w,height:h,depth:d}){
 const x=w/2-.117,z=d/2-.116
 for(const s of sides){
  for(const t of sides){
   box(walnut,s*x,.343,t*z,.108,.681,.108,.014)
   for(const y of [.034,.159,.538,.61])box(y===.538?brass:oak,s*x,y,t*z,.132,.055,.132,.011)
   rod(iron,s*(x-.173),.724,t*z,s*x,.482,t*z,.024,6)
  }
  box(oak,s*x,.175,0,.074,.108,2*z)
  box(walnut,s*x,.647,0,.093,.13,2*z)
  box(walnut,0,.65,s*z,x*2,.128,.09)
  for(const t of sides)rod(brass,t*x,.65,s*(z+.05),t*x,.65,s*(z+.06),.015)
 }
 box(oak,0,.233,0,x*2,.103,.096)
 box(walnut,0,h-.097,0,w-.048,.067,d-.045,.014)
 for(let i=0;i<5;i++){
  const z=(i-2)*d/5
  box(i%2?pine:0xb6743c,0,h-.035,z,w,.07,d/5-.004,.008)
  for(const s of sides)rod(iron,s*x,h-.003,z,s*x,h+.002,z,.009)
 }
 for(const s of sides){
  const g=new T.BoxGeometry(.185,.083,.01)
  part(g,brass,s*(x-.15),.651,.435)
 }
}

function drawers({box,rod},w,d,y,h){
 box(walnut,0,y,0,w-.137,h+.038,d-.088)
 for(const s of sides){
  const x=s*(w-.161)/4,z=d/2-.023
  box(oak,x,y,z,(w-.18)/2,h,.036,.009)
  box(pine,x,y,z+.016,(w-.32)/2,h-.045,.016,.005)
  for(const t of sides)rod(brass,x+t*.058,y,z+.023,x+t*.058,y,z+.064,.01)
  rod(brass,x-.065,y,z+.064,x+.065,y,z+.064,.013)
 }
}

function shelf(kit,{width:w,height:h,depth:d}){
 const {box,rod}=kit
 const x=w/2-.053
 drawers(kit,w,d,.192,.172)
 for(const s of sides){
  for(const side of sides){
   box(green,s*x,h/2-.025,side*(d/2-.048),.079,h-.051,.076,.009)
   box(trim,s*x,.083,side*(d/2-.048),.096,.114,.092,.008)
  }
  box(green,s*x,.971,0,.053,1.441,.08)
  rod(walnut,s*(x-.051),.314,-.324,-s*(x-.051),1.658,-.324,.024,6)
 }
 // El respaldo superior de listones claros recorta la silueta de la presa.
 for(let i=-5;i<=5;i++)box(i%2?pine:honey,i*.133,1.261,-d/2+.033,.131,.808,.038)
 for(const y of [.304,supports.shelf,h]){
  box(y===h?green:oak,0,y-.037,0,w,.074,d,.009)
  box(y===h?trim:honey,0,y-.054,d/2,.006+w,.027,.014)
  for(const s of sides)rod(brass,s*x,y-.035,d/2,s*x,y-.035,d/2+.015,.014)
 }
}

function showcase(kit,{width:w,height:h,depth:d}){
 const {box,rod}=kit
 const surface=supports.showcase
 drawers(kit,w,d,.266,.212)
 for(const s of sides){
  for(const t of sides){
   const x=s*(w/2-.074),z=t*(d/2-.069)
   box(walnut,x,.103,z,.119,.206,.115,.016)
   box(brass,x,.043,z,.125,.039,.127,.006)
   box(walnut,x,(h+surface)/2,z,.075,h-surface,.071,.008)
   for(const y of [surface+.034,h-.148])box(brass,x,y,z,.089,.056,.084,.004)
  }
  box(brass,0,.398,s*(d/2-.028),w-.06,.017,.031)
  for(const y of [.636,h-.274])box(brass,s*(w/2-.076),y,d/2-.031,.043,.082,.026,.008)
 }
 box(walnut,0,.14,0,w-.048,.054,d-.04,.014)
 box(oak,0,.411,0,w,.06,d,.012)
 box(green,0,surface-.005,0,w-.06,.01,d-.046)
 box(walnut,0,h-.082,0,w-.043,.085,d-.028,.01)
 box(brass,0,h-.048,0,w-.028,.012,d-.02)
 box(oak,0,h-.02,0,w,.04,d,.01)
 const x=w/2-.171
 for(const y of [.924,1.078])rod(brass,x,y,d/2-.044,x,y,d/2+.022,.011)
 rod(brass,x,.91,d/2+.022,x,1.09,d/2+.022,.016)
}

let panes
export function cabinFurnitureModel(kind){
 if(kind==='sofa'||kind==='bed'){
  const seat=homeSeat(kind)
  seat.name=furniture[kind].name
  return seat
 }
 const root=new T.Group(),size=roomSizes[kind]
 root.name=furniture[kind].name
 root.add(piece('Cabaña · '+root.name,kit=>({table,shelf,showcase})[kind](kit,size)))
 if(kind==='showcase'){
  const {height:h,width:w,depth:d}=size
  const bottom=supports[kind],height=h-.118-bottom
  panes??=new T.BoxGeometry(w-.144,height,d-.123)
  const windows=new T.Mesh(panes,glass)
  windows.name='Cristal'
  windows.position.y=bottom+height/2
  root.add(windows)
 }
 return root
}

export function cabinInterior(room){
 const root=new T.Group()
 root.name='Cabaña · Sala de trofeos'
 function place(node,slot,y){
  node.position.set(slot.x,y,slot.z)
  node.rotation.y=slot.yaw
  root.add(node)
 }
 room.walls.forEach((t,i)=>{
  if(t)place(trophyModel(t),wallSlots[i],1.84)
 })
 room.floor.forEach((item,i)=>{
  if(!item)return
  const {kind,trophy}=item
  const model=cabinFurnitureModel(kind)
  if(trophy){
   const figure=trophyModel(trophy)
   figure.position.y=supports[kind]
   if(kind==='shelf')figure.position.z=.022
   model.add(figure)
  }
  place(model,floorSlots[i],.052)
 })
 root.userData.dispose=()=>root.removeFromParent()
 return root
}
