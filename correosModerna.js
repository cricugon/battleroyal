import {addTex,face,grain,lod,tint} from './geometry.js'
import {reveal,tileLip} from './exteriors.js'
import {ground,prng} from './world.js'
import {shade} from './surfaces.js'

const beige=0xe6dacc,graphite=0x5c5b61,taupe=0x8c8177,white=0xf9f8f2,metal=0x42454b
const depth=.157

// Las juntas del aplacado continúan a través de los cambios de color.
addTex('correosPorcelanico',256,256,(g,w,h)=>{
 grain(g,w,h,14,246)
 const r=prng(182)
 for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=32){
  g.fillStyle='rgba(32,27,22,'+r()*.065+')';g.fillRect(x,y,64,32)
  g.fillStyle='#534d413b';g.fillRect(x,y,64,1);g.fillRect(x,y,1,32)
  g.fillStyle='#ffffff92';g.fillRect(x,y+1,64,1)
 }
})

function windowFrame({box,plane},x,y,w,h,closed){
 const panes=w>2?3:2,q=w/panes
 plane(x,y+h/2,.045,w-.02,h-.02,white)
 for(let k=0;k<panes;k++){
  const u=x-w/2+q*(k+.5)
  if(closed<1)plane(u,y+h/2,.056,q-.084,h-.127,white,'glass')
  plane(u,y+h*(1-closed/2),.068,q-.032,h*closed,white,'shutter',1.31)
  if(k)box(u-q/2,y+h/2,.081,.072,h,.05,white,true)
 }
 box(x,y-.027,.119,w+.078,.055,.205,white,true)
 box(x,y+h*(1-closed)+.018,.085,w-.02,.037,.036,0xe2dfd5,true)
}

function entry({box,plane},x,y,w,h){
 // Carpintería negra retranqueada, buzón de acero y portero empotrado.
 plane(x,y+h/2,.045,w-.074,h-.073,0x29292c,'plaster',1.92)
 const u=x-w*.24
 box(u,y+1.25,.069,.31,.44,.037,0x58616a,true)
 plane(u,y+1.393,.092,.259,.022,0x191b1f)
 for(let i=0;i<4;i++)plane(u-.092,y+1.315-i*.066,.092,.02,.027,0x202126)
 box(x+w*.377,y+1.1,.089,.033,.41,.068,0x97928c,true)
 box(x,y-.024,.116,w+.06,.07,.224,0x9c928a,true)
 box(x+w/2+.242,y+1.414,.175,.192,.279,.048,white,true)
 plane(x+w/2+.242,y+1.44,.207,.146,.119,0x8b8782)
 box(x+w/2+.503,y+.385,.171,.318,.378,.037,0xd3c5b5,true)
}

function garage({box,plane},x,y,w,h){
 plane(x,y+h/2,.044,w-.046,h-.088,metal,'plaster',2)
 for(let n=1;n<10;n++){
  plane(x,y+h*n/10,.057,w-.05,.019,0x29292a)
  plane(x,y+h*n/10-.016,.057,w-.05,.012,0x696768)
 }
 box(x,y+h-.056,.085,w,.112,.085,0x2d3035,true)
 for(const s of [-1,1])box(x+s*(w/2-.046),y+h/2,.074,.091,h,.061,0x292b31,true)
}

// Del solar hacia la Fragua. Los dos volúmenes de los extremos tienen
// peto de chapa, y entre ellos corre el alero de teja gris con canalón.
export function moderna(i,j,f,L,H,tile){
 const north=i===182,{pt,box,rod}=f
 const floor=u=>{
  const [x,y,z]=pt(u,0,.18)
  return ground(x,z)-y+.103
 }
 const low=-1.24,high=H+.47
 function panel(a,b,y,t,c){
  if(b<=a||t<=y)return
  const p=(u,v)=>pt(u,v,depth)
  const ratio=v=>v<0?.69:v>H-.21?.88:1
  const color=shade(c,[ratio(y),ratio(y),ratio(t),ratio(t)])
  face([p(a,y),p(b,y),p(b,t),p(a,t)],color,'correosPorcelanico',
   [a,y-H,b,y-H,b,t-H,a,t-H].map(v=>v/3.2))
 }
 function parapet(a,b,c){
  box((a+b)/2,H+.216,.012,b-a,.508,.26,c)
  box((a+b)/2,high,.014,b-a+.057,.058,.332,metal)
 }
 function edge(x,top,c){
  face([pt(x,low,0),pt(x,low,depth),pt(x,top,depth),pt(x,top,0)],c)
 }
 if(j!==0){
  // Testero blanco hacia el solar y chaflán gris en la bocacalle.
  const c=north?white:0x9d9790
  parapet(-L,L,c)
  if(north)f.plane(0,(high+low)/2,depth,L*2,high-low,c,'plaster',2.94)
  else panel(-L,L,low,high,c)
  for(const s of [-1,1])edge(s*L,high,c)
  return true
 }
 const seam=north?-L+5.08:L-5.22
 const start=north?seam:-L,end=north?L:seam,mid=(start+end)/2
 const pipe=seam+(north?.133:-.133)
 const eave=H-.12
 parapet(north?-L:seam,north?seam:L,north?graphite:beige)
 edge(north?-L:L,high,north?graphite:beige)
 edge(north?L:-L,eave,beige)
 box(mid,eave,.146,end-start,.176,.283,white,true)
 box(mid,H-.039,.18,end-start,.069,.308,tint(tile,.66),true)
 rod(start,eave,.372,end,eave,.372,.062,white,8)
 rod(pipe,eave,.374,pipe,eave-.192,.221,.053,white)
 rod(pipe,eave-.192,.221,pipe,floor(pipe)-.17,.221,.053,white)
 lod(1)
 tileLip({pt:(u,y,d)=>pt(mid+u,y,d+.079)},end-start,H,tile,false,prng(i))
 for(let v=floor(pipe)+.32;v<eave-.19;v+=1.17)box(pipe,v,.213,.137,.032,.136,0xb9b7b2,true)
 lod(0)

 // Las jambas ocupan el grosor real del revestimiento. Los huecos se
 // miden desde la acera, que sube más de un metro a lo largo del frente.
 function opening(x,w,y,h,top,c,draw,closed){
  panel(x-w/2,x+w/2,low,y,c)
  panel(x-w/2,x+w/2,y+h,top,c)
  reveal(f,x,y,w,h,depth,.08,c)
  draw(f,x,y,w,h,closed)
 }
 if(north){
  const ledge=floor(-L+2.72)+1.15
  panel(-L,-L+.64,low,high,graphite)
  panel(-L+.64,seam,low,ledge,graphite)
  panel(-L+.64,seam,ledge+1.91,high,graphite)
  panel(-L+.64,-L+1.29,ledge,ledge+1.91,beige)
  panel(-L+1.29,-L+4.43,ledge+1.18,ledge+1.91,beige)
  panel(-L+4.43,seam,ledge,ledge+1.91,beige)
  reveal(f,-L+2.86,ledge,3.14,1.18,depth,.08,beige)
  windowFrame(f,-L+2.86,ledge,3.14,1.18,1)
  const door=-L+11.31,t=floor(door)+2.31
  panel(start,-L+6.46,low,eave,beige)
  opening(-L+7.61,2.3,t-1.34,1.34,eave,beige,windowFrame,.34)
  panel(-L+8.76,door-.82,low,eave,beige)
  panel(door-.82,door-.696,low,eave,taupe)
  opening(door,1.392,floor(door),2.31,eave,beige,entry)
  panel(door+.696,-L+13.41,low,eave,beige)
  opening(-L+14.76,2.7,t-1.34,1.34,eave,beige,windowFrame,.56)
  panel(-L+16.11,end,low,t-1.34,beige)
  panel(-L+16.11,end,t-1.34,t,taupe)
  panel(-L+16.11,end,t,eave,beige)
 }else{
  const sill=floor(-L+2.35)+.92
  panel(start,-L+.58,low,sill,beige)
  panel(start,-L+.58,sill,sill+1.26,taupe)
  panel(start,-L+.58,sill+1.26,eave,beige)
  opening(-L+1.73,2.3,sill,1.26,eave,beige,windowFrame,.81)
  panel(-L+2.88,-L+3.99,low,eave,beige)
  opening(-L+4.68,1.38,sill,1.26,eave,beige,windowFrame,.43)
  panel(-L+5.37,seam,low,eave,beige)
  const x=L-2.61,y=Math.min(floor(x-2.18),floor(x+2.18))-.035
  panel(seam,L,H-.21,high,graphite)
  panel(seam,seam+.416,low,H-.21,beige)
  opening(x,4.388,y,H-.48-y,H-.21,beige,garage)
  panel(L-.416,L,low,H-.21,beige)
 }
 return true
}
