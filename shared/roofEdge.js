// Las huellas se recorren con la calle a distancia positiva del alero.
export function edge([x,z],[X,Z]){
 const length=Math.hypot(X-x,Z-z),dx=(X-x)/length,dz=(Z-z)/length
 return {
  length,dx,dz,
  gap:(a,b)=>(b-z)*dx-(a-x)*dz,
  point:(u,d)=>[x+dx*u-dz*d,z+dz*u+dx*d],
  along:(a,b)=>(a-x)*dx+(b-z)*dz
 }
}
