import {speciesName,smallGame,smallGameSize} from './hunting.js'

// El Cazador trabaja solo con presas enteras. Los lotes de caza menor
// permiten recuperar la talla a partir del peso guardado en la mochila.
export function taxidermyMounts(a){
 if(!a||a.value?.eaten||a.part&&a.part!=='small'&&a.part!=='whole')return []
 if(a.species==='lynx')return ['head','whole']
 if(a.species==='deer'||a.species==='boar')return ['head']
 return a.species==='vulture'||smallGame(a)?['whole']:[]
}

export function taxidermyPrice(a,mount){
 if(!taxidermyMounts(a).includes(mount))return null
 const value=a.value?.whole??a.price
 if(!Number.isSafeInteger(value)||value<1)return null
 return 5+Math.round(value*(mount==='head'?.10:.15))
}

export function trophyLabel(t){
 const animal=speciesName(t)
 if(!animal)return ''
 return t.mount==='head'?'Cabeza de '+animal.toLowerCase():animal+' en peana'
}

// Solo estos datos pueden figurar en la placa, también al mostrarla a visitas.
// Las piezas antiguas no contienen el nombre del cazador ni la fecha de caza.
function plate({catchInfo}){
 if(!catchInfo)return {}
 const {hunter,at,weight,zone,damage}=catchInfo
 return {catchInfo:{hunter,at,weight,zone,damage}}
}

export function makeTrophy(a,mount,id){
 if(!taxidermyPrice(a,mount)||typeof id!=='string'||!id)return null
 const ratio=a.size??(smallGame(a)?smallGameSize(a):1)
 const size=Number.isFinite(ratio)?Math.round(ratio*100)/100:1
 const t={id,species:a.species,mount,points:a.points??0,size}
 return {...t,name:trophyLabel(t),...plate(a)}
}

const pi=Math.PI
// Los soportes se fijan entre las ventanas, dejando libres marco y puerta.
// La puerta queda abajo en el plano interior, aunque se rote la cabaña.
export const wallSlots=[
 {x:-.75,z:-4.24,yaw:0,label:'Fondo · izquierda'},
 {x:.75,z:-4.24,yaw:0,label:'Fondo · derecha'},
 {x:-4.64,z:0,yaw:pi/2,label:'Lateral izquierdo'},
 {x:4.64,z:0,yaw:-pi/2,label:'Lateral derecho'},
 {x:-1.84,z:4.24,yaw:pi,label:'Entrada · izquierda'},
 {x:1.84,z:4.24,yaw:pi,label:'Entrada · derecha'}
]
export const floorSlots=['Fondo','Centro','Entrada'].flatMap((side,i)=>[-1,1].map(s=>({
 x:s*2.65,z:(i-1)*2.6,yaw:-s*pi/2,label:side+(s<0?' · izquierda':' · derecha')
})))
export const roomSizes={
 table:{width:1.9,depth:1,height:.82},
 shelf:{width:1.62,depth:.7,height:1.75},
 showcase:{width:2,depth:1,height:1.65},
 bed:{width:1.55,depth:1.05,height:.82},
 sofa:{width:1.55,depth:1.05,height:.92}
}

export function trophyFits(trophy,support){
 if(!trophy||!taxidermyMounts(trophy).includes(trophy.mount))return false
 if(trophy.mount==='head')return support==='wall'
 return support==='table'||support==='showcase'||support==='shelf'&&smallGame(trophy)
}

export function roomOccupied(room){
 return !!(room?.walls?.some(Boolean)||room?.floor?.some(Boolean))
}

// El ID solo se necesita en el inventario del propietario.
export function publicRoom(room){
 const visual=t=>t?{species:t.species,mount:t.mount,points:t.points,size:t.size,...plate(t)}:null
 return {walls:room.walls.map(visual),floor:room.floor.map(item=>item?{kind:item.kind,trophy:visual(item.trophy)}:null)}
}
