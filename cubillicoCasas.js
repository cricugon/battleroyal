import {ground,prng} from './world.js'
import {yardPosts} from './shared/cubillicoPatio.js'
import {face,lod,tint,tube,materials} from './geometry.js'
import {shade} from './surfaces.js'
import {wallSkin,baseboard,tileLip,reveal} from './exteriors.js'

const iron=0x292527, wire=0x343032, pvc=0xe5ded3, ochre=0xedb76f, oxblood=0x953e38

// Los huecos se apoyan en la acera a su propia altura, incluso en la bajada.
function threshold(f,u){
 const [x,y,z]=f.pt(u,0,.2)
 return ground(x,z)-y+.12
}

function grille(f,u,v,w,h){
 const {plane,box,rod}=f
 reveal(f,u,v,w,h,.102,.07,0xa68a68)
 plane(u,v+h/2,.04,w-.08,h-.08,0x353236)
 box(u,v-.03,.055,w+.13,.068,.19,0xa69786,true)
 lod(1)
 const n=Math.ceil(w/.125)
 for(let i=0;i<=n;i++){
  const a=u+w*(i/n-.5)
  rod(a,v,.105,a,v+h,.105,.015,iron,4)
 }
 for(const b of [v+.065,v+h*.72,v+h-.045])box(u,b,.116,w+.046,.035,.025,iron)
 lod(0)
}

function entrada(f,u,w){
 const v=threshold(f,u),h=2.15
 reveal(f,u,v,w,h,.13,.07,0xc0ad94)
 f.plane(u,v+h/2,.045,w-.065,h-.06,0x53332a)
 // Enterrar el arranque en el lado bajo de la acera, que aquí llega a un 23 %.
 f.box(u,v-.137,.09,w+.14,.276,.29,0xc6b7a4,true)
 lod(1)
 for(const side of [-1,1]){
  for(const [b,H] of [[.5,.69],[1.48,1.05]]){
   f.plane(u+side*w*.22,v+b,.052,w*.365,H,0x39211c)
   f.plane(u+side*w*.22,v+b,.061,w*.31,H-.065,0x663e2e)
  }
 }
 f.box(u+w*.35,v+1,.092,.055,.22,.07,0xba9560)
 lod(0)
}

// Cobijas de barro, con las bocas a la vista y solape hasta la cumbrera.
function tejaVieja({pt,box,rod},L,H,r){
 const n=Math.round(2*L/.227),s=2*L/n
 const colors=[0xb68b68,0xb9865e,0xb48f69,0xb6916e,0xb67e58,0x997d63]
 box(0,H-.084,.05,L*2+.38,.087,.229,0x9a7757)
 // Limatesas que cierran el encuentro con los dos faldones laterales.
 for(const side of [-1,1]){
  const end=side<0?2.02:1.79
  rod(side*(L+.19),H-.036,.19,side*(L-end),H+1.132,-1.88,.113,0xb48461,9)
 }
 for(let i=0;i<n;i++){
  const u=-L+(i+.5)*s, end=Math.min(1.86,(L-Math.abs(u))*.96)
  const p=(a,d,lip)=>pt(u+Math.cos(a)*s*(lip?.50:.465),H+.58*d+.03+Math.sin(a)*s*.39+(lip?.016:0),-d)
  for(let d=-.21;d<end;d+=.42){
   const next=Math.min(end,d+.42),c=colors[Math.floor(r()*colors.length)]
   for(let k=0;k<5;k++){
    const a=k*Math.PI/5,b=a+Math.PI/5,q=k/25
    face([p(a,d,true),p(b,d,true),p(b,next,false),p(a,next,false)],
     shade(c,[1.09,1.09,.74,.74]),'plaster',[q,d,q+.04,d,q+.04,next,q,next])
    if(d<0)face([p(a,d,true),p(b,d,true),pt(u,H-.076,-d)],shade(c,[.39,.39,.09]))
   }
  }
 }
}

function alero(f,L,H,tile,r){
 f.box(0,H-.036,.122,L*2,.108,.275,tint(tile,.66))
 tileLip(f,L*2,H,tile,false,r)
}

function casasIzquierda(i,j,f,L,H,a,b,tile){
 const r=prng(21+i+j), paint=i===294?0xe1c59b:0xe6cc9e
 lod(5)
 wallSkin(f,a,b,H,L,paint,'plaster',true)
 lod(0)
 if(i===294&&j===0){
  entrada(f,-4.4,1.25)
  grille(f,-1.7,threshold(f,-1.7)+1.2,.7,.89)
 }else if(i===295&&j===0){
  grille(f,3.8,threshold(f,3.8)+1.28,.56,1.04)
  f.rod(-L+.12,threshold(f,-L+.12),.07,-L+.12,H,.07,.043,0x8c7b62)
 }
 lod(1)
 if(i===294&&j===0)tejaVieja(f,L,H,r)
 else alero(f,L,H,tile,r)
}

function aire({box,plane,rod,pt},u,v){
 box(u,v,.21,.9,.57,.37,pvc)
 const x=u-.107
 for(let i=0;i<16;i++){
  const p=t=>pt(x+.227*Math.cos(t),v+.227*Math.sin(t),.4)
  face([pt(x,v,.4),p(i*Math.PI/8),p((i+1)*Math.PI/8)],0x524f4d)
 }
 plane(u+.304,v+.157,.4,.158,.057,0x727d80)
 lod(1)
 for(let n=-5;n<=5;n++){
  const a=n*.039,b=Math.sqrt(.051-a*a)
  rod(x-b,v+a,.409,x+b,v+a,.409,.009,pvc,4)
 }
 for(const d of [-.32,.32])box(u+d,v-.308,.2,.047,.045,.434,0x968d83)
 rod(u+.44,v+.04,.07,u+.66,v+.04,.07,.027,pvc)
 rod(u+.66,v+.04,.07,u+.66,v-.48,.02,.027,pvc)
 lod(0)
}

function casaBaja(j,f,L,H,a,b,tile){
 const {rod,box}=f
 lod(5)
 wallSkin(f,a,b,H,L,ochre,materials.calFina?'calFina':'plaster',true)
 lod(0)
 if(j===3){
  // El zócalo de la testera se mantiene a nivel de la esquina de la calle.
  const low=Math.min(a,b)-.62,top=b+.64
  f.plane(0,(low+top)/2,.019,L*2,top-low,shade(oxblood,[.44,.44,1,1]),'plaster',2.86)
  f.plane(0,top+.025,.03,L*2,.05,tint(oxblood,.73))
 }else baseboard(f,L,a,b,.64,oxblood,'plaster')
 if(j===4){
  entrada(f,0,1.10)
  for(const u of [-5.43,-2.55,4.85])grille(f,u,threshold(f,u)+1.01,1.06,1.19)
  const v=threshold(f,0)
  aire(f,.26,v+2.67)
  box(1.18,v+1.53,.08,.36,.48,.16,0xc1b8aa,true)
  f.plane(1.18,v+1.58,.165,.22,.13,0x544e4a)
  rod(1.18,v+1.76,.051,1.18,H-.22,.051,.021,0x8d7563)
  for(const u of [-L+.24,L-.24]){
   const bottom=threshold(f,u)
   rod(u,bottom-.09,.086,u,H-.36,.086,.051,pvc)
   rod(u,H-.36,.086,u,H-.104,.294,.051,pvc)
   for(let y=bottom+.42;y<H-.36;y+=1.38)rod(u,y,.086,u,y+.066,.086,.061,0xbeb9b0)
  }
  rod(-L,H-.102,.289,L,H-.102,.289,.076,pvc,8)
  for(let u=-L+.16;u<L;u+=.93)rod(u,H-.102,.289,u+.036,H-.102,.289,.084,0xbbb2a8,8)
 }else if(j===3){
  for(const u of [-2.4,2.4])grille(f,u,b+1.42,.84,.83)
 }else{
  for(const u of [-4.6,.1,4.6])grille(f,u,threshold(f,u)+1.4,.74,.72)
 }
 lod(1)
 alero(f,L,H,tile,prng(297+j))
}

// Huecos reales detrás del revoco para que al bajar se vea el fondo de las jambas.
function casaAlta(f,L,H,a,b,tile){
 const {plane,box,rod,pt}=f, paint=0xe7d2ab, trim=0xb39c86, wood=0x674232
 const u=-2.71,w=3.65,v=threshold(f,u),h=2.65
 const upper=H-2.37,win=u-.15
 function wall(l,r,low,top){
  face([pt(l,low,0),pt(r,low,0),pt(r,top,0),pt(l,top,0)],paint,materials.calFina?'calFina':'plaster',
   [l/4,low/4,r/4,low/4,r/4,top/4,l/4,top/4])
 }
 function opening(x,width,y,height,depth,color){
  const l=x-width/2,r=x+width/2,t=y+height
  wall(-L,l,y,t)
  wall(r,L,y,t)
  plane(x,y+height/2,-depth,width,height,color)
  for(const k of [l,r])face([pt(k,y,0),pt(k,t,0),pt(k,t,-depth),pt(k,y,-depth)],shade(paint,[.75,.65,.25,.38]))
  for(const k of [y,t])face([pt(l,k,0),pt(r,k,0),pt(r,k,-depth),pt(l,k,-depth)],tint(paint,k===t?.43:.85))
 }
 lod(5)
 wall(-L,L,Math.min(a,b)-.88,v)
 opening(u,w,v,h,.18,wood)
 wall(-L,L,v+h,upper)
 opening(win,1.35,upper,1.8,.47,0x38302b)
 wall(-L,L,upper+1.8,H)
 lod(0)
 const end=u+w/2+.11
 face([pt(end,v-.52,.016),pt(L,v-.52,.016),pt(L,b+1.33,.016),pt(end,v+1.24,.016)],0xd6c4ac,'rock',
  [0,0,(L-end)/2.35,0,(L-end)/2.35,.86,0,.75])
 rod(end,v+1.24,.03,L,b+1.33,.03,.025,trim,4)
 for(const side of [-1,1])box(u+side*(w/2+.062),v+h/2-.133,.018,.126,h+.435,.08,trim,true)
 box(u,v+h+.143,.025,w+.25,.29,.097,trim,true)
 plane(u,v-.2,.007,w,.4,0xb7a890)
 for(let y=v+.15;y<v+h;y+=.152)plane(u,y,-.171,w,.018,0x412c26)
 const door=u-w/2+.69
 box(door,v+1.07,-.127,.93,2.14,.095,0x42281f)
 plane(door,v+1.042,-.075,.826,2.078,wood)
 box(door+.32,v+1,-.03,.045,.176,.085,0x948071)
 box(win,upper-.028,.02,1.48,.065,.185,0xc5b7a7)
 for(const k of [0,.38])rod(win-.675,upper+k,-.025,win+.675,upper+k,-.025,.023,iron)
 for(let k=-5;k<=5;k++)rod(win+k*.118,upper,-.025,win+k*.118,upper+.38,-.025,.015,iron,4)
 cableado(f,L,H-3.1)
 lod(1)
 alero(f,L,H,tile,prng(298))
}

function cableado({rod,pt},L,y){
 const point=t=>y+.12*t-.082*Math.abs(Math.sin(t*Math.PI*3))
 for(let i=0;i<15;i++){
  const t=i/15,n=(i+1)/15,x=L-2*L*t
  for(const d of [0,.043])rod(x,point(t)+d,.05,L-2*L*n,point(n)+d,.05,.015,wire,5)
  if(i%5===0)rod(x,point(t)-.05,.069,x,point(t)+.104,.069,.015,iron,4)
 }
 rod(-L,y+.12,.05,-L,y+.92,.07,.024,wire)
 const [x,z]=yardPosts[2],p=pt(-L,y+.92,.07),q=[x,52.3,z]
 const span=t=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-.28*Math.sin(t*Math.PI),p[2]+(q[2]-p[2])*t]
 for(let i=0;i<8;i++)tube(span(i/8),span((i+1)/8),.022,.022,wire,5)
}

export function fachadasCubillico(i,j,f,L,H,a,b,tile){
 if(i===294&&j<=1||i===295&&j<=2)casasIzquierda(i,j,f,L,H,a,b,tile)
 else if(i===297&&j>=2&&j<=4)casaBaja(j,f,L,H,a,b,tile)
 else if(i===298&&j===0)casaAlta(f,L,H,a,b,tile)
 else return false
 lod(0)
 return true
}
