// El trazado de prácticas y las colisiones comparten el origen de la explanada.
export const cubillo={x:7200,z:-4000}
export const practice={...cubillo,width:76,depth:40}
const point=(x,z,yaw=0)=>({x:cubillo.x+x,z:cubillo.z+z,y:0,yaw})
export const mechanic=point(2,-31,Math.PI)
export const kartStand=point(-.1,-30.6,Math.PI)
export const cubilloEntry=point(4,46)
export const atCubilloExit=p=>Math.hypot(p.x-cubilloEntry.x,p.z-cubilloEntry.z)<8
export const inCubillo=(x,z)=>Math.abs(x-cubillo.x)<140&&Math.abs(z-cubillo.z)<90
export const insideWorkshop=(x,z)=>Math.abs(x-cubillo.x)<22&&Math.abs(z-cubillo.z+34)<10
export const forecourtCars=[[-70,1,1],[-64,1,7],[-52,1,6],[-46,1,3],[47,-7,4],[53,-7,8]]
// Caras exteriores y vehículos expuestos en coordenadas locales. Las
// puertas principales de la nave quedan abiertas a la explanada.
export const workshopWalls=[
 [-22,-34,.32,20], [22,-34,.32,20], [0,-44,44,.32],
 [-20,-24,4,.32],[-10,-24,6,.32],[7,-24,6,.32],[19,-24,6,.32]
]
export const exhibits=[
 ['tractor',-14.8,-33,3,5.3,3.2],['plough',-15,-37.4,4.2,2.4,1.3],
 ['truck',13.1,-33.5,2.95,8.2,3.65],['lift',-8.3,-37.1,3.7,4.8,2.5],
 ['bike',6.5,-32,1,1.85,1.2],['bike',8,-32,1,1.85,1.2],
 ['van',47,-20,2.32,6.6,3.1],['lorry',35,45,2.95,8.2,3.65],
 ['tractor',-61,46,3,5.3,3.2]
]
const obstacles=[
 ...workshopWalls.map(a=>[...a,5]), ...exhibits.map(([,x,z,w,d,h])=>[x,z,w,d,h]),
 [-.1,-30.6,1.62,1.38,.66],[2,-31,.65,.56,1.73],
 ...forecourtCars.map(([x,z])=>[x,z,2,4.4,1.45]),
 [0,-43.1,40,1.7,2.42],[-21.08,-33,1.8,14,2.2],[21.08,-34,1.8,12,2.15],
 [-.6,-38.5,6,1,1.05],[5,-38.5,1.24,.9,1.5],[-10.8,-27.1,1.35,1.35,1.5],
 [-27,-33,10,17,4.48],[30,-33,16,17,4.5],
 [-63,-21,23,14,9.5],[-45.5,-22,11.6,12,3.4],
 [-77,-10,11,7,1.45],[-68,-10,6,7,1.45],[-56,-10,4.6,7,2.5],
 [-90,-11,5,2,2.5],[-56,9,5,2,2.35],[-53,9,.8,.8,1.2],
 ...[-90,-50,-15,21,76].map(x=>[x,22,.35,.35,8]),
 ...[-1,1].flatMap(a=>[[90*a,31-7.5*a,.12,.12,2.8],[78*a,31+7.5*a,.12,.12,3]]),
 [-1,51,.18,.18,2.4],[9,51,.18,.18,2.4],
 ...[-89,-79,-66,-44,24,44,69,87].map(x=>[x,39,.32,.32,7]),
 ...[-84,-77,-69,-59,-49,-41,-34,32,44,53,64,76,88].map(x=>[x,54,.56,.56,8]),
 ...[-46,56,70,83].map(x=>[x,-16,.62,.62,8])
]
export function cubilloClear(x,z,r){
 const u=x-cubillo.x,v=z-cubillo.z
 if(Math.abs(u)+r>97.8||v-r< -49.8||v+r>56)return false
 if(Math.abs(u)+r<38&&Math.abs(v)+r<=20)return true
 return !obstacles.some(([a,b,w,d])=>Math.abs(u-a)<w*.5+r&&Math.abs(v-b)<d*.5+r)
}
// Los vehículos de visitantes se aparcan fuera. El pasillo interior se
// reserva para la animación y para que no se pueda bloquear al mecánico.
export function cubilloParking(x,z,dx,dz){
 const u=x-cubillo.x,v=z-cubillo.z
 return Math.abs(u)+dx<=97.8&&v-dz>=-49.8&&v+dz<=56&&
  (Math.abs(u)-dx>22||v-dz> -23.7||v+dz< -44.3)
}
export function cubilloRay(x,y,z,dx,dy,dz,max){
 let limit=dy<0?Math.min(max,Math.max(0,-y/dy)):max
 const u=x-cubillo.x,v=z-cubillo.z
 for(const [a,b,w,d,h] of obstacles){
  let near=0,far=limit
  for(const [origin,delta,half] of [[u-a,dx,w/2],[v-b,dz,d/2],[y-h/2,dy,h/2]]){
   if(Math.abs(delta)<1e-8){
    if(Math.abs(origin)>half){far=-1;break}
    continue
   }
   const t=(-half-origin)/delta,q=(half-origin)/delta
   near=Math.max(near,Math.min(t,q))
   far=Math.min(far,Math.max(t,q))
   if(far<near)break
  }
  if(near<=far)limit=near
 }
 return limit
}
