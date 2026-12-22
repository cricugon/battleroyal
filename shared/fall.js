// Same clock for the live pose, crowd frames and the kill replay.
export const fallSeconds=.82

// Try progressively wider deflections, so a nearby wall tends to guide
// the body along it. In a tight corner keep the longest available path.
export function fallDirection(x,z,angle,blocked){
 let best=angle,clear=0
 for(let i=0;i<16;i++){
  const a=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8
  const dx=Math.sin(a),dz=Math.cos(a)
  let length=0
  for(const d of [.34,.67,1,1.32,1.57]){
   if(blocked(x+dx*d,z+dz*d,d>1.4?.19:.29))break
   length=d
  }
  if(length===1.57)return a
  if(length>clear){best=a;clear=length}
 }
 return best
}
