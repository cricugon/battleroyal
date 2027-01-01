import {alcaraz} from './alcaraz.js'
import {addTex,chunk,frame,face,tint,lod,blob} from './geometry.js'
import {meshHeight,prng,solid,barrier} from './world.js'
import {POVEDILLA,national,spur,southX} from './shared/povedilla.js'
import {RIVER_ROAD} from './shared/river.js'
import {riverbank} from './riverbank.js'
import {frontages,signs,posts,reflectors,railSegments,stoneWall,enclosures,returnTurn,rightTurn,laneWidth} from './shared/povedillaScenery.js'

const {sin,cos,PI}=Math
const limestone=0xd4ac7d,lime=0xfff6df,clay=0xcd7b56,iron=0x302a23
function gable({pt,box},w,h,rise,d,c){
 const edge=w*.5+.28
 for(const s of [-1,1]){
  const front=s>0?0:-d
  face([pt(-s*w/2,h,front),pt(s*w/2,h,front),pt(0,h+rise,front)],c)
  const roof=[pt(0,h+rise+.12,.29),pt(edge*s,h+.07,.29),
   pt(edge*s,h+.07,-d-.29),pt(0,h+rise+.12,-d-.29)]
  if(s<0)roof.reverse()
  face(roof,clay,'tile',[0,0,w/4,0,w/4,d/1.53,0,d/1.53])
  box(edge*s,h,-d/2,.12,.17,d+.56,0x743c26)
 }
 box(0,h+rise+.126,-d/2,.22,.11,d+.63,0xad5a3d)
}
function arch({pt,box},x,y,z,r,w,h,stone){
 const n=19
 const corner=(a,d,u)=>pt(x+cos(a)*(r+d),y+h+sin(a)*(r+d),z+u)
 for(let i=0;i<n;i++){
  const a=i*PI/n+.003,b=(i+1)*PI/n-.003,top=i===9?1.27*w:w
  const c=tint(stone,1-.08*(i%3))
  face([corner(a,0,w),corner(a,top,w),corner(b,top,w),corner(b,0,w)],c)
  face([corner(b,0,w),corner(b,0,0),corner(a,0,0),corner(a,0,w)],tint(stone,.62))
  face([corner(a,top,w),corner(a,top,0),corner(b,top,0),corner(b,top,w)],c)
 }
 for(const s of [-1,1]){
  const a=x+s*(r+w*.5)
  for(let i=0;i<6;i++)box(a,y+h*(i+.5)/6,z+w/2,w,h/6-.012,w,tint(stone,.92+.08*(i%2)))
  box(a,y+h,z+w*.56,w*1.27,.137,w*1.21,stone)
  box(a,y+.17,z+w*.54,w*1.22,.36,w*1.12,tint(stone,.83))
 }
}
function cross({box},x,y,z,size){
 box(x,y+size*.5,z,size*.073,size,size*.073,iron)
 box(x,y+size*.67,z,size*.59,size*.073,size*.073,iron)
}
function parish(){
 const {x,z,y}=POVEDILLA
 const f=frame(x-8,y,z,0,-1),{pt,box,rod,plane}=f
 chunk(x-8,z,3)
 box(0,3,-8,11.8,7.86,15.98,0xdfc79e)
 plane(0,3.44,0,11.8,6.94,0xffe6bc,'stone',3.3)
 gable(f,11.8,6.93,2.1,16,0xd7b98e)
 for(const s of [-1,1]){
  box(s*3.94,.39,.066,4,.83,.16,0x926f57)
  box(s*4,.864,.105,4.14,.096,.197,limestone)
  box(s*5.49,3.45,.148,.804,6.91,.37,0xc3a17d)
  box(s*5.49,6.76,.18,.966,.245,.47,limestone)
  rod(0,9.034,.283,s*6.168,6.927,.283,.127,0x813c23,8)
 }
 cross(f,0,9.1,0,1.14)
 // Espadaña lateral con vano abierto, yugo de madera y campana de bronce.
 const bx=-4.15
 box(bx,6.91,-.6,3.15,.42,1.13,0xa88057)
 for(const s of [-1,1])box(bx+s*1.21,8.52,-.65,.91,2.91,1.12,0xd4b68c)
 box(bx,10.06,-.6,3.4,.405,1.2,0xa88057)
 gable(frame(...pt(bx,0,0),0,-1),3.42,10.25,.88,1.2,limestone)
 cross(f,bx,11.1,-.66,1.26)
 box(bx,9.35,-.65,1.58,.29,.34,0x593723)
 rod(bx,9.23,-.65,bx,8.54,-.65,.26,0x8c6942,16,.432)
 rod(bx,8.54,-.65,bx,8.29,-.65,.43,0xb39351,16,.591)
 rod(bx,8.27,-.65,bx,8.13,-.65,.094,iron)
 chunk(x-8,z,5)
 // Puerta de cuarterones tallados en roble y óculo con radios de hierro.
 arch(f,0,.088,.016,1.48,.415,2.68,limestone)
 box(0,.044,.395,4.41,.106,1.42,0xba9f7d)
 box(0,.115,.318,4.17,.102,.744,0xdac6a9)
 for(let i=0;i<22;i++){
  const u=(i-10.5)*.134
  const h=2.622+Math.sqrt(1.48**2-u*u)
  box(u,.142+h*.5,.04,.133,h,.078,tint(0x653517,.84+.13*(i%3)))
 }
 box(0,1.48,.092,.032,2.713,.036,0x251912)
 for(let j=0;j<3;j++){
  const v=.562+j*.827
  for(let i=0;i<6;i++){
   const u=(i-2.5)*.478
   box(u,v,.096,.415,.738,.064,0x4c2715)
   box(u,v,.133,.336,.637,.053,0x864221)
  }
  box(0,v+.414,.165,2.98,.066,.047,iron)
 }
 for(const s of [-1,1]){
  rod(.204*s,1.311,.116,.204*s,1.311,.25,.065,0xe3b866)
  for(let j=0;j<10;j++){
   const p=(j,d)=>.095*[cos,sin][d](j*.2*PI)
   rod(.204*s+p(j,0),1.22+p(j,1),.229,.204*s+p(j+1,0),1.22+p(j+1,1),.229,.015,0x996c2c)
  }
  const u=s*2.628
  rod(u,3.24,0,u,3.24,.5,.031,iron)
  rod(u,3.24,.446,u,3.043,.446,.024,iron)
  rod(u,3.07,.446,u,2.948,.446,.054,iron,4,.212)
  rod(u,2.948,.446,u,2.576,.446,.184,0xf6d8a1,4,.154)
  rod(u,2.576,.446,u,2.506,.446,.175,iron,4,.042)
 }
 rod(0,6.09,0,0,6.09,.135,.833,0xb68b5c,28)
 rod(0,6.09,.135,0,6.09,.177,.66,0x243546,28)
 for(let i=0;i<8;i++)rod(0,6.09,.19,.648*cos(PI*i/4),6.09+.648*sin(PI*i/4),.19,.027,0xe2c17c)
 for(const s of [-1,1]){
  const u=s*4.48
  rod(u,.09,.799,u,.66,.799,.286,0x8f4d2a,9,.426)
  rod(u,.64,.799,u,.754,.799,.468,0xb9623c,9)
  blob(...pt(u,1.64,.8),.443,1.143,.444,0x33472b,1,.08,prng(972))
 }
}

function roadLines(axis,half,bend){
 const ink=0xf5f2e8
 let run=0
 for(let i=1;i<axis.length;i++){
  const [x,z]=axis[i-1],[u,v]=axis[i]
  const len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len
  const corner=(s,d)=>{
   const a=x+s*dx+d*dz,b=z+s*dz-d*dx
   return [a,meshHeight(a,b)+.009,b]
  }
  const pieces=Math.ceil(len/2.5)
  for(let j=0;j<pieces;j++){
   const s=len*j/pieces,t=len*(j+1)/pieces
   const a=x+dx*s,b=z+dz*s
   if(!bend&&(a> -517.68||a< -1470))continue
   chunk(a,b,5)
   const paint=(d,w=.073)=>face([corner(s,d+w),corner(s,d-w),corner(t,d-w),corner(t,d+w)],
    ink,'old',[0,0,.07,0,.07,.45,0,.45])
   const opening=bend&&(Math.abs(b-1558)<5||[442,513,563].some(c=>Math.abs(c-b)<4))
   if(bend&&b>=1805){
    if(b<1809||b>2013||b<1966&&j%2||b>=1966&&b<=1994&&j%3===0)paint(-half)
   }else if((!opening&&Math.abs(b-264)>9)||j%2)paint(-half)
   if(!opening||j%2)paint(half)
   if((run+s)%13<4||bend&&(b>1890||b>324&&b<600||b< -550))paint(0)
  }
  run+=len
 }
}
function billboards(){
 addTex('cantera',1024,176,g=>{
  g.fillStyle='#212424';g.fillRect(0,0,1024,176)
  g.fillStyle='#efb743';g.fillRect(8,8,1008,160)
  g.fillStyle='#242727';g.textAlign='center';g.font='bold 98px Arial'
  g.fillText('CANTERA  ·  EL HORCAJO',512,123,954)
 })
 chunk(-517,264,4)
 const front=frame(-517,meshHeight(-517,264),264,0,-1)
 front.box(0,3.98,.11,7.61,1.31,.26,0x35312c)
 front.plane(0,3.98,.25,7.58,1.29,0xffffff,'cantera')
 const rows=Math.ceil(signs.length/2)
 addTex('sierra',1024,256*rows,g=>{
  for(const [i,{text,info}] of signs.entries()){
   g.save();g.translate(i%2*512,Math.floor(i/2)*256)
   g.fillStyle='#fffcf0';g.fillRect(0,0,512,256)
   const red='#ad1b28',black='#161c22'
   g.strokeStyle=info?black:red;g.lineWidth=info?7:15
   g.beginPath();g.roundRect(11,11,490,234,19);g.stroke()
   g.fillStyle=black;g.textAlign='center';g.textBaseline='middle'
   if(info==='river'){
    g.fillStyle='#774934';g.fillRect(0,0,512,256)
    g.strokeStyle='#ffffff';g.beginPath();g.roundRect(11,11,490,234,19);g.stroke()
    g.fillStyle='#fff';g.font='bold 59px Arial';g.fillText('río de',256,53)
    g.font='bold 76px Arial';g.fillText('El Horcajo',256,131,455)
    g.lineWidth=7
    for(let i=0;i<2;i++){
     g.beginPath()
     for(let q=0;q<250;q++)g.lineTo(131+q,183+25*i+8*sin(.071*q))
     g.stroke()
    }
   }else if(info==='N-322'){
    g.fillStyle=red;g.fillRect(129,24,254,91)
    g.font='bold 72px Arial';g.fillStyle='white';g.fillText(info,256,73)
    g.font='bold 86px Arial';g.fillStyle=black;g.fillText(text,256,181,450)
   }else if(info){
    g.font='bold 90px Arial';g.fillText(text,256,87,450)
    g.font='bold 66px Arial';g.fillText(info,256,189,450)
   }else{
    g.font='bold 118px Arial';g.fillText(text,256,139,446)
   }
   g.restore()
  }
 })
 for(const [i,{x,z,dx,dz,w,h}] of signs.entries()){
  const {pt,box}=frame(x,meshHeight(x,z),z,dx,dz)
  chunk(x,z,5)
  for(const t of [-1,1]){
   box(t*w*.296,.476+h*.5,0,.129,1.89+h,.108,0x959995)
   box(t*w*.296,-.106,0,.394,.43,.392,0x9e9584)
  }
  box(0,1.46+h/2,.081,w,h,.067,0x9c9f9e)
  const a=i%2*.5,b=1-Math.floor(i/2)/rows,r=1/rows
  face([pt(-w/2,1.46,.119),pt(w/2,1.46,.119),pt(w/2,1.46+h,.119),pt(-w/2,1.46+h,.119)],
   0xffffff,'sierra',[a,b-r,a+.5,b-r,a+.5,b,a,b])
 }
 for(const [x,z] of reflectors){
  chunk(x,z,4)
  const {box}=frame(x,meshHeight(x,z),z)
  box(0,.394,0,.135,1.111,.128,0xf5f0e2)
  box(0,.719,0,.143,.273,.14,iron)
  box(0,.719,0,.147,.117,.146,0xffbc41)
 }
 for(const [x,z,u,v,r] of railSegments){
  const a=meshHeight(x,z),b=meshHeight(u,v),d=Math.hypot(u-x,v-z)
  const nx=(z-v)/d,nz=(u-x)/d
  chunk(x,z,4)
  barrier([x,z],[u,v],r)
  const f=frame(x,a,z,(u-x)/d,(v-z)/d)
  for(const k of [0,.5])f.box(d*k,.339+(b-a)*k,0,.114,.87,.104,0x747c80)
  f.box(0,.73,0,.075,.132,.178,0xffac20)
  const profile=[[.46,0],[.541,.058],[.615,0],[.706,.058],[.79,0]]
  for(let i=1;i<profile.length;i++){
   const [h,o]=profile[i-1],[H,O]=profile[i]
   face([[x+nx*o,a+h,z+nz*o],[u+nx*o,b+h,v+nz*o],[u+nx*O,b+H,v+nz*O],
    [x+nx*O,a+H,z+nz*O]],i%2?0xa2adb3:0xd9dfe0)
  }
 }
 for(const [x,z,r] of posts)solid(x,z,r)
 for(const [x,z,u,v,r] of enclosures)barrier([x,z],[u,v],r)
}
const facades=[lime,0xead8b8,0xe6bf9e,0xf7edd7,0xf0dbae]
function home({x,z,dx,dz,w,h,d,kind},i){
 const f=frame(x,meshHeight(x,z),z,dx,dz)
 const {plane,box,rod}=f,c=kind==='brick'?0xb56845:kind==='house'?facades[i%facades.length]:lime
 chunk(x,z,3)
 if(kind==='shelter'){
  box(0,1.35,-d,w,2.7,.16,lime)
  box(0,.036,-d/2,w+.22,.15,d+.38,limestone)
  box(0,2.683,-d/2,w+.24,.274,d+.62,lime)
  for(const s of [-1,1]){
   box(s*2.47,1.32,-d/2,.187,2.71,d,lime)
   box(s*1.35,.31,-1.47,.125,.51,.51,0x605447)
  }
  for(const y of [.563,.76,.922])box(0,y,y<.6?-1.49:-1.71,3.54,.12,y<.6?.57:.08,0x935633)
  plane(0,1.612,-1.947,.655,.96,0x4c77af)
  plane(0,1.62,-1.944,.592,.805,lime)
  box(2.94,1.33,.27,.078,2.77,.079,0x7d7e78)
  box(2.94,2.675,.27,.733,.84,.079,0x18477d)
  box(2.94,2.675,.316,.67,.614,.039,lime)
  box(2.94,2.675,.338,.49,.204,.039,0x1b2c40)
  return
 }
 box(0,h/2-.412,-d/2-.012,w,h+.824,d,c)
 gable(f,w,h,1.18+.21*(i%4),d,c)
 box(w*.27,h+1.23,-1.85,.56,2.13,.65,lime)
 box(w*.27,h+2.35,-1.85,.72,.16,.79,clay)
 chunk(x,z,4)
 if(x< -1500){
  box(0,.01,1.023,w,.21,2.09,0xcac0ad)
  for(let i=0;i<8;i++)box(w*((i+.5)/8-.5),.03,2.124,w/8-.012,.216,.204,0x928779)
  if(i%2===0&&kind!=='house'){
   for(const s of [-1,1]){
    const r=prng(311+i+s),a=s*3.549
    box(a,3.54,.795,.922,.241,.287,0xa55a37)
    for(let k=0;k<4;k++){
     blob(...f.pt(a-.344+k*.21,3.757,.81),.228,.187,.274,0x375526,0,.15,r)
     blob(...f.pt(a-.358+k*.21,3.837,.935),.083,.112,.098,i%3===0?0xd4354e:0xf6e3ba,0,.115,r)
    }
   }
  }
 }
 plane(0,h*.5,0,w,h,c,kind==='brick'?'cinder':'plaster',kind==='brick'?1.26:3)
 box(0,.35,.024,w,.81,.065,0x926e55)
 box(0,h-.076,.103,w,.18,.27,0xce9665)
 const garage=kind==='garage'||kind==='workshop'
 if(kind==='balcony'&&x===-1516){
  const side=frame(...f.pt(-w/2,0,-d/2),0,-1)
  side.plane(0,h/2,.014,d,h,lime,'plaster',3)
  side.box(0,.35,.024,d,.81,.065,0x926e55)
  for(const a of [-2.32,1.82]){
   side.box(a,4.383,.086,1.36,1.68,.125,0x283435)
   side.box(a,5.25,.134,1.61,.14,.21,limestone)
   side.box(a,3.54,.136,1.61,.14,.35,limestone)
   for(const s of [-1,1])side.box(a+s*.93,4.39,.075,.49,1.64,.065,0x415a4c)
  }
 }
 if(garage){
  const door=kind==='garage'?0xb12724:0x236042
  for(const step of [0,1]){
   // Portón lateral orientado al coche que llega desde la nacional.
   const side=step===0?f:frame(...f.pt(w/2,0,-d/2),dz,-dx)
   const size=step===0?w:d
   if(step&&kind==='garage'){
    side.plane(0,h/2,.015,d,h,lime,'plaster',3)
    side.box(0,.53,.04,d,1.18,.076,0xa54a3d)
    side.box(-2.51,4.73,.072,.63,.87,.073,iron)
    side.box(1.47,5.81,.058,.054,3.12,.064,iron)
    for(let n=0;n<3;n++)side.box(1.47,7.23-.26*n,.058,.89,.053,.064,iron)
   }
   side.box(0,1.61,.086,4.76,3.27,.125,0x483a35)
   side.plane(0,1.596,.159,4.54,3.15,door,'sheetMetal',1.72)
   side.box(0,1.6,.182,.047,3.01,.05,iron)
   for(const s of [-1,1]){
    side.box(s*size*.374,2.17,.071,1.991,1.02,.08,0x375261)
    for(let n=-2;n<=2;n++)side.box(s*size*.374+n*.335,2.17,.137,.051,1.046,.06,0xf6f1df)
   }
  }
  if(kind==='workshop'){
   box(0,3.694,.206,4.11,.694,.084,0x224732)
   plane(0,3.694,.255,3.96,.605,0xffffff,'talleres')
   return
  }
 }
 if(kind==='balcony'||kind==='brick'||kind==='garage'){
  box(0,3.337,.423,w+.07,.206,1.116,0xe9d2b2)
  box(0,4.308,.968,w,.072,.062,iron)
  for(let k=-15;k<=15;k++)box(.376*k,3.85,.968,.032,.894,.036,iron)
  if(kind==='brick'){
   for(let k=-2;k<=2;k++)box(2.86*k,4.93,.958,.164,2.96,.184,0x994528)
   box(0,6.135,.49,w,.108,1.28,clay)
  }
 }
 const wood=[0x333e33,0x754427,0x51402f,0x476267][i%4]
 for(let k=0;k<4;k++){
  const a=w*(k-1.5)/4,door=k===1
  if(!garage){
   box(a,door?1.13:1.75,.063,door?1.42:1.154,door?2.36:1.21,.083,door?wood:0x334045)
   box(a,2.431,.091,1.46,.18,.19,limestone)
  }
  if(h>4){
   const open=(k+i)%3!==0
   box(a,4.376,.051,1.16,1.56,.082,open?0x253342:wood)
   if(open&&kind==='house'){
    box(a,3.588,.216,1.49,.117,.413,0xe0d4c2)
    box(a,4.263,.421,1.49,.073,.064,iron)
    for(let n=-2;n<=2;n++)box(a+n*.3,3.912,.42,.048,.693,.045,iron)
   }
  }
  if(garage)continue
  lod(0)
  if(door){
   box(a+.423,1.143,.136,.075,.297,.062,0xc29746)
   for(const s of [-1,1])box(a+s*.273,1.724,.113,.447,.719,.056,0x29251f)
  }else for(let n=-2;n<=2;n++)box(a+n*.217,1.742,.135,.027,1.24,.033,iron)
  lod(4)
 }
 if(i%2){
  rod(-3.16,3.29,.1,-3.16,3,.575,.034,iron)
  box(-3.16,2.8,.602,.29,.392,.261,0xf5d3a1)
  box(-3.16,3,.602,.37,.075,.358,iron)
 }
}
function line(x,z,X,Z,width,c=0xefe9d4,y=.011){
 const length=Math.hypot(X-x,Z-z),dx=(Z-z)/length*width/2,dz=(x-X)/length*width/2
 function pair(u,v,s){
  const a=u+s*dx,b=v+s*dz
  return [a,meshHeight(a,b)+y,b]
 }
 face([pair(x,z,1),pair(x,z,-1),pair(X,Z,-1),pair(X,Z,1)],c)
}
function arrows(){
 for(const [x,z,turn] of [[-457.91,342,false],[-451.87,399,false],[-495.4,1872,true],[-495.4,1924,true],[-495.4,1961,true]]){
  chunk(x,z,4)
  const a=turn?0:southX(z+1)-southX(z)
  line(x,z-3,x+4*a,z+1,.34)
  if(turn)line(x,z+1,x-1.42,z+1,.34)
  for(const s of [-1,1]){
   if(turn)line(x-1,z+1+s*.69,x-1.96,z+1,.265)
   else line(x+3*a+s*.678,z+.47,x+4*a,z+1.79,.258)
  }
 }
 // Pintura en espiga de la isleta de entrada y separación del carril de giro.
 for(let z=292;z<331;z+=3.21){
  chunk(southX(z),z,4)
  const w=Math.min(1.03,(331-z)*.073)
  line(southX(z)-w,z,southX(z+1),z+1,.32)
  line(southX(z)+w,z,southX(z+1),z+1,.32)
  for(const s of [-1,1])line(southX(z)+s*w,z,southX(z+3.21)+s*Math.min(1.03,(327.79-z)*.073),z+3.21,.145)
 }
 chunk(-494,1880,5)
 for(let z=1805;z<1966;z+=2.5){
  if(z>=1820&&z<1840)continue
  const end=Math.min(1966,z+2.5)
  line(southX(z)-laneWidth(z),z,southX(end)-laneWidth(end),end,.156)
 }
 chunk(-497,1988,5)
 for(const [arc,taper] of [[rightTurn(20.78),.41],[returnTurn(21.78),.41],[rightTurn(24),0]]){
  const edge=arc.map(([x,z],i)=>[x-taper*(1-i/(arc.length-1)),z])
  for(let i=1;i<edge.length;i++)line(...edge[i-1],...edge[i],.182)
 }
 line(-517.68,1993.22,-515,1993.22,.16)
 // Isleta pintada entre la calzada y el nuevo carril. El ceda el paso
 // mira hacia el tráfico que llega por la CM-3208 desde Povedilla.
 line(-493.63,1966,-493.63,1986,.154)
 line(-493.63,1986,-504.34,1986,.154)
 for(let j=0;j<6;j++){
  const z=1974+j*2.15,x=-517.68+Math.sqrt(24**2-(z-1966)**2)
  line(x+.29,z,-493.81,z-1.54,.348)
 }
 for(let i=0;i<5;i++)line(-503,1990.21+i*.68,-503,1990.62+i*.68,.48)
 for(let i=0;i<6;i++)line(-516.32+i*2.17,1990,-515.05+i*2.17,1990,.145)
 line(-509,1990.56,-509,1992.98,.166)
 for(const v of [1990.56,1992.98])line(-509,v,-512.5,1991.77,.172)
 const yieldSign=frame(-509,meshHeight(-509,1997.5),1997.5,0,1)
 yieldSign.rod(0,-.3,0,0,2.46,0,.067,0x777e81)
 for(const [s,w,c] of [[1,.09,0xb51d13],[.67,.1,0xfcf9f1]]){
  const q=(x,y)=>yieldSign.pt(x*s,2.192+y*s,w)
  face([q(-.664,.379),q(0,-.792),q(.664,.379)],c)
 }
 // Señal triangular de curvas una vez tomado el ramal.
 addTex('sierraCurves',256,256,g=>{
  g.beginPath();g.moveTo(128,12);g.lineTo(244,239);g.lineTo(12,239);g.closePath()
  g.fillStyle='white';g.fill();g.strokeStyle='#c22026';g.lineJoin='round';g.lineWidth=21;g.stroke()
  g.beginPath();g.moveTo(158,211);g.bezierCurveTo(158,161,74,182,132,132);g.lineTo(143,102)
  g.strokeStyle='#111';g.lineWidth=19;g.stroke()
 })
 const {rod,pt}=frame(-538,meshHeight(-538,1983.5),1983.5,0,-1)
 rod(0,-.1,0,0,2.52,0,.066,0x979c9d)
 face([pt(-.69,1.42,.091),pt(.69,1.42,.091),pt(0,2.702,.091)],0xffffff,'sierraCurves',[0,.045,1,.045,.5,.96])
}
function riverside(){
 const random=prng(331)
 for(let i=0;i<5;i++){
  const x=-457.2-i*.57,z=504+i*1.41
  chunk(x,z,4)
  const {rod}=frame(x,meshHeight(x,z),z)
  rod(0,0,0,0,.868,0,.115,0x178159)
  for(const y of [.461,.671])rod(0,y,0,0,y+.116,0,.118,0xf5f2e9)
 }
 for(const [x,z] of stoneWall){
  const {plane,box}=frame(x,meshHeight(x,z),z,0,1)
  chunk(x,z,4)
  box(0,.295,0,3.55,1.52,.46,0x918169)
  plane(0,.571,.246,3.41,.966,0xf2e5d8,'stone',2.55)
  for(let i=0;i<6;i++)box(i*.51-1.27,1.09,.025,.497,.13+.14*random(),.51,tint(limestone,.73+.3*random()))
 }
 for(const z of [293,334,367]){
  const x=southX(z)+6.45
  chunk(x,z,4)
  const {box,rod}=frame(x,meshHeight(x,z),z,-.95,.312)
  for(const s of [-1,1])rod(s*.73,.14,0,s*.73,2.54,0,.058,0x8c9498)
  box(0,2.129,.076,2.682,.943,.096,0xfcf8ed)
  for(let i=-1;i<=1;i++)for(const s of [-1,1])rod(i*.86-.14,2.129+s*.375,.16,i*.86+.236,2.129,.16,.118,0x161a1c,5)
 }
 // Zarzas bajas en ambas márgenes, bajo los chopos de la ribera.
 for(let i=0;i<63;i++){
  const z=238+2.4*i,x=southX(z)+(i%2?1:-1)*(8.36+random()*5.13)
  if(!(i%2)&&Math.abs(z-264)<11)continue
  chunk(x,z,4)
  blob(x,meshHeight(x,z)+.39,z,.915,.65+random()*.764,2.17,tint(0x546929,.74+random()*.52),0,.179,random)
 }
}
function garden(){
 const f=frame(-1495,meshHeight(-1495,1980.49),1980.49,1,0)
 const {box,rod,pt}=f
 chunk(-1495,1980,4)
 for(let i=-2;i<=2;i++){
  box(i*5,.364,0,4.99,.907,.26,0xccab88)
  f.plane(i*5,.409,.143,5,.79,0xd78c66,'cinder',1.8)
  box(i*5,.854,0,5,.094,.36,limestone)
  rod(i*5,.86,0,i*5,1.736,0,.039,0x39402f)
 }
 for(let k=0;k<3;k++)rod(-12.5,.922+k*.36,0,12.5,.922+k*.36,0,.013,0x393d32,5)
 for(let row=1;row<=3;row++){
  box(0,.156,-row*1.82,24,.24,.857,0x743c26)
  for(let j=0;j<20;j++){
   const x=-11+j*1.14
   blob(...pt(x,.527,-row*1.82),.492,.49+.109*sin(j),.529,0x486124,0,.153,prng(row*32+j))
   if(j%2)blob(...pt(x,.739,-row*1.82+.37),.089,.09,.078,0xc13223)
  }
 }
 for(const s of [-1,1])rod(s*6,.3,-1,s*6,2.94,-1,.064,0x564f42)
 rod(-6,2.856,-1,6,2.856,-1,.018,iron)
 const colors=[0xece8d9,0x3471ae,0xf8f8f2,0xa54a39,0x55998a,0xecc76c]
 for(let j=0;j<10;j++){
  const u=(j-4.5)*1.177,c=colors[j%colors.length]
  const bottom=1.279+(j%3)*.255
  face([pt(u-.491,bottom,-.84),pt(u+.49,bottom+.056,-.774),pt(u+.46,2.868,-1),pt(u-.46,2.868,-1)],c)
  if(j%2)box(u,2.617,-.957,1.143,.329,.038,c)
  for(const a of [-.382,.382])box(u+a,2.858,-.965,.059,.139,.068,0xc39c6e)
 }
 const random=prng(273)
 // Seto sobre el terraplén de la margen opuesta a la huerta.
 for(let k=0;k<69;k++){
  const x=-1456-.76*k,z=1998.67+2.32*sin(k*.093)
  const r=1+random()*.82
  chunk(x,z,4)
  blob(x,meshHeight(x,z)+.34,z,r,.79*r,r,tint(0x415925,.76+.34*random()),1,.1,random)
 }
 const cable=frame(-1508,meshHeight(-1508,2001),2001)
 chunk(-1508,2001,4)
 for(const [a,b] of [[0,0],[12,-28]])cable.rod(a,-.75,b,a,7.46,b,.104,0x7d715c)
 for(const d of [0,.38]){
  for(let i=0;i<10;i++){
   const p=i=>[1.2*i,7+d-.88*sin(i*PI*.1)-i*.035,-i*2.8]
   cable.rod(...p(i),...p(i+1),.012,iron,4)
  }
 }
}
export function povedilla(){
 addTex('talleres',512,96,g=>{
  g.fillStyle='#22563b';g.fillRect(0,0,512,96)
  g.fillStyle='#fffbe7';g.font='bold 74px Arial';g.fillText('TALLERES',63,74,390)
 })
 roadLines([[-315.84,-804.26],...national.slice(5),[-490,2115]],3.63,true)
 roadLines(spur,3.22,false)
 roadLines(RIVER_ROAD.slice(0,-1),3,false)
 billboards()
 arrows()
 riverside()
 riverbank()
 garden()
 frontages.forEach(home)
 alcaraz(cross,facades)
 parish()
}
