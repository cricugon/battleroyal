// N-322 hacia Albacete. Metros desde 38.75 N, 2.45 O (este, sur).
// Eje de OpenStreetMap y accesos ajustados a la ortofoto PNOA del IGN.
// Dejar sin cambios los índices de los tramos del puente en roads[29].
export const BONANZA_Y=-3.20
export const continuation=[
 [13.34,-2715.5],[-2.64,-2692.22],[-15.53,-2667.14],[-25,-2640.58],[-30.86,-2613.02],
 [-43.28,-2426.25],[-46.85,-2370.49],[-48.41,-2322.12],[-46.19,-2293.13],
 [-42.81,-2257.75],[-22.9,-2134.94],[-17.1,-2094.68],[-14.18,-2074.43],[-6.35,-2020]
]
export const approachN322=[
 [96.41,-1235.69],[101.5,-1260.88],[102.02,-1281.05],[100.82,-1302.44],[17.95,-1851.25],
 ...continuation.slice().reverse()
]
// El eje es monótono en Z. Interpolar por tramos permite compartir el
// trazado entre el perfil de la calzada, las marcas, los límites y el radar.
export function roadX(z){
 let lo=0,hi=approachN322.length-1
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(z<approachN322[mid][1])lo=mid
  else hi=mid
 }
 const [a,b]=approachN322[lo],[c,d]=approachN322[hi]
 return a+(z-b)*(c-a)/(d-b)
}

export const bonanzaPlaces=[
 [-27.27,-2345.1,'Hostal Venta Bonanza',-1.6607,'food'],
 [-29,-2376,'Gasolinera CANOIL',-.35,'pin'],
 [-6,-2414,'ITV Robledo',-1.31855,'pin']
]
export const serviceYard=[
 [-44,-2311],[-45,-2339],[-42,-2384],[-39,-2422],[-24,-2429],[-21,-2476],
 [28,-2476],[32,-2451],[76,-2449],[85,-2438],[58,-2391],[54,-2365],
 [33,-2361],[29,-2320],[15,-2313],[-9,-2306],[-14,-2278],[-35,-2273],[-41,-2280]
]
export const inspectionYard=[
 [-23,-2422],[-18,-2427],[77,-2449],[84,-2438],[55,-2381],[55,-2365],
 [16,-2366],[15,-2389],[10,-2398],[-20,-2411]
]
export const industrialTurn=[[-44,-2421],[-68,-2416],[-91,-2418],[-215,-2436]]

// Encinas del margen, la isleta entre accesos y el lindero del arroyo.
export const bonanzaTrees=[
 [-32.7,-2400,3.8],[-33.6,-2386,4.2],[-34,-2378.5,2.9],[-36.5,-2365,3.17],[-38,-2361,2.9],
 [19,-2366.3,3.05],[25,-2365.4,2.47],[38,-2363.9,3.71],[52,-2361.1,3.63],
 [33,-2344,4.3],[27,-2338.1,3.6],[25,-2326,4.4],[15,-2325,3.5],
 [-61,-2351,2.3],[-59,-2273,2.9],[-54,-2220,3.25],[-19,-2223,3.72],
 [-16,-2167,2.4],[-40,-2134,4.23],[-33,-2105,3.3],[5,-2055,3.3],[-16,-1995,3.42],
 [23,-1971,3.91],[14,-1963,2.4],[-12,-1938,3.4],[20,-1930,3.82]
]
for(let i=0;i<34;i++){
 const z=-2444+i*6.79
 bonanzaTrees.push([96-(z+2444)*.26+Math.sin(i*17)*8,z,2.84+Math.cos(i*13.4)*1.48])
}
for(let i=0;i<37;i++){
 const z=-2218+i*7.9,s=i%3===0?-1:1
 bonanzaTrees.push([roadX(z)+s*(19+Math.sin(i*53.3)*7+8*(i%4)),z,3.58+1.35*Math.cos(i*1.73)])
}
export const northTree=(x,z)=>z< -1308&&z> -2490&&x> -110&&x<145&&
 (z< -2250||Math.abs(x-roadX(z))<19)

export const roadSigns=[
 [1276,-6.29,'town'],[1307,6.12,'exit'],[1364,6.1,'distance'],
 [2041,6.2,'service'],[2245,6.7,'turn'],[2306,-6.14,'km'],[2462,-6.4,'south']
]
// La pickup puede dar la vuelta en el ensanche sin salir de la carretera.
// Los hitos del margen derecho quedan por detrás del quitamiedos.
export const layBy=[1905,1925,1970,1990]
export function extraShoulder(m){
 const [a,b,c,d]=layBy
 return 4.6*unit(Math.min((m-a)/(b-a),(d-m)/(d-c)))
}
export const markerPosts=[]
for(let m=1325;m<=2475;m+=50)for(const d of [-5.2,5.2]){
 if(m>2250&&(d>0||Math.abs(m-2420)<18))continue
 markerPosts.push([roadX(-m)+d+(d>0?extraShoulder(m):0),-m])
}
export const northPosts=markerPosts.map(p=>[...p,.074,.93])
for(const [m,d,type] of roadSigns){
 const wide=type==='km'?0:type==='service'?1.02:.73
 for(const a of wide?[-wide,wide]:[0])northPosts.push([roadX(-m)+d+a,-m,.065,type==='km'?1.33:2.6])
}

// En los campos el modelo original solo tiene una muestra cada 20 metros.
// Mantener el peralte suave en los dos carriles y nivelar las playas de
// maniobra. Fuera de la franja se conserva el relieve rural.
const levels=[[1230,15.9],[1280,13.47],[1320,12.05],[1360,11.19],[1460,10.06],[1500,9.52],
 [1570,7.43],[1640,5.51],[1710,4.55],[1840,2.95],[2020,.08],[2095,-1.23],
 [2195,-2.73],[2260,BONANZA_Y],[2490,BONANZA_Y],[2620,-6.14],[2760,-7.2]]
function unit(t){return Math.max(0,Math.min(1,t))}
function grade(m){
 for(let i=1;i<levels.length;i++){
  const [b,h]=levels[i]
  if(m<=b){
   const [a,k]=levels[i-1]
   return k+(h-k)*(m-a)/(b-a)
  }
 }
 return levels.at(-1)[1]
}
export function bonanzaGround(x,z,y){
 if(z> -1230||z< -2720||x< -125||x>165)return y
 const edge=Math.max(Math.abs(x-roadX(z))-10,
  z+1235,-2680-z)
 const yard=Math.max(-74-x,x-95,z+2260,-2490-z)
 const t=unit(1-Math.min(edge,yard)/26)*unit((-z-1230)/46)
 return y+(grade(-z)-y)*t*t*(3-2*t)
}
