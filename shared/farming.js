import {validCell} from './vega.js'
import {furnitureAt} from './woodStore.js'

export const tools={
 hoe:{name:'Azada',price:20,info:'Labra la tierra y retira las matas secas.'},
 can:{name:'Regadera',price:20,info:'Riega una mata al momento.'},
 sickle:{name:'Hoz',price:25,info:'Recoge la cosecha o retira matas sin madurar.'},
 shovel:{name:'Pala',price:30,info:'Cava y tapa regueras.'}
}

// Una semilla ocupa una casilla. Cada corte da «yield» unidades, a
// «sell» monedas cada una. El rendimiento total incluye los rebrotes.
export const crops={
 beans:     {name:'Habas',     price:5, days:3,harvests:1,regrow:0,yield:5,sell:5},
 lettuce:   {name:'Lechuga',   price:6, days:4,harvests:1,regrow:0,yield:1,sell:36},
 cucumber:  {name:'Pepino',    price:8, days:4,harvests:2,regrow:2,yield:2,sell:14},
 potato:    {name:'Patata',    price:9, days:5,harvests:1,regrow:0,yield:6,sell:10},
 zucchini:  {name:'Calabacín', price:10,days:5,harvests:2,regrow:2,yield:2,sell:20},
 tomato:    {name:'Tomate',    price:12,days:5,harvests:3,regrow:2,yield:3,sell:12},
 melon:     {name:'Melón',     price:14,days:7,harvests:1,regrow:0,yield:1,sell:126},
 watermelon:{name:'Sandía',    price:15,days:7,harvests:1,regrow:0,yield:1,sell:150}
}

export const flowMs=30000
export const waterUntil=farm=>farm.water?farm.water.start+farm.water.path.length*flowMs:0
const calendar=new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',day:'numeric',month:'numeric',year:'numeric'})
// Numerar las fechas locales evita sumar o perder un día al cambiar la hora.
export function dayAt(now){
 const [d,m,y]=calendar.format(now).split('/').map(Number)
 return Date.UTC(y,m-1,d)/86400000
}
export function needed(cell){
 if(cell?.type!=='crop')return 0
 const crop=crops[cell.crop]
 return cell.harvests?crop.regrow:crop.days
}
export const ready=cell=>cell?.type==='crop'&&cell.growth>=needed(cell)

function grow(cells,i,day){
 const cell=cells[i]
 if(cell?.type!=='crop')return
 // Solo cuentan días enteros sin agua desde el último riego o la siembra.
 if(day-(cell.watered??cell.day)>3){
  cells[i]={type:'dry'}
  return
 }
 // El riego de hoy suma al cambiar de fecha. Si se tarda en cosechar
 // una mata ya madura, no acumula días a cuenta del siguiente corte.
 if(cell.watered!==null&&cell.watered>=cell.day&&cell.watered<day){
  cell.growth=Math.min(needed(cell),cell.growth+1)
  cell.day=cell.watered+1
 }
}

function adjacent(plot,i){
 const {cols}=plot,neighbors=[i-cols,i+cols]
 if(i%cols>0)neighbors.push(i-1)
 if(i%cols<cols-1)neighbors.push(i+1)
 return neighbors.filter(n=>validCell(plot,n))
}

// Reproduce los pasos pendientes según su hora real, aunque la reguera
// cruzara la medianoche con su dueño desconectado. No necesita temporizador.
export function advanceFarm(plot,farm,now){
 const {cells,water}=farm,day=dayAt(now)
 let changed=false
 if(water){
  const end=Math.min(water.path.length,Math.floor((now-water.start)/flowMs))
  while(water.cursor<end){
   const i=water.path[water.cursor++]
   const wetDay=dayAt(water.start+water.cursor*flowMs)
   for(const n of adjacent(plot,i)){
    grow(cells,n,wetDay)
    if(cells[n]?.type==='crop')cells[n].watered=wetDay
   }
   changed=true
  }
  if(end===water.path.length)farm.water=null
 }
 if(farm.day!==day){
  for(const i in cells)grow(cells,i,day)
  farm.day=day
  changed=true
 }
 return changed
}

// Incluye la casilla propuesta antes de cavarla. Una reguera es un
// camino sin bifurcaciones. Desde la boca, el recorrido da el orden de riego.
function trace(plot,cells,index){
 const path=[index],seen=new Set(path)
 let mouths=0,edges=0
 for(const i of path){
  const links=adjacent(plot,i).filter(n=>n===index||cells[n]?.type==='ditch')
  if(i%plot.cols===0&&++mouths>1)return {error:'Deja una separación entre las bocas del río.'}
  if(links.length>(i%plot.cols===0?1:2))return {error:'Una reguera no puede dividirse en dos.'}
  edges+=links.length
  for(const n of links)if(!seen.has(n)){
   seen.add(n)
   path.push(n)
  }
 }
 if(edges/2>=path.length)return {error:'La reguera no puede formar un circuito cerrado.'}
 return {path}
}

// El servidor aporta el inventario de la cuenta y la hora. Desde el
// cliente solo se eligen la acción, la casilla y, al sembrar, el cultivo.
export function workFarm(plot,farm,inventory,request,now){
 advanceFarm(plot,farm,now)
 const {action,index,crop}=request??{}
 if(action==='close'){
  if(!farm.water)return 'No hay ninguna reguera abierta.'
  farm.water=null
  return null
 }
 if(!validCell(plot,index))return 'Esa casilla queda fuera de la parcela.'
 if(furnitureAt(plot,farm,index))return 'Hay un mueble en esa casilla.'
 const {cells}=farm,cell=cells[index],{tools:owned,seeds,produce}=inventory
 switch(action){
  case 'till':
   if(!owned.hoe)return 'Necesitas una azada.'
   if(cell&&cell.type!=='dry')return 'Labra una casilla libre o con una mata seca.'
   cells[index]={type:'soil'}
   break
  case 'sow':
   if(cell?.type!=='soil')return 'Primero labra la tierra con la azada.'
   if(typeof crop!=='string'||!Object.hasOwn(crops,crop))return 'Elige una semilla.'
   if(!(seeds[crop]>0))return 'No te quedan semillas de ese cultivo.'
   seeds[crop]--
   cells[index]={type:'crop',crop,growth:0,harvests:0,watered:null,day:farm.day}
   break
  case 'water':
   if(!owned.can)return 'Necesitas una regadera.'
   if(cell?.type!=='crop')return 'Elige una mata para regarla.'
   if(cell.watered===farm.day)return 'Esta mata ya tiene agua para hoy.'
   cell.watered=farm.day
   break
  case 'uproot':
  case 'harvest':{
   if(!owned.sickle)return 'Necesitas una hoz.'
   if(action==='uproot'){
    if(cell?.type!=='crop')return 'Elige una mata para retirarla.'
    if(ready(cell))return 'Esta mata ya está madura. Puedes cosecharla.'
    delete cells[index]
    break
   }
   if(!ready(cell))return 'Aún no puedes cosechar esta casilla.'
   const spec=crops[cell.crop]
   produce[cell.crop]=(produce[cell.crop]??0)+spec.yield
   if(++cell.harvests===spec.harvests)delete cells[index]
   else cell.growth=0
   break
  }
  case 'dig':
  case 'fill':{
   if(!owned.shovel)return 'Necesitas una pala.'
   if(farm.water)return 'Cierra la reguera antes de usar la pala.'
   if(action==='fill'){
    if(cell?.type!=='ditch')return 'Elige una casilla de reguera para taparla.'
    delete cells[index]
    break
   }
   if(cell?.type==='crop'||cell?.type==='ditch')return 'Esta casilla ya está ocupada.'
   const {error}=trace(plot,cells,index)
   if(error)return error
   cells[index]={type:'ditch'}
   break
  }
  case 'open':{
   if(farm.water)return 'Ya hay una reguera abierta.'
   if(cell?.type!=='ditch'||index%plot.cols!==0)return 'Abre la reguera por la casilla que toca el río.'
   const {path,error}=trace(plot,cells,index)
   if(error)return error
   farm.water={start:now,path,cursor:0}
   break
  }
  default:return 'Elige una tarea de la huerta.'
 }
 return null
}
