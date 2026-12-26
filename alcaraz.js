import {chunk,frame,face,tint,blob,addTex,tube} from './geometry.js'
import {meshHeight,prng} from './world.js'
import {southX} from './shared/povedilla.js'
import {speedSigns} from './shared/povedillaScenery.js'

const {sin,cos,PI,hypot}=Math
const white=0xfff8ea,chrome=0xbfc6bf,coal=0x25282b,blue=0x114786,red=0xc94736
const tile=0xb45d37,soil=0xb17552
const spot=(x,z,a=0)=>frame(x,meshHeight(x,z),z,-sin(a),cos(a))

// El arco y los restos de la muralla son la referencia del cruce incluso
// desde el polígono. Comparten lote distante con las siluetas del caserío.
function castle(r){
 const x=-422,z=1596
 const {pt,box,plane}=spot(x,z,.51)
 chunk(x,z,3)
 const R=6.9,H=7.85,W=2.58
 const p=(a,d,v)=>pt(cos(a)*(R+d),H+sin(a)*(R+d),v)
 for(let i=0;i<23;i++){
  const a=i*PI/23,b=(i+1)*PI/23,w=1.89+.19*r()
  face([p(a,0,W),p(a,w,W),p(b,w,W),p(b,0,W)],tint(soil,.78+r()*.58))
  face([p(a,0,-W),p(a,0,W),p(b,0,W),p(b,0,-W)],0x683728)
  face([p(a,w,W),p(a,w,-W),p(b,w,-W),p(b,w,W)],0xb78060)
 }
 // Dovelas, impostas y arranques quebrados de los dos paños laterales.
 for(const s of [-1,1]){
  const h=H+R+2.1
  const post=s*(R+1.4)
  box(post,H/2-3,0,2.8,H+6,2*W,0xa26543)
  box(post,H,0,3.54,.56,2*W+.56,0xc18964)
  for(let i=0;i<6;i++)plane(post,H-1.6*i-.79,W+.02,2.83,1.58,tint(soil,.85+r()*.42),'stone',3.3)
  box(s*(R+2.28),H+(h-H)*.5,0,1.18,h-H,W*2,soil)
  plane(s*(R+2.24),H+(h-H)*.5,W+.01,1.17,h-H,soil,'stone',3.5)
  for(let i=0;i<13;i++){
   const a=i*PI/26,b=(i+1)*PI/26
   const c=s===1?a:PI-a,d=s===1?b:PI-b
   const strip=[p(c,1.73,W-.05),pt(cos(c)*(R+1.76),h,W-.05),
    pt(cos(d)*(R+1.76),h,W-.05),p(d,1.73,W-.05)]
   const y=a=>(sin(a)*(R+1.73)-h+H)*.285
   const u=a=>cos(a)*(R+1.73)*.285
   face(strip,soil,'stone',[u(c),y(c),u(c),0,u(d),0,u(d),y(d)])
  }
  for(let i=0;i<9;i++){
   const y=h-.44-i*(s===1?1.68:1.21)+r()*1.34
   const a=s*(R+3.46+i*1.41)
   box(a,y/2-5,0,1.49,y+10,W*2,tint(soil,.72+r()*.29))
   plane(a,y/2-4,W+.03,1.427,y+8,tint(soil,.89+r()*.26),'stone',3.31)
   box(a,y,0,1.37,.11+r()*.86,W*1.8,soil)
  }
 }
 box(0,H+R+2,0,17.42,.84,W*2.08,0xcb8d61)
 for(const [x,z,w,h,depth,a] of [
  [-391,1558,9,7,8,.35],[-386,1568,17,5,3,.25],[-381,1578,8,11,7,.27],
  [-378,1593,23,5,3,.22],[-373,1609,7,10,8,.24],[-370,1620,12,4,3,-.25],
  [-375,1633,11,8,9,-.51],[-356,1597,14,12,13,.4],[-351,1611,11,6,6,.45]
 ]){
  const {box,plane}=spot(x,z,a)
  chunk(x,z,3)
  const c=tint(0xba8666,.9+r()*.3)
  box(0,h/2-4,-depth/2,w,h+8,depth,0x956549)
  plane(0,h/2-3,.025,w,h+6,c,'stone',4.1)
  for(let i=0;i<w;i++){
   const y=.3+1.16*r()
   box(i-w/2+.5,h+y/2,-depth/2,1.07,y,depth*.987,tint(c,.63+.35*r()))
  }
  if(h>6){
   plane(-1.68,h-2.67,.069,.57,1.78,0x442f20)
   plane(1.68,h-2.67,.069,.57,1.78,0x442f20)
   box(w*.38,h+.84,-depth/2,w*.25,2.17,depth*.92,0xa77456)
  }
 }
}

// Faldones paralelos a la calle, casas encaladas y las dos torres de la plaza.
function village(r,cross,facades){
 for(let j=0;j<6;j++){
  const x=-435+j*18.6
  for(let z=1395+j*4;z<1512+j*4;){
   const w=6.3+6.84*r(),d=7.3+3*r(),h=3.64+2.85*Math.floor(r()*2.57)
   z+=w+.67+r()*3.2
   if(z>1522&&j===0||z<1452&&j===0||j>2&&z>1445&&z<1485)continue
   const X=x+r()*3.6
   chunk(X,z,3)
   const {box,pt,plane}=spot(X,z,(r()-.5)*.49)
   const c=facades[Math.floor(r()*facades.length)]
   box(0,h/2-2.63,-d/2,w,h+5.26,d,c)
   const g=w/2+.28,ridge=h+1.72
   for(const s of [-1,1]){
    const v=s>0?.37:-d-.37
    face([pt(-g,h,v),pt(g,h,v),pt(g,ridge,-d/2),pt(-g,ridge,-d/2)],
     tint(tile,.81+.54*r()),'tile',[0,0,w/2.4,0,w/2.4,d/3,0,d/3])
    face([pt(s*w/2,h,0),pt(s*w/2,h,-d),pt(s*w/2,ridge,-d/2)],c)
   }
   if(r()<.59)box(w*.27,ridge-.09,-d*.61,.71,2,.81,white)
   for(let b=h-1.66;b>.72;b-=2.96){
    for(let i=-1;i<=1;i++)if(r()>.12){
     const a=i*w*.295,ww=.82+r()*.56,door=b<2.5&&i===0
     plane(a,b-(door?.51:0),.038,door?1.77:ww,door?2.54:1.5,0x493729)
     plane(a,b+.796,.056,ww+.44,.18,0xbf9669)
     if(!door&&j<3)plane(a,b-.745,.056,ww+.37,.11,0xc79974)
    }
   }
   plane(0,.27,.021,w,.56,0xc79974)
   plane(0,h-.076,.018,w,.154,0x9c5e40)
  }
 }
 for(const s of [-1,1]){
  const x=-366,z=1467+s*11.7
  const f=spot(x,z,.26),h=s===1?18.4:21.7
  chunk(x,z,3)
  f.box(0,h/2-2,0,6,h+4,6,0xc49668)
  for(const y of [h-7.3,h-6.6,h-.36,h])f.box(0,y,0,6.52,.38,6.52,0xf7ddb8)
  for(const sign of [-1,1]){
   for(const t of [-1.25,1.25]){
    f.box(t,h-3.5,3.01*sign,1.22,3.93,.117,0x3f261c)
    f.box(3.01*sign,h-3.5,t,.117,3.93,1.22,0x3f261c)
   }
   for(const t of [-2.7,2.7])f.rod(t,h,sign*2.7,t,h+1.44,sign*2.7,.34,0xd7b891,4,.09)
  }
  f.rod(0,h+.25,0,0,h+4.7,0,4.55,s===1?0x825640:0x394244,4,.208)
  cross(f,0,h+4,0,2.72)
 }
}

// Cartelería agrupada en una sola textura para toda la travesía.
function artwork(){
 addTex('travesia',512,1280,g=>{
  g.textAlign='center';g.textBaseline='middle'
  const line=(i,text,bg,fg='white')=>{
   g.fillStyle=bg;g.fillRect(0,i*128,512,128)
   g.font='bold italic 95px Arial';g.fillStyle=fg;g.fillText(text,256,i*128+69,485)
  }
  line(0,'EuroTaller','#10498c')
  line(1,'BAR · COMIDAS','#66341b','#ffe3aa')
  line(2,'REPSOL','#faf7e9','#101d37')
  line(3,'DIESEL   1,499','#292b26','#ffcf22')
  line(4,'S 95   1,569','#292b26','#ffc72f')
  line(5,'MENÚ','#fae43a','#4e2d15')
  line(6,'DIARIO','#fffbef','#6f2918')
  line(7,'AUTOBÚS','#226492')
  g.fillStyle='white';g.fillRect(0,1024,512,256)
  g.lineWidth=21;g.strokeStyle='#c11118'
  g.beginPath();g.arc(128,1152,117,0,PI*2);g.stroke()
  g.fillStyle='#252525';g.font='bold 131px Arial';g.fillText('50',128,1164)
  g.strokeStyle='#333';g.lineWidth=8
  for(let i=0;i<5;i++){
   g.beginPath();g.moveTo(228+i*29,1280);g.lineTo(446+i*29,1024);g.stroke()
  }
 })
}
function label({pt},a,b,d,w,h,row){
 const v=1-row/10,u=v-.1
 face([pt(a-w/2,b-h/2,d),pt(a+w/2,b-h/2,d),pt(a+w/2,b+h/2,d),pt(a-w/2,b+h/2,d)],
  white,'travesia',[0,u,.999,u,.999,v,0,v])
}
function curb(z,s,d){
 const a=Math.atan((southX(z+1)-southX(z-1))*.5)
 const x=southX(z)+s*d
 chunk(x,z,5)
 return spot(x,z,(s===1?0:PI)-a)
}
function garage(z,s,workshop=false){
 const f=curb(z,s,24),{pt,box,plane}=f
 const w=17,h=workshop?6:5.27,c=workshop?white:0xd9bf9f
 box(0,h/2-2,-7,w*2,h+4,14,c)
 for(const d of [0,-14])face([pt(-w,h,d),pt(w,h,d),pt(0,h+1.66,d)],c)
 for(const v of [-1,1]){
  const a=v*(w+.33)
  face([pt(a,h,.39),pt(0,h+1.66,.39),pt(0,h+1.66,-14.5),pt(a,h,-14.5)],
   workshop?0x48536a:0x366059,'sheetMetal',[0,0,3,0,3,2,0,2])
  box(a/2,h-.04,.08,w+.32,.53,.39,workshop?blue:0x38633d)
  plane(v*8.15,1.8,.11,7.23,5.04,workshop?0x808689:blue,'sheetMetal',4)
  plane(v*2.8,1.9,.13,2.4,1.59,0x243546)
 }
 if(workshop)label(f,0,4.76,.18,12,1.86,0)
}
function car(z,s,d,c,van=false){
 const {box,rod,pt}=curb(z,s,d)
 box(0,.68,0,4.45,.769,1.89,c)
 const h=van?1.98:1.526
 const window=(side,left)=>pt(left?-.87:.97,h,side*.799)
 for(const side of [-1,1]){
  face([pt(-1.914,1,side*.909),pt(1.7,1,side*.909),window(side,false),window(side,true)],0x27323b)
  face([pt(side>0?1.7:-1.914,1,-.909),pt(side>0?1.7:-1.914,1,.909),
   window(1,side<0),window(-1,side<0)],0x27323b)
 }
 if(van)box(-1.13,1.51,0,2.23,1.16,1.885,c)
 box(.05,h+.035,0,1.99,.117,1.68,c)
 box(-.12,1.24,0,.124,.56,1.824,c)
 box(0,.37,0,4.51,.138,1.92,coal)
 for(const t of [-1,1]){
  rod(t*1.36,.346,1,t*1.36,.346,-1,.347,coal,8)
  rod(t*1.36,.346,1.027,t*1.36,.346,1,.177,chrome,8)
  box(t*2.166,.81,.77,.17,.24,.46,t===1?white:red)
  box(t*2.25,.625,0,.046,.16,.625,white)
  box(.981,1.163,t,.23,.15,.22,c)
 }
}
function bar(){
 const f=curb(1260,-1,22),{box,plane,pt}=f
 box(0,2.18,-5,24,8.48,10,0xf6d8a8)
 box(0,6.42,-5,24.5,.51,10.48,tile)
 box(0,3.13,.37,24,.21,1.31,0xb47744)
 box(0,.266,.055,24,.95,.18,soil)
 for(let i=-2;i<=2;i++){
  plane(i*4.62,4.832,.05,1.88,1.93,0x52382a)
  plane(i*4.62,4.786,.07,1.56,1.72,0x34444b)
  plane(i*4.62,1.181,.19,i===0?2:3.64,i===0?3.13:1.93,0x35312b)
 }
 label(f,0,3.13,1.04,9.1,1.22,1)
 for(const i of [-1,0,1]){
  box(-10+i*1.8,.59,3.23,1.42,1.27,1.1,i===0?0x377c36:0x787566)
  box(-10+i*1.8,1.23,3.23,1.46,.17,1.21,i===0?0x357136:coal)
 }
 const ad=frame(...pt(12.25,0,6),-.93,.368)
 ad.box(0,1.34,0,.197,5.71,.19,chrome)
 ad.box(0,3.6,0,2.66,2.52,.118,coal)
 label(ad,0,4.2,.068,2.55,1.19,5)
 label(ad,0,3,.068,2.55,1.19,6)
 const stop=curb(1307,-1,16.9)
 stop.box(0,2.85,0,6.8,.18,3.4,blue)
 stop.box(0,1.23,-1.27,6.3,3.12,.15,0x738a91)
 stop.box(0,.48,-.64,4,.19,.58,tile)
 for(const s of [-1,1])stop.box(3.21*s,1.22,.93,.12,3.12,.12,chrome)
 label(stop,0,2.74,1.73,3.17,.77,7)
}
function pumps(){
 const f=curb(1414,1,18.43),{box,plane,pt}=f
 box(0,2.38,-12,24,8.56,8.7,white)
 plane(0,3.89,-7.61,18.21,2.2,0x3c4651)
 box(0,5.87,0,24,1.12,9.01,white)
 box(0,5.51,0,24.08,.41,9.08,coal)
 box(0,5.7,0,24.12,.22,9.1,0xf37218)
 box(0,5.9,0,24.13,.18,9.13,0xc43224)
 label(f,0,5.92,4.6,6.04,1.084,2)
 for(const i of [-1,0,1]){
  const a=i*8.56
  box(a,2.33,-.77,.62,6.11,.76,white)
  box(a,.037,0,2.89,.44,4.6,chrome)
  for(const s of [-1,1]){
   const u=a+s*.673
   box(u,.971,.55,1.14,1.51,.92,coal)
   box(u,.704,.55,1.172,.862,.936,s<0?0xec6014:0x348b4d)
   box(u,1.57,.55,1.21,1.01,.954,white)
   box(u,1.672,1.04,.89,.417,.047,0x172b32)
   box(u,2.12,.57,1.25,.148,1.06,coal)
  }
 }
 const ad=frame(...pt(-17.7,0,3.24),-.981,.194)
 ad.box(0,3,0,2.44,7.37,.52,0x233141)
 ad.box(0,6.61,0,2.78,.41,.61,0xf48b1f)
 ad.box(0,6.39,0,2.78,.19,.61,red)
 for(let i=0;i<3;i++)label(ad,0,5.91-i*.79,.272,2.41,.7,i+2)
}

function crossing(){
 for(const [z,limit] of speedSigns){
  const x=southX(z)-7.53
  chunk(x,z,4)
  const {box,pt,rod}=frame(x,meshHeight(x,z),z,-1,0)
  box(0,1.34,0,.112,2.87,.112,chrome)
  rod(0,2.67,0,0,2.67,.126,.59,0x697176,24)
  for(let i=0;i<24;i++){
   const a=i*PI/12,b=a+PI/12,u=limit?.25:.75
   const p=t=>pt(.578*cos(t),2.67+.578*sin(t),.133)
   face([pt(0,2.67,.133),p(a),p(b)],white,'travesia',
    [u,.1,u+.249*cos(a),.1+.099*sin(a),u+.249*cos(b),.1+.099*sin(b)])
  }
 }
 const island=[[-483.1,1534],[-478.8,1545],[-473.6,1550.3],[-476.6,1550.3],[-482.8,1548],[-483.1,1534]]
 chunk(-480,1545,5)
 for(let i=1;i<island.length;i++){
  const [x,z]=island[i-1],[u,v]=island[i]
  const n=Math.ceil(hypot(u-x,v-z))
  face([[x,8.161,z],[u,8.161,v],[-480,8.161,1546.8]],0x557431)
  for(let k=0;k<n;k++){
   const p=(j,b)=>[x+(u-x)*j/n,b,z+(v-z)*j/n]
   face([p(k,8),p(k+1,8),p(k+1,8.17),p(k,8.17)],k%2?white:red)
  }
 }
 // Cebreado junto al carril de giro y flecha de acceso al casco urbano.
 const paint=(x,z)=>[x,8.029,z]
 for(let i=0;i<8;i++){
  const z=1522+i*1.94,x=-484.69+i*.127
  face([paint(x,z),paint(x,z+.664),paint(x-1.11,z+2.03),paint(x-1.11,z+1.39)],white)
 }
 for(let i=0;i<2;i++){
  const f=frame(-481.62+i*2.88,8,1543.4+i*4,-1,0)
  f.box(0,.61,0,.128,1.31,.11,chrome)
  f.box(0,1.024,0,1.47,.72,.086,coal)
  for(const a of [-.39,.24])for(const s of [-1,1]){
   face([f.pt(a-.03,1.024,.046),f.pt(a+.26,1.024,.046),
    f.pt(a+.02,1.024+s*.335,.046),f.pt(a-.27,1.024+s*.335,.046)],white)
  }
 }
 face([paint(-488,1537),paint(-488.33,1537),paint(-488.33,1542.31),paint(-488,1541.95)],white)
 face([paint(-488,1541.95),paint(-488.33,1542.31),paint(-486.76,1542.31),paint(-486.76,1541.95)],white)
 face([paint(-486.79,1541.36),paint(-485.57,1542.12),paint(-486.79,1542.94)],white)
}
function hills(r){
 const tree=(x,z,h)=>{
  const y=meshHeight(x,z)
  chunk(x,z,3)
  const f=frame(x,y,z)
  f.box(0,h*.22,0,.27,h*.67,.29,0x493720)
  blob(x,y+h*.63,z,h*.41,h*.6,h*.36,0x284221,0,.13,r)
 }
 for(let i=0;i<61;i++)tree(-389+r()*56,1651+r()*63,6+r()*7)
 for(let i=0;i<137;i++){
  const z=1389+r()*317,x=-441+r()*51
  if(z>1525&&z<1568||z<1455&&x< -422||z>1575&&z<1614&&x< -412)continue
  const h=.7+r()*2.49
  chunk(x,z,3)
  blob(x,meshHeight(x,z),z,h*1.1,h*.87,h,r()<.5?0x69702b:0x605e23,0,.14,r)
 }
 for(let i=0;i<78;i++){
  const z=1047+r()*316,x=southX(z)+(i%2?1:-1)*(8+r()*4)
  if(z>1180&&z<1329)continue
  const h=.27+r()*.54
  chunk(x,z,4)
  blob(x,meshHeight(x,z),z,h,h*.61,h,r()<.5?0x918142:0x6a6124,0,.19,r)
 }
 // Pequeñas matas de esparto junto a la cuneta, sin tapar la señalización.
 for(let i=0;i<260;i++){
  const z=1459+r()*264,x=southX(z)+(i%2?1:-1)*(8+r()*18)
  if(x> -486&&z>1514&&z<1564)continue
  const y=meshHeight(x,z)-.06
  chunk(x,z,4)
  for(let n=0;n<11;n++){
   const a=x+r()*.96,b=z+r()*.91,h=.21+r()*.54
   face([[a,y,b-.123],[a+.09,y,b+.107],[a+r()*.38,y+h,b+r()*.28]],tint(0xb4983e,.58+r()*.89))
  }
 }
 // Líneas de media tensión al lado contrario del castillo.
 let prev
 for(let z=1050;z<1690;z+=48){
  const x=southX(z)-35
  chunk(x,z,5)
  const f=frame(x,meshHeight(x,z),z)
  f.box(0,4,0,.29,11.36,.29,0xb7ac92)
  f.box(0,9.3,0,4.52,.23,.26,coal)
  for(const s of [-2,0,2]){
   if(!prev)continue
   const a=prev.pt(s,9.52,0),b=f.pt(s,9.52,0),c=a.map((t,i)=>(t+b[i])/2-(i===1?1.26:0))
   tube(a,c,.033,.033,coal,3);tube(c,b,.033,.033,coal,3)
  }
  prev=f
 }
 // Estratos rojizos y afloramientos junto a la última cuesta.
 for(let i=0;i<59;i++){
  const z=1681+i*3,x=southX(z)+33+r()*11
  chunk(x,z,5)
  const y=meshHeight(x,z)
  for(let j=0;j<3;j++)
   blob(x+j*.91,y+.68*j,z,2.75,.95+r()*.48,3.76,[0x98603f,0xb07950,0xc49264][j],0,.09,r)
 }
}
export function alcaraz(cross,facades){
 const r=prng(277)
 castle(r)
 village(r,cross,facades)
 hills(r)
 artwork()
 for(const s of [-1,1])for(const z of [1079,1120,1154])garage(z,s)
 for(const z of [1209,1247,1291])garage(z,1,z!==1291)
 garage(1210,-1)
 car(1199,1,16.9,white,true)
 car(1213,1,16.8,red)
 car(1220,1,18.1,coal)
 car(1245,1,17.4,white,true)
 car(1253,-1,16.8,blue)
 car(1293,-1,17,chrome)
 bar()
 pumps()
 crossing()
}
