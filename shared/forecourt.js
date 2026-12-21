// Calle Huertas. The stone retaining wall has a break between the two rails.
const x0=-159.87,z0=-878.47
const len=Math.hypot(10.69,2.37),dx=10.69/len,dz=-2.37/len
const clamp=t=>Math.max(0,Math.min(1,t))
export const forecourtPoint=(u,v)=>[x0+u*dx-v*dz,z0+u*dz+v*dx]
export function forecourtRise(x,z){
 if(x< -161||x> -146||z< -883||z> -873)return 0
 const u=(x-x0)*dx+(z-z0)*dz,v=(z-z0)*dx-(x-x0)*dz
 if(v<-.001){
  if(u<4.79||u>6.39||v< -1.05)return 0
  return .119*(4+Math.floor(v/.35))
 }
 return .476*clamp((5-v)/5)*clamp((u-.04*v)/1.92)*clamp((12.6-u)/1.68)
}

export function forecourtSteps(meshHeight,draw){
 const pt=(u,v,h)=>{
  const [x,z]=forecourtPoint(u,v)
  return [x,meshHeight(x,z)+h,z]
 }
 for(let i=0;i<4;i++){
  const v=(i-3)*.35,h=.017+.119*(i+1)
  const left=pt(4.79,v,h),right=pt(6.39,v,h)
  draw([pt(4.79,v,h-.142),pt(6.39,v,h-.142),right,left],false)
  if(i===3)continue
  draw([left,right,pt(6.39,v+.35,h),pt(4.79,v+.35,h)],true)
  for(const u of [4.79,6.39]){
   draw([pt(u,v,-.06),pt(u,v+.35,-.06),pt(u,v+.35,h),pt(u,v,h)],false)
  }
 }
}
