import {cabinPass} from './cabin.js'
import {coopPass} from './coop.js'

// El camino sube hacia -Z. Las filas avanzan al sur y cada columna
// avanza desde el río (0) hacia la puerta. Las coordenadas de las
// lindes, el plano del tablón y las casillas salen del mismo catastro.
export const vegaEntry={x:4000,y:0,z:-4000,yaw:0}
export const cellSize=2.5
export const frontage=vegaEntry.x-5
export const plots=[],groves=[]
export const groveFenceLength=2
const treeSpacing=5.5
export const plotLimit=2
export const roadEdge=z=>vegaEntry.x+4.4+1.12*Math.sin(z*.067)+.45*Math.sin(z*.12)
export const hillStart=vegaEntry.x+4.4-1.12-.45

// Ancho, fondo y dos recortes opcionales al lado del camino. Las
// choperas separan los pagos sin consumir números de parcela.
const strips=[
 [25,16], [28,20,8,4], [30,24,4,6,4,6], [30,32], 'chopos',
 [32,30,0,0,6,8], [34,32,8,4], [32,38,4,4], [30,16], [28,16,4,6,4,4], 'chopos',
 [26,16,4,4], [26,20], [28,24,0,0,8,6], [30,28,8,6,8,3], [32,32], 'chopos',
 [32,24,6,8], [30,20,0,0,4,8], [28,20], [26,20,6,4,6,4], 'chopos',
 [25,16], [28,22,6,4]
]
let end=vegaEntry.z-4,nextTree=0
for(const strip of strips){
 if(strip==='chopos'){
  const grove={x:frontage-70,z:end-31,width:70,depth:31,gateZ:end-15.5,trees:[]}
  // El mismo marco de plantación para la colisión, el hacha y las copas.
  for(let z=grove.z+3;z<end;z+=treeSpacing)for(let x=grove.x+3;x<frontage-1;x+=treeSpacing){
   grove.trees.push({id:nextTree++,x,y:0,z})
  }
  grove.columns=grove.trees.findIndex(t=>t.z!==grove.trees[0].z)
  groves.push(grove)
  end-=37
  continue
 }
 const [cols,rows,n=0,a=0,s=0,b=0]=strip
 const x=frontage-cols*cellSize,z=end-rows*cellSize,center=z+(n+rows-s)*cellSize/2
 const widths=Array.from({length:rows},(_,j)=>cols-(j<n?a:j>=rows-s?b:0))
 const area=widths.reduce((sum,w)=>sum+w,0)*cellSize**2
 const outline=[[0,0],[cols-a,0]]
 if(n)outline.push([cols-a,n],[cols,n])
 if(s)outline.push([cols,rows-s],[cols-b,rows-s])
 outline.push([cols-b,rows],[0,rows])
 const id='V'+String(plots.length+1).padStart(2,'0')
 plots.push({id,x,z,cols,rows,widths,outline,area,price:area/10,
  gate:{x:frontage+1.5,z:center},inside:{x:frontage-2,z:center}})
 end=z-6
}
export const vegaEnd=end

// Gateras de la cerca. Una da al camino en cada huerta. Entre huertas
// contiguas hay dos enfrentadas, sin atravesar las choperas ni el río.
export const wildlifePassages=[]
for(const [i,plot] of plots.entries()){
 wildlifePassages.push({plot,x:frontage,z:plot.gate.z+5,road:true})
 const next=plots[i+1]
 if(!next)continue
 const z=next.z+next.rows*cellSize
 if(plot.z-z>6)continue
 const x=frontage-32-(i%3)*4
 const opposite={plot:next,x,z}
 wildlifePassages.push({plot,x,z:plot.z,opposite},opposite)
}

// Nueve portillos en el desmonte, unidos por una vereda alta. Sus ejes
// sirven también al mapa, las huellas en la tierra y las rutas de la fauna.
export const trailHeads=plots.filter((_,i)=>[0,3,5,7,9,12,14,17,19].includes(i)).map(p=>p.gate.z)
export function trailZ(head,x){
 const t=x-vegaEntry.x
 return head+(Math.sin(head)<0?-1:1)*(.36*t+2.7*Math.sin(t*.185))
}
export const ridgeX=z=>vegaEntry.x+28.5+2.2*Math.sin(z*.072)+.63*Math.sin(z*.157)
export function trailGap(x,z){
 let gap=Infinity
 for(const head of trailHeads)if(Math.abs(z-head)<32)gap=Math.abs(z-trailZ(head,x))
 return gap
}
export function trailDistance(x,z){
 const ridge=ridgeX(z)
 return Math.min(Math.abs(x-ridge),x<ridge+1?trailGap(x,z):Infinity)
}
export const mountainEdge=z=>vegaEntry.x+44+3.1*Math.sin(z*.068)+1.4*Math.cos(z*.135)
const ends=z=>Math.max(0,z-vegaEntry.z+8,vegaEnd+12-z)
// Trazado de tierra de la vereda y sus nueve accesos.
export function onVegaTrack(x,z){
 return x<=roadEdge(z)||(!ends(z)&&x<=mountainEdge(z)&&trailDistance(x,z)<=3.6)
}
// A pie o sobre ruedas se sube por los portillos. Por encima del talud
// se puede dejar la pista hasta el borde del monte.
export function onVegaGround(x,z){
 const rise=x-roadEdge(z)
 return rise<=0||!ends(z)&&x<=mountainEdge(z)&&(rise>=6||trailGap(x,z)<=4)
}
function smooth(a,b,n){
 const t=Math.max(0,Math.min(1,(n-a)/(b-a)))
 return t*t*(3-2*t)
}
export function vegaHeight(x,z){
 if(x<=hillStart)return 0
 const d=x-roadEdge(z)
 if(d<=0)return 0
 const pass=1-smooth(3,13,trailGap(x,z))
 // En los portillos el desnivel del talud se distribuye hasta la vereda.
 const rise=4.2*((1-pass)*smooth(0,6,d)+pass*smooth(0,23,d))
 const folds=.19+.042*Math.sin(z*.044)+.018*Math.cos(z*.13+d*.13)
 const rim=Math.max(0,x-mountainEdge(z),ends(z)*smooth(0,8,d))
 return rise+Math.min(d,180)*folds+Math.min(9,rim)*1.21+Math.max(0,rim-9)*.13
}

// Misma normal para el modelo y para transformar los rayos a sus ejes.
export function vegaNormal(x,z){
 const dx=vegaHeight(x-.4,z)-vegaHeight(x+.4,z)
 const dz=vegaHeight(x,z-.4)-vegaHeight(x,z+.4)
 const len=Math.hypot(dx,.8,dz)
 return {x:dx/len,y:.8/len,z:dz/len}
}

export function validCell(plot,i){
 if(!Number.isInteger(i)||i<0||i>=plot.rows*plot.cols)return false
 return i%plot.cols<(plot.widths?.[Math.floor(i/plot.cols)]??plot.cols)
}

export function inVega(x,z){
 return x>frontage-150&&x<vegaEntry.x+60&&z>vegaEnd-60&&z<vegaEntry.z+60
}

function stripAt(z){
 return plots.find(p=>z>=p.z&&z<p.z+p.rows*cellSize)
}

function inside(plot,x,z){
 return x>=plot.x&&x<plot.x+cellSize*plot.widths[Math.floor((z-plot.z)/cellSize)]
}

export function plotAt(x,z){
 if(x>=frontage||!inVega(x,z))return
 const plot=stripAt(z)
 if(plot&&inside(plot,x,z))return plot
}

export const gateWidth=3
const margin=.36
export function accessibleGrove(x,z,dx,dz,fromX=x){
 const grove=groves.find(g=>z-dz>=g.z&&z+dz<=g.z+g.depth)
 if(!grove||x-dx<grove.x)return
 if(Math.max(fromX,x)+dx<frontage||Math.abs(z-grove.gateZ)+dz<grove.depth/2-groveFenceLength)return grove
}
export function canMoveVega(p,x,z){
 if(!inVega(p.x,p.z)||p.team||p.vehicle||z<vegaEnd||z>vegaEntry.z+5||!onVegaGround(x,z))return false
 const alongRoad=x>=frontage+margin
 if(alongRoad&&p.x>=frontage-margin)return true
 // Prácticas con Axel en el recodo al sur de V01. Se puede salir del
 // recodo aunque se cancele la misión y se retire el gallinero.
 if(z>=vegaEntry.z-4+margin&&x>=frontage-9){
  const demo=p.woodRun?.kind==='hens'&&p.woodRun.demo
  if(demo)return coopPass(p,demo,x,z,margin)
  if(p.x<frontage+margin&&p.x>=frontage-9&&p.z>=vegaEntry.z-4+margin)return true
 }
 const plot=stripAt(z)
 if(!plot){
  const grove=accessibleGrove(x,z,margin,margin,p.x)
  if(!grove)return false
  // El tocón queda durante el rebrote. En el marco regular de la chopera
  // solo el tronco de la fila y columna más próximas puede cerrar el paso.
  const first=grove.trees[0]
  const col=Math.round((x-first.x)/treeSpacing),row=Math.round((z-first.z)/treeSpacing)
  const t=grove.trees[row*grove.columns+col]
  return !t||(t.x-x)**2+(t.z-z)**2>=.54**2
 }
 const gate=Math.abs(z-plot.gate.z)<gateWidth/2-margin
 if(!cabinPass(p,p.cabins?.[plot.id],x,z,margin))return false
 // Solo la puerta interrumpe la valla. Incluye saltos y las pruebas
 // de apoyo de los pies al tumbarse junto a una esquina.
 if(x>=frontage-margin||p.x>=frontage-margin)return gate&&x>=plot.x+margin
 return x>=plot.x+margin&&inside(plot,x+margin,z-margin)&&inside(plot,x+margin,z+margin)
}
