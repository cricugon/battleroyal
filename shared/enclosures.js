import fences from '../geo/fences.json'
import {fairBoundary} from './fairWall.js'
import {townWalls,garageFront} from './tunnelPlan.js'
import {veraCruzWalls} from './veraCruz.js'

// Both the rendered walls and the server use the same surveyed spans.
const extra=[
 {pts:[[-87.94,-998.38],[-90.67,-1000.57]],type:'rail',height:1.04,baseHeight:.72,baseColor:0xa74435,color:0x973b2d},
 {pts:[[62.6,-1081.63],[62.02,-1083.06]],type:'wall',height:2.49,color:0xf0debb},
 {pts:[[62.02,-1083.06],[60.515,-1086.60]],type:'gate',height:2.71,color:0x50342b,grille:true},
 {pts:[[60.515,-1086.60],[57.54,-1093.61]],type:'wall',height:2.39,color:0xe8dec4,blocks:true},
 {pts:[[50.49,-1110],[42.41,-1128.02]],type:'wall',height:1.885,color:0xe6d7bd,blocks:true},
 {pts:[[42.41,-1128.02],[32.11,-1113.86],[33.29,-1098.64]],type:'wall',height:1.889,color:0xd9cbb5,blocks:true},
 // Short return from the existing white wall to the corner of the pool lawn.
 {pts:[[-105.4,-986],fairBoundary.at(-1)],type:'wall',height:.91,color:0xefefeb,hedge:4.18}
]
export const allFences=[...fences,...extra,...veraCruzWalls]
// The ramp has its own two-level geometry and collision surfaces.
export function mapFences(roads){
 const {pts,back}=garageFront
 return [...allFences,...townWalls(roads),{pts:[pts[0],...back,pts[1]],type:'wall'}]
}
export function halfWidth(q){
 return q.type==='stone'||q.type==='low'?.145:.105
}
export function* fenceSegments(){
 for(const q of allFences){
  for(let i=1;i<q.pts.length;i++)yield [...q.pts[i-1],...q.pts[i],halfWidth(q),q.height]
 }
}
