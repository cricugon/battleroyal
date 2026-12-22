import {face,lod,tint,tube} from './geometry.js'
import {prng} from './world.js'
import {wallSkin,baseboard,tileLip,reveal} from './exteriors.js'
import {grate,lip} from './shared/rejaZapateros.js'
import {hip,openEdges,partyEdges,roofY} from './shared/tejadoZapateros.js'

const iron=0x373432,white=0xf8f6ef,grey=0xa9a59d

// Las hileras de cada faldón desaguan hacia su propia calle.
export function tejasZapateros(tiles,tile){
 for(const [i,tri] of tiles.entries()){
  const side=openEdges[i===2?1:0]
  face(tri,tile,'tile',tri.flatMap(([u,,v])=>[side.along(u,v)*.358,-side.gap(u,v)*.36]))
 }
 lod(1)
 const R=prng(224)
 function onRoof(edge,u,d,h){
  const [x,z]=edge.point(u,d)
  return [x,roofY(x,z)+h,z]
 }
 // Cobijas solapadas sobre la limatesa y babero al pie de las medianeras.
 const count=Math.ceil(hip.length/.39)
 for(let i=0;i<count;i++){
  const u=i*hip.length/count
  tube(onRoof(hip,u,0,-.01),onRoof(hip,u+.397,0,-.012),.108,.087,tint(tile,.8+.35*R()),9)
 }
 for(const edge of partyEdges){
  const p=(u,d,h)=>onRoof(edge,u,d,h)
  for(let u=.16;u<edge.length;u+=.36){
   const v=Math.min(u+.358,edge.length)
   face([p(u,-.178,.14),p(v,-.178,.14),p(v,-.27,.006),p(u,-.27,.006)],tint(0x91644e,.72+.25*R()))
  }
 }
 lod(5)
}

function ventana(f,u,top){
 const {spacing,depth}=grate,{plane,box,rod}=f
 const bottom=top-1.49,w=10*spacing
 reveal(f,u,bottom,w,1.49,.112)
 plane(u,top-.747,.047,w-.01,1.47,0xb7b5af,'shutter',1.64)
 box(u,bottom-.043,.104,w+.112,.08,.214,0xcac0ad)
 for(let i=-5;i<=5;i++){
  const a=u+i*spacing
  rod(a,bottom,depth,a,top,depth,i%5===0?.016:.011,iron)
 }
 for(const y of [bottom,top-1.03,top-.34,top]){
  rod(u-w/2-.022,y,depth,u+w/2+.022,y,depth,y===top?.024:.016,iron,9)
  for(const s of [-1,1]){
   const a=u+s*w/2
   rod(a,y,.02,a,y,depth,.016,iron)
   box(a,y,.042,.063,.071,.074,iron)
  }
 }
}

function puerta(f,u,y){
 const {box,plane,rod}=f
 reveal(f,u,y,.82,2.1,.096)
 plane(u,y+1.05,.057,.79,2.074,0xa7a6a1,'sheetMetal',2.03)
 box(u,y-.065,.094,.86,.137,.216,0x985e45)
 box(u-.33,y+1,.091,.045,.171,.033,iron)
 rod(u-.33,y+1.042,.108,u-.33,y+1.042,.158,.018,iron)
 rod(u-.33,y+1.042,.158,u-.192,y+1.042,.158,.016,iron)
}

function cochera(f,L,H,a,b){
 const {plane,box,rod}=f
 const x=-L+2.14,y=Math.min(a,b),h=H-y-.45
 reveal(f,x,y,3.04,h,.134)
 plane(x,y+h/2,.068,3.016,h-.014,0x968f83,'shutter',2.79)
 box(x,y+.043,.091,3.02,.089,.056,0x685f52)
 box(x,y+.81,.096,.144,.049,.043,iron)
 rod(-L+.12,-.15,.083,-L+.12,H-.173,.083,.05,grey)
 rod(-L+.12,H-.173,.083,-L+.12,H-.103,.217,.048,grey)
 rod(-L,H-.124,.221,L,H-.124,.221,.062,grey)
 for(let i=0;i<4;i++)rod(-L+.12,.38+i*.72,.083,-L+.12,.417+i*.72,.083,.056,0x756f69)
}

export function rejaZapateros(j,f,L,H,a,b,tile){
 lod(5)
 wallSkin(f,a,b,H,L,white,'calFina',true)
 lod(0)
 baseboard(f,L,a,b,.795,grey,'plaster')
 f.box(0,H-.105,.092,L*2+.05,.117,.235,white)
 f.box(0,H-.049,.129,L*2+.04,.05,.297,0x965538)
 lod(1)
 tileLip(f,L*2,H-.025,tile,false,prng(224+j))
 lod(0)
 if(j===2)return cochera(f,L,H,a,b)
 ventana(f,-L+grate.u,H+grate.top-lip.top)
 puerta(f,-L+2.235,b+.095)
 const x=L-.126
 f.rod(x,b-.125,.079,x,H-.118,.079,.049,grey)
 for(const h of [.46,1.74,2.78])f.rod(x,h,.079,x,h+.031,.079,.057,0x85796b)
}
