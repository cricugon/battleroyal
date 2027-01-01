import {woodValue} from './woodBuyer.js'

// Fuente común para la mesa de trabajo, el servidor y Mi progreso.
// El nivel 1 indica que basta con haber conseguido la mesa de Axel.
export const furniture={
 rack:{name:'Leñero',level:7,cost:20,cols:1,rows:1},
 armory:{name:'Armero',level:7,cost:30,cols:1,rows:1},
 shed:{name:'Cobertizo',level:1,cost:50,cols:3,rows:6},
 coop:{name:'Gallinero',level:12,cost:40,cols:2,rows:3},
 cabin:{name:'Cabaña',level:15,cost:200,cols:5,rows:5},
 table:{name:'Mesa rústica',level:16,cost:12,cols:1,rows:1,indoor:true},
 shelf:{name:'Estantería',level:16,cost:10,cols:1,rows:1,indoor:true},
 showcase:{name:'Vitrina',level:16,cost:18,cols:1,rows:1,indoor:true},
 bed:{name:'Cama de pino',level:17,cost:24,cols:1,rows:1,indoor:true},
 sofa:{name:'Sofá de madera',level:17,cost:22,cols:1,rows:1,indoor:true},
 aviary:{name:'Expositor de pájaros',level:18,cost:35,cols:1,rows:1}
}

// En Mayor se paga el triple de lo que daría el alguacil por los troncos.
export function furniturePrice(kind){
 return Object.hasOwn(furniture,kind)?3*woodValue(furniture[kind].cost):null
}

// Cuartos de vuelta sobre Y, como en la escena. El frente (+Z) empieza
// al sur. Se mantienen los valores 0 y 1 de los muebles antiguos.
export const facing=['sur','este','norte','oeste']
export function footprintSize(kind,rot=0){
 const {cols,rows}=furniture[kind]
 return rot%2?{cols:rows,rows:cols}:{cols,rows}
}
export function turnVector(x,z,rot=0){
 switch(rot&3){
  case 1:return {x:z,z:-x}
  case 2:return {x:-x,z:-z}
  case 3:return {x:-z,z:x}
  default:return {x,z}
 }
}
export function furnitureLocal({x,z,rot=0},worldX,worldZ){
 return turnVector(worldX-x,worldZ-z,-rot)
}
