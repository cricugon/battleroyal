import {cellSize,validCell} from '../shared/vega.js'
import {furniture,footprint,nearFurniture,nearPlacement,placementError} from '../shared/woodStore.js'

function distance(p,plot,i){
 return Math.hypot(plot.x+(i%plot.cols+.5)*cellSize-p.x,plot.z+(Math.floor(i/plot.cols)+.5)*cellSize-p.z)
}

export function nearbyPieces(p,plot,farm){
 const result=[]
 for(const piece of farm?.furniture??[]){
  if(!nearFurniture(p,plot,piece))continue
  const d=Math.min(...footprint(plot,piece.kind,piece.cell,piece.rot).map(i=>distance(p,plot,i)))
  result.push({...piece,d})
 }
 return result.sort((a,b)=>a.d-b.d)
}

// Recorte alrededor del dueño. Abarca las esquinas a 5 m y las seis
// casillas del lado mayor incluso en las huertas más extensas.
export function placementPlan(p,plot,farm,kind){
 const px=(p.x-plot.x)/cellSize,pz=(p.z-plot.z)/cellSize
 const x0=Math.floor(px)-3,z0=Math.floor(pz)-3
 const spec=furniture[kind],free=[],blocked=[],tiles=[]
 for(let row=0;row<11;row++)for(let col=0;col<11;col++){
  const x=x0+col,z=z0+row,i=z*plot.cols+x
  if(x<0||x>=plot.cols||!validCell(plot,i))continue
  const type=farm.cells?.[i]?.type
  const tile=!type||type==='soil'?'land':type==='ditch'?'water':'crop'
  tiles.push({x:col,z:row,tile})
  if(!nearPlacement(p,plot,i))continue
  for(let rot=0;rot<=(kind==='shed'?1:0);rot++){
   const problem=placementError(plot,farm,kind,i,rot)
   const option={x,z,i,rot,d:distance(p,plot,i)}
   if(problem)blocked.push(option)
   else free.push(option)
  }
 }
 const start=(free.length?free:blocked).sort((a,b)=>a.d-b.d)[0]
 const occupied=new Set((farm.furniture||[]).flatMap(f=>footprint(plot,f.kind,f.cell,f.rot)))
 for(const t of tiles)if(occupied.has((t.z+z0)*plot.cols+t.x+x0))t.tile='built'
 const plan={x0,z0,px:px-x0,pz:pz-z0,tiles,valid:!!free.length}
 function select(x,z,rot){
  const i=z*plot.cols+x
  if(x<0||x>=plot.cols||!nearPlacement(p,plot,i))return false
  Object.assign(plan,{x,z,cell:i,rot,w:rot?spec.rows:spec.cols,h:rot?spec.cols:spec.rows,
   error:placementError(plot,farm,kind,i,rot)})
  return true
 }
 plan.choose=(x,z)=>select(x+x0,z+z0,plan.rot)
 plan.move=(dx,dz)=>select(plan.x+dx,plan.z+dz,plan.rot)
 plan.turn=()=>kind==='shed'&&select(plan.x,plan.z,1-plan.rot)
 select(start.x,start.z,start.rot)
 return plan
}

export function planImage(plan){
 const {tiles,px,pz}=plan
 return '<svg class="wdPlot" role="img" aria-label="Plano de tu parcela. El círculo rodea al jugador. El norte está arriba." viewBox="0 0 11 11">'+
  tiles.map(({x,z,tile})=>'<rect class="'+tile+'" x="'+(x+.035)+'" y="'+(z+.035)+'" width=".93" height=".93" rx=".06"/>').join('')+
  '<circle cx="'+px+'" cy="'+pz+'" r="'+5/cellSize+'" fill="#ffca4222" stroke="#ffda6f" stroke-width=".046" stroke-dasharray=".1 .1"/>'+
  '<g class="wdMark"></g><circle cx="'+px+'" cy="'+pz+'" r=".17" fill="#fff" stroke="#191d23" stroke-width=".072"/></svg>'
}

export function footprintImage(plan){
 const {x,z,x0,z0,w,h,error}=plan
 const color=error?'#ff8b6a':'#77e4b7'
 let cells=''
 for(let i=0;i<w;i++)for(let j=0;j<h;j++)cells+='<rect x="'+(i+.055)+'" y="'+(j+.055)+'" width=".89" height=".89" fill-opacity=".51"/>'
 return '<g transform="translate('+(x-x0)+' '+(z-z0)+')" fill="'+color+'">'+cells+
  '<rect x=".03" y=".03" width="'+(w-.06)+'" height="'+(h-.06)+'" stroke="'+color+'" stroke-width=".096" fill="none"/>'+
  '<path d="M.12 .85V.12H.85Z"/></g>'
}
