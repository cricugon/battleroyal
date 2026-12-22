import data from '../data.json'
import eaves from '../terrain/eaves.json'

// La medianera del solar acaba en el chaflán del 13. La terraza crema
// que se ve enfrente al entrar desde Mayor pertenece a otra parcela.
const pts=data.houses[152].pts
const [x,z]=pts[10],[X,Z]=pts[11],[a,b]=pts[12]
export const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
export const point=(u,y,d)=>[x+dx*u-dz*d,y,z+dz*u+dx*d]
export const local=(X,Z)=>[(X-x)*dx+(Z-z)*dz,(Z-z)*dx-(X-x)*dz]
export const drum={u:.38,d:.34,r:.31,h:.94,top:31.2}
export const [drumX,,drumZ]=point(drum.u,0,drum.d)
export const balconyY=33.41,soffit=balconyY-.21,eave=eaves[152].eave
export const railingY=balconyY+.93,ceiling=eave-.15
// El vuelo rodea la bajante por el lado del solar. El frente de Zapateros
// sigue a la misma distancia del bidón y de la calzada.
export const wing=-.76
export const corner=[[0,0],[wing,0],[wing,.7],[wing+.23,.93],[2.98,.93],[3.5,.4]]
const [end,depth]=local(a,b)
export const join=[3.5,depth*(3.5-length)/(end-length)]
corner.push(join)
const [left,inside]=local(...pts[9])
export const back=-.66,start=left*back/inside
export const apron=[[0,0],[length,0],join]
const recess=[[start,back],[join[0],back],join]
export const cut=Math.hypot(join[0]-length,join[1])

// El hueco real del balcón sustituye la parte alta de las dos fachadas.
// Los proyectiles y el dibujo usan el mismo forjado, peto y techo.
export function balconyPanels(panel){
 const pt=([u,d],y)=>point(u,y,d)
 function strip(path,low,high,kind){
  for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i]
   panel([pt(a,low),pt(b,low),pt(b,high),pt(a,high)],kind)
  }
 }
 strip(apron,29,soffit,'base')
 strip(recess,balconyY,ceiling,'back')
 strip(corner,soffit,balconyY+.52,'brick')
 strip(corner,balconyY+.52,balconyY+.59,'rim')
 // Abanico desde el quiebro interior, sin cubrir la zona de paso.
 const outline=[...corner,recess[1],recess[0]]
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length]
  for(const [h,kind] of [[soffit,'bottom'],[balconyY,'floor'],[ceiling,'ceiling']]){
   panel([point(1.7,h,.25),pt(a,h),pt(b,h)],kind)
  }
 }
}
