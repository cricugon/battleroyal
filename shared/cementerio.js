// Desvío a la derecha al ir desde Robledo hacia la Venta Bonanza.
export const junction=[17.95,-1851.25]
export const stationTurn=[134.81,-1974.32]
// Unos veinte metros después de girar junto al portón rojo. La patrulla
// queda al otro lado de la curva, lejos de las dos cunetas de la N-322.
export const roadCheck={x:154.85,z:-1972.83,yaw:Math.atan2(37.31,2.78)}

// Desde la bifurcación de Huertas hasta la nacional, en metros. Se respeta
// el camino 11 del levantamiento, separándolo de la esquina de la tapia.
// En la nave del portón rojo la ruta dobla en lugar de ir a la estación.
export const lane=[
 [177.48,-1167.4],[184.1,-1202.57],[194.46,-1312.4],[200.1,-1372.15],
 [207.55,-1394.34],[218.15,-1410.68],[240.61,-1445.04],[253.13,-1466.87],
 [282.17,-1520.26],[296.49,-1535.95],[313.89,-1549.5],[333.33,-1575.88],
 [381.83,-1642.27],[409.94,-1687.87],[413.53,-1702.63],[410.41,-1718.5],
 [389.43,-1777.47],[369.84,-1822.96],[334.4,-1903.75],[318.08,-1924.64],
 [297.56,-1942.76],[277.05,-1955.29],[260.25,-1962.71],[240.67,-1966.43],
 [217.35,-1967.82],[172.12,-1971.54],stationTurn,
 [127.48,-1972.07],[122.92,-1966.83],[118.9,-1953.2],[113.24,-1925.71],
 [107.2,-1909.75],[98.67,-1895.32],[88.43,-1884.41],[74.25,-1874.04],
 [58,-1862.46],junction
]
// La normal común a dos tramos mantiene el mismo margen en cada curva.
export function offsetLane(distance){
 const normals=lane.slice(1).map(([x,z],i)=>{
  const [a,b]=lane[i],l=Math.hypot(x-a,z-b)
  return [(b-z)/l,(x-a)/l]
 })
 return lane.map(([x,z],i)=>{
  const [a,b]=normals[i-1]??normals[0],[c,d]=normals[i]??normals.at(-1)
  const k=distance/(1+a*c+b*d)
  return [x+k*(a+c),z+k*(b+d)]
 })
}
const sections=lane.slice(1).map(([x,z],i)=>{
 const [a,b]=lane[i],dx=x-a,dz=z-b
 return {a,b,dx,dz,lo:Math.min(b,z),hi:Math.max(b,z),inv:1/(dx*dx+dz*dz)}
})
export function nearestLane(x,z,radius=Infinity){
 let best=radius*radius,pos
 for(const {a,b,dx,dz,lo,hi,inv} of sections){
  if(z<lo-radius||z>hi+radius)continue
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)*inv))
  const u=a+t*dx,v=b+t*dz,d=(x-u)**2+(z-v)**2
  if(d<best){best=d;pos=[u,v]}
 }
 return pos
}

// Las coordenadas de la entrada dejan la explanada de los árboles
// entre la puerta de hierro y la cuesta por la que se viene del pueblo.
export const gate=[[222.65,-1448.94],[226.85,-1449.19]]
export const ruralGate=[[345.6,-1891.8],[343.05,-1897.65]]
export const barnGate=[[141,-1981.8],[146.2,-1981.4]]
const mesh=pts=>({type:'mesh',pts,height:1.55,baseHeight:.05,permeable:true,color:0x56574c})
const stones=pts=>({type:'low',pts,height:.37,rough:true,color:0xb4a38c})
const right=offsetLane(5.3)
export const laneFences=[
 {type:'wall',height:2.17,base:'white',color:0xf9f7ed,coping:true,
  pts:[gate[1],[237.67,-1449.83],[232.76,-1544.42],[189.1,-1542.28],[194.69,-1447.27],gate[0]]},
 {type:'gate',pts:gate,height:2.32,grille:true,color:0x322f2c},
 stones([[167,-1138.46],[175.35,-1148.89],[180.84,-1165.2]]),
 stones([[181.24,-1208],[184.38,-1243],[190.45,-1307],[195,-1354]]),
 stones([[254.7,-1478],[264.99,-1497],[278.58,-1521],[292,-1536]]),
 mesh([[324,-1553],...right.slice(11,13),[411,-1679],[440,-1682]]),
 mesh([[428,-1708],right[15],...right.slice(16,18),ruralGate[0]]),
 {type:'gate',pts:ruralGate,height:1.72,wire:true,color:0x596562},
 mesh([ruralGate[1],right[18],right[19],[318,-1954]]),
 mesh([[134,-2014],[134.3,-1982.32],barnGate[0]]),
 {type:'gate',pts:barnGate,height:1.35,camino:'cancela',color:0x88392b},
 mesh([barnGate[1],[180,-1978.88],[216,-1979.61]]),
 mesh([[120.67,-1976],[113.8,-1966.4],[106,-1927],[101,-1912]])
]
// Olmos en la bajada, plátanos de la explanada y arbolillos de lindero.
export const laneTrees=[
 [166.46,-1137.42,2.38],[172.9,-1145.37,2.67],[177,-1153,2.15],[180,-1162.62,2.9],
 [196.5,-1375,2.66],[207.75,-1378,1.66],[202,-1392.4,2.77],[217.85,-1401,2.3],
 [205,-1405.52,3.8],[209,-1404.3,3.34],[215.6,-1414.3,3.92],[221.8,-1423.46,3.61],
 [226.48,-1432.8,3.48],[208.82,-1416.21,3.78],[214.13,-1424.75,4.47],
 [218.77,-1433.65,3.55],[209.49,-1436,4.46],[230.5,-1421,2.18],[244.13,-1443.08,2.53],
 [241.35,-1455.1,2.2],[269.23,-1505.96,2.12],[285,-1529.61,1.94],[308,-1550.45,2.15],
 [341.46,-1594.13,2.32],[350.9,-1607.14,1.55],[381.12,-1633.66,1.71],
 [403.19,-1684.3,1.95],[414.96,-1718.85,1.65],[399.94,-1735,2.21],
 [393.17,-1754.45,2.76],[380.86,-1783.68,1.47],[358.88,-1837.67,2.21],
 [355.5,-1865.68,2.45],[340.28,-1879.62,1.42],[324.89,-1924.41,1.94],
 [278,-1950.32,2.66],[246,-1970.11,1.92],[205,-1963.55,2.21],[188,-1974.25,2.87],
 [162,-1967.22,2.6],[116,-1959,2.11],[101,-1906,2.2],
 [88,-1893,2.61],[78,-1870,3.23],[59,-1870,2.86],[48,-1851,2.47],
 [35,-1864.23,3.29],[31.25,-1847,2.74]
].map(([x,z,r],i)=>[x,z,r,true,false,i<4?.12:undefined])
export const laneTrunk=(x,z)=>z< -1120&&z> -2010&&x>24&&x<425&&!!nearestLane(x,z,24)
export const linesOfPoles=[
 [[179.7,-1219.4],[183.61,-1258],[187.64,-1301],[191.74,-1345],[200.7,-1389],[219.9,-1423]],
 [[2.3,-1886],[55.2,-1870],[101.55,-1889.4],[147.7,-1904],[196.3,-1914]],
 [[126,-1921],[151,-1959],[192,-1963],[232,-1960],[276,-1948]]
]
// Centro, ancho, fondo, altura hasta el alero y orientación de fachada.
export const farmSheds=[
 [163,-2001,41,17,4.35,.087],[380,-1928,21,10,3.2,1.12],[401,-1906,16,10,3.14,1.12]
]
export const laneSigns=[
 [26.65,-1847.2,.06,'direction'],[28,-1857.7,-1.32,'stop'],
 [164.58,-1135.72,.57,'limit'],[57,-1858.75,1.3,'limit'],
 [342.69,-1899.52,.9,'rural']
]
export const roadFurniture=[...linesOfPoles.flat().map(([x,z])=>[x,z,.116,8.5]),
 ...laneSigns.map(([x,z])=>[x,z,.066,2.1])]
export const shedFootprints=farmSheds.map(([x,z,w,d,,angle])=>
 [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[
  x+(u*w*Math.cos(angle)-v*d*Math.sin(angle))/2,z+(v*d*Math.cos(angle)+u*w*Math.sin(angle))/2
 ]))
