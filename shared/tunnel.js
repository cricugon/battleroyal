import {walkingY} from '../walking.js'
import {lip} from './rejaZapateros.js'
import {roofY} from './tejadoZapateros.js'
import {correosDeck,correosY} from './tejadosCorreos.js'
import {ground,clamp,mix,roads,meshHeight,barrier,solidFootprint} from '../world.js';
import {x0,z0,co,si,uv,pt,side,poolEnd,laneEdge,townWalls} from './tunnelPlan.js'
import {poolReturn,fairReturn} from './poolLane.js'
import {beamProfile} from './guardrail.js'
function surface(u,v){
 let [x,,z]=pt(u,0,v);return ground(x,z)
}
export function inLane(u,v,margin=0){
 return v>laneEdge(u,-1)+margin&&v<laneEdge(u,1)-margin
}
const deck=(u,v)=>{
 const [x,,z]=pt(u,0,v)
 return meshHeight(x,z)-.022
}
const grade=(u,v)=>20.879+.063*u+.011*v
function profile(u,s){
 const v=laneEdge(u,s)
 const y=grade(u,v)
 // El MDT interpola el talud hacia el firme. Tomar solo la cota del
 // encuentro con el camino, para que no haya una joroba antes de la boca.
 if(u< -6)return mix(grade(-6,s*side),deck(poolEnd,laneEdge(poolEnd,s)),clamp((-6-u)/(-6-poolEnd)))
 if(u>6)return mix(y,deck(u,v),clamp((u-6)/(s<0?9:13)))
 return y
}
const sections=Array.from({length:20-poolEnd},(_,i)=>[profile(i+poolEnd,-1),profile(i+poolEnd,1)])
function road(u,v){
 // Same diagonal as the two visible triangles of each metre of roadway.
 const j=clamp(Math.floor(u)-poolEnd,0,sections.length-2),a=clamp(u-poolEnd-j)
 const [lo,left]=sections[j],[right,hi]=sections[j+1]
 const low=laneEdge(u,-1),high=laneEdge(u,1)
 const diagonal=mix(laneEdge(j+poolEnd,-1),laneEdge(j+poolEnd+1,1),a)
 const across=mix(lo,hi,a)
 if(v>diagonal)return mix(across,mix(left,hi,a),clamp((v-diagonal)/(high-diagonal||1)))
 return mix(across,mix(lo,right,a),clamp((diagonal-v)/(diagonal-low||1)))
}
// Arco rebajado. El intradós sigue la rasante inferior, dejando tablero
// en la clave aun en el extremo de menor gálibo, junto a la piscina.
export const halfSpan=1.54
export const soffit=(u,v)=>grade(u,v)+2.535-.484*(v/halfSpan)**2
export const arch=Array.from({length:18},(_,i)=>halfSpan*(2*i/17-1))

// Two mapped flights connect the footpaths by the N-322 to the east
// entrance on Calle Mayor. The endpoints are mapped. Treads and landings
// interpolate between the road and the pavement, not survey measurements.
function stairs(index,base){
 const [top,v]=uv(...roads[index].pts[0])
 const sign=Math.sign(v),len=Math.abs(v)-side,slope=(top-base)/len
 const at=(s,d,y=0)=>pt(base+s*slope+d,y,sign*(side+s))
 const rim=(s,d)=>deck(base+s*slope+d,sign*(side+s))
 const start=road(base,sign*side),end=rim(len,0)
 const count=Math.round((end-start)/.17),mid=Math.floor(count/2)
 const lower=.91,upper=.51,landing=.73,run=(len-lower-upper-landing)/count
 const span=i=>i===count?len-upper:lower+run*(i+.5)+(i>=mid?landing:0)
 const rise=i=>mix(start,end,i/count)
 // The mouth intersects two differently sloped panels of the roadway.
 const bottom=d=>mix(start,road(base+Math.sign(d),sign*side),Math.abs(d))
 function height(s,d){
  if(s<lower)return mix(bottom(d),start,s/lower)
  if(s>len-upper)return mix(end,rim(len,d),(s-len+upper)/upper)
  const before=s-lower-mid*run
  return rise((s-lower-clamp(before,0,landing))/run)
 }
 const landingStart=lower+mid*run
 const knots=[0,lower,landingStart,landingStart+landing,len-upper,len]
 // Mirando al túnel desde Mayor, a la izquierda está la de acero azul.
 // A la derecha se sube hacia Bar Nuevo entre dos muros de piedra.
 return {base,sign,metal:sign>0,len,slope,at,rim,count,mid,span,rise,bottom,height,knots}
}
export const stairways=[stairs(62,8),stairs(63,7)]

function townPanels(panel){
 for(const {pts,back,top,plinth,type} of townWalls(roads)){
  // The landing dips below the high corner of its crossfall.
  const foot=pts.map(p=>road(...uv(...p))-.45)
  const [a,b]=pts,[c,d]=back
  solidFootprint([a,b,d,c])
  const gate=type==='gate',material=type==='stone'?'rubble':'lime'
  const at=([x,z],h)=>[x,h,z]
  function strip(p,q,low,high,kind){
   panel([at(p,low[0]),at(q,low[1]),at(q,high[1]),at(p,high[0])],kind)
  }
  if(plinth)strip(a,b,foot,plinth,'rubble')
  strip(a,b,plinth||foot,top,gate?'shutter':material)
  strip(c,d,foot,top,material)
  for(let i=0;i<2;i++){
   const y=foot[i],h=top[i]
   const base=plinth?plinth[i]:y
   if(plinth)strip(pts[i],back[i],[y,y],[base,base],'rubble')
   strip(pts[i],back[i],[base,base],[h,h],material)
  }
  panel([at(a,top[0]),at(b,top[1]),at(d,top[1]),at(c,top[0])],gate?'terrace':'cap')
 }
}

// Keep the terrain cut, retaining walls and the two physics modes together.
export const stairCut=stairways.map(({base,sign,len,slope})=>{
 const s='(lane.y * '+sign.toFixed(1)+' - '+side+')'
 return `if (${s} > -0.02 && ${s} < ${len.toFixed(6)} &&
    abs(lane.x - ${base.toFixed(1)} - ${s} * (${slope.toFixed(8)})) < 1.025) discard;`
}).join('\n')
export function stairHeight(u,v){
 const s=Math.abs(v)-side
 if(s<0)return null
 const flight=stairways[v<0?0:1]
 const d=u-flight.base-s*flight.slope
 return s<=flight.len&&Math.abs(d)<=1?flight.height(s,d):null
}
function entrance(u,v){
 return Math.abs(u-stairways[v<0?0:1].base)<1
}
function stairGeometry(panel){
 for(const {at,len,rim,count,span,rise,bottom,metal} of stairways){
  for(const d of [-1,1]){
   const [x,,z]=at(0,d),[X,,Z]=at(len,d)
   barrier([x,z],[X,Z],.081)
   // Lower and upper landings blend into their respective road crossfalls.
   panel([at(0,d,bottom(d)),at(0,0,bottom(0)),at(span(0),0,rise(0)),at(span(0),d,rise(0))],'walk')
   panel([at(span(count),d,rise(count)),at(span(count),0,rise(count)),
    at(len,0,rim(len,0)),at(len,d,rim(len,d))],'walk')
   panel([at(len,0,rim(len,0)),at(len,d,rim(len,d)),at(len,d,rim(len,d)-.12),at(len,0,rim(len,0)-.12)],'walk')
   if(d===1)continue // the outside edge is the garden wall itself
   for(const s of [0,len]){
    const h=rim(s,d)+.12
    panel([at(s,d,h),at(s,d*1.14,h),at(s,d*1.14,h-.25),at(s,d,h-.25)],'cap')
   }
   const n=Math.ceil(len/1.26)
   for(let i=0;i<n;i++){
    const s=len*i/n,t=len*(i+1)/n,h=rim(s,d)+.12,k=rim(t,d)+.12
    panel([at(s,d,rise(0)-.45),at(t,d,rise(0)-.45),at(t,d,k),at(s,d,h)],metal?'wall':'rubble')
    panel([at(s,d,h),at(t,d,k),at(t,d*1.14,k),at(s,d*1.14,h)],'cap')
    panel([at(s,d*1.14,h-.25),at(t,d*1.14,k-.25),at(t,d*1.14,k),at(s,d*1.14,h)],'wall')
   }
  }
  // Suelo y fondo bajo la escalera abierta. También detienen los rayos
  // que pasan entre las rejillas sin interrumpir el tránsito por encima.
  if(metal){
   const a=span(0),b=span(count),y=rise(0),Y=rise(count)
   panel([at(a,-1,y),at(a,1,y),at(b,1,y),at(b,-1,y)],'stairBase')
   panel([at(b,-1,y),at(b,1,y),at(b,1,Y),at(b,-1,Y)],'stairBase')
  }
  for(let i=0;i<count;i++){
   const a=span(i),b=span(i+1),y=rise(i),Y=rise(i+1)
   if(metal){
    const h=Y-.044
    panel([at(a,-1,h),at(a,1,h),at(a,1,Y),at(a,-1,Y)],'steelLip')
    panel([at(a,-1,Y),at(a,1,Y),at(b,1,Y),at(b,-1,Y)],'grating')
   }else{
    // Hormigón continuo con el canto delantero ligeramente biselado.
    const h=Y-.018,t=a+.022
    panel([at(a,-1,y),at(a,1,y),at(a,1,h),at(a,-1,h)],'riser')
    panel([at(a,-1,h),at(a,1,h),at(t,1,Y),at(t,-1,Y)],'nosing')
    panel([at(t,-1,Y),at(t,1,Y),at(b,1,Y),at(b,-1,Y)],'tread')
   }
  }
 }
}
// Shared by the two renderers and the server. With a horizontal slab the
// west end used to protrude through the painted surface of the N-322.
export function tunnelPanels(panel){
 stairGeometry(panel)
 townPanels(panel)
 const bottom=(u,v)=>pt(u,road(u,v),v)
 const verge=(k,s)=>bottom(k,laneEdge(k,s))
 for(let u=poolEnd;u<19;u++){
  panel([verge(u,-1),verge(u,1),verge(u+1,1),verge(u+1,-1)],Math.abs(u+.5)>5.7?'road':'shaded')
  for(const s of [-1,1]){
   const v=s*side
   if(entrance(u+.5,v)||u>=(s>0?8:9))continue
   if(u>=-5&&u<5)continue
   const a=u===5?5.7:u,b=u===-6?-5.7:u+1
   const join=poolEnd+2,returnWall=u<join
   const wall=s>0?fairReturn:poolReturn
   const minTop=returnWall||u===join?meshHeight(...wall.pts[0])+wall.height:0
   const edge=(k,d=0,h=0)=>{
    const w=laneEdge(k,s)
    const height=deck(k,w)+.31
    // La tapia alta del ferial se funde en diagonal con la piedra.
    // Al otro lado, la cuneta baja continúa por el pie del talud.
    const top=k<=join?Math.max(height,minTop):height
    return pt(k,top+h,w+s*d)
   }
   if(returnWall&&s>0){
    const seam=k=>pt(k,mix(verge(k,s)[1],edge(k)[1],(k-poolEnd)/(join-poolEnd)),laneEdge(k,s))
    panel(a===poolEnd?[verge(a,s),verge(b,s),seam(b)]:[verge(a,s),verge(b,s),seam(b),seam(a)],'wing')
    panel(b===join?[seam(a),edge(b),edge(a)]:[seam(a),seam(b),edge(b),edge(a)],'white')
   }else panel([verge(a,s),verge(b,s),edge(b),edge(a)],u===poolEnd?'white':u<0?'wing':'wall')
   const thick=k=>k===poolEnd?.29:.18
   panel([edge(a),edge(b),edge(b,thick(b)),edge(a,thick(a))],returnWall?'white':'cap')
   const back=k=>edge(k,thick(k),returnWall?-1.42:-.46)
   panel([edge(a,thick(a)),edge(b,thick(b)),back(b),back(a)],'white')
   if(b===stairways[s<0?0:1].base-1){
    panel([edge(b),edge(b,.18),edge(b,.18,-.46),edge(b,0,-.46)],'cap')
   }
  }
 }
 const ceiling=(u,v)=>pt(u,soffit(u,v),v)
 // Los mismos paños delimitan sombras, lluvia e impactos en los dos niveles.
 const bays=[-5.7,-4.8,-2.9,0,2.9,4.8,5.7]
 for(let j=1;j<bays.length;j++){
  const a=bays[j-1],b=bays[j]
  for(const v of [-halfSpan,halfSpan]){
   const toe=u=>pt(u,road(u,v)-.04,v)
   panel([toe(a),toe(b),ceiling(b,v),ceiling(a,v)],'lining')
  }
  for(let i=1;i<arch.length;i++){
   const l=arch[i-1],r=arch[i]
   panel([ceiling(a,l),ceiling(a,r),ceiling(b,r),ceiling(b,l)],'vault')
  }
 }
 for(const s of [-1,1]){
  const u=s*5.7
  // At both ends of the cutting the road meets the terrain along a line
  // across multiple triangles. Close the small differences in crossfall.
  const end=s<0?poolEnd+.05:18.93
  const joinAt=t=>mix(laneEdge(end,-1),laneEdge(end,1),t/6)
  const rim=(v,offset=0,h=0)=>pt(u+s*offset,deck(u,v)+.15+h,v)
  for(let i=0;i<6;i++){
   const a=joinAt(i),b=joinAt(i+1)
   const join=v=>pt(end,deck(end,v)+.004,v)
   panel([bottom(end,a),bottom(end,b),join(b),join(a)],'road')
   const l=side*(i/3-1),r=side*((i+1)/3-1)
   panel([rim(l),rim(r),rim(r,-.28),rim(l,-.28)],'cap')
   panel([rim(l,-.28),rim(r,-.28),rim(r,-.28,-.35),rim(l,-.28,-.35)],'white')
  }
  for(let i=1;i<arch.length;i++){
   const l=arch[i-1],r=arch[i]
   panel([ceiling(u,l),ceiling(u,r),rim(r),rim(l)],'spandrel')
  }
  for(const sign of [-1,1]){
   const l=sign*halfSpan,r=sign*side
   panel([bottom(u,l),bottom(u,r),rim(r),rim(l)],'spandrel')
  }
  // Return the kerb around each corner to meet the taller ramp parapet.
  for(const v of [-side,side]){
   const corner=(d,h=0)=>pt(u-s*.28*d,deck(u,v)+.31+h,v+Math.sign(v)*.18)
   panel([rim(v,0,.16),rim(v,-.28,.16),corner(1),corner(0)],'cap')
   panel([rim(v),rim(v,-.28),rim(v,-.28,.16),rim(v,0,.16)],'cap')
   panel([rim(v,-.28,.16),rim(v,-.28,-.35),corner(1,-.46),corner(1)],'white')
   panel([corner(0),corner(1),corner(1,-.46),corner(0,-.46)],'white')
  }
  // The crash barrier follows the deck, independently of the sloping lane.
  for(let i=0;i<6;i++){
   const v=-3.6+1.2*i,q=(v,h,d=0)=>pt(u-s*d,deck(u,v)+h,v)
   for(const h of [.8,1.22])for(let j=1;j<beamProfile.length;j++){
    const [a,d]=beamProfile[j-1],[b,D]=beamProfile[j]
    panel([q(v,h+a,d),q(v+1.2,h+a,d),q(v+1.2,h+b,D),q(v,h+b,D)],j%2?'steel':'fold')
   }
  }
 }
}
export function approach(x,z){
 // Se reconoce la llegada por la explanada antes de entrar entre los muros.
 let [u,v]=uv(x,z);return inLane(u,v)&&(u>5.7&&u<19||u< -5.7&&u> -16)
}
export function underfoot(p,x,z){
 if(p.deck!=null&&p.x===x&&p.z===z){
  if(p.deck===correosDeck)return correosY(x,z)
  return p.deck===lip.top?roofY(x,z):p.deck
 }
 const radius=Math.max(Math.abs(x-x0),Math.abs(z-z0))
 if(radius>22)return walkingY(x,z)
 let [u,v]=uv(x,z)
 const step=stairHeight(u,v)
 if(step!==null)return step
 if(inLane(u,v)&&(p.tunnel||Math.abs(u)>5.7)&&u>poolEnd&&u<19)return road(u,v)
 const top=meshHeight(x,z)-.022
 return radius>18?mix(top,walkingY(x,z),(radius-18)/4):top
}
export function passable(p,x,z){
 if(Math.abs(x-x0)>22||Math.abs(z-z0)>22)return true;
 let [u,v]=uv(x,z);
 // Solo el peatón inferior encuentra las jambas. Una barrera en planta
 // aquí atravesaría también los carriles de la N-322.
 if(p.tunnel&&Math.abs(u)<5.7+.33)return Math.abs(v)<halfSpan-.33
 if(Math.abs(v)>2.24 && (stairHeight(u,v)!==null||Math.abs(v)<side&&entrance(u,v)))return true
 if(p.tunnel&&u>poolEnd&&u<18.49)return inLane(u,v,.36)
 if(Math.abs(v)<3.6&&Math.abs(Math.abs(u)-5.7)<.38)return false
 if(!inLane(u,v,-.33)||u<=poolEnd||u>=18.48)return true
 return Math.abs(u)<=5.47
}

export {x0,z0,co,si,uv,pt,surface,deck,road}
