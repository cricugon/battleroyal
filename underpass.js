import {face,chunk,frame} from './geometry.js'
import {x0,z0,co,si,pt,surface,road} from './shared/tunnel.js'
export {approach,underfoot,passable} from './shared/tunnel.js'
export function tunnelGeometry(){
 chunk(x0,z0)
 let f=frame(x0,0,z0,co,si)
 const concrete=0xcab9a4
 for(let u=-16;u<19;u++){
 const left=-2.69,right=2.69;
 let bottom=(i,v)=>pt(i,road(i,v),v)
 face([bottom(u,left),bottom(u,right),bottom(u+1,right),bottom(u+1,left)],Math.abs(u+.5)>5.7?0x989087:0x706b65,'plaster',[0,0,1.3,0,1.3,.25,0,.25])
 for(let v of [left,right]){
 let top=(i)=>pt(i,surface(i,v)+.31,v)
 face([bottom(u,v),bottom(u+1,v),top(u+1),top(u)],concrete,'stone',[0,0,.34,0,.34,1,0,1])
 }
 }
 for(let s of [-1,1]){
 f.box(s*5.7,24.312,0,.34,1.35,5.766,concrete)
 for(let v of [-2.84,2.84])f.box(s*5.7,22.966,v,.44,4.14,.55,concrete)
 for(let v=-3.6;v<=3.6;v+=1.2)f.rod(s*5.72,surface(s*5.72,v),v,s*5.72,25.64+.052*v,v,.054,0x515b5c)
 for(let h of [25.64,25.33])f.rod(s*5.72,h-.186,-3.6,s*5.72,h+.186,3.6,.062,0x626765)
 }
 f.box(0,23.857,0,11.35,.49,5.353,0x888580)
}
