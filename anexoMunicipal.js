import {face,frame,lod,tint,tube} from './geometry.js'
import {ground} from './world.js'
import {anexoPts,anexoTop,azotea,tejadillo,alero} from './shared/anexoMunicipal.js'

const white=0xfaf9f5,metal=0x323535,stone=0xbcb7ae
const low=28.7,top=anexoTop-.075

// Coordenadas en metros desde la esquina y alturas absolutas.
function front([x,z],[X,Z]){
 const w=Math.hypot(X-x,Z-z)
 return {...frame(x,0,z,(X-x)/w,(Z-z)/w),w}
}

function wall(a,b){
 const f=front(a,b),{w}=f
 const paint=(l,r,b,t)=>f.plane((l+r)/2,(b+t)/2,0,r-l,t-b,white,'plaster',1.45)
 const base=(l,r)=>f.plane((l+r)/2,(low+30.96)/2,.009,r-l,30.96-low,0xdedbd4,'plaster',1.8)
 const pier=(l,r)=>{
  paint(l,r,low,top)
  base(l,r)
 }
 lod(5)
 f.box(w/2,top+.0375,0,w,.075,.106,0xe3e0d8)
 f.box(w/2,top-.028,0,w,.056,.04,0xbfb9af)
 return {...f,paint,pier,base}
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
 const l=.52,r=w-.56,m=(l+r)/2,sill=31.51,head=33.92,depth=1.55
 pier(0,l)
 pier(r,w)
 paint(l,r,low,sill)
 paint(l,r,head,top)
 f.base(l,r)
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
 rod(.29,29.4,.084,.29,top-.18,.084,.052,tint(stone,1.09))
 for(const h of [30.74,32.56,34.49,36.57])rod(.29,h,.084,.29,h+.064,.084,.058,0x989690)
}

// Dos rejas altas y un respiradero en el zócalo de la bajada.
function grille({plane,box,rod},u,y,w,h){
 plane(u,y,.02,w+.12,h+.12,0x35312c)
 plane(u,y,.032,w,h,0x827d72,'shutter',1.42)
 box(u,y-h/2-.066,.07,w+.22,.09,.19,stone)
 for(const s of [-1,1]){
  box(u+s*(w/2+.028),y,.065,.057,h+.1,.102,metal)
  box(u,y+s*h*.49,.078,w,.042,.08,metal)
 }
 lod(1)
 const n=Math.ceil(w/.125)
 for(let i=1;i<n;i++){
  const x=u+w*(i/n-.5)
  rod(x,y-h/2,.095,x,y+h/2,.095,.016,metal,5)
 }
 for(const v of [-.29,.29])box(u,y+h*v,.098,w,.033,.036,metal)
 lod(0)
}

function alaBaja(){
 const [[x,,z],a,b]=tejadillo,[X,,Z]=a
 const f=front([x,z],[X,Z]),{w,plane,box,rod}=f
 lod(5)
 plane(w/2,(low+alero)/2,0,w,alero-low,white,'plaster',3.3)
 plane(w/2,(low+31.65)/2,.009,w,31.65-low,stone,'plaster',1.8)
 // La pared del solar sigue la pendiente de las tejas hasta la azotea.
 face([[X,low,Z],[b[0],low,b[2]],b,a],0xefece4,'old',[0,0,1.6,0,1.6,2.1,0,1.8])
 const dx=(X-x)/w,dz=(Z-z)/w
 face(tejadillo,0xd1a181,'tile',tejadillo.flatMap(([u,,v])=>
  [((u-x)*dx+(v-z)*dz)*.55,((v-z)*dx-(u-x)*dz)*.54]))
 tube(a,b,.074,.074,0xb67c59,7)
 // Cornisa escalonada, con el borde de las tejas por encima de la moldura.
 for(const [dy,h,d,c] of [[-.27,.1,.13,0xe2ddd1],[-.16,.14,.24,white],[-.07,.064,.38,0xcac1b2],[0,.079,.43,0x995d40]]){
  box(w/2,alero+dy,.012,w+.06,h,d,c)
 }
 lod(0)
 for(const u of [w*.36,w*.68])grille(f,u,32.98,1.29,1.86)
 grille(f,w*.36,30.74,.94,.62)
 for(let u=.09;u<w;u+=.223)rod(u,alero,.04,u,alero-.038,.274,.062,0xc68a61,7)
}

export function anexoMunicipal(){
 const [plaza,,,join,rear,exit,turn,gate]=anexoPts
 passage(wall(gate,plaza))
 for(const [a,b] of [[join,rear],[exit,turn],[turn,gate]]){
  const side=wall(a,b)
  side.pier(0,side.w)
 }
 terrace(wall(rear,exit))
 lod(5)
 for(const tri of azotea)face(tri.map(([x,,z])=>[x,top,z]),0xd6d2c9,'plaster',tri.flatMap(([x,,z])=>[x/3,z/3]))
 alaBaja()
 lod(0)
}
