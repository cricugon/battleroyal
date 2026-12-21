import {schoolGround,schoolParcel} from './schoolGround.js'
import {sportsGround,inSports} from './sportsGround.js'
import {libraryGround,garden} from './libraryGround.js'
import lots from './geo/lots.json'
import closed from './geo/closed.json'
import {nivelar} from './nivelar.js'
import {churchGround,buttress} from './churchGround.js'
import {makeRelief} from './terrain/relief.js'
import {municipalStreets} from './streetNames.js'
import * as T from 'three';
import data from './data.json';
import streetTrees from './geo/streetTrees.json'
export const {houses,roads,squares,grounds,sites,trees}=data;
// This narrow entrance opens into a yard behind the avenue.
roads[47].type='pedestrian'
export const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)), mix=(a,b,t)=>a+t*(b-a);
export function prng(s){return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)}
export const rand=prng(291);
export const pick=arr=>arr[Math.floor(rand()*arr.length)];
export const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
function heightmap({x0,z0,n,step,h}){
 let buf=atob(h),val=new Int16Array(Uint8Array.from(buf,c=>c.charCodeAt(0)).buffer);
 return (x,z)=>{
  x=clamp((x-x0)/step,0,n-1.00001); z=clamp((z-z0)/step,0,n-1.00001)
  let a=Math.floor(x),b=Math.floor(z),i=b*n+a;
  return mix(mix(val[i],val[i+1],x-a),mix(val[i+n],val[i+n+1],x-a),z-b)*.01;
 }
}
const near=heightmap(data.near),far=heightmap(data.far);
export function terrainY(x,z){
 if(Math.abs(x+124.885)<29&&Math.abs(z+1031.29)<29){
  const a=x+124.885,b=z+1031.29,edge=Math.max(Math.abs(.847*a+.531*b)-17,Math.abs(.847*b-.531*a)-11)
  return sportsGround(x,z,mix(18.41,near(x,z),clamp(edge/7)))
 }
 const t=clamp((Math.max(Math.abs(x-50),Math.abs(z+950))-540)/55);
 return sportsGround(x,z,nivelar(x,z,t===0?near(x,z):t===1?far(x,z):mix(near(x,z),far(x,z),t)))
}
const churchDatum=terrainY(...houses[12].pts[0])
export function ground(x,z){
 return churchGround(x,z,libraryGround(x,z,schoolGround(x,z,terrainY(x,z))),churchDatum)
}
export const {meshHeight,reliefCell}=makeRelief(terrainY)
export function lineDist(x,z,[a,b],[c,d]){
 let u=c-a,v=d-b,p=clamp(((x-a)*u+(z-b)*v)/((u*u+v*v)||1));
 return Math.hypot(x-a-u*p,z-b-v*p)
}
export function inside(x,z,pts) {
 let odd=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){let [a,b]=pts[i],[c,d]=pts[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd}
 return odd
}
export function pip(x,z,r,pts){
 if(inside(x,z,pts))return true;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){if(lineDist(x,z,pts[i],pts[j])<r)return true}
 return false
}
const buckets=new Map(),cell=x=>Math.floor(x/20)
function put(block,x,z,X,Z){
 for(let i=cell(x-2);i<=cell(X+2);i++)for(let j=cell(z-2);j<=cell(Z+2);j++){
 let k=i*1e4+j; if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(block)
 }
}
export function solid(x,z,r){put({x,z,r},x-r,z-r,x+r,z+r)}
for(let [idx,h] of houses.entries()){
 if(idx>=379&&idx<=385)continue
 const a=h.pts.map(p=>p[0]),b=h.pts.map(p=>p[1]);put(h,Math.min(...a),Math.min(...b),Math.max(...a),Math.max(...b))
}
put(grounds[9],71,-1106,109,-1058)
export function barrier(a,b,r=.106){
 put({a,b,r},Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r)
}
barrier(...buttress)
export function blocked(x,z,r=.32,onlyHouses=false){
 let list=buckets.get(cell(x)*1e4+cell(z));if(!list)return false;
 for(let h of list)if(h.pts?pip(x,z,r,h.pts):!onlyHouses&&(h.a?lineDist(x,z,h.a,h.b):dist(x,z,h.x,h.z))<h.r+r)return true;
 return false
}
export const namedRoads=municipalStreets(roads)
export function closestRoad(x,z,named=false){
 let best=Infinity,road=null;
 for(let r of named?namedRoads:roads){
 let p=r.pts;
 for(let i=1;i<p.length;i++){
 let d=lineDist(x,z,p[i-1],p[i]);if(d<best){best=d;road=r}
 }}
 return {d:best,road}
}
// Keep the recorded rural canopy. In the streets use the tree pits instead
// of generating trunks every few metres regardless of doors or driveways.
export const groveTrees=[]
// Centres of four crowns fell on parcel boundaries. Offset their trunks
// onto the planted side, clear of the masonry and the metal fence.
const trunks={217:[-206,-839.2],275:[-216.44,-778.16],281:[97.6,-670.02],285:[107.6,-673.26]}
for(let i=13;i<trees.length;i++){
 const [x,z]=trunks[i]||trees[i],r=trees[i][2]
 if(inSports(x,z,1.3)||x>48&&x<87&&z< -1090&&z> -1155||x>56&&x<110&&z> -1106&&z< -1057)continue
 if(dist(x,z,-164,-965.08)<20.46||dist(x,z,-124.885,-1031.29)<17.78||dist(x,z,-68.59,-985.89)<16||blocked(x,z,.43,true)||dist(x,z,110,-1026)<16||dist(x,z,-40,-884)<20)continue
 const {d,road}=closestRoad(x,z)
 if(d<2.96||d<5&&road.type==='trunk'||streetTrees.some(([a,b])=>dist(a,b,x,z)<2.6))continue
 const street=d<5&&road.type==='residential'
 groveTrees.push([x,z,Math.min(r,dist(x,z,0,-936)<380?street?2.16:3.52:4.7),street,false])
}
// Street trees use 0 for deciduous, 1 for plum and 2 for the conifers
// behind the pool gate. Keep their trunks in the shared collision list.
for(const [x,z,r,kind] of streetTrees)groveTrees.push([x,z,r,kind!==2,kind===1])
export const plazaTrees=trees.slice(0,11).flatMap(([x,z,r],i)=>
 i>=7&&i<=9?[]:[[x+(i===5?-2.1:i===0?.5:i===6?1.17:0),z,r,i]])
export const mapTrees=[...plazaTrees,...groveTrees]
export const places=[
 [-41.39,-875.52,'Plaza Mayor',-.056,'town'],[101.68,-1007.66,'Iglesia de la Purísima',-.41,'church'],[-168.28,-943.62,'Plaza de toros',-.196,'arena'],
 [-142,-1032,'Piscina municipal',-1.52,'pool'],[13,-1047,'Travesía Huertas',-2.37,'food'],[88,-837,'Calle Mayor',-1.69,'pin'],
 [-143.1,-886.3,'Calle Huertas',-1.00,'pin'],[-52.6,-1013,'N-322 · Ctra. de Jaén',2.52,'pin'],[111,-1074,'C. Federico García Lorca',3.03,'pin'],
 [126.65,-670,'Calle Mayor (sur)',.085,'pin'],[254,-808.77,'Calle Cubillico',1.31,'pin'],
 [67.32,-1079.22,'Av. del Ayuntamiento',-1.953,'pin'],[-168.32,-1018.78,'Pista polideportiva',-.361,'pin'],
 [53.5,-1116.6,'Biblioteca municipal',-1.101,'pin'],[-194.407,-1097.55,'Pista de tenis',-.981,'pin'],
 [-218.28,-1097.29,'Campo de fútbol',-.374,'pin']
];
export function street(x,z){
 if(pip(x,z,1,squares[0].pts))return squares[0].name
 if(inSports(x,z,1.3)&&x< -145)return z> -1062?'Pista polideportiva':(x+210)*.815+(z+1126)*.58>21?'Pista de tenis':'Campo de fútbol'
 if(dist(x,z,...grounds[13].center)<26)return 'Piscina municipal'
 if(dist(x,z,...grounds[15].center)<24)return 'Plaza de toros'
 if(pip(x,z,2.4,grounds[4].pts))return grounds[4].name
 const {d,road}=closestRoad(x,z,true)
 if(road.type==='trunk'&&d<5)return 'N-322 · Carretera de Jaén'
 if(inside(x,z,squares[1].pts))return squares[1].name
 if(d>2&&inside(x,z,garden))return 'Biblioteca municipal'
 if(d>2&&inside(x,z,schoolParcel))return 'Colegio Sierra de Alcaraz'
 return d<23?road.name:d<135?'Robledo':'Campo de Robledo'
}
// Scanlines of the component connected to Plaza Mayor. Generated at
// half-metre spacing with the full collision model, sampled at 1 m.
function accessible(x,z){
 const row=closed[Math.round(z)+1189]
 if(!row)return true
 x=Math.round(x)
 for(let i=0;i<row.length;i+=2){
  if(x<row[i])return true
  if(x<row[i+1])return false
 }
 return true
}
export function freePosition(x,z,map=false,allowed){
 if(map){
  // Clicking behind a continuous wall must still lead to an accessible street.
  let d=accessible(x,z)?21:80,p=null
  for(let road of roads)for(let i=1;i<road.pts.length;i++){
   let [a,b]=road.pts[i-1],[u,v]=road.pts[i],dx=u-a,dz=v-b
   let t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)),X=a+t*dx,Z=b+t*dz,dd=dist(x,z,X,Z)
   if(dd<d){d=dd;p=[X,Z]}
  }
  if(p&&d>2.42&&(!accessible(x,z)||blocked(x,z,.63)||lots.some(l=>inside(x,z,l.pts))||d<9&&!pip(x,z,0,squares[0].pts))) [x,z]=p
 }
 const valid=(u,v)=>(!map||accessible(u,v))&&!blocked(u,v,.56)&&(!allowed||allowed(u,v))
 if(valid(x,z))return [x,z]
 for(let r=.4;r<17;r+=.4)for(let t=0;t<6.28;t+=.42){
  const u=x+Math.cos(t)*r,v=z+Math.sin(t)*r
  if(valid(u,v))return [u,v]
 }
 return [-40,-875]
}
