import {face,frame,lod,tint} from './geometry.js'
import {ground} from './world.js'
import {anexoPts,anexoTop} from './shared/anexoMunicipal.js'

const white=0xfaf9f5,metal=0x323535,stone=0xbcb7ae
const low=29.8,top=anexoTop-.075

// Coordenadas en metros desde la esquina y alturas absolutas.
function wall([x,z],[X,Z]){
 const w=Math.hypot(X-x,Z-z)
 const f=frame(x,0,z,(X-x)/w,(Z-z)/w)
 const paint=(l,r,b,t)=>f.plane((l+r)/2,(b+t)/2,0,r-l,t-b,white,'plaster',3.3)
 const pier=(l,r)=>{
  paint(l,r,low,top)
  f.plane((l+r)/2,(low+31.19)/2,.009,r-l,31.19-low,stone,'plaster',2)
 }
 lod(5)
 f.box(w/2,top+.0375,0,w,.075,.106,0xe3e0d8)
 f.box(w/2,top-.028,0,w,.056,.04,0xbfb9af)
 return {...f,w,paint,pier}
}

function passage(f){
 const {w,pt,plane,box,rod,pier,paint}=f
 // Los umbrales se escalonan con la rasante del paso.
 pier(0,.35)
 pier(2.7,3.38)
 pier(4.41,w)
 for(const [l,r,h,gate] of [[.35,2.7,2.45,true],[3.38,4.41,2.19,false]]){
  const u=(l+r)/2,d=r-l,[x,,z]=pt(r,0,0),b=ground(x,z)+.02
  paint(l,r,low,b)
  paint(l,r,b+h,top)
  box(u,b-.051,-.04,d,.102,.206,stone)
  plane(u,b+h/2,-.134,d,h,0x151819)
  plane(u,b+h/2,-.122,d-.085,h-.094,metal,gate?'sheetMetal':'std',1.8)
  for(const a of [l,r])box(a,b+h/2,-.065,.024,h,.13,0xcac9c5)
  box(u,b+h,-.065,d,.032,.13,0xbdb9b2)
  lod(0)
  if(gate)box(u,b+h/2,-.096,.037,h,.035,0x252928)
  else{
   box(l+.13,b+1.02,-.102,.045,.18,.033,0x909597)
   rod(l+.13,b+1.06,-.063,l+.26,b+1.06,-.063,.014,0xc5c6c6)
  }
  lod(5)
 }
 // Placa junto al portón. Usa el mismo escudo que el reloj de la plaza.
 lod(0)
 box(3.04,32.49,.033,.405,.566,.052,0xe8e8e4)
 plane(3.04,32.59,.061,.132,.178,0xffffff,'shield')
 plane(3.04,32.383,.061,.323,.161,0xffffff,'ayun')
 plane(3.04,32.233,.061,.402,.043,0x24476d)
}

function terrace(f){
 const {w,pt,plane,box,rod,pier,paint}=f
 const l=1.38,r=w-.59,m=(l+r)/2,sill=34.42,head=36.32,depth=1.24
 pier(0,l)
 pier(r,w)
 paint(l,r,low,sill)
 paint(l,r,head,top)
 plane(m,(low+31.19)/2,.009,r-l,31.19-low,stone,'plaster',2)
 // Logia retranqueada con peto de obra y puerta de cristal en sombra.
 const floor=sill-.93
 for(const u of [l,r])face([pt(u,floor,0),pt(u,floor,-depth),pt(u,head,-depth),pt(u,head,0)],0xd3cfc6)
 for(const h of [head,floor])face([pt(l,h,0),pt(r,h,0),pt(r,h,-depth),pt(l,h,-depth)],0xc3bcb0)
 plane(m,(floor+head)/2,-depth,r-l,head-floor,0xded7ce,'plaster',3.3)
 box(m,sill-.47,-.078,r-l,.94,.146,white)
 box(m,sill,-.073,r-l,.055,.235,stone)
 const door=m-.32
 plane(door,floor+1.08,-depth+.01,1.02,2.16,metal)
 plane(door,floor+1.08,-depth+.024,.898,2.04,0x65727a)
 lod(0)
 box(door+.375,floor+1.13,-depth+.06,.045,.155,.05,metal)
 rod(door+.375,floor+1.17,-depth+.113,door+.235,floor+1.17,-depth+.113,.015,metal)
 rod(.29,30.23,.084,.29,top-.18,.084,.052,tint(stone,1.09))
 for(const h of [30.74,32.56,34.49,36.57])rod(.29,h,.084,.29,h+.064,.084,.058,0x989690)
}

export function anexoMunicipal(){
 const [a,,c,d]=anexoPts
 passage(wall(d,a))
 terrace(wall(c,d))
 lod(5)
 face(anexoPts.map(([x,z])=>[x,top,z]),0xbcb9b3,'plaster',[0,0,2,0,2,1.5,0,1.5])
 lod(0)
}
