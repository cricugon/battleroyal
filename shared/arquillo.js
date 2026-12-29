// La lámina de agua y los bordes navegables usan el mismo contorno.
// Las coordenadas de la orilla son relativas al centro de la laguna.
export const lakeCenter={x:-4000,z:-4000}
export const track=[[-105,-169],[-63,-140],[-36,-127],[-32,-105],[-54,-91],[-67,-76],[-74,-57],[-76,-38],
 [-69,-16],[-68,-4],[-72,3],[-81,7],[-110,1],[-122,6],[-144,24],[-166,62]]
export const shore=[
 [-47,-95],[-17,-95],[-11,-92],[-8,-87],[-6,-79],[-6,-72],[-4,-61],
 [1,-51],[6,-44],[12,-34],[22,-23],[32,-14],[40,-4],[46,7],[49,15],
 [55,24],[58,34],[62,50],[64,63],[62,77],[59,86],[51,93],[48,99],
 [44,101],[34,100],[26,101],[18,97],[11,96],[3,97],[-1,95],
 [1,85],[0,78],[-3,68],[-6,61],[-7,53],[-13,41],[-20,31],
 [-26,23],[-36,15],[-47,9],[-52,5],[-54,-3],[-59,-12],[-63,-24],
 [-64,-35],[-65,-49],[-63,-62],[-60,-72],[-55,-82],[-51,-90]
]
export const beach={x:-4032,z:-4098,y:0,yaw:-2.8}
export const parking={x:-4032,z:-4106,y:0,yaw:-2.8}
export const docks=[-4038,-4034,-4030,-4026].map(x=>({x,y:0,z:-4092,yaw:-2.8}))
export const jetties=[-36,-32,-28]
// Asientos simétricos a ambos lados del timón, con la proa en +Z.
export const pilot={x:-.39,y:.55,z:-.34}
export const pedalSeatX=pedal=>pedal?.passenger?-pilot.x:pilot.x
export const deep={x:-3971,z:-3938,y:0}
export const inLake=(x,z)=>Math.abs(x-lakeCenter.x)<220&&Math.abs(z-lakeCenter.z)<260
export function onBeach(x,z){
 if(Math.abs(x-beach.x)>14.8||z< -4111||z> -4095)return false
 // Cartel de la playeta y aro salvavidas en los dos extremos del arenal.
 if(z> -4095.65&&(Math.abs(x+4043.9)<1.9||Math.abs(x+4020.2)<.8))return false
 return true
}

// Distancia negativa en seco. Se usa también al generar el talud y los juncos.
export function waterDepth(x,z){
 let inside=false,best=Infinity
 let [ax,az]=shore.at(-1)
 for(let i=0;i<shore.length;i++){
  const [bx,bz]=shore[i],dx=bx-ax,dz=bz-az
  if((az>z)!==(bz>z)&&x<ax+dx*(z-az)/dz)inside=!inside
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)))
  const rx=x-ax-dx*t,rz=z-az-dz*t
  best=Math.min(best,rx*rx+rz*rz)
  ax=bx
  az=bz
 }
 return (inside?1:-1)*Math.sqrt(best)
}
export function inWater(x,z,margin=0){
 if(!inLake(x,z))return false
 const u=x-lakeCenter.x,v=z-lakeCenter.z
 if(waterDepth(u,v)<=margin)return false
 // Proteger la proa en las maniobras de atraque. El sedal no necesita
 // el radio de giro del casco y puede caer entre dos pantalanes.
 if(v< -91)for(const pier of jetties){
  const dx=Math.abs(u-pier)-.39,dz=v+93.25
  if(dx<=0&&dz<=0||Math.hypot(Math.max(0,dx),Math.max(0,dz))<Math.min(margin,1.8))return false
 }
 return true
}
