import {workoutArea} from './shared/calistenia.js'
import {pondGround} from './shared/charca.js'
// OSM pitches 535706428..430, adjusted to the PNOA orthophoto.
// Local U follows the length of a pitch. V is the perpendicular axis.
// Heights follow the flat portions of the IGN MDT05, in the local datum.
function rectangle(x,z,dx,dz,L,W,y){
 const n=Math.hypot(dx,dz)
 return {x,z,dx:dx/n,dz:dz/n,L,W,y}
}
export const football=rectangle(-210.19,-1125.9,.57989,-.814696,30.18,19.5,12.02)
export const tennis=rectangle(-182.84,-1104.35,.54455,-.83873,16.33,9.45,14.06)
export const court=rectangle(-165.67,-1032.45,.530136,-.84791,22.83,11.06,17.09)
export const bar=rectangle(-147.90,-1063.11,.851,.525,0,0,19.04)
export const terrace=rectangle(bar.x+bar.dx*10.4+bar.dz*6.92,bar.z+bar.dz*10.4-bar.dx*6.92,bar.dx,bar.dz,5.71,6.07,bar.y)
export const playArea=rectangle(-167.54,-1086.6,.416,-.909,8.49,3.54,17.45)
export const workout=workoutArea(tennis)
const areas=[football,tennis,court,terrace,playArea,workout]
const stands=rectangle(football.x-football.dz*20.78,football.z+football.dx*20.78,football.dx,football.dz,18.75,1.32,12.02)
function edge(r,x,z){
 const a=x-r.x,b=z-r.z
 return Math.max(Math.abs(r.dx*a+r.dz*b)-r.L,Math.abs(r.dx*b-r.dz*a)-r.W)
}
export function inSports(x,z,margin=.59){
 return edge(stands,x,z)<margin||areas.some(p=>p!==playArea&&edge(p,x,z)<margin)
}
export function inWorkout(x,z){
 return edge(workout,x,z)<=0
}
export function sportsGround(x,z,y){
 if(x<-260||x>-119||z<-1175||z>-995)return y
 let total=1,delta=0
 for(const a of areas){
   const d=edge(a,x,z)
   if(d<=.85)return a.y
   if(d<6){
     const weight=((6-d)/(d-.85))**2
     total+=weight
     delta+=(a.y-y)*weight
   }
 }
 return pondGround(x,z,y+delta/total)
}
// The terrain uses triangles on a 5 m lattice. Cut the tops of the sloping
// triangles where a level playing surface replaces them, only at close range.
const f=x=>x.toFixed(7)
export const sportsCut=`
 if (p.x < -119. && p.x > -260. && p.y < -995. && p.y > -1175.
     && distance(p, cameraPosition.xz) < 191.) {
   vec2 local;
   ${[...areas,stands].map(r=>`
   local=abs(mat2(${f(r.dx)},${f(-r.dz)},${f(r.dz)},${f(r.dx)})*(p-vec2(${f(r.x)},${f(r.z)})));
   if(local.x < ${f(r.L-.013)} && local.y < ${f(r.W-.013)}) discard;`).join('')}
 }`
