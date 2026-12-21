import {walkingY} from '../walking.js'
import {ground,clamp,mix,roads,meshHeight,barrier} from '../world.js';
const x0=-68.59,z0=-985.895,co=.83265,si=.5538;
const uv=(x,z)=>[(x-x0)*co+(z-z0)*si,(z-z0)*co-(x-x0)*si]
const pt=(u,y,v)=>[x0+co*u-si*v,y,z0+si*u+co*v]
function surface(u,v){
 let [x,,z]=pt(u,0,v);return ground(x,z)
}
const side=2.69
function profile(u,v){
 let y=20.879+.063*u+.011*v
 if(u< -8)y=mix(y,surface(u,v),clamp((-8-u)/8))
 if(u>6)y=mix(y,surface(u,v),clamp((u-6)/13))
 return y
}
const sections=Array.from({length:36},(_,i)=>[profile(i-16,-side),profile(i-16,side)])
function road(u,v){
 // Same diagonal as the two visible triangles of each metre of roadway.
 const j=clamp(Math.floor(u)+16,0,34),a=clamp(u+16-j),b=clamp((v+side)/(side*2))
 const [lo,left]=sections[j],[right,hi]=sections[j+1]
 return a<b?lo*(1-b)+left*(b-a)+hi*a:lo*(1-a)+right*(a-b)+hi*b
}
const deck=(u,v)=>{
 const [x,,z]=pt(u,0,v)
 return meshHeight(x,z)-.022
}
export const soffit=(u,v)=>23.30+.055*u+.017*v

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
 return {base,sign,len,slope,at,rim,count,mid,span,rise,bottom,height,knots}
}
export const stairways=[stairs(62,8),stairs(63,7)]

// Keep the terrain cut, retaining walls and the two physics modes together.
export const stairCut=stairways.map(({base,sign,len,slope})=>{
 const s='(lane.y * '+sign.toFixed(1)+' - '+side+')'
 return `if (${s} > -0.02 && ${s} < ${len.toFixed(6)} &&
    abs(lane.x - ${base.toFixed(1)} - ${s} * (${slope.toFixed(8)})) < 1.0) discard;`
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
 for(const {at,len,rim,count,mid,span,rise,bottom} of stairways){
  for(const d of [-1,1]){
   const [x,,z]=at(0,d),[X,,Z]=at(len,d)
   barrier([x,z],[X,Z],.081)
   // Lower and upper landings blend into their respective road crossfalls.
   panel([at(0,d,bottom(d)),at(0,0,bottom(0)),at(span(0),0,rise(0)),at(span(0),d,rise(0))],'walk')
   panel([at(span(count),d,rise(count)),at(span(count),0,rise(count)),
    at(len,0,rim(len,0)),at(len,d,rim(len,d))],'walk')
   panel([at(len,0,rim(len,0)),at(len,d,rim(len,d)),at(len,d,rim(len,d)-.12),at(len,0,rim(len,0)-.12)],'walk')
   const n=Math.ceil(len/1.26)
   for(let i=0;i<n;i++){
    const s=len*i/n,t=len*(i+1)/n,h=rim(s,d)+.12,k=rim(t,d)+.12
    panel([at(s,d,rise(0)-.45),at(t,d,rise(0)-.45),at(t,d,k),at(s,d,h)],'wall')
    panel([at(s,d,h),at(t,d,k),at(t,d*1.14,k),at(s,d*1.14,h)],'cap')
    panel([at(s,d*1.14,h-.25),at(t,d*1.14,k-.25),at(t,d*1.14,k),at(s,d*1.14,h)],'wall')
   }
  }
  for(let i=0;i<count;i++){
   const a=span(i),b=span(i+1),y=rise(i),Y=rise(i+1)
   panel([at(a,-1,y),at(a,1,y),at(a,1,Y),at(a,-1,Y)],'riser')
   panel([at(a,-1,Y),at(a,1,Y),at(b,1,Y),at(b,-1,Y)],i===mid-1?'walk':'tread')
  }
 }
}
// Shared by the two renderers and the server. With a horizontal slab the
// west end used to protrude through the painted surface of the N-322.
export function tunnelPanels(panel){
 stairGeometry(panel)
 const bottom=(u,v)=>pt(u,road(u,v),v)
 for(let u=-16;u<19;u++){
  panel([bottom(u,-side),bottom(u,side),bottom(u+1,side),bottom(u+1,-side)],Math.abs(u+.5)>5.7?'road':'shaded')
  for(const s of [-1,1]){
   const v=s*side
   if(entrance(u+.5,v))continue
   // Stop at the underside of the deck while beneath the highway, or the
   // retaining wall would project across the carriageway like a kerb.
   const cuts=u===5?[u,5.7,u+1]:u===-6?[u,-5.7,u+1]:[u,u+1]
   for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j],outside=Math.abs((a+b)*.5)>5.7
    const edge=(k,d=0,h=0)=>pt(k,(outside?deck(k,v)+.31:soffit(k,v))+h,v+s*d)
    panel([bottom(a,v),bottom(b,v),edge(b),edge(a)],u< -10?'white':'wall')
    if(!outside)continue
    panel([edge(a),edge(b),edge(b,.18),edge(a,.18)],'cap')
    panel([edge(a,.18),edge(b,.18),edge(b,.18,-.46),edge(a,.18,-.46)],'white')
   }
  }
 }
 const ceiling=(u,v)=>pt(u,soffit(u,v),v)
 panel([ceiling(-5.7,-side),ceiling(-5.7,side),ceiling(5.7,side),ceiling(5.7,-side)],'ceiling')
 for(const s of [-1,1]){
  const u=s*5.7
  // At both ends of the cutting the road meets the terrain along a line
  // across multiple triangles. Close the small differences in crossfall.
  const end=s<0?-15.95:18.93
  for(let i=0;i<6;i++){
   const a=side*(i/3-1),b=side*((i+1)/3-1)
   const join=v=>pt(end,deck(end,v)+.004,v)
   panel([bottom(end,a),bottom(end,b),join(b),join(a)],'road')
   const rim=(v,offset=0,h=0)=>pt(u+s*offset,deck(u,v)+.15+h,v)
   panel([ceiling(u,a),ceiling(u,b),rim(b),rim(a)],'wall')
   panel([rim(a),rim(b),rim(b,-.28),rim(a,-.28)],'cap')
   panel([rim(a,-.28),rim(b,-.28),rim(b,-.28,-.35),rim(a,-.28,-.35)],'white')
  }
  // The crash barrier follows the deck, independently of the sloping lane.
  for(let i=0;i<6;i++){
   const v=-3.6+1.2*i,q=(v,h)=>pt(u,deck(u,v)+h,v)
   panel([q(v,.47),q(v+1.2,.47),q(v+1.2,.81),q(v,.81)],'steel')
  }
 }
}
export function approach(x,z){
 let [u,v]=uv(x,z);return Math.abs(v)<side&&(u>5.7&&u<19||u< -5.7&&u> -16)
}
export function underfoot(p,x,z){
 const radius=Math.max(Math.abs(x-x0),Math.abs(z-z0))
 if(radius>22)return walkingY(x,z)
 let [u,v]=uv(x,z)
 const step=stairHeight(u,v)
 if(step!==null)return step
 if(Math.abs(v)<side&&(p.tunnel||Math.abs(u)>5.7)&&u>-16&&u<19)return road(u,v)
 const top=meshHeight(x,z)-.022
 return radius>18?mix(top,walkingY(x,z),(radius-18)/4):top
}
export function passable(p,x,z){
 if(Math.abs(x-x0)>22||Math.abs(z-z0)>22)return true;
 let [u,v]=uv(x,z);
 if(Math.abs(v)>2.24 && (stairHeight(u,v)!==null||Math.abs(v)<side&&entrance(u,v)))return true
 if(p.tunnel&&u>-15.36&&u<18.49)return Math.abs(v)<2.33;
 if(Math.abs(v)<3.6&&Math.abs(Math.abs(u)-5.7)<.38)return false
 if(Math.abs(v)>3.02||u<=-15.35||u>=18.48)return true
 return Math.abs(u)<=5.47
}

export {x0,z0,co,si,uv,pt,surface,deck,road}
