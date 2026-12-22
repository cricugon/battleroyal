// Avenida del Ayuntamiento, desde la esquina de la N-322 hasta el colegio.
// La tapia pasa por detrás de la caseta 28 y termina en la casa del garaje.
const A=[48.795,-1132.674],B=[66.961,-1091.939],school=[71.28,-1084.48]
const back=[75.35,-1087.61],wing=[71.6,-1094.42],C=[85,-1099.6],D=[85.33,-1105.78]
const E=[81.58,-1139.68],garage=[67.89,-1151.09],bend=[55,-1132.25]
export const garden=[A,B,school,back,wing,C,D,E,garage,bend]
// Los dos entrantes del contorno se resuelven con paños convexos. El
// recorte del terreno, la baldosa y la altura del jugador usan los mismos.
export const gardenTiles=[[A,B,bend],[bend,B,wing,E,garage],[wing,C,D,E],[B,school,back,wing]]
const sections=gardenTiles.map(poly=>poly.map(([x,z],i)=>{
 const [a,b]=poly[(i+1)%poly.length],len=Math.hypot(a-x,b-z)
 return [x,z,(b-z)/len,(x-a)/len]
}))
export const libraryMask=sections.map(planes=>'if ('+planes.map(([x,z,a,b])=>
 'dot(p-vec2('+x.toFixed(5)+','+z.toFixed(5)+'),vec2('+a.toFixed(9)+','+b.toFixed(9)+')) >= -0.0001'
).join(' && ')+')discard;').join('\n')
export const axis=(x,z)=>(x-68)*.324+(z+1119)*.946
// El paseo central queda a ras de la entrada. El rincón de la mesa es
// horizontal aunque la acera sigue subiendo hasta el patio del colegio.
export const grades=[-5,3.55,12,24.4]
export function gardenY(x,z){
 const v=axis(x,z),[low,entry,slope,level]=grades
 return 21.035+Math.min(0,v-low)*.016+Math.max(0,Math.min(v,slope)-entry)*.038+
   Math.max(0,Math.min(v,level)-slope)*.066
}
export function libraryGround(x,z,y){
 if(x<48.79||x>85.34||z< -1151.1||z> -1084.47)return y
 for(const planes of sections){
   if(planes.every(([a,b,nx,nz])=>(x-a)*nx+(z-b)*nz>=-1e-8))return gardenY(x,z)
 }
 return y
}

export function along([x,z],[a,b]){
 const l=Math.hypot(a-x,b-z),dx=(a-x)/l,dz=(b-z)/l
 return {l,dx,dz,at:(u,d=0)=>[x+dx*u-dz*d,z+dz*u+dx*d]}
}
const avenue=along(A,B),upper=along(B,school)
export const roadside=along(garage,bend)
export const gate=[avenue.at(26.55),avenue.at(31.35)]
const step=upper.at(4.5)
export const railings=[[A,gate[0],9],[gate[1],B,5],[B,step,1],[step,school,2],[garage,bend,8],[bend,A,2]]
export const forecourt=[[-43,5.48],[-11.7,5.48],[-11.7,0],[22.75,0],[26.5,5],[25.5,10],[-43,9.3]].map(p=>roadside.at(...p))
export const table={center:upper.at(2.94,-2.05),dx:upper.dx,dz:upper.dz,length:2.74,width:1.525}
export const tablePoint=(u,d)=>[table.center[0]+u*table.dx-d*table.dz,table.center[1]+u*table.dz+d*table.dx]
export const tableOutline=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>tablePoint(i*table.length/2,j*table.width/2))
