import {face,lod,tint} from './geometry.js'
import {meshHeight,rand} from './world.js'
import {baseboard,reveal} from './exteriors.js'

const iron=0x302a29,stone=0xd4ac84
function streetLevel(f,u,d=.13){
 const [x,y,z]=f.pt(u,0,d)
 return meshHeight(x,z)-y
}

// Los cercos siguen el desnivel de la calle, pero los dinteles son horizontales.
function metalDoor(f,u,v,w,h,c,trim,roller=false){
 const {plane,box}=f,y=v+h/2,dark=tint(c,.62)
 for(const s of [-1,1])box(u+s*(w/2+.065),y,.065,.13,h,.142,trim,true)
 box(u,v+h+.073,.065,w+.26,.146,.142,trim,true)
 plane(u,y,.041,w,h,0x211c19)
 if(roller)plane(u,y-.033,.052,w-.086,h-.094,c,'shutter')
 else{
  const left=u-w/2+.043,right=u+w/2-.043,bottom=v+.014,top=v+h-.08
  const p=(a,b)=>f.pt(a,b,.052),repeat=w/1.49
  face([p(left,bottom),p(right,bottom),p(right,top),p(left,top)],c,'sheetMetal',[0,0,repeat,0,repeat,1,0,1])
 }
 box(u,v+.08,.074,w-.035,.095,.047,dark,true)
 if(!roller){
  box(u,y,.071,.047,h-.09,.048,dark,true)
  lod(1)
  for(let s of [-1,1])for(let t of [.34,h-.38])box(u+s*(w/2-.091),v+t,.068,.136,.045,.04,dark,true)
  box(u+.062,v+1.02,.087,.08,.14,.026,iron)
  box(u+.109,v+1.046,.113,.135,.033,.052,0xb7b0a1)
  lod(0)
 }
}

function barredWindow(f,u,v,w,h,balcony=false){
 const {plane,box}=f,d=balcony?.25:.14
 reveal(f,u,v,w,h,.113)
 plane(u,v+h/2,.045,w-.09,h-.08,balcony?0x553328:0x735441,'shutter')
 box(u,v-.033,d/2,w+.18,.071,d+.101,0xb9a382,true)
 const high=balcony?.86:h+.024
 for(const t of [.075,high-.026])box(u,v+t,d,w+.036,.035,.038,iron,true)
 lod(1)
 const bars=Math.ceil(w/.12)
 for(let i=0;i<=bars;i++)plane(u+w*(i/bars-.5),v+high/2,d+.013,.019,high,iron)
 for(const s of [-1,1])box(u+s*w/2,v+high-.026,d/2,.032,.034,d,iron,true)
 lod(0)
}

function drain(f,u,H){
 lod(1)
 const base=streetLevel(f,u)
 f.rod(u,base,.081,u,H-.21,.081,.047,0xe1ddd3,7)
 f.rod(u,H-.21,.081,u,H-.1,.222,.047,0xe1ddd3,7)
 for(let y=base+.35;y<H-.21;y+=1.36)f.rod(u,y,.081,u,y+.04,.081,.056,0x8c8072,7)
 lod(0)
}

function tileCap(f,u,y,w){
 f.box(u,y-.074,.058,w,.108,.342,0xd3ba96)
 lod(1)
 const n=Math.ceil(w/.225)
 for(let i=0;i<n;i++){
  const x=u+w*((i+.5)/n-.5)
  f.rod(x,y+.047,-.125,x,y,.254,.082,i%3?0xa35d39:0xbf7449,6,.097)
 }
 lod(0)
}

// Palés apoyados, carga tapada y bidón en el borde interior de la acera.
function supplies(f,u){
 const {box,rod,pt}=f
 lod(1)
 for(const x of [u,u+1.14]){
  const y=streetLevel(f,x,.27)+.108
  for(let k=-1;k<=1;k++)box(x+k*.46,y+.497,.162,.083,.99,.102,0x805733)
  for(let i=0;i<6;i++){
   const y0=y+i*.177,z=.31-i*.031
   face([pt(x-.543,y0,z),pt(x+.543,y0,z),pt(x+.543,y0+.112,z-.02),pt(x-.543,y0+.112,z-.02)],
    i%2?0xa97642:0xc3905b,'wood',[0,0,1,0,1,.13,0,.13])
  }
 }
 const y=streetLevel(f,u,.43)+.099
 for(const k of [-1,0,1])box(u+k*.47,y+.061,.435,.103,.124,.453,0x244280)
 box(u,y+.129,.435,1.119,.043,.457,0x335186)
 // Los pliegues de la lona caen sobre el canto del palé.
 const folded=[[-.48,-.17],[-.12,-.19],[.48,-.19],[.51,.163],[.32,.204],[.225,.17],[.15,.203],[-.13,.221],[-.27,.173],[-.32,.222],[-.523,.179]]
 const cloth=(k,top)=>{
  const i=k%folded.length,[a,b]=folded[i]
  return pt(u+a*(top?.91:1),y+(top?.437:.147+.038*(i%3)),.424+b*(top?.94:1))
 }
 for(let k=0;k<folded.length;k++){
  face([cloth(k,false),cloth(k+1,false),cloth(k+1,true),cloth(k,true)],k%3?0xe7ded0:0xc9bbad)
  face([cloth(k,true),cloth(k+1,true),pt(u,y+.437,.424)],0xece7df)
 }
 for(let k=0;k<4;k++)box(u+.12-.017*k,y+.45+.037*k,.424,.435,.032,.31,k%2?0xd4a175:0xb8613c)
 const x=u+2.06,b=streetLevel(f,x,.315)+.098
 rod(x,b,.315,x,b+.836,.315,.253,0x31548b,14)
 for(const a of [0,.28,.54,.806])rod(x,b+a,.315,x,b+a+.031,.315,.266,0x6a6b75,14)
 rod(x,b+.837,.315,x,b+.843,.315,.238,0x7d5238,14)
 lod(0)
}

export function veraCruzFront(i,j,f,L,H){
 if(i===245&&j===10){
  baseboard(f,L,0,0,.54,0xc0ad98,'stone')
  const garage=L-1.785
  metalDoor(f,garage,streetLevel(f,garage)-.018,2.77,2.42,0x727274,0xb2a58f)
  tileCap(f,garage,2.93,3.54)
  barredWindow(f,L-5.64,.856,1.39,1.39)
  metalDoor(f,-L+1.68,streetLevel(f,-L+1.68),1.11,2.26,0x54443a,0xe6d4b8)
  for(const u of [-L+1.68,L-5.64])barredWindow(f,u,H-2.15,1.13,1.54)
  drain(f,L-3.68,H)
  supplies(f,L-6.02)
 }else if(i===372&&j===0){
  metalDoor(f,-1.62,streetLevel(f,-1.62)-.042,2.94,2.95,0xa45432,0xf6edda,true)
  metalDoor(f,1.56,streetLevel(f,1.56)-.044,2.62,2.49,0x456334,0xddd4c6)
  drain(f,.014,H)
 }else if(i===242&&j===6){
  baseboard(f,L,0,0,.72,stone,'rock')
  const door=-L+5.73
  metalDoor(f,door,streetLevel(f,door),1.04,2.32,0x86847c,0xd6a065)
  for(const u of [-L+2.01,-L+9.87])barredWindow(f,u,streetLevel(f,u)+.614,.954,1.62)
  for(const u of [-L+2.01,door,-L+9.87])barredWindow(f,u,H-2.51,1.13,2.02,true)
  drain(f,door+1.89,H)
 }else return false
 // Conservar la secuencia del resto del pueblo al sustituir las fachadas
 // automáticas. Estos son los sorteos que consumía cada una.
 const draws=i===245?41:i===372?13:50
 for(let n=0;n<draws;n++)rand()
 return true
}

// Portón de dos hojas entre la nave blanca y la casa de esquina. A diferencia
// de los tres garajes anteriores este cierre también se ve desde el solar.
export function veraCruzGate(f,len,base,h,c){
 const {pt,plane,box}=f,L=len/2,w=4.11,top=base(0)+h-.119,lintel=top-.404
 const ochre=0xe8b17f
 for(const s of [-1,1]){
  const d=s*.105
  function panel(u,v,a,b,p,q,color,material){
   face([pt(u,a,d),pt(v,b,d),pt(v,q,d),pt(u,p,d)],color,material,[u/2.86,a/2.86,v/2.86,b/2.86,v/2.86,q/2.86,u/2.86,p/2.86])
  }
  for(const [u,v] of [[-L-.04,-w/2],[w/2,L+.04]]){
   const a=base(u),b=base(v)
   panel(u,v,a-.22,b-.22,a+.68,b+.68,stone,'rock')
   panel(u,v,a+.68,b+.68,top,top,ochre,'plaster')
  }
  panel(-w/2,w/2,lintel,lintel,top,top,ochre,'plaster')
 }
 const v=base(-w/2)-.08,H=lintel-v
 box(0,v+H/2,0,w,H,.069,tint(c,.7))
 plane(0,v+H/2,-.051,w-.07,H-.05,c,'sheetMetal')
 lod(0)
 metalDoor(f,0,v,w,H,c,0xddaa74)
 tileCap(f,0,top+.048,len)
 lod(4)
}
