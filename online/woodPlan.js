import {cellSize,validCell} from '../shared/vega.js'
import {furniture,footprint,nearFurniture,placementError} from '../shared/woodStore.js'
import {facing,footprintSize} from '../shared/furniture.js'

function distance(p,plot,i){
 return Math.hypot(plot.x+(i%plot.cols+.5)*cellSize-p.x,plot.z+(Math.floor(i/plot.cols)+.5)*cellSize-p.z)
}

export function nearbyPieces(p,plot,farm){
 const result=[]
 for(const piece of farm?.furniture??[]){
  if(piece.kind==='cabin'||piece.kind==='coop'||!nearFurniture(p,plot,piece))continue
  const d=Math.min(...footprint(plot,piece.kind,piece.cell,piece.rot).map(i=>distance(p,plot,i)))
  result.push({...piece,d})
 }
 return result.sort((a,b)=>a.d-b.d)
}

// El plano y el servidor usan la misma esquina (noroeste) y las mismas
// lindes. Al trasladar un mueble solo queda libre su propia superficie.
export function placementPlan(plot,farm,kind,source=null,anchor=0){
 const plan={kind,canTurn:!furniture[kind].indoor}
 const land=source?{...farm,furniture:farm.furniture.filter(f=>f.cell!==source.cell)}:farm
 function select(x,z,rot){
  const cell=z*plot.cols+x
  if(!Number.isInteger(x)||!Number.isInteger(z)||x<0||x>=plot.cols||!validCell(plot,cell))return false
  const {cols:w,rows:h}=footprintSize(kind,rot)
  Object.assign(plan,{x,z,cell,rot,w,h,
   error:placementError(plot,land,kind,cell,rot)})
  return true
 }
 plan.choose=(x,z)=>select(x,z,plan.rot)
 plan.move=(dx,dz)=>select(plan.x+dx,plan.z+dz,plan.rot)
 plan.turn=()=>plan.canTurn&&select(plan.x,plan.z,(plan.rot+1)%4)
 const cell=source?.cell??anchor
 select(cell%plot.cols,Math.floor(cell/plot.cols),source?.rot??0)
 return plan
}

// El plano y la vista previa giran alrededor del centro de la nueva huella.
const entrance='<path d="M1.79 4.12 2.5 3.36l.71 .76h-.38v.73h-.66v-.73Z" fill="#fff5c9" stroke="#1b302e" stroke-width=".14"/>'
const cabinRoof='<path d="M.36 .36h4.28v3.96H.36z" fill="#44766b"/>'+
 '<path d="M2.5 .36h2.14v3.96H2.5z" fill="#24453f"/>'+
 '<path d="M.36 1.24h4.28M.36 2.16h4.28M.36 3.08h4.28M2.5 .36v3.6" stroke="#80ab95" stroke-width=".14"/>'+
 '<path d="M.36 3.85h4.28v.63H.36z" fill="#603821"/>'+
 '<rect x="3.24" y="1.45" width=".68" height=".64" fill="#603821" stroke="#e0b899" stroke-width=".18"/>'+entrance

const coopDoor='<g transform="translate(-.625 -.23) scale(.65)">'+entrance+'</g>'
const coopRoof='<path d="M.12 .14h1.76v1.25H.12z" fill="#b34f31"/>'+
 '<path d="M1 .14h.88v1.25H1z" fill="#763324"/>'+
 '<path d="M1 .14v1.25M.12 1.39v1.44h.42m1.34-1.44v1.44h-.42" stroke="#573523" stroke-width=".13" fill="none"/>'+coopDoor

const roofs={
 cabin:cabinRoof,coop:coopRoof,
 aviary:'<path fill="#174941" d="M.1 .7.42.36Q.5 .02 .76 .2L.92 .31.77 .36Q.71 .7 .35 .63Z"/>'+
  '<circle cx=".64" cy=".27" r=".055" fill="#ffe292"/><path d="M.15 .8h.7" stroke="#86411c" stroke-width=".12"/>',
 rack:'<path d="M.23 .31h.54M.23 .5h.54M.23 .69h.54" stroke="#674222" stroke-width=".11"/>',
 armory:'<path d="M.32 .43V.34a.18 .18 0 0 1 .36 0v.09" fill="none" stroke="#17282b" stroke-width=".1"/>'+
  '<rect x=".18" y=".39" width=".64" height=".45" rx=".07" fill="#17282b"/><circle cx=".5" cy=".6" r=".09" fill="#ffdd7d"/>',
 shed:'<path d="M1.5 .08h1.42v5.84H1.5Z" fill="#b7793f"/>'+
  '<path d="M1.5 0v6M.1 1h2.8M.1 2h2.8M.1 3h2.8M.1 4h2.8M.1 5h2.8" stroke="#75411c" stroke-width=".07"/>'
}
function symbol(kind,rot=0,preview=false){
 if(!kind)return ''
 const {cols,rows}=furniture[kind],{cols:w,rows:h}=footprintSize(kind,rot)
 const door=kind==='cabin'?entrance:kind==='coop'?coopDoor:null
 const label=(door?'Entrada ':kind==='aviary'?'Jaulas al ':'Frente al ')+facing[rot]
 const mark=door?'':'<path d="M'+(cols/2-.28)+' '+(rows-.09)+'h.56" stroke="#fff5c9" stroke-width=".12"/>'
 return '<g aria-label="'+label+'" transform="translate('+w/2+' '+h/2+') rotate('+(-90*rot)+') translate('+(-cols/2)+' '+(-rows/2)+')">'+
  (preview&&door?door:roofs[kind])+mark+'</g>'
}

// Un patrón para toda la tierra. Las plantas y los muebles sí se dibujan
// por separado, sin crear un botón por cada una de las más de mil casillas.
export function planImage(plot,farm){
 const shape=plot.outline.map(([x,z])=>x+','+z).join(' ')
 let fields='',buildings=''
 for(const [key,c] of Object.entries(farm.cells)){
  const i=+key
  if(!validCell(plot,i)||!c||c.type==='soil')continue
  fields+='<use href="#'+(c.type==='ditch'?'wdWater':'wdPlant')+'" x="'+i%plot.cols+'" y="'+Math.floor(i/plot.cols)+'"/>'
 }
 for(const f of farm.furniture??[]){
  const spec=furniture[f.kind],{cols:w,rows:h}=footprintSize(f.kind,f.rot)
  const x=f.cell%plot.cols,z=Math.floor(f.cell/plot.cols)
  buildings+='<g data-piece="'+f.cell+'" transform="translate('+x+' '+z+')"><title>'+spec.name+'</title>'+
   '<rect class="wdRoof" x=".02" y=".02" width="'+(w-.04)+'" height="'+(h-.04)+'" rx=".12"/>'+
   symbol(f.kind,f.rot)+'</g>'
 }
 return '<svg class="wdPlot" role="img" aria-label="Plano completo de '+plot.id+', '+plot.cols+' columnas y '+plot.rows+' filas. Norte arriba." viewBox="0 0 '+plot.cols+' '+plot.rows+'">'+
  '<defs><pattern id="wdEarth" width="1" height="1" patternUnits="userSpaceOnUse"><rect x=".03" y=".03" width=".94" height=".94" rx=".07" fill="#916c48"/></pattern>'+
  '<g id="wdWater"><rect width="1" height="1" fill="#4095b9"/><path d="M.15 .5Q.3 .26 .5 .5T.85 .5" fill="none" stroke="#a3e6fb" stroke-width=".085"/></g>'+
  '<g id="wdPlant"><rect width="1" height="1" fill="#416445"/><path fill="#a2d987" d="M.51 .83Q.4 .42 .1 .29Q.09 .78 .51 .83M.45 .73Q.39 .21 .9 .14Q.93 .56 .45 .73"/></g></defs>'+
  '<polygon points="'+shape+'" fill="#473828"/><polygon points="'+shape+'" fill="url(#wdEarth)"/>'+fields+buildings+
  '<g class="wdMark" pointer-events="none"></g></svg>'
}

export function footprintImage(plan){
 const {x,z,w,h,error}=plan
 const color=error?'#ff9379':'#86f5c1'
 let cells=''
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)cells+='<rect x="'+(i+.055)+'" y="'+(j+.055)+'" width=".89" height=".89" fill-opacity=".51"/>'
 const guide=w===1?'<path class="wdGuide" d="M-1.6 .5H-.2M1.2 .5H2.6M.5-1.6V-.2M.5 1.2V2.6" stroke="'+color+'" stroke-width=".15"/>':''
 return '<g transform="translate('+x+' '+z+')" fill="'+color+'">'+guide+cells+
  '<rect x=".04" y=".04" width="'+(w-.08)+'" height="'+(h-.08)+'" stroke="'+color+'" stroke-width=".15" fill="none"/>'+
  '<path d="M.12 .85V.12H.85Z" fill="#fff"/>'+
  symbol(plan.kind,plan.rot,true)+'</g>'
}
