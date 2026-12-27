import {MeshLambertMaterial,DoubleSide} from 'three'
import {face,frame,lod,materials,tint,tube} from './geometry.js'
import {enamel} from './streetSigns.js'
import {prng} from './world.js'
import {hunterHouseTextures} from './hunterHouseTextures.js'
import {sitePoint,ux,uz,siteY,outline,radius,curve,bay,divisions,yard,stair,stepTop,stepCount,landing,hunterRoof} from './shared/hunterHouse.js'

const iron=0x392c28,bronze=0x66442d,cream=0xffebc8,white=0xffffff,roofTile=0xce7046
const stoneTop=2.63,unit=2.4
const site=frame(...sitePoint(0,0,0),ux,uz)
const point=([u,v],h)=>sitePoint(u,h,v)
const length=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
function span(a,b){
 const [x,y,z]=point(a,0),[X,,Z]=point(b,0),w=length(a,b)
 return frame(x,y,z,(X-x)/w,(Z-z)/w)
}

function register(){
 if(materials.hunterBrick)return
 const {brick,stone,tiles}=hunterHouseTextures()
 for(const [key,map] of Object.entries({hunterBrick:brick,hunterStone:stone,hunterTile:tiles})){
  materials[key]=new MeshLambertMaterial({vertexColors:true,side:DoubleSide,map})
 }
 enamel('hunterLorca','Calle Federico García Lorca')
 enamel('hunterHuertas','Calle Huertas')
}

// Un único aparejo, incluso al doblar el mirador y al pasar sobre los huecos.
function panel(f,x,X,y,Y,offset=0,d=0,k='hunterBrick',color=white){
 const scale=k==='hunterStone'?1.91:unit
 const a=(offset+x)/scale,b=(offset+X)/scale
 const darken=h=>tint(color,Math.min(1,.75+Math.max(0,h)*.47,1.04-.33*Math.max(0,h-4.9)))
 const low=darken(y),high=darken(Y)
 face([f.pt(x,y,d),f.pt(X,y,d),f.pt(X,Y,d),f.pt(x,Y,d)],{corners:[low,low,high,high]},k,
  [a,y/scale,b,y/scale,b,Y/scale,a,Y/scale])
}
function lintel(f,x,w,h){
 f.plane(x,h+.114,.007,w,.228,0xe4c3a9)
 const n=Math.ceil(w/.081),width=w/n
 for(let j=0;j<n;j++)f.plane(x-w/2+(j+.5)*width,h+.114,.012,width-.006,.217,
  [0xbc5f39,0xcd764e,0xb85c36,0xc96a40,0xc16d49][j%5])
}
function windowFrame(f,x,y,w,h,blind,bars=false){
 const {plane,box}=f,z=-.098,top=y+h
 plane(x,y+h/2,z-.027,w,h,0x211c1a)
 // Dejar la línea de los tejados reflejada a la vista bajo la persiana.
 const glassH=h*(1-blind)
 for(const s of [-1,1]){
  const u=x+s*(w/4-.008)
  if(glassH>.08)plane(u,y+glassH/2,z,w/2-.063,glassH,tint(0xfffaf5,2.4),'glass')
  box(x+s*(w/2-.032),y+h/2,z+.015,.064,h,.054,bronze)
 }
 box(x,y+h/2,z+.022,.049,h,.067,bronze)
 for(const v of [y+.031,top-.031])box(x,v,z+.026,w,.065,.063,bronze)
 box(x,y-.009,-.017,w+.059,.05,.27,0xa96748)
 if(blind){
  const high=h*blind
  plane(x,top-high*.5,-.036,w-.036,high,0xc8b89e,'shutter',1.68)
  box(x,top-high,-.033,w-.036,.038,.046,0x938671)
 }
 if(bars){
  for(const v of [y+.18,top-.18])box(x,v,.035,w+.05,.044,.035,iron)
  for(let i=0;i<8;i++)box(x+(i-3.5)*w/8,y+h/2,.037,.021,h,.024,iron)
 }
}
function door(f,x,y,w,h,garage){
 const {box,plane,rod}=f
 plane(x,y+h/2,-.12,w,h,0x362623)
 box(x,y-.043,.026,w+.1,.098,.362,0xc49370)
 if(garage){
  for(const s of [-1,1]){
   const u=x+s*w/4
   plane(u,y+h/2,-.084,w/2-.036,h-.043,0xf5f2e7,'sheetMetal',1.17)
   for(const v of [y+.039,y+h-.035])box(u,v,-.058,w/2-.023,.065,.05,0xdedbcf)
   box(x+s*.033,y+h/2,-.067,.057,h,.059,0xebeae3)
  }
  rod(x+.108,y+.85,-.016,x+.108,y+1.12,-.016,.016,iron)
  return
 }
 for(const s of [-1,1])box(x+s*(w/2-.052),y+h/2,-.05,.1,h,.122,0x603824)
 box(x,y+h-.048,-.05,w,.097,.122,0x603824)
 plane(x,y+h/2,-.079,w-.174,h-.12,0xa96948,'wood')
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const u=x+s*w*.205,v=y+.39+i*.667
  box(u,v,-.061,w*.35,.554,.044,0x4d291b)
  plane(u,v,-.035,w*.35-.052,.503,0x8e5333,'wood')
 }
 box(x+.33,y+1.04,-.005,.074,.203,.04,0xbb8b47)
 rod(x+.34,y+1.08,.044,x+.2,y+1.08,.044,.021,0xe2be7e)
}
function recess(f,l,r,y,h,stone){
 const k=stone?'hunterStone':'hunterBrick',w=r-l
 for(const x of [l,r])face([f.pt(x,y,0),f.pt(x,y,-.132),f.pt(x,y+h,-.132),f.pt(x,y+h,0)],
  0xbfb1a5,k,[0,0,.056,0,.056,h/unit,0,h/unit])
 f.box((l+r)/2,y+h-.008,-.064,w,.016,.133,0x835437)
}
// Las ventanas están dentro del muro, con dintel, jambas y alféizar.
function facade(a,b,H,openings){
 const f=span(a,b),w=length(a,b)
 lod(5)
 for(const lower of [true,false]){
  const bottom=lower?-1:stoneTop,top=lower?stoneTop:H,k=lower?'hunterStone':'hunterBrick'
  let start=0
  for(const [x,y,width,h] of openings){
   if((y<stoneTop)!==lower)continue
   const l=x-width/2,r=x+width/2
   panel(f,start,l,bottom,top,0,0,k)
   panel(f,l,r,bottom,y,0,0,k)
   panel(f,l,r,y+h,top,0,0,k)
   f.plane(x,y+h/2,-.143,width,h,0x302725)
   start=r
  }
  panel(f,start,w,bottom,top,0,0,k)
 }
 lod(0)
 for(const [x,y,width,h,type] of openings){
  const low=y<stoneTop
  recess(f,x-width/2,x+width/2,y,h,low)
  if(type==='door'||type==='garage')door(f,x,y,width,h,type==='garage')
  else windowFrame(f,x,y,width,h,type,low)
  if(!low)lintel(f,x,width+.052,y+h)
 }
 return f
}

function mirador(H){
 const sill=3.56,head=4.94,windows=[2,10],pitch=Math.PI*radius/divisions
 for(let i=0;i<divisions;i++){
  const a=curve[i],b=curve[i+1],f=span(a,b),w=length(a,b)
  const start=windows.find(j=>i>=j&&i<j+6)
  lod(5)
  panel(f,0,w,-.78,stoneTop,i*pitch,0,'hunterStone')
  panel(f,0,w,stoneTop,start?sill:H,i*pitch)
  if(!start)continue
  panel(f,0,w,head,H,i*pitch)
  lod(0)
  lintel(f,w/2,w+.002,head)
  const g=span(curve[start],curve[start+6]),width=length(curve[start],curve[start+6])
  for(const h of [head,sill]){
   face([point(a,h),point(b,h),g.pt((i+1-start)*width/6,h,-.127),g.pt((i-start)*width/6,h,-.127)],h===sill?0xb56d49:0x794329)
  }
  if(i===start){
   lod(5)
   g.plane(width/2,(sill+head)/2,-.142,width,head-sill,0x39291f)
   lod(0)
   recess(g,0,width,sill,head-sill,false)
   windowFrame(g,width/2,sill,width,head-sill,i===2?.37:.52)
  }
 }
}

// Cornisa de obra moldurada y una fila de tejas que sobresale del vuelo.
function cornice(a,b,A,B,H,random){
 const w=length(A,B)
 const P=(p,q,t,h)=>point([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],H+h)
 let lower=[point(a,H-.357),point(b,H-.357)]
 for(const [t,h,c] of [[.23,-.33,0xe0b68a],[.3,-.279,cream],[.81,-.194,0xe2be97],[.86,-.098,cream],[1,-.078,0xe5c09a],[1,0,0xb66844]]){
  const high=[P(a,A,t,h),P(b,B,t,h)]
  face([...lower,high[1],high[0]],c)
  lower=high
 }
 lod(1)
 const count=Math.max(1,Math.round(w/.245))
 for(let i=0;i<count;i++){
  const t=(i+.5)/count,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  const q=[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t]
  const start=P(p,q,1.15,.003),end=P(p,q,.38,.068)
  tube(start,end,.072,.062,tint(roofTile,.76+.47*random()),7)
  const hole=P(p,q,1.17,.003)
  tube(hole,start,.051,.05,0x663521,7)
 }
 lod(4)
}
function roof(H,peak){
 const {box,rod}=site,rng=prng(2910)
 const slopes=hunterRoof(H,peak)
 lod(5)
 for(const [j,slope] of slopes.entries()){
  // UV paralelas al borde del faldón, con el canal de la teja aguas abajo.
  const [a,b]=slope,du=b[0]-a[0],dv=b[2]-a[2],len=Math.hypot(du,dv)
  const cone=j>=4&&j<4+divisions
  const uv=cone?[0,0,1/8,0,.5/8,.84]:slope.flatMap(([u,y,v])=>{
   const along=((u-a[0])*du+(v-a[2])*dv)/len
   const drop=((u-a[0])*dv-(v-a[2])*du)/len
   return [along/unit,Math.hypot(drop,y-a[1])/unit]
  })
  face(slope.map(p=>sitePoint(...p)),0xf7f4ec,'hunterTile',uv)
 }
 for(const slope of slopes.slice(0,4)){
  tube(sitePoint(...slope[0]),sitePoint(...slope.at(-1)),.083,.076,roofTile,8)
 }
 tube(sitePoint(...slopes[0][2]),sitePoint(...slopes[2][2]),.094,.094,roofTile,8)
 lod(4)
 const [back,left]=outline,front=outline.at(-2),right=outline.at(-1)
 cornice(back,left,[-3.54,-10.64],[-3.43,0],H,rng)
 for(let i=0;i<divisions;i++)cornice(curve[i],curve[i+1],bay(i,radius+.36),bay(i+1,radius+.36),H,rng)
 cornice([0,0],front,[0,.36],[front[0]+.36,.36],H,rng)
 cornice(front,right,[front[0]+.36,.36],[9.32,-10.64],H,rng)
 cornice(right,back,[9.32,-10.64],[-3.54,-10.64],H,rng)
 cornice([-.21,1.65],[3.64,1.65],[-.21,1.97],[3.64,1.97],H-.21,rng)
 box(1.715,H-.452,.838,3.85,.194,1.708,cream)
 for(const u of [-.214,3.645]){
  face([sitePoint(u,H-.21,1.97),sitePoint(u,H+.1,-.04),sitePoint(u,H-.41,-.04),sitePoint(u,H-.41,1.73)],cream)
 }
 // Chimenea de ladrillo, respiraderos de barro y antena de televisión.
 const chim=frame(...sitePoint(-2.39,H+.24,-2.22),ux,uz)
 const corners=[[-.28,-.24],[-.28,.24],[.28,.24],[.28,-.24]]
 for(let j=0;j<4;j++){
  const [x,z]=corners[j],[X,Z]=corners[(j+1)%4]
  const w=Math.hypot(X-x,Z-z)
  const f=frame(...chim.pt(x,0,z),((X-x)*ux-(Z-z)*uz)/w,((X-x)*uz+(Z-z)*ux)/w)
  panel(f,0,w,0,1.5)
  chim.box(x*.86,1.68,z*.85,.09,.38,.086,0xab5532)
 }
 for(const y of [1.5,1.882])chim.box(0,y,0,.675,.075,.594,roofTile)
 chim.box(0,1.681,0,.322,.357,.283,0x49271e)
 for(let j=0;j<4;j++)chim.rod(-.252+j*.168,1.943,-.317,-.252+j*.168,1.943,.317,.082,roofTile,8)
 lod(0)
 chim.rod(.17,1.41,.03,.533,1.41,.03,.022,0x888684)
 chim.rod(.533,1.41,.03,.533,1.71,.03,.022,0x888684)
 chim.rod(.536,1.67,.019,.576,1.639,.016,.026,0xd3cfc5,16,.293)
 chim.rod(.576,1.639,.016,.623,1.608,.012,.293,0xfffcf6,16,.314)
 chim.rod(.58,1.46,0,.91,1.368,0,.014,0x9c9b9b)
 chim.rod(.91,1.368,0,.925,1.434,0,.038,0xdedbc8)
 rod(-.79,H+.45,-5.24,-.79,H+2.99,-5.24,.014,0x6a6259)
 rod(-1.47,H+2.9,-5.24,-.38,H+2.9,-5.24,.014,0x9f9990)
 for(let k=0;k<6;k++)rod(-1.4+.178*k,H+2.91,-5.61,-1.4+.178*k,H+2.91,-4.87,.008,0xbfbcb1,4)
}

// La tapia remata en dos pilares de mampostería a los lados de la reja.
function gardenWall(){
 lod(4)
 for(let i=0;i<yard.length-1;i++){
  if(i===3)continue
  const a=yard[i],b=yard[i+1],f=span(a,b),w=length(a,b)
  const h=i>=4?1.71:1.695
  for(const s of [-1,1])panel(f,-.052,w+.052,-.38,h,i*.476,s*.145,'hunterStone',0xe8dfce)
  // Remate de losas desiguales sobre la mampostería.
  const count=Math.ceil(w/.31)
  for(let k=0;k<count;k++){
   const j=(i+k)%4
   f.box((k+.5)*w/count,h,0,w/count+.005,.058+j*.012,.307+j*.009,
    [0xddcba9,0xc0ad8e,0xd4c0a3,0xe5d5ba][j])
  }
 }
 for(const i of [1,2,3,4,5]){
  const [u,v]=yard[i],h=i===3||i===4?1.92:1.762
  const w=i===3||i===4?.337:.273
  for(let n=0;n<4;n++){
   const a=n*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
   const f=frame(...sitePoint(u,0,v),ux*c-uz*s,uz*c+ux*s)
   panel(f,-w/2,w/2,-.12,h,n*w+i*.554,w/2,'hunterStone',0xece6da)
  }
  site.box(u,h,v,w+.036,.055,w+.036,0xe5c69e)
 }
 lod(0)
 const {box,rod}=site
 const mid=-.13,z=2.24
 for(const s of [-1,1]){
  const x=mid+s*.29
  for(const y of [.27,.99,1.76])box(x,y,z,.575,.036,.038,iron)
  for(let k=0;k<=4;k++){
   const u=mid+s*(.019+k*.137)
   const h=1.88+.113*Math.cos(k*.785)
   box(u,(h+.21)/2,z,.019,h-.21,.025,iron)
   rod(u,h-.065,z,u,h+.05,z,.038,iron,5,.002)
   box(u,h-.085,z,.054,.033,.052,bronze)
  }
  for(const y of [.33,1.627])box(mid+s*.56,y,z+.016,.098,.047,.067,iron)
  for(const y of [.59,1.39]){
   for(let j=0;j<12;j++){
    const p=t=>[x+Math.sin(t*Math.PI/6)*.128,y+.263*Math.cos(t*Math.PI/6),z+.013]
    rod(...p(j),...p(j+1),.01,iron,4)
   }
  }
 }
 box(mid,1.042,z+.012,.109,.177,.054,iron)
 rod(mid,1.09,z+.062,mid-.108,1.09,z+.062,.014,0xaa7941)
 // Buzón y caja de contadores junto al machón, mirando a la acera.
 const f=span(yard[2],yard[3])
 f.box(1.42,1.285,.23,.352,.411,.156,0x514b49)
 f.box(1.42,1.505,.24,.374,.047,.197,0x403937)
 f.box(1.42,1.409,.316,.25,.034,.016,0x251e19)
 f.box(1.42,1.261,.318,.183,.059,.013,0xb7b2a1)
 f.rod(1.42,1.154,.311,1.42,1.154,.331,.017,0xe4c293,6)
 f.box(.88,.9,.18,.563,.44,.097,0xada99f)
 for(const x of [.754,1.012]){
  f.box(x,.941,.24,.217,.207,.04,0xd4cab7)
  f.plane(x,.941,.265,.165,.142,0x605e49)
 }
}

function stairs(){
 const {box,rod}=site
 const at=(i,r,h)=>point(stair(i,r),h)
 lod(0)
 box(-.13,.185,2.104,1.19,.09,.43,0xbb6745)
 for(let i=0;i<stepCount;i++){
  const h=stepTop(i+1),b=stepTop(i)
  face([at(i,-.51,0),at(i,.51,0),at(i,.51,h),at(i,-.51,h)],0xa24e30)
  for(let k=0;k<4;k++){
   const r=-.51+k*.255
   face([at(i,r,h),at(i,r+.255,h),at(i+1,r+.255,h),at(i+1,r,h)],k%2?0xd17651:0xc76945)
   face([at(i,r,h),at(i,r+.009,h),at(i+1,r+.009,h),at(i+1,r,h)],0xefbe88)
  }
  tube(at(i,-.525,h),at(i,.525,h),.034,.034,0xe08e61,6)
  for(const s of [-1,1]){
   const r=s*.51
   face([at(i,r,0),at(i+1,r,0),at(i+1,r,h),at(i,r,h)],cream,'hunterStone',[0,0,.1,0,.1,h/unit,0,h/unit])
   for(const rise of [.19,1])tube(at(i,r,b+rise),at(i+1,r,h+rise),rise===1?.027:.016,rise===1?.027:.016,iron,6)
   tube(at(i,r,h),at(i,r,b+1),i%4?.012:.024,i%4?.012:.024,iron,5)
   tube(at(i+.5,r,h),at(i+.5,r,h+.911),.009,.009,iron,4)
   if(i%2)tube(at(i,r,b+.46),at(i,r,b+.591),.034,.008,bronze,5)
  }
 }
 const end=stair(stepCount,0)[0]
 box(3.018,landing/2,.735,.91,landing,1.47,0xd1ae8d)
 panel(span([3.48,1.48],[3.48,0]),0,1.48,.12,landing,1,0,'hunterStone')
 panel(site,end,3.478,.12,landing,0,1.476,'hunterStone')
 box(3.015,landing-.047,.744,.988,.095,1.552,0xbd623c)
 // Barandilla del descansillo y pilar del porche.
 box(1.658,5.083,1.425,3.626,.183,.254,cream)
 rod(3.358,landing,1.405,3.358,5.25,1.405,.117,cream,12)
 for(const h of [landing+.085,4.946])box(3.358,h,1.405,.286,.179,.286,0xe4cda9)
 for(const h of [landing+.186,landing+1]){
  rod(end,h,1.36,3.4,h,1.36,.026,iron)
  rod(3.4,h,1.36,3.4,h,0,.026,iron)
 }
 for(let i=0;i<=6;i++)rod(end+i*.134,landing,1.36,end+i*.134,landing+1,1.36,.014,iron,5)
 for(let i=0;i<10;i++)rod(3.4,landing,i*.136,3.4,landing+1,i*.136,.014,iron,5)
}

function fixtures(side,front){
 const dark=0x392c24
 lod(0)
 const plaque=(f,u,h,w,key)=>{
  f.box(u,h,.025,w,.261,.048,0x314358,true)
  f.plane(u,h,.052,w,.261,white,key)
 }
 plaque(side,9.52,2.978,.813,'hunterLorca')
 plaque(front,4.096,2.98,.677,'hunterHuertas')
 // Acometida con el codo blanco sobre el zócalo de la esquina.
 for(const y of [2.73,2.78,5.206]){
  side.rod(.18,y,.04,10.22,y,.04,.012,dark,5)
  for(let i=0;i<5;i++)tube(point(bay(i,radius+.038),y),point(bay(i+1,radius+.038),y),.012,.012,dark,5)
 }
 side.rod(8.421,2.771,.04,8.421,5.405,.04,.021,dark,6)
 for(const h of [5.06,5.17]){
  for(let i=0;i<5;i++){
   const p=t=>[.15+1.643*t,h-.023*t*(5-t),.07]
   side.rod(...p(i),...p(i+1),.012,dark,4)
  }
 }
 for(let i=0;i<=9;i++)side.box(.351+i*1.03,2.755,.043,.035,.111,.065,dark)
 const pipe=(i,h)=>point(bay(i,radius+.061),h)
 for(let j=0;j<14;j++){
  const p=t=>pipe(6.23-1.23*Math.cos(t*Math.PI/14),2.92+.258*Math.sin(t*Math.PI/14))
  tube(p(j),p(j+1),.032,.032,0xf4eee2,7)
 }
 tube(pipe(5,2.78),pipe(5,2.92),.032,.032,0xf4eee2,7)
 tube(pipe(7.46,1.41),pipe(7.46,2.92),.032,.032,0xf4eee2,7)
 // Luminaria mural de brazo inclinado de la calle Federico García Lorca.
 side.box(4.01,4.573,.054,.123,.234,.116,0x686767)
 side.rod(4.01,4.58,.081,4.01,5.167,.83,.03,0x898581)
 side.rod(4.01,5.167,.83,4.01,5.21,1.223,.031,0x898581)
 side.box(4.01,5.2,1.444,.235,.075,.558,0x96948f)
 side.box(4.01,5.151,1.461,.182,.026,.441,0xfff1cd)
 front.rod(8.866,.163,.086,8.866,5.405,.086,.051,0x71412d,7)
}

export function hunterHouse({eave,peak}){
 register()
 const H=eave-siteY
 const [back,left]=outline,end=outline.at(-2),right=outline.at(-1)
 const side=facade(back,left,H,[
  [2.31,-.246,2.863,2.406,'garage'],[5.68,.554,1.056,1.284,.98],
  [2.16,3.502,.992,1.359,.66],[5.512,3.502,1.053,1.359,.48]
 ])
 mirador(H)
 const front=facade([0,0],end,H,[
  [4.49,.253,1.302,2.244,'door'],[7.206,.971,1.092,1.207,.17],
  [2.868,landing,.985,2.139,'door'],[4.781,3.548,1.102,1.358,.36],[7.246,3.548,1.205,1.358,.77]
 ])
 facade(end,right,H,[[2.04,.93,1.18,1.31,.27],[6.62,.73,1.08,1.46,.98],
  [2.1,3.517,1.09,1.363,.43],[5.19,3.517,1.09,1.363,.98],[8.46,3.517,1.09,1.363,.54]])
 facade(right,back,H,[[3.23,3.547,1.194,1.306,.92],[8.49,3.547,1.194,1.306,.62]])
 roof(H,peak-siteY)
 gardenWall()
 stairs()
 fixtures(side,front)
 lod(0)
}
