// El alto de la Bolea. Unidades en metros. Las dos aceras siguen una
// misma alineación para que el plano y las lindes coincidan a cada lado.
export const rate=40
export const roadWidth=6
export const boleaRoad=[[35.41,-724.1],[26.2,-720.83],[12.17,-717.45],[-15.34,-716.98],
 [-64.78,-731.38],[-95.08,-744.39],[-116.94,-758.29],[-125.34,-764.32]]
export const westRoad=[[-211.21,-655.23],[-186.63,-695.54],[-169.39,-718.41]]
const s=.222,c=Math.sqrt(1-s*s)
const point=(u,v=0)=>[-161+c*u-s*v,-694+s*u+c*v]
const [x,z]=point(183)
export const boleaTurn={x,z,r:8}
export const boleaStreets=[
 [westRoad[1],point(0),[x,z]],
 [[-70,-733.62],[-70,-708],point(86,-23),point(86)]
]

// Frente y fondo de las dos hileras. El hueco central de diez metros
// reserva la entrada desde la Bolea y ambas bandas peatonales.
const rows=[[16,24,21],[17,25,22],[15,22,19],[16,23,26],[17,26,24],
 [17,22,25],[16,22,20],[15,20,24],[17,24,26],[18,26,27]]
export const boleaPlots=[]
let start=0
for(const [i,[width,north,south]] of rows.entries()){
 if(i===5)start+=10
 for(const sign of [-1,1]){
  const depth=sign<0?north:south,area=width*depth
  const side=(u,d)=>point(start+u,sign*(4+d))
  boleaPlots.push({
   id:'B'+String(boleaPlots.length+1).padStart(2,'0'),width,depth,area,price:area*rate,
   pts:[side(0,0),side(width,0),side(width,depth),side(0,depth)],
   center:side(width/2,depth/2),entry:side(width/2,0),
   sign:{at:side(width/2-sign*4.6,.9),dx:-sign*c,dz:-sign*s}
  })
 }
 start+=width
}

// Los carteles quedan a un lado de los cinco metros libres de entrada.
export const boleaBoards=boleaPlots.map(p=>p.sign)
export const boardEdges=boleaBoards.map(({at:[x,z],dx,dz})=>
 [[x-.96*dx,z-.96*dz],[x+.96*dx,z+.96*dz]])

export function paintBoleaRoads(g,fill,edge){
 g.save()
 g.lineJoin=g.lineCap='round'
 for(const [color,margin] of [[edge,1],[fill,0]]){
  g.lineWidth=roadWidth+margin*2
  g.strokeStyle=g.fillStyle=color
  for(const pts of boleaStreets){
   g.beginPath()
   for(const [a,b] of pts)g.lineTo(a,b)
   g.stroke()
  }
  g.beginPath()
  g.arc(x,z,boleaTurn.r+margin,0,Math.PI*2)
  g.fill()
 }
 g.restore()
}
