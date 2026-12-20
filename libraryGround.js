// The 1021 m terrace sits below Calle Correos, between two sloped garden paths.
// West boundary offset from the mapped avenue by its carriageway and pavement.
export const garden=[[48.79454,-1132.67414],[66.96089,-1091.93874],[85,-1099.6],[85.33,-1105.78],[81.58,-1139.68],[64.4,-1153.18]]
const planes=garden.map(([x,z],i)=>{
 const [a,b]=garden[(i+1)%garden.length],len=Math.hypot(a-x,b-z)
 return [x,z,(b-z)/len,(x-a)/len]
})
export const libraryMask='if ('+planes.map(([x,z,a,b])=>
 'dot(p-vec2('+x.toFixed(5)+','+z.toFixed(5)+'),vec2('+a.toFixed(9)+','+b.toFixed(9)+')) > 0.0'
).join(' && ')+')discard;'
export const axis=(x,z)=>(x-68)*.324+(z+1119)*.946
export function gardenY(x,z){
 const v=axis(x,z)
 return 21.035+Math.min(0,v+5)*.069+Math.max(0,v-11)*.082
}
export function libraryGround(x,z,y){
 if(x<48.79||x>85.34||z< -1153.19||z> -1091.93)return y
 for(const [a,b,nx,nz] of planes)if((x-a)*nx+(z-b)*nz<0)return y
 return gardenY(x,z)
}
