// Parcela 35, tramo 15 → 16. Desde la calle, X a la derecha y fondo en Z negativa.
export const barPlot=35,barFloor=24.243
export const bartenderName='Tabernero'
export const barTables=[-2.03,-4.16,-6.27],barDrinkers=[-2.28,-4.85]
export const barPatrol=[-5.73,-6.56]
export const boardX=4.86,barRight=6.64
const ax=6.7,az=-1055.33,bx=13.11,bz=-1051.08
const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length
const x0=(ax+bx)/2,z0=(az+bz)/2
export const barYaw=Math.atan2(-dz,dx)
export function barPoint(x,z){
 return {x:x0+x*dx-z*dz,y:barFloor,z:z0+x*dz+z*dx,yaw:barYaw}
}
export function barLocal(p){
 const x=p.x-x0,z=p.z-z0
 return {x:x*dx+z*dz,z:z*dx-x*dz}
}
// La puerta y el cartel siguen en su sitio. La nueva esquina ocupa tres
// metros de la antigua tapia, dejando un muro de veinte centímetros.
const corner=barPoint(barRight+.20,0)
export const barCorner=[corner.x,corner.z],barDoorOffset=length/2
export const doorHalf=.786,doorHeight=2.344
export const barWindows=[1.315-barDoorOffset,2.42,barRight+.20-1.42]
export const sill=1.036,windowHeight=1.247,windowWidth=1.512

// La caliza de la calle y el revestimiento interior tienen espesores
// y alturas diferentes, pero comparten exactamente los cuatro huecos.
export function* barFrontPanels(left,right,bottom,top){
 const half=windowWidth/2
 const panes=barWindows.map(x=>[x-half,x+half,sill,sill+windowHeight])
 panes.splice(1,0,[-doorHalf,doorHalf,0,doorHeight])
 for(const [a,b,base,lintel] of panes){
  yield [left,a,bottom,top]
  if(base>bottom)yield [a,b,bottom,base]
  yield [a,b,lintel,top]
  left=b
 }
 yield [left,right,bottom,top]
}

const near=(x,z)=>Math.abs(x-x0)<10&&Math.abs(z-z0)<9
const left=-3.64,back=-7.50,front=-.15,ceiling=2.96
function within(x,z){
 return z>=back&&z<0&&(z>front?Math.abs(x)<=doorHalf:x>=left&&x<=barRight)
}
export function insideBar(p){
 if(!p||!near(p.x,p.z)||p.vehicle||p.deck!=null||p.y!=null&&(p.y<barFloor-.45||p.y>barFloor+ceiling))return false
 const {x,z}=barLocal(p)
 return within(x,z)
}

// Cada modo concede un pase durante el encargo y lo conserva tras la entrega.
export const barUnlocked=p=>p?.barAccess===true&&!p.team&&!p.barTrapped
export function barLockedNotice(p){
 if(!p||!near(p.x,p.z)||p.dead||p.bot||p.car||p.vehicle||p.deck!=null||barUnlocked(p))return ''
 if(p.y!=null&&(p.y<barFloor-.75||p.y>barFloor+1.6))return ''
 const {x,z}=barLocal(p)
 return Math.abs(x)<1.12&&z>=0&&z<=1.65?'Completa antes la misión «No sirve cualquier vino»':''
}

// La puerta del segundo salón forma parte de la pared del fondo.
const fixtures=[
 [left,-.92,-6.8,-.9], // barra
 ...barDrinkers.map(z=>[-.84,-.32,z-.24,z+.24]),
 ...barTables.map(z=>[.8,2.9,z-.55,z+.55]), // mesas y sillas
 [1.63,2.09,barTables[0]+.55,barTables[0]+1.07],
 ...barTables.flatMap(z=>[
  [boardX-1.07,boardX+1.07,z-.55,z+.55],
  [boardX-.25,boardX+.25,z-1.06,z+1.06]
 ]),
 [5.9,barRight,-1.2,front],[5.87,barRight,-5.46,-4.54],[6,barRight,back,-6.75]
]
export function barPassage(p,x,z,r){
 if(!near(x,z)||p.bot||p.vehicle||p.car||p.deck!=null)return false
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(v<back+r||v>r||u<left+r||u>barRight-r)return false
 if(!barUnlocked(p)){
  // Durante la primera visita se puede recorrer el salón pero no salir.
  if(v>front-r||!insideBar(p))return false
 }else if(v>front-r&&Math.abs(u)>doorHalf-r)return false
 if(p.barGuards&&barPatrol.some(z=>Math.hypot(u+.52,v-z)<r+.24))return false
 for(const [a,b,c,d] of fixtures){
  const across=Math.max(0,a-u,u-b),along=Math.max(0,c-v,v-d)
  if(across*across+along*along<r*r)return false
 }
 return true
}
export function barY(x,z){
 if(near(x,z)&&within((x-x0)*dx+(z-z0)*dz,(z-z0)*dx-(x-x0)*dz))return barFloor
}
export function barCeiling(p){
 if(!insideBar(p))return Infinity
 return barLocal(p).z>-.48?doorHeight:ceiling
}
