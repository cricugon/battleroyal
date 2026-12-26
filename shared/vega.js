// El camino sube hacia -Z. Las filas avanzan al sur y cada columna
// avanza desde el río (0) hacia la puerta. Las coordenadas de las
// lindes, el plano del tablón y las casillas salen del mismo catastro.
export const vegaEntry={x:4000,y:0,z:-4000,yaw:0}
export const cellSize=2.5
export const frontage=vegaEntry.x-5
export const plots=[],groves=[]
export const mountainEdge=z=>vegaEntry.x+4.4+1.12*Math.sin(z*.067)+.45*Math.sin(z*.12)

// Ancho, fondo y dos recortes opcionales al lado del camino. Las
// choperas separan los pagos sin consumir números de parcela.
const strips=[
 [25,16], [28,20,8,4], [30,24,4,6,4,6], [30,32], 'chopos',
 [32,30,0,0,6,8], [34,32,8,4], [32,38,4,4], [30,16], [28,16,4,6,4,4], 'chopos',
 [26,16,4,4], [26,20], [28,24,0,0,8,6], [30,28,8,6,8,3], [32,32], 'chopos',
 [32,24,6,8], [30,20,0,0,4,8], [28,20], [26,20,6,4,6,4], 'chopos',
 [25,16], [28,22,6,4]
]
let end=vegaEntry.z-4
for(const strip of strips){
 if(strip==='chopos'){
  groves.push({x:frontage-70,z:end-31,width:70,depth:31})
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
export function canMoveVega(p,x,z,owned=[]){
 if(!inVega(p.x,p.z)||p.team||p.vehicle||z<vegaEnd||z>vegaEntry.z+5||x>mountainEdge(z))return false
 const alongRoad=x>=frontage+margin
 if(alongRoad&&p.x>=frontage-margin)return true
 const plot=stripAt(z)
 if(!plot||!(owned instanceof Set?owned.has(plot.id):owned.includes(plot.id)))return false
 const gate=Math.abs(z-plot.gate.z)<gateWidth/2-margin
 // Solo la puerta interrumpe la valla. Incluye saltos y las pruebas
 // de apoyo de los pies al tumbarse junto a una esquina.
 if(x>=frontage-margin||p.x>=frontage-margin)return gate&&x>=plot.x+margin
 return x>=plot.x+margin&&inside(plot,x+margin,z-margin)&&inside(plot,x+margin,z+margin)
}
