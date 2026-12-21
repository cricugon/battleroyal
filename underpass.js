import {face,chunk,frame,tube,tint} from './geometry.js'
import {x0,z0,co,si,deck,tunnelPanels,stairways,road} from './shared/tunnel.js'
import {garageFront,laneEdge} from './shared/tunnelPlan.js'
import {shade} from './surfaces.js'
export {approach,underfoot,passable} from './shared/tunnel.js'

const steel=0xa9adae,blue=0x28468e
const colors={
 road:0xb8b6b5,shaded:0x858280,ceiling:0x878479,white:0xf7f4e9,steel,fold:0x78838b,
 walk:0xbdb5a8,tread:0x77809a,riser:0x334775,wall:0xfff0d7,cap:0xd9d3c7,
 rubble:0xb6a189,lime:0xf9f4e9,shutter:0x375c4e,terrace:0xb19c85
}
const skins={rubble:'rock',wall:'stone',shutter:'sheetMetal',road:'lane',shaded:'lane'}
function surface(points,kind){
 const skin=skins[kind]||'plaster'
 const top=skin==='lane'||['terrace','tread','walk','cap','ceiling'].includes(kind)
 const repeat=skin==='lane'?1/.196:kind==='rubble'?1.82:kind==='lime'?1.49:2.04
 const [[x,,z],[X,,Z]]=points
 const len=Math.hypot(X-x,Z-z)
 const uv=points.flatMap(([a,y,b])=>top?[a/repeat,b/repeat]:
  [((X-x)*a+(Z-z)*b)/((len||1)*repeat),y/repeat])
 const c=colors[kind]
 if(kind==='shutter')return face(points,c,skin,[0,0,2,0,2,1,0,1])
 if(kind==='steel'||kind==='fold')return face(points,c)
 face(points,kind==='rubble'?shade(c,[.54,.54,1,1]):c,skin,uv)
}

function garage(){
 const {pts:[[x,z],[X,Z]],top:[h]}=garageFront
 const w=Math.hypot(X-x,Z-z),iron=0x343936
 // Face out towards the lower street. The threshold follows its slope.
 const {box,rod}=frame(X,h,Z,(x-X)/w,(z-Z)/w)
 for(const a of [.12,w-.12]){
  box(a,-1.7,.038,.24,3.53,.145,0xe9e3d6)
  box(a,-.08,.054,.31,.16,.19,0xf5ebd8)
 }
 box(w/2,-.33,.047,w,.66,.135,0xf5f0e2)
 box(w/2,-.68,.083,w,.07,.159,0x806b57)
 for(const a of [.26,w/2,w-.26])box(a,-2,.018,.052,2.65,.054,0x1e392c)
 box(w/2-.133,-1.95,.05,.22,.038,.092,iron)
 // Curved pantiles project beyond the lintel.
 const n=Math.round(w/.199)
 for(let i=0;i<n;i++){
  const u=w*(i+.5)/n
  rod(u,-.495,.07,u,-.604,.43,.105,tint(0xbb6d44,.84+.08*(i%4)),8,.113)
 }
 for(const a of [0,w])rod(a,0,-.09,a,.9,-.09,.033,iron)
 for(const y of [.12,.87])rod(0,y,-.09,w,y,-.09,.032,iron)
 for(let i=0;i<=28;i++)rod(w*i/28,.12,-.09,w*i/28,.87,-.09,.016,iron,5)
 for(let j=0;j<2;j++){
  const [a,b]=garageFront.pts[j],[c,d]=garageFront.back[j]
  tube([a,h+.87,b],[c,h+.87,d],.025,.025,iron,6)
  tube([c,h,d],[c,h+.87,d],.025,.025,iron,6)
  for(let i=1;i<25;i++){
   const x=a+(c-a)*i/25,z=b+(d-b)*i/25
   tube([x,h,z],[x,h+.87,z],.013,.013,iron,5)
  }
 }
 // Drain through the white wall, just above the masonry plinth.
 const f=frame(x0,0,z0,co,si),u=11.78,v=laneEdge(u,1)-.087,y=road(u,v)
 f.rod(u,y+.19,v,u,y+1.23,v,.052,0x878784,9)
 f.rod(u,y+.19,v,u,y+.105,v-.12,.054,0x60615d,9)
 for(const t of [.33,1.05])f.rod(u,y+t,v,u,y+t+.045,v,.064,0x454947,9)
}
function rails({at,height,knots,rim,len}){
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
  for(let j=1;j<knots.length;j++){
   const a=knots[j-1],b=knots[j],n=Math.ceil((b-a)/.19)
   for(let k=1;k<n;k++){
    const s=a+(b-a)*k/n
    tube(point(s,-.075),point(s,1.02),.016,.016,blue,4)
   }
   for(const h of [.11,.72,1.02])rail(point(a,h),point(b,h))
  }
  for(const s of knots)rail(point(s,-.075),point(s,1.02))
 }
}
export function tunnelGeometry(){
 chunk(x0,z0,4)
 tunnelPanels(surface)
 // The thin railings are only visible close to the crossing.
 chunk(x0,z0)
 garage()
 const {rod}=frame(x0,0,z0,co,si)
 for(const sign of [-1,1]){
  const u=sign*5.7
  for(let i=0;i<=6;i++){
   const v=-3.6+1.2*i,y=deck(u,v)
   if(sign>0){
    rod(u+.063,y-.06,v,u+.063,y+1.1,v,.063,0x778389,6)
    for(const h of [.6,.97])rod(u-.044,y+h,v,u+.06,y+h,v,.032,0x60696e,6)
    continue
   }
   rod(u,y-.04,v,u,y+1.03,v,.051,0x73797c,6)
   if(i===6)break
   for(const h of [.47,.64,.81,1.03]){
    const t=u-sign*(h===.64?.07:.025)
    rod(t,y+h,v,t,deck(u,v+1.2)+h,v+1.2,.041,steel,6)
   }
  }
 }
 for(const flight of stairways)rails(flight)
}
