import {riders} from './fragua.js'
// Architectural features of the terraces and stepped facades visible from the street.
import {ground,clamp} from './world.js'
import {tint,lod,face} from './geometry.js'
export function front(i,j,f,L,H,paint,windowBay,doorway){
 const {plane:p,box:b,rod:r,pt}=f
 const Y=x=>{let [a,b,c]=pt(x,0,.2);return ground(a,c)-b+.097}
 const wood=0x6a4835,iron=0x342f2c,stone=0xd6c6b0
 function win(x,y,w,h,closure=false,tr=paint,c=wood,grate=true){
  if(y+h>H-.21)h=H-y-.21
  if(h>.115)windowBay(f,x,y,w,h,c,tr,false,grate,closure,false,0xc17a44)
 }
 const door=(x,w,c=wood,g=false,t=stone,h=2.261)=>doorway(f,x,Y(x),w,Math.min(h,H-Y(x)-.27),c,t,false,g)
 function socle(y,k,c,w=2*L,u=0){
  p(u,(y-2)/2,.038,w,y+2,c,k,2.52)
  b(u,y,.039,w,.047,.009,tint(c,.87),true)
 }
 function decorated(x,y,w,h){
  lod(1)
  for(let n=0;n<3;n++){
   let a=x+(n-1)*w*.319;
   r(a,y-.13,.257,a,y+h+.157,.257,.018,iron,4)
   r(a,y+h+.155,.257,a,y+h+.234,.257,.034,iron,5,.002)
   for(let s of [-1,1])for(let q of [-1,1]){
    let v=y+h*.5
    r(a,v+q*.343,.257,a+s*.153,v,.257,.01,iron,4)
    for(let k=0;k<6;k++){
     let t=k*Math.PI/3
     r(a+s*(.075+.068*Math.cos(t)),v+q*(.279+.068*Math.sin(t)),.26,a+s*(.075+.068*Math.cos(t+Math.PI/3)),v+q*(.279+.068*Math.sin(t+Math.PI/3)),.26,.009,iron,3)
    }
   }
  }
  lod(0)
 }
 if(i===36&&j===1){
  for(let k=0;k<7;k++){
   let w=2*L/7,a=-L+(k+.5)*w
   socle(H-2.294-k*.111,'old',0xb7afa2,w,a)
  }
  for(let [a,w] of [[-9.17,1.04],[-5.467,1.306],[-2.15,1.314],[2.832,1.02],[4.15,1.02],[7.8,1.266],[9.435,1.266]]){
   let y=H-2.179
   let size=1.376
   win(a,y,w,size,a>2?.607:.432,0xeccba9)
   decorated(a,y,w,size)
  }
  let x=.176,s=Y(x)
  for(let dir of [-1,1]){
   b(x+dir*1.193,s+1.23,.158,.363,2.46,.356,stone,true)
   for(let k=0;k<6;k++)p(x+dir*1.198,s+.217+k*.409,.339,.35,.393,0xe3d7bf,'old',1.81)
   for(let k=0;k<7;k++)b(dir*(L-.162),H-.375-.487*k,.049,k%2?.261:.35,.463,.099,0xe3d6c1,true)
  }
  b(x,s+2.599,.157,2.775,.299,.374,0xe5d1b3)
  p(x,s+1.228,.065,2.01,2.448,0x42322b)
  b(x,s+1.169,.083,1.67,2.33,.089,0x98603f)
  for(let n=0;n<6;n++)p(x+(n-2.5)*.255,s+1.32,.132,.209,1.45,0x9eaca5,'glass')
  b(x,s+.926,.168,.026,.419,.068,0xc2b7a3)
  b(x,s+.021,.25,2.266,.128,.541,0xab8063)
  p(x+1.68,s+1.58,.141,.32,.517,0x485977)
  for(let a of [2.77,3.54,4.31]){
   b(a,Y(a)+.11,.316,.704,.226,.312,0xa35e45)
   b(a,Y(a)+.24,.317,.658,.073,.293,0x56672c)
  }
  // narrow strip of solar modules visible beyond the eaves
  lod(1)
  for(let k=0;k<14;k++){
   let a=(k-6.5)*1.10
   for(let row=0;row<2;row++){
    const d=-.455-row*1.415
    const corner=(u,v,t)=>pt(a+u,H+t-(d+v)*(1.64/3.5),d+v)
    function module(w,l,h,c){
     face([corner(-w,l,h),corner(w,l,h),corner(w,-1.38-l,h),corner(-w,-1.38-l,h)],c)
    }
    module(.54,0,.048,0x93938b)
    module(.522,-.021,.055,0x313a49)
    module(.007,-.021,.058,0x747e88)
   }
  }
  lod(0);return true
 }
 if(i===36&&j===0){
  const u=-L+2.55
  p(u,H-1.51,.031,.87,1.05,0x151f26)
  for(let k=-2;k<=2;k++)b(u+k*.152,H-1.51,.062,.025,1.08,.03,iron,true)
  for(const s of [-1,1])b(u,H-1.51+s*.48,.065,.91,.032,.036,iron,true)
  return true
 }
 if(i===36&&(j===2||j===7))return true
 // Calle Mayor at the ascending entrance to Caracol, photographed from the SW.
 if(i===300&&(j===0||j===9||j===10)){
  const red=0xad3f32,plinth=0xe6e1d8
  function lip(x,y,w){
   b(x,y,.19,w,.065,.364,0x844332)
   let n=Math.round(w/.148)
   for(let q=0;q<n;q++){
    let a=x+w*((q+.5)/n-.5)
    r(a,y+.084,.052,a,y+.017,.413,.073,q%3?0xbc6642:0xd08b53,6)
   }
  }
  function sillGrill(x,y,w){
   windowBay(f,x,y,w,1.675,wood,red,false,false,.895,false,0xb18462)
   for(let h of [0,.54])b(x,y+h,.151,w+.056,.03,.046,iron)
   for(let k=0;k<11;k++)b(x+w*(k-5)*.1,y+.27,.151,.02,.57,.031,iron)
   b(x,y+1.702,.118,w+.072,.093,.069,0xf5ebd9)
  }
  for(let k=0;k<4;k++){
   let x=L*(k*.5-.75)
   socle(Y(x)+.581,'plaster',plinth,L*.5,x)
  }
  for(let y of [H-.27,H-.155])b(0,y,.098,2*L+.045,.083,.194,0x963c30)
  if(j===10){
   let y=Y(0)
   p(0,y+1.198,.071,2.093,2.406,0xb18166,'rock',2.22)
   p(0,y+1.123,.103,1.164,2.246,0x513827)
   p(0,y+1.126,.127,1.067,2.186,0xdfb07e,'shutter',1.246)
   lip(0,y+2.325,1.394)
   b(-.876,y+1.233,.134,.283,.363,.149,0x3c7970)
   sillGrill(0,H-2.37,1.01)
  }else if(j===9){
   for(let a of [-4.791,-1.47,2.06,5.1])sillGrill(a,H-2.382,1.122)
   for(let a of [-4.48,4.517]){
    let v=Y(a)+.639
    win(a,v,1.154,1.527,.697,red,0x512e20)
    lip(a,v+1.684,1.405)
   }
   door(-.748,1.454,0x693626,false,0xc58259,2.339)
   lip(-.748,Y(-.748)+2.488,1.813)
  }else{
   let x=-L+2.588
   sillGrill(x,H-2.37,1.033)
   win(x,Y(x)+.292,1.017,1.51,.85,red)
   b(x+1.298,H-1.6,.218,.76,.53,.42,0xd7d4ca)
   r(x+1.32,H-1.6,.435,x+1.32,H-1.6,.452,.201,0x59524a,14)
   for(let x of [-.526,5.81])win(x,H-2.591,.91,1.155,.92,red)
   door(3.018,1.469,0x6a4830)
  }
  return true
 }
 if(i===316&&(j===0||j===10)){
  const cut=0xd4b992,slab=0xd1b080
  socle(H-5.276,'old',slab)
  if(j===0){
   for(let k=0;k<16;k++)b(-L+.182,H-.332-k*.369,.086,k%2?.301:.452,.334,.174,cut,true)
   const x=-1.199,y=H-3.184
   windowBay(f,x,y,1.238,2.133,wood,cut,true,false,.951,false,0x694e39)
   for(let n=0;n<9;n++){
    let u=x+(n-4)*.174
    r(u,y+.39,.622,u,y+.552,.622,.04,iron,4,.015)
   }
   b(x,y+2.253,.134,1.691,.133,.214,cut)
   let a=1.317
   door(a,1.312,0x5c3626,false,cut,2.531)
   b(a,Y(a)+2.651,.131,1.849,.179,.303,cut)
   win(3.445,H-4.702,1.18,1.815,.354,cut)
   door(5.225,1.22,0x553222,false,cut,2.604)
   windowBay(f,5.079,H-2.983,1.063,2.01,wood,cut,true,false,.55,false,0x5e493d)
   p(5.138,H-2.504,.665,.919,.572,0xffffff,'tobacco')
  }else{
   for(let k=0;k<16;k++)b(L-.128,H-.332-k*.369,.073,.279,.334,.133,cut,true)
   for(let a of [L-1.649,L-9.508,-L+4.4]){
    let y=Math.max(Y(a)+.13,H-5.44)
    win(a,y,.918,Math.min(1.528,H-3.76-y),.32,cut)
   }
   for(let a of [L-7.936,-L+3.838])win(a,H-2.573,1.03,1.211,.853,cut,wood,false)
   door(L-10.896,1.142,0x4d3023,false,cut)
   p(L-1.173,H-3.126,.132,1.151,.311,0xffffff,'caracol')
  }
  return true
 }
 if(i===377&&j===2){
  socle(H-2.934,'rock',0xcbb99c)
  for(let a of [-6.65,-2.36,1.976]){
   win(a,H-4.483,1.722,.888,false,0xaf7759)
   win(a,H-2.31,1.672,1.527,.51,0xc29d76)
  }
  for(let a of [-8.671,-4.515,-.225,4.289,8.666]){
   p(a,(H-1)/2,.059,.434,H+1,0xdda780,'lightBrick',1.73)
  }
  door(6.362,3.29,0x51362b,true,0xb38a72,2.72)
  p(6.377,H-1.833,.113,3.518,.531,0xb6ccd4,'glass')
  for(let k=0;k<18;k++)p(4.72+k*.194,H-1.842,.118,.016,.541,0xf2eee3)
  return true
 }
 if(i===41&&j<=3){
  if(j===3){
   p(0,(H-1)/2,.003,2*L,H+1,0xecd5b4,'plaster',3.3)
   for(let j=0;j<4;j++){
    const u=L*(j*.5-.75)
    socle(Y(u)+.83,'rock',0xc6ae93,L/2,u)
   }
   for(const u of [-4.84,1.67,4.85])win(u,H-2.37,1.2,1.48,.24,0xeee7d5,0xe0ded3,false)
   win(4.85,Y(4.85)+1.08,1.08,1.17,.23,0xcbac83)
   door(1.67,1.23,0x735445)
   r(-L+.21,-.57,.087,-L+.21,H,.087,.064,0x8e5e45)
   return true
  }
  socle(H-3.113,'rock',0xd6b491)
  if(j===0){
   for(let a of [-1.42,1.42]){
    win(a,H-2.705,1.337,1.58,.729,0xc58b6a)
    let y=Math.max(H-4.74,Y(a)+.157)
    if(H-3.443-y>.28)win(a,y,1.829,H-3.443-y,.063,0xa27653)
   }
  }
  if(j===1){
   win(3.35,H-2.85,2.613,1.684,.787,0xc89368)
   win(3.35,H-4.577,3.252,.899,false,0xb59372)
   let a=-1.52
   door(a,3.57,0x614d43,true,0xc18356,2.368)
   p(a,H-1.636,.083,6.261,2.299,0x573b2e)
   p(a,H-2.476,.171,6.297,.858,0xda8b51,'lightBrick',1.66)
   for(let u of [-4.62,-1.08,1.543])b(u,H-1.529,.177,.263,2.765,.218,0xf4eee4)
  }
  return true
 }
 if(i===42&&j===2){
  const u=L*.381
  p(u,1.364,.096,L*1.136,2.734,0x685143)
  door(-.21,1.204,0xcdc0a7)
  for(let a of [-L*.615,L*.545]){
   win(a,.87,1.697,1.475,.748,0xba9273)
   for(let k=0;k<28;k++){
    let q=k*Math.PI/14,c=H-1.302,X=a+.58*Math.sin(q),v=c+.58*Math.cos(q)
    r(X,v,.135,a+.58*Math.sin(q+.225),c+.58*Math.cos(q+.225),.137,.134,k%2?0xa58367:0xae8e74,5)
   }
   r(a,H-1.302,.039,a,H-1.302,.118,.526,0x728189,20)
  }
  for(let a of [L-.18,-1.054,.76])b(a,1.398,.238,.287,2.816,.424,paint)
  b(u,2.788,.254,L*1.153,.29,.514,paint)
  return true
 }
 if(i===190&&j<=2){
  if(j===0)win(1.015,H-2.749,.965,1.296,.44,paint)
  if(j===1||j===2)riders(f,L,H,j)
  if(j===2){
   door(.196,1.042,0x956356,false,paint,2.151)
   p(1.276,Y(1.26)+1.622,.108,.223,.407,0xcac1ab)
   win(2.94,H-2.722,.879,1.315,.666,paint)
  }
  return true
 }
 if(i===80&&j===3){
  for(let a of [-3.974,1.31,4.422])win(a,H-2.137,1.128,1.226,.76,0xede7df,0xe5e4d8)
  let a=3.622
  door(a,.89,0xe3e0d9,false,0xe8e4de)
  win(-.28,H-4.547,1.05,1.082,.27,0xdedbd5,0xefeee6)
  return true
 }
 if(i===79&&(j===1||j===2)){
  let a=j===1?-1.36:-.071
  if(j===1)door(a,.925,0xbc8a60,false,0xfaf2e6)
  win(j===1?.753:-1.073,H-4.694,1.376,1.411,.612,0xf8f2ed)
  win(j===1?.753:-1.073,H-2.221,1.376,1.411,.945,0xf8f2ed)
  return true
 }
 if(i===87&&j===0){
  for(let a of [-4.31,-.764])win(a,H-1.417,.563,.817,false,0xbaa994,0x493d32,false)
  return true
 }
 return false
}
