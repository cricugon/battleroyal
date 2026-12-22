import {face,chunk,frame,tube,tint,lod,addTex,grain,blob} from './geometry.js'
import {x0,z0,co,si,deck,tunnelPanels,stairways,road,uv,pt,arch,halfSpan,soffit} from './shared/tunnel.js'
import {garageFront,laneEdge} from './shared/tunnelPlan.js'
import {parapets} from './shared/garage.js'
import {barraMayor} from './barraMayor.js'
import {shade} from './surfaces.js'
import {prng,clamp} from './world.js'
export {approach,underfoot,passable} from './shared/tunnel.js'

const steel=0xb3bcbe,blue=0x28468e
const colors={
 road:0xaaa6a3,shaded:0xaaa6a3,vault:0xc2b7a4,white:0xf7f4e9,steel,fold:0x899295,
 lining:0xbb9a86,spandrel:0xd9c7af,wing:0xbeb9b0,
 walk:0xbdb5a8,tread:0xc2bbaa,riser:0xa9a292,nosing:0xded7c6,
 stairBase:0x423e38,steelLip:0x586783,wall:0xfff0d7,cap:0xd9d3c7,
 rubble:0xb6a189,lime:0xf9f4e9,shutter:0x375c4e
}
addTex('peldaño',128,128,(g,w,h)=>{
 grain(g,w,h,34,180)
 for(let i=0;i<w;i+=16)for(let j=0;j<h;j+=16){
  g.fillStyle='#414959';g.fillRect(i,j,12,12)
  g.fillStyle='#222a36';g.fillRect(i,j,12,5)
  g.fillStyle='#f8fcff';g.fillRect(i,j+13,16,1)
 }
})
addTex('terrazaMayor',512,512,(g,w,h)=>{
 const R=prng(16435),size=w/6
 grain(g,w,h,34,227)
 for(let i=0;i<6;i++)for(let j=0;j<6;j++){
  const x=i*size,y=j*size
  g.fillStyle='rgba(99,47,19,'+(.03+R()*.17)+')'
  g.fillRect(x,y,size,size)
  g.strokeStyle='#4f372ca8';g.lineWidth=1.6
  g.beginPath();g.roundRect(x,y,size,size,3);g.stroke()
  g.fillStyle='#ffedd894';g.fillRect(x+4,y+1,size-8,1.3)
 }
})
// Juntas a matajunta, cantos irregulares y picado de la piedra del puente.
addTex('sillares',512,512,(g,w,h)=>{
 const R=prng(322)
 grain(g,w,h,49,231)
 for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
  const x=i*128+(j%2)*64,y=j*64
  g.fillStyle='rgba(73,48,36,'+(.02+.19*R())+')'
  g.fillRect(x,y,128,64)
  g.strokeStyle='#685e54a4';g.lineWidth=.9+1.6*R()
  g.beginPath();g.roundRect(x,y,128,64,1+3*R());g.stroke()
  g.fillStyle='#fffa';g.fillRect(x+4,y+2,119,1.9)
  for(let k=0;k<110;k++){
   g.fillStyle=k%2?'#3b362c49':'#fffaf383'
   g.fillRect(x+128*R(),y+64*R(),.7+R()*3,1+R()*1.7)
  }
 }
})
const skins={rubble:'rock',wall:'stone',shutter:'sheetMetal',road:'lane',shaded:'lane',
 tread:'old',riser:'old',nosing:'old'}
function bridgeStone(points,kind){
 const coords=[],light=[]
 for(const [x,y,z] of points){
  const [u,v]=uv(x,z),t=clamp((Math.abs(u)-2.5)/3.2)
  // La bóveda se despliega siguiendo el arco, sin proyectar el techo
  // sobre la pared. El fondo se oscurece también sin sombras dinámicas.
  if(kind==='vault'){
   coords.push(u/2.95,(v+.024*v**3)/2.13)
   light.push((.32+.58*t*t)*(1-.14*v*v))
  }else if(kind==='lining'){
   coords.push(u/2.47,(y-.063*u)/2.07)
   light.push((.185+.55*t*t)*(y<soffit(u,v)-.1?.5:1))
  }else{
   coords.push((kind==='wing'?u*1.05:v)/2.57,(y-20.47)/2.13)
   light.push(.48+.52*clamp((y-road(u,v))*.62))
  }
 }
 face(points,shade(colors[kind],light),'sillares',coords)
}
function surface(points,kind){
 if(['wing','spandrel','lining','vault'].includes(kind))return bridgeStone(points,kind)
 if(kind==='grating'){
  const [,a,b]=points,depth=Math.hypot(a[0]-b[0],a[2]-b[2])/.32
  return face(points,0xb6c1cb,'peldaño',[0,0,6,0,6,depth,0,depth])
 }
 if(kind==='terrace')return face(points,0xdf9e79,'terrazaMayor',[0,0,2,0,2,2,0,2])
 const skin=skins[kind]||'plaster'
 const top=skin==='lane'||['tread','walk','cap'].includes(kind)
 const repeat=skin==='lane'?1/.196:kind==='rubble'?1.82:kind==='lime'?1.49:2.04
 const [[x,,z],[X,,Z]]=points
 const len=Math.hypot(X-x,Z-z)
 const coords=points.flatMap(([a,y,b])=>top?[a/repeat,b/repeat]:
  [((X-x)*a+(Z-z)*b)/((len||1)*repeat),y/repeat])
 const c=colors[kind]
 if(kind==='shutter')return face(points,c,skin,[0,0,2,0,2,1,0,1])
 if(kind==='steel'||kind==='fold')return face(points,c)
 if(skin==='lane'){
  const corners=points.map(([x,,z])=>{
   const u=uv(x,z)[0]
   const light=(.19+.81*clamp((Math.abs(u)-3.6)/3.5))*(1-.18*clamp((u-15)/4))
   // Recuperar el tono del asfalto de la explanada al salir de la sombra.
   const t=clamp((-u-7)/5)
   return tint(c,light).map((value,i)=>value*(1-t*[.21,.26,.33][i]))
  })
  return face(points,{corners},skin,coords)
 }
 if(kind==='tread')return face(points,shade(c,[1,1,.69,.69]),skin,coords)
 face(points,kind==='rubble'?shade(c,[.54,.54,1,1]):c,skin,coords)
}

// Del muro de piedra al jardín de Mayor 2. La puerta peatonal está
// enrasada en el propio portón corredero, entre las dos pilastras.
export function portonMayor({pt,box,rod,plane},w,y,h){
 const iron=0x343432,W=w/2-.133
 box(0,y+h/2-.09,0,w,h+.14,.12,0x875233)
 for(let i=0;i<11;i++){
  const a=y-.054+(h+.054)*i/11,b=a+(h+.054)/11-.008
  face([pt(-W,a,.065),pt(W,a,.065),pt(W,b,.065),pt(-W,b,.065)],
   tint(0xc1804d,.94+.06*(i%3)),'wood',[a,0,a,1.3,b,1.3,b,0])
 }
 for(const s of [-1,1]){
  const x=s*(w/2-.06)
  box(x,y+h/2-.028,0,.286,h+.313,.324,0xfaf8ed)
  box(x,y+h+.152,0,.341,.067,.38,0xe5ddcb)
  box(s*W,y+h/2,.095,.082,h,.078,iron)
  const a=y+h+.182
  box(x,a+.062,0,.135,.112,.133,iron)
  box(x,a+.25,0,.166,.231,.166,0xffefcf)
  for(const d of [-1,1])for(const k of [-1,1]){
   rod(x+d*.081,a+.11,k*.081,x+d*.112,a+.384,k*.112,.012,iron,4)
  }
  box(x,a+.381,0,.284,.037,.284,iron)
  rod(x,a+.4,0,x,a+.521,0,.198,iron,4,.023)
  rod(x,a+.52,0,x,a+.569,0,.018,iron)
 }
 lod(1)
 const door=.49
 for(const d of [-.395,.395])plane(door+d,y+.914,.07,.023,1.883,0x674331)
 plane(door,y+1.863,.07,.812,.026,0x62402c)
 box(door+.334,y+.894,.08,.037,.132,.029,0xbfb9a4)
 rod(door+.334,y+.91,.109,door+.225,y+.91,.109,.017,0x56514b)
 box(0,y+h-.035,.013,w,.066,.148,iron)
 for(let i=1;i<25;i++){
  const x=W*(i/12.5-1)
  rod(x,y+h,0,x,y+h+.099,0,.014,iron,4,.003)
 }
}

function garage(){
 const {pts:[[x,z],[X,Z]],top:[h]}=garageFront
 const w=Math.hypot(X-x,Z-z),iron=0x343936
 // Face out towards the lower street. The threshold follows its slope.
 const {box,rod,pt:front}=frame(X,h,Z,(x-X)/w,(z-Z)/w)
 for(const a of [.12,w-.12]){
  box(a,-1.7,.038,.24,3.53,.145,0xe9e3d6)
  box(a,-.08,.054,.31,.16,.19,0xf5ebd8)
 }
 box(w/2,-.33,.047,w,.66,.135,0xf5f0e2)
 box(w/2,-.623,.23,w,.048,.37,0x904c35)
 box(w/2,-.68,.083,w,.07,.159,0x806b57)
 for(const a of [.26,w/2,w-.26])box(a,-2,.018,.052,2.65,.054,0x1e392c)
 box(w/2-.133,-1.95,.05,.22,.038,.092,iron)
 // Tejas curvas con el canto y el hueco visibles desde la barra.
 const n=Math.round(w/.199)
 for(let i=0;i<n;i++){
  const u=w*(i+.5)/n,r=w/(2*n),c=tint(0xc3744d,.84+.08*(i%4))
  const arc=(j,t,rad)=>front(u+rad*Math.cos(j*Math.PI/6),
   -.496-.108*t+rad*Math.sin(j*Math.PI/6),.07+.36*t)
  for(let j=0;j<6;j++){
   face([arc(j,0,r),arc(j,1,r),arc(j+1,1,r),arc(j+1,0,r)],c)
   face([arc(j,1,r),arc(j,1,r-.017),arc(j+1,1,r-.017),arc(j+1,1,r)],c)
   face([arc(j,1,r-.017),arc(j,.9,r-.017),arc(j+1,.9,r-.017),arc(j+1,1,r-.017)],0x703927)
   face([arc(j,.9,r-.017),arc(j,.9,0),arc(j+1,.9,r-.017)],0x3c231e)
  }
 }
 for(const a of [0,w])rod(a,0,-.09,a,.9,-.09,.033,iron)
 for(const y of [.12,.87])rod(0,y,-.09,w,y,-.09,.032,iron)
 for(let i=1;i<28;i++){
  const a=w*i/28
  rod(a,.12,-.09,a,.87,-.09,.016,iron,5)
  if(i%2===0){
   rod(a,.39,-.09,a,.47,-.09,.015,iron,5,.042)
   rod(a,.47,-.09,a,.55,-.09,.042,iron,5,.015)
  }
 }
 // Sumidero empotrado en el rincón de la terraza.
 box(1.47,.004,-3.74,.23,.012,.23,0x43403b)
 for(let i=-3;i<=3;i++)box(1.47+i*.031,.013,-3.74,.015,.007,.211,steel)
 // Drain through the white wall, just above the masonry plinth.
 const f=frame(x0,0,z0,co,si),u=11.78,v=laneEdge(u,1)-.087,y=road(u,v)
 f.rod(u,y+.19,v,u,y+1.23,v,.052,0x878784,9)
 f.rod(u,y+.19,v,u,y+.105,v-.12,.054,0x60615d,9)
 for(const t of [.33,1.05])f.rod(u,y+t,v,u,y+t+.045,v,.064,0x454947,9)
}
function rails({at,height,knots,rim,len,metal,rise}){
 // Hacia Bar Nuevo solo queda la bionda de la N-322 sobre la mampostería.
 if(!metal)return
 // Galvanised guard above the opening, behind the roadside beams.
 const railTop=(s,h)=>at(s,-1.07,rim(s,-1)+h)
 for(let i=0;i<4;i++){
  const a=i*len/4+.06,b=(i+1)*len/4-.06
  for(const t of [a,b])tube(railTop(t,.11),railTop(t,.86),.022,.022,steel,6)
  for(const h of [.47,.86])tube(railTop(a,h),railTop(b,h),.022,.022,steel,6)
 }
 // Painted steel stringers and balusters follow the two flights separately.
 const rail=(a,b)=>tube(a,b,.026,.026,blue,6)
 for(const d of [-.88,.88]){
  const point=(s,h)=>at(s,d,height(s,d)+h)
  for(const s of knots.slice(2,4)){
   tube(at(s,d,rise(0)),point(s,-.079),.071,.071,blue,4)
  }
  for(let j=1;j<knots.length;j++){
   const a=knots[j-1],b=knots[j],n=Math.ceil((b-a)/.19)
   tube(point(a,-.08),point(b,-.08),.112,.112,blue,4)
   for(let k=1;k<n;k++){
    const s=a+(b-a)*k/n
    tube(point(s,-.075),point(s,1.02),.016,.016,blue,4)
   }
   for(const h of [.11,.72,1.02])rail(point(a,h),point(b,h))
  }
  for(const s of knots)rail(point(s,-.075),point(s,1.02))
 }
}
function embocadura(sign){
 const u=sign*5.7
 // Eje horizontal de la fachada y salida hacia el exterior de cada boca.
 const {box,rod,plane,pt:front}=frame(x0+co*u,0,z0+si*u,si*sign,-co*sign)
 const base=road(u,0),spring=soffit(u,0)-.484
 const R=prng(345+sign)
 const piedra=()=>tint(0xdac6ae,.79+.23*R())
 const metal=0x332f29
 // Dovelas vistas de canto en el intradós, con la clave resaltada.
 for(let i=1;i<arch.length;i++){
  const key=i===(arch.length/2),h=key?.294:.253,d=key?.078:.054
  const block=(v,top,depth)=>pt(u+sign*depth,soffit(u,v)+top*h,v*(1+top*.103))
  const l=arch[i-1]+.003,r=arch[i]-.003
  const a=block(l,0,d),b=block(r,0,d),c=block(r,1,d),e=block(l,1,d)
  const color=piedra()
  face([a,b,c,e],color,'old',[i*.28,0,i*.28+.26,0,i*.28+.28,.5,i*.28,.5])
  face([a,b,block(r,0,0),block(l,0,0)],tint(color,.68))
  face([e,c,block(r,1,0),block(l,1,0)],color)
 }
 for(const s of [-1,1]){
  const x=s*(halfSpan+.235),foot=road(u,-sign*x),h=(spring-.011*sign*x-foot)/8
  for(let i=0;i<8;i++){
   const w=.43+.045*R()
   box(s*(halfSpan+w/2),foot+h*(i+.5),.039,w,h-.005,.104,piedra(),true)
  }
  box(x,foot+.094,.04,.48,.188,.14,0x897561,true)
  box(x,spring-.011*sign*x-.047,.049,.485,.089,.129,0xbfae96,true)
  if(sign<0){
   // Restos de pintura sobre las jambas junto al camino de la piscina.
   for(let j=0;j<27;j++){
    const a=x+R()*.33-.165,b=foot+.19+R()*.78
    for(let i=0;i<5;i++){
     const px=a+.103*(R()-.5),py=b+.111*(R()-.5),r=.008+.03*R()
     const p=(dx,dy)=>front(px+r*dx,py+r*dy,.095+.001*i)
     face([p(-1,R()-.95),p(.62,-.69),p(1,R()),p(-.6,.5+R())],tint(0x97a3ad,.76+.47*R()))
    }
   }
  }
 }
 // Alimentación grapada y pequeño foco sobre la clave.
 const wire=(x,y,a,b)=>rod(x,y,.111,a,b,.111,.014,metal,5)
 const high=deck(u,0)+.03
 wire(-halfSpan,spring,-2.14,spring)
 wire(-2.14,spring,-2.14,high)
 wire(-2.14,high,0,high)
 const y=base+2.94
 wire(0,high,0,y)
 box(0,y,.095,.193,.105,.115,metal)
 plane(0,y,.154,.15,.062,0xfff1cf)
}

// Remiendos de distinta piedra en la base de las aletas. Las hiladas
// siguen las juntas de la textura, incluso cuando cambia la pendiente.
function taludes(){
 const R=prng(1832)
 for(const s of [-1,1]){
  const at=(u,h,d)=>pt(u,h,laneEdge(u,s)-s*d)
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
   const w=2.57/(4*1.05),a=Math.max(-10.92,-(10+i+(j%2)*.5)*w)
   const b=Math.min(-6,-(9+i+(j%2)*.5)*w)
   const h=20.47+j*2.13/8,H=h+2.13/8
   if(b<=a||h>deck(a,laneEdge(a,s))||R()<(s<0?.19:.57)+j*.17)continue
   const coords=[a/2.57*1.05,j/8,b/2.57*1.05,j/8,b/2.57*1.05,(j+1)/8,a/2.57*1.05,(j+1)/8]
   face([at(a,h,.012),at(b,h,.012),at(b,H,.012),at(a,H,.012)],
    tint(s<0?0xa5806d:0x988679,.73+.25*R()),'sillares',coords)
  }
  for(let i=0;i<105;i++){
   const a=-10.64+4.4*R(),h=20.81+.14*R(),b=a+.03+.23*R()
   const d=.016+.002*R()
   face([at(a,h,d),at(b,h-.015,d),at(b,h+R()*.064,d),at(a+.022,h+.041,d)],
    tint(s<0?0x9d6754:0xb39c66,.58+.36*R()))
  }
  // Piedras, matas y hierba corta sobre el terraplén entre los dos viales.
  for(let i=0;i<195;i++){
   const u=-11.31+5.23*R(),v=laneEdge(u,s)+s*(.39+4.73*R())
   const y=deck(u,v)
   if(i%7===0){
    const [x,,z]=pt(u,0,v),r=.05+.13*R()
    blob(x,y+.012,z,r,r*.79,r*1.22,tint(0xa49279,.66+.54*R()),0,.21,R)
   }else{
    const c=tint(i%3?0x788336:0x9a914f,.47+.69*R())
    for(let k=0;k<11;k++){
     const a=u+.23*(R()-.5),b=v+.22*(R()-.5),h=.06+.145*R()
     const w=k%2?.014:-.014
     face([pt(a-w,y-.073,b-.016),pt(a+w,y-.073,b+.016),pt(a-.056,y+h,b+R()*.19-.1)],shade(c,[.33,.53,1.32]))
    }
   }
  }
 }
}

function canalizacion(){
 const {rod,box}=frame(x0,0,z0,co,si)
 const v=-halfSpan+.036
 for(const w of [v,0]){
  const h=u=>soffit(u,w)-.063
  rod(-5.7,h(-5.7),w,5.7,h(5.7),w,.015,0x453e39,6)
  for(const u of [-4.25,-2,0,2,4.25]){
   if(w===0&&Math.abs(u)===2){
    box(u,h(u),w,.52,.082,.135,0x4c4946)
    box(u,h(u)-.047,w,.46,.017,.106,0xede1b5)
   }else box(u,h(u),w,.033,.052,.082,0x776b5a)
  }
 }
}
export function tunnelGeometry(){
 chunk(x0,z0,4)
 tunnelPanels(surface)
 parapets(surface)
 // The thin railings are only visible close to the crossing.
 chunk(x0,z0)
 garage()
 canalizacion()
 lod(1)
 taludes()
 const {rod,box}=frame(x0,0,z0,co,si)
 for(const sign of [-1,1]){
  lod(0)
  embocadura(sign)
  const u=sign*5.7
  lod(4)
  for(let i=0;i<=6;i++){
   const v=-3.6+1.2*i,y=deck(u,v)
   // Apoyar los dos extremos en el arcén, fuera de la cornisa de la boca.
   const end=i===0||i===6
   if(end)box(u-sign*.063,y+.018,v,.31,.272,.332,0xb7afa4)
   box(u-sign*.047,y+.697,v,.11,1.137,.096,0x778389)
   box(u-sign*.087,y+.162,v,.24,.055,.188,0x67696a)
   for(const h of [.63,1.05])rod(u-.13*sign,y+h,v,u+.065*sign,y+h,v,.031,0x60696e,6)
  }
 }
 lod(0)
 for(const flight of stairways)rails(flight)
 barraMayor()
}
