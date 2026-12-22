import {frame,face,tint,lod,chunk,addTex,materials} from './geometry.js'
import {ground,meshHeight,prng,rand,solid} from './world.js'
import {cypress} from './cypress.js'
import {hastialLorca,setoLorca,piedra} from './lorcaPiedra.js'
import {lorcaYards} from './lorcaYards.js'
import {casaN322,chaletN322} from './casasN322.js'
import {baseboard,overhead,tileLip,reveal,skipFinish} from './exteriors.js'

const iron=0x262525,white=0xf5f2ea,honey=0xd6ac80,cream=0xead6b1

// Las pilastras llevan dos tejas a dos aguas en el 5 y una albardilla
// piramidal en la casa de la celosía.
function pier({pt,box,plane,rod},x,y,h,w,col,roof=false){
 if(roof)piedra()
 const top=y+h,d=w/2+.009
 box(x,y+h/2-.05,0,w,h+.1,w,col)
 for(const s of [-1,1])plane(x,y+h/2,s*d,w,h,roof?0xffffff:col,roof?'lorcaLajas':'stone',roof?3.89:1.64)
 box(x,top,0,w+.064,.074,w+.064,roof?0xb88153:cream)
 if(roof){
  for(const s of [-1,1]){
   const edge=(a,b)=>pt(x+a*(d+.048),top+.159-Math.abs(a)*.126,b*(d+.058))
   face([edge(0,s),edge(1,s),edge(-1,s)],0xd3a988)
   face([edge(0,-1),edge(0,1),edge(s,1),edge(s,-1)],0xc16b4b)
   rod(x+s*(d+.048),top+.033,-d-.058,x+s*(d+.048),top+.033,d+.058,.035,0xc57850,6)
  }
  rod(x,top+.158,-d-.062,x,top+.158,d+.062,.043,0xc87653,6)
  return
 }
 for(let i=0;i<4;i++){
  const c=[[-d,-d],[-d,d],[d,d],[d,-d]]
  const cap=([u,v])=>pt(x+1.14*u,top+.036,1.14*v)
  face([cap(c[i]),cap(c[(i+1)%4]),pt(x,top+.175,0)],honey)
 }
}

function grille(f,L,y,h,c,red){
 const {box,rod,plane}=f,low=red?.78:.54,trim=tint(c,.73)
 for(const s of [-1,1]){
  const x=s*L/2
  box(x,y+low/2,0,L-.025,low,.073,c)
  if(red)plane(x,y+low/2,.04,L-.04,low,tint(c,1.28),'sheetMetal',1.52)
  else for(const z of [-1,1]){
   plane(x,y+.28,z*.039,L-.19,.34,tint(c,1.54))
   plane(x,y+.28,z*.042,L-.26,.271,tint(c,.82))
  }
  for(const a of [s*(L-.051),s*.034])box(a,y+h/2,0,.063,h,.099,trim)
  for(const b of [low,h-.044])box(x,y+b,0,L-.015,.052,.095,trim)
  const n=Math.ceil(L/(red?.104:.128))
  if(!red)box(x,y+low+.123,0,L,.025,.048,c)
  lod(0)
  for(let i=1;i<n;i++){
   const a=s*L*i/n
   box(a,y+(low+h)/2,0,.022,h-low,.032,c)
   if(!red){
    rod(a,y+h-.02,0,a,y+h+.047,0,.034,c,4,0)
    if(i<n-1)for(let k=0;k<8;k++){
     const v=k*Math.PI/4,b=v+Math.PI/4,r=L/(2*n),u=a+s*r
     rod(u+r*Math.cos(v),y+low+.062+r*Math.sin(v),0,u+r*Math.cos(b),y+low+.062+r*Math.sin(b),0,.009,c,4)
    }
   }
  }
  lod(4)
 }
 box(.074,y+1,.065,.132,.029,.068,0x897557)
}

function lattice(f,L,base,c){
 const {pt,box,rod,plane}=f
 if(!materials.lorcaScreen){
  addTex('lorcaScreen',128,128,g=>{
   g.strokeStyle='#efe6d9';g.lineWidth=7.1;g.beginPath()
   for(let j=-4;j<=8;j++)for(const d of [-1,1]){
    g.moveTo(j*32,0);g.lineTo(j*32+d*128,128)
   }
   g.stroke()
  })
  materials.lorcaScreen.alphaTest=.4
 }
 const left=-1.05,right=.43
 for(const [a,b,door] of [[-L,left],[left,right,true],[right,L]]){
  const w=b-a,u=(a+b)/2,y=base(u),level=y+.831,foot=Math.min(base(a),base(b))-.18
  box(u,(level+foot)/2,0,w,level-foot,door?.067:.21,door?c:honey)
  if(!door){
   for(const s of [-1,1])plane(u,(level+foot)/2,.108*s,w,level-foot,cream,'stone',1.76)
   box(u,level,0,w,.079,.253,0xdfc79c)
  }else{
   plane(u,y+.445,.04,w-.39,.61,tint(c,1.48))
   plane(u,y+.445,.042,w-.47,.53,c)
   box(u+.441,y+.991,.068,.134,.034,.099,iron)
   box(u,y+.092,.134,w-.3,.168,.34,0xb96945)
  }
  const p=(j,high)=>pt(a+w*j/16,high?y+1.8+(door?.213:.145)*Math.sin(j*Math.PI/16)**2:level,0)
  for(let j=0;j<16;j++){
   const top=p(j,true),end=p(j+1,true)
   const u=j*w/.34/16,v=(j+1)*w/.34/16
   face([p(j,false),p(j+1,false),end,top],c,'lorcaScreen',[u,0,v,0,v,(end[1]-level)/.34,u,(top[1]-level)/.34])
   rod(a+j*w/16,top[1],0,a+(j+1)*w/16,end[1],0,.032,c,5)
  }
  box(u,level+.039,0,w,.052,.062,c)
 }
 for(const x of [-L,left,right,L])pier(f,x,base(x),1.96,.331,cream)
 box(left,base(left)+1.08,.214,.304,.265,.133,0x524c48)
 box(left,base(left)+1.155,.287,.241,.029,.021,iron)
 box(left,base(left)+1.035,.284,.121,.043,.012,0xc0ad8e)
 box(right,base(right)+1.14,.187,.109,.195,.054,0xa69b8a)
 box(right,base(right)+1.19,.216,.067,.039,.013,iron)
}

function bars({box,plane},x,y,w,h,door=false){
 box(x,y+h/2,.041,w+.106,h+.09,.124,0x655349)
 plane(x,y+h/2,.106,w,h,door?0x967965:0xd9cdb7,door?'wood':'shutter')
 for(const v of [.055,h*.48,h-.051])box(x,y+v,.149,w,.038,.045,iron)
 const n=Math.ceil(w/.125)
 for(let i=0;i<=n;i++)box(x+w*(i/n-.5),y+h/2,.152,.023,h,.032,iron)
}

// Los tramos proceden de geo/fences.json. Se dibujan en el mismo marco
// local que el obstáculo y siguen la cota del bordillo.
export function lorcaFence(q,f,len,base){
 const L=len/2,{box,plane,rod,pt}=f,h=q.height,c=q.color,y=base(0)
 switch(q.lorca){
  case 'seto':setoLorca(q,f,L,base);return true
  case 'cancel':
  case 'corral': {
   const red=q.lorca==='corral'
   if(red)box(0,y-.15,0,len,.32,.067,c)
   grille(f,L,y,h,c,red)
   if(red)for(const u of [-L,L])box(u,base(u)+.935,0,.322,1.98,.318,0xc3ac8f)
   else {
    box(L,y+1,0,.325,2.1,.312,white)
    box(L,y+1.4,.175,.16,.241,.06,0x57524b)
    box(L,y+1.46,.21,.091,.053,.012,0xb7b5af)
   }
   return true
  }
  case 'celosia':lattice(f,L,base,c);return true
  case 'patio':
   for(const [a,b,door] of [[-L,-1.77],[-1.77,-.44,true],[-.44,L]]){
    const u=(a+b)/2,w=b-a,level=base(u),low=door?0:b<0?h:.97
    if(low){
     box(u,level+low/2-.14,0,w,low+.28,.204,c)
     plane(u,level+low/2-.14,.107,w,low+.28,c,'stone',1.76)
     box(u,level+low,0,w,.066,.235,cream)
    }
    if(low<h)plane(u,level+(h+low)/2,0,w,h-low,white,door?'sheetMetal':'shutter',1.7)
    for(let i=0;i<=Math.ceil(w/2);i++)box(a+i*w/Math.ceil(w/2),level+.87,0,.124,2.1,.142,c)
   }
   return true
  case 'anexo': {
   const top=27.46
   box(0,top-2,0,len,4,.214,white)
   plane(0,top-2,.111,len,4,white,'plaster',3.3)
   plane(0,y+.254,.121,len,1.08,honey,'rock',2.24)
   box(0,top-.084,.133,len+.14,.147,.283,white)
   tileLip(f,len,top,0xc47449,false,prng(291))
   const P=[85.03,top-.17,-1139.4],Q=[86.76,top-.17,-1133.75]
   face([pt(-L,top,0),pt(L,top,0),P,Q],0xc77858,'tile',[0,0,3,0,3,2,0,1])
   const entry=frame(...pt(1.03,y+.09,.106),...direction(f))
   bars(entry,0,0,1.04,2.25,true)
   box(1.03,y+.05,.184,1.26,.116,.341,0x9a8b7b)
   rod(L-.18,y+2.55,.18,L-.18,y+6.05,.18,.036,0x6a6561)
   rod(L-.18,y+5.73,.18,L-.18,y+6.05,1.22,.025,iron)
   box(L-.18,y+6.035,1.24,.177,.088,.493,0x888684)
   return true
  }
  case 'reja':
   piedra()
   for(const s of [-1,1]){
    const A=base(-L),B=base(L),v=.111*s
    face([pt(-L,A-.1,v),pt(L,B-.1,v),pt(L,B+.71,v),pt(-L,A+.71,v)],0xffffff,'lorcaLajas',[0,0,len/3.89,0,len/3.89,.21,0,.21])
   }
   for(const u of [-L,0,L])pier(f,u,base(u),1.86,.333,honey,true)
   box(L,base(L)+1.12,-.192,.165,.246,.059,0xe6e1d6)
   plane(L,base(L)+1.18,-.226,.114,.044,0x676863)
   return false
  case 'cochera':
   pier(f,L,base(L),1.86,.333,honey,true)
   return false
 }
 return false
}

function direction({pt}){
 const [x,,z]=pt(0,0,0),[a,,b]=pt(1,0,0)
 return [a-x,b-z]
}

function porch(f,L,H){
 const {box,plane,rod}=f,y=H-3.45
 // Receso sombreado, dintel corrido y pilar blanco del porche.
 plane(-1.43,y+1.26,.012,5.75,2.52,0xa27b59,'plaster',2.4)
 box(-1.43,y-.018,.412,5.96,.14,.88,0xb47650)
 box(-1.43,y+2.55,.37,5.97,.115,.82,0xb8a489)
 for(const x of [-4.33,1.48])box(x,y+1.26,.35,.17,2.57,.82,cream)
 rod(-1.31,y,.68,-1.31,y+2.62,.68,.12,white,10)
 for(const [x,w] of [[-2.85,1.53],[.37,1.19],[2.99,1.62]]){
  const door=x===.37,base=y+(x>2?.69:0)
  reveal(f,x,base,w,y+2.08-base,.127)
  plane(x,(base+y+2.08)/2,.048,w-.04,y+2.08-base,door?0x66412d:0xc2bfa7,door?'wood':'glass')
  if(!door)for(const s of [-1,0,1])box(x+s*(w/2-.056),(base+y+2.08)/2,.117,.072,y+2.08-base,.047,0x76513b)
 }
 box(0,H-.48,.41,L*2,.96,.85,0xf0deb8)
 plane(0,H-.48,.84,L*2,.96,0xf5e5c4,'plaster',3.04)
 for(let i=1;i<4;i++)plane(0,H-i*.24,.844,L*2,.01,0xccbb96)
 box(.46,H-.63,.92,.16,.17,.13,white)
 // Escalera exterior con dos largueros y pasamanos de hierro.
 for(let i=0;i<13;i++)box(L+.05,y+.265*(i+1),2.29-i*.177,.76,.062,.2,0x806856)
 for(const s of [-1,1]){
  const x=L+.05+s*.36
  for(const a of [.08,.95])rod(x,y+a,2.38,x,y+3.46+a,0,.037,iron,5)
  for(const k of [0,.5,1])rod(x,y+.08+3.46*k,2.38*(1-k),x,y+.95+3.46*k,2.38*(1-k),.022,iron,5)
 }
}

// Las fachadas específicas sustituyen el generador de huecos. Conservar
// sus sorteos deja intactas las casas posteriores y las demás calles.
const custom={
 17:{0:[1,55],3:[1,62]},
 21:{0:[127,237],1:[0,0],2:[0,0],3:[0,0],5:[0,0],6:[0,0]},
 22:{0:[49,67],1:[28,38],2:[50,68]},
 23:{0:[22,52],5:[58,117]},
 26:{0:[23,48],7:[14,55]},
 29:{0:[38,49],7:[32,56]}
}
export function lorcaFront(i,j,f,L,H,a,b,tile){
 const draws=custom[i]?.[j]
 if(!draws)return false
 const {box,plane,pt,rod}=f
 for(let k=0;k<draws[0];k++)rand()
 skipFinish(draws[1])
 if(i===21){
  if(j===0||j===5||j===6){casaN322(j,f,L,H);return true}
  box(0,H-.034,.034,L*2+.071,.091,.156,cream)
  if(j===2)porch(f,L,H)
  if(j===3){
   box(0,H-1.6,.035,1.13,2.01,.087,0x988a7e)
   for(let x=-2;x<=2;x++)for(let y=0;y<9;y++)plane(.202*x,H-.81-y*.2,.081,.19,.187,0xd3dad1,'glass')
   box(-L+.46,H-1.3,0,.52,3.54,.56,cream)
   box(-L+.46,H+.36,0,.56,.078,.592,white)
  }
  if(j!==2)baseboard(f,L,a,b,1.01,0xbe9874,'rock')
  return true
 }
 if(i===23){
  const red=0x9d3035
  plane(0,H-.46,.031,2*L,.86,red,'sheetMetal',1.33)
  for(const x of [L-.091,-L+.091])box(x,H*.45,0,.21,H*1.1,.18,red)
  if(j===0){
   plane(.42,H-2.57,.061,6.99,4.35,0xc33639,'sheetMetal',1.91)
   box(.42,H-.41,.15,7.36,.097,.288,red)
  }else for(const x of [-7,0,7])box(x,H*.45,0,.14,H*1.1,.16,red)
  return true
 }
 if(i===26&&j===7){
  hastialLorca(f,L,H)
  return true
 }
 box(0,H-.08,.026,L*2,.127,.28,i===22?0xdfb2a1:white)
 lod(1);tileLip(f,L*2,H,tile,false,prng(i*83+j));lod(0)
 if(i===17){
  if(j===3){
   box(0,.211,.97,2*L,.56,2,0xca9e78)
   box(0,H-.222,.97,2*L+.18,.237,2.32,honey)
   for(let n=0;n<5;n++){
    const x=(L-.25)*(n*.5-1)
    box(x,H/2,1.81,.32,H,.42,honey)
    if(n<4)bars(f,x+1.47,1.39,1.38,1.7)
   }
  }else for(const x of [-3.6,0,3.6])bars(f,x,1.16,1.45,1.62)
 }else if(i===22){
  if(!j)for(let k=-1;k<=1;k++)plane(k*4.45,H-1.12,.025,3.71,2.04,0xa65943,'shutter',1.97)
  if(j===2)chaletN322(f,L,H,a,b)
 }else if(i===26){
  baseboard(f,L,a,b,.78,honey,'rock')
  for(const x of [-2.27,1.9])bars(f,x,1.16,1.39,1.22)
  box(0,H+1.28,-2.16,.41,2.67,.43,white)
  box(0,H+2.58,-2.16,.52,.153,.54,0xc96a41)
 }else if(i===29&&j===0){
  plane(0,H*.74,.007,L*2,H*.48,0xcb805b,'lightBrick',1.63)
  plane(-1.37,.99,.036,4.18,2.86,0xd8d1c5,'sheetMetal',1.76)
  bars(f,2.84,1.16,1.22,1.36)
  for(const x of [-3.36,.01,3.38])plane(x,H-1.62,.035,1.22,1.47,0x734637,'shutter')
 }else if(i===29)plane(0,H*.5,.009,L*2,H+.86,0xcfc2ad,'plaster',4.3)
 return true
}

export function lorcaLamp(x,z){
 const {box,rod}=frame(x,ground(x,z),z)
 solid(x,z,.1)
 box(0,3.36,0,.176,6.87,.209,0xc4bcad)
 for(let k=0;k<8;k++)box(0,2.1+.57*k,0,.186,.033,.213,0xa6a198)
 rod(-.091,1.82,.095,-.091,6.77,.095,.023,0x64574c,5)
 rod(0,5.93,0,-1.54,6.37,0,.029,iron,6)
 box(-1.51,6.39,0,.541,.103,.188,0x99978c)
 box(-1.51,6.34,0,.379,.052,.164,0xfff8ca)
}

export function lorcaStreet(){
 lorcaYards()
 overhead(103.23,-1179.32,98.48,-1131.85,6.72)
 overhead(98.48,-1131.85,101.96,-1111.92,6.72)
 overhead(98.48,-1131.85,90.68,-1140.24,6.06,1)
 const random=prng(2739)
 chunk(100,-1176)
 // Sumidero entre el bordillo a cuadros y el muro, antes de la cancela.
 const p=(u,v)=>{
  const x=99.39+u*.992-v*.126,z=-1176.03+u*.126+v*.992
  return [x,meshHeight(x,z)+.015,z]
 }
 for(let j=0;j<68;j++){
  const left=j*.056,right=left+.056
  face([p(left,0),p(left,.209),p(right,.209),p(right,0)],0x392c21)
  for(const d of [0,.191]){
   const strip=[p(left,d),p(left,d+.018),p(right,d+.018),p(right,d)]
   for(const a of strip)a[1]+=.004
   face(strip,0x93664b)
  }
  const slot=[p(left,.017),p(left,.19),p(left+.018,.19),p(left+.018,.017)]
  for(const a of slot)a[1]+=.006
  face(slot,0x8e6e5a)
 }
 cypress(frame(87.11,ground(87.11,-1175.3),-1175.3),0,0,0,5.72,.87,.78,random)
}
