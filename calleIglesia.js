import {face,lod,tint} from './geometry.js'
import {ground,prng,rand} from './world.js'
import {baseboard,skipFinish,tileLip} from './exteriors.js'
import {aperture,drain,light} from './correos.js'

// El dintel queda a nivel. Las hojas se prolongan por debajo de la acera
// para que la pendiente no deje luz al pie del portón.
export function portadasIglesia(f,len,base,h,c){
 const {box,plane,rod,pt}=f,R=prng(1423)
 const L=len/2,y=base(0),top=y+h,bottom=Math.min(base(-L),base(L))-.11
 const lintel=top-.32,mid=(lintel+bottom)/2,H=lintel-bottom
 box(0,mid,0,len,H,.136,c)
 box(0,top-.19,0,len+.035,.27,.325,0xf5ebd7)
 box(0,top-.101,.032,len+.056,.075,.424,0xfff8ea)
 box(0,top-.055,.035,len+.066,.056,.464,0x904b31)
 lod(0)
 for(const s of [-1,1]){
  box(s*(L-.032),mid,.027,.077,H,.165,0x613823)
  box(s*.021,mid,.081,.036,H,.045,0x6a3924)
 }
 const n=Math.round((L-.105)/.106),pitch=(L-.105)/n
 for(let i=-n;i<n;i++){
  const u=(i+.5)*pitch+Math.sign(i+.5)*.041
  plane(u,mid,.071,pitch-.006,H,tint(c,.83+R()*.33))
  const a=u-pitch/2
  face([pt(a,bottom,.071),pt(a+.019,bottom,.09),pt(a+.019,lintel,.09),pt(a,lintel,.071)],0x71452f)
  face([pt(a+.019,bottom,.09),pt(a+.029,bottom,.071),pt(a+.029,lintel,.071),pt(a+.019,lintel,.09)],0xc08b68)
 }
 box(0,lintel-.032,.08,len,.068,.072,0x603d2a)
 box(0,lintel+.016,.098,len,.064,.148,0xcdbca6)
 lod(1)
 tileLip(f,len,top-.054,0xb85a35,false,R)
 // Postigo en la hoja derecha, con su propio marco y manilla.
 const left=.092,right=1.135,sill=y+.128
 for(const u of [left,right])box(u,sill+1.04,.096,.03,2.08,.031,0x70412a)
 for(const v of [sill,sill+2.08])box((left+right)/2,v,.096,right-left+.03,.034,.031,0x845132)
 for(const v of [.33,1.79])rod(right,sill+v,.123,right,sill+v+.12,.123,.016,0x473329)
 box(left+.076,sill+.96,.113,.055,.162,.024,0x533321)
 rod(left+.076,sill+.995,.115,left+.076,sill+.995,.179,.023,0xd4ac65)
 rod(left+.076,sill+.995,.179,left+.206,sill+.995,.179,.018,0xe5bd73)
 lod(4)
}

// Conservar las secuencias de las demás fachadas y sus aleros.
const draws={141:{9:[38,50],10:[43,57]},144:{8:[60,76]},175:{0:[42,54]}}
function floor(f,u){
 const [x,y,z]=f.pt(u,0,.14)
 return ground(x,z)-y+.11
}
export function calleIglesiaFront(i,j,f,L,H,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 const {box,rod}=f,R=prng(i*31+j)
 const eave=y=>{
  box(0,y-.103,.075,2*L,.148,.23,0xeaddc9,true)
  box(0,y-.04,.133,2*L,.059,.287,0xf7edd9,true)
  lod(1);tileLip(f,2*L,y,tile,false,R);lod(0)
 }
 eave(H)
 if(i===175){
  // La pared blanca continúa en la misma alineación que las portadas.
  baseboard(f,L,0,0,.98,0xbdb4ab,'plaster')
  for(const u of [L-1.11,-.18,-L+1.6])aperture(f,u,floor(f,u)+1.08,.69,1.14,{shutter:0xbda993})
  drain(f,-L+.16,H)
 }else if(i===144){
  // Los primeros 4,75 m de la pared están dentro del solar.
  baseboard(f,L,0,0,.84,0xd7ac7d,'stone')
  for(const u of [-2.04,.97,4,6.91]){
   const y=floor(f,u)
   if(u===.97){
    aperture(f,u,y,1.21,2.32,{shutter:0xb8ab87})
    box(u+.26,y+1.08,.093,.092,.032,.082,0x644d35)
   }else aperture(f,u,y+.36,1.04,1.86,{barred:true,shutter:0x9b9479})
   aperture(f,u,H-2.95,1.18,2.18,{balcony:true,shutter:0xe6e5db,trim:0xc7b399})
   // Aros de forja bajo el pasamanos de cada balcón.
   lod(1)
   for(let p=-2;p<=2;p++){
    const x=u+p*.248,y=H-2.14
    for(let k=0;k<8;k++){
     const a=k*Math.PI/4,b=a+Math.PI/4
     rod(x+.085*Math.cos(a),y+.085*Math.sin(a),.502,x+.085*Math.cos(b),y+.085*Math.sin(b),.502,.011,0x302a29,4)
    }
   }
   lod(0)
  }
  drain(f,5.57,H)
  rod(-3.41,2.95,.092,L,2.95,.092,.015,0x50443e,4)
 }else{
  baseboard(f,L,0,0,1.02,0xd5b899,'rock')
  if(j===9){
   eave(2.94)
   light(f,L-1.15,3.8)
   aperture(f,-L+1.56,floor(f,-L+1.56),1.65,2.41,{shutter:0x3e6042})
  }else{
   drain(f,-L+.14,H)
   for(const u of [-L+2.05,.14,L-1.95]){
    aperture(f,u,floor(f,u)+.84,1.16,1.42,{barred:true,shutter:0x614032})
   }
   for(const v of [2.78,2.85])rod(-L,v,.133,L,v,.133,.018,0x392f2a,4)
  }
 }
 return true
}
