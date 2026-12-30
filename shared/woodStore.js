import {CAPACITY} from './catalog.js'
import {cellSize,validCell} from './vega.js'
import {furniture,footprintSize} from './furniture.js'

export {furniture}
export const SHED_KG=20*CAPACITY
export const ARMORY_KG=20*CAPACITY

const units=n=>Number.isSafeInteger(n)&&n>0?n:0
export function woodStock(stock){
 const result={logs:units(stock?.logs),bench:stock?.bench===true,rev:units(stock?.rev)}
 if(units(stock?.trailer)){
  result.trailer=stock.trailer
  if(stock.inTown)result.inTown=true
 }
 for(const kind of Object.keys(furniture))result[kind]=units(stock?.[kind])
 return result
}

// La esquina de menor X y Z identifica el mueble incluso al girarlo.
// Comprobar cada fila por separado respeta las lindes recortadas.
export function footprint(plot,kind,cell,rot=0){
 if(typeof kind!=='string'||!Object.hasOwn(furniture,kind)||!validCell(plot,cell))return []
 if(furniture[kind].indoor||!Number.isInteger(rot)||rot<0||rot>3)return []
 const {cols,rows}=footprintSize(kind,rot)
 if(cell%plot.cols+cols>plot.cols)return []
 const cells=[]
 for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
  const i=cell+z*plot.cols+x
  if(!validCell(plot,i))return []
  cells.push(i)
 }
 return cells
}

export function furnitureAt(plot,farm,index){
 return farm?.furniture?.find(m=>footprint(plot,m.kind,m.cell,m.rot).includes(index))
}

export function placementError(plot,farm,kind,cell,rot=0){
 const cells=footprint(plot,kind,cell,rot)
 if(!cells.length)return 'El mueble debe caber entero dentro de la huerta.'
 if(!farm?.cells)return 'Consulta primero tu huerta.'
 // Deja libre la cancela del huerto incluso al girar el gallinero.
 const {cols,rows}=footprintSize(kind,rot)
 if(kind==='coop'&&cell%plot.cols+cols===plot.cols&&plot.gate){
  const gateRow=(plot.gate.z-plot.z)/cellSize-Math.floor(cell/plot.cols)
  if(gateRow>0&&gateRow<rows)return 'Deja libre la puerta de la huerta.'
 }
 for(const i of cells){
  if(farm.cells[i]&&farm.cells[i].type!=='soil')return 'Busca tierra libre de matas y regueras.'
  if(furnitureAt(plot,farm,i))return 'Ya hay un mueble en esa casilla.'
 }
 return null
}

function distance(p,plot,index){
 const x=plot.x+(index%plot.cols+.5)*cellSize,z=plot.z+(Math.floor(index/plot.cols)+.5)*cellSize
 return Math.hypot(p.x-x,p.z-z)
}
export function nearFurniture(p,plot,piece){
 return footprint(plot,piece.kind,piece.cell,piece.rot).some(i=>distance(p,plot,i)<=3)
}
