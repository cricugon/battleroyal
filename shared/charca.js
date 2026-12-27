// Parque frente a la piscina. Ejes en metros sobre la ortofoto del PNOA.
// U recorre el vaso hacia la entrada. V apunta hacia la cerca del bancal.
export const pond={x:-202.4,z:-1064.1,dx:.82,dz:Math.sqrt(1-.82**2),L:8,W:5,y:15.06}
const {x,z,dx,dz,L,W,y}=pond
export const point=(u,v)=>[x+dx*u-dz*v,z+dz*u+dx*v]
export const rim=[point(-L,-W),point(L,-W),point(L,W),point(-L,W)]
// Los dos familiares de pesca comparten la salida del parque hacia la nacional.
export function* fishingParking(){
 // Si coinciden varios alumnos, repartir los coches entre los dos accesos.
 for(const [x,z,yaw=2.449] of [
  [-159,-1076],[-157,-1079],[-163,-1069],[-160,-1065],[-162,-1072],
  [-177,-1059,2.13],[-149,-1088],[-190,-1051,2.13],[-135,-1091,1.57],
  [-204,-1045,1.94],[-154,-1082],[-183,-1055,2.13],[-142,-1091,1.66]
 ])yield {x,z,yaw}
}
export const westStep=-12.55,stepWidth=.46,rise=.172,steps=7
export const patio=y-steps*rise
const ramp=t=>Math.max(0,Math.min(1,t))
export function pondGround(X,Z,base){
 if(X< -225||X> -186||Z< -1082||Z> -1047)return base
 const u=(X-x)*dx+(Z-z)*dz,v=(Z-z)*dx-(X-x)*dz
 // Rasante del paseo sobre el pretil y descansillo inferior de la pérgola.
 const water=ramp(1-Math.max(Math.abs(u)-L-.99,Math.abs(v)-W-.88)/3.45)
 const deck=ramp(1-Math.max(-u-17.8,u+8.8,Math.abs(v-1)-3.4)/2.54)
 const stair=patio+rise*Math.max(0,Math.min(steps,(u-westStep)/stepWidth))
 const level=base+(y-base)*water
 return level+(stair-level)*deck
}

const bend=[-224.7,-1071.95],crossing=[-216.55,-1081.4]
export const flagstones=[point(-12.56,2.67),point(-12.61,4.6),point(-12.28,6.42),point(-11.56,8.57)]
export const walks=[
 // Camino exterior, cruce con el acceso a la pista y vuelta por el desagüe.
 [bend,[-245.82,-1093.34],[-247.53,-1097.3],[-247.64,-1105.45],[-245.73,-1108.15],
  [-221.38,-1083.66],crossing],
 [bend,[-218.86,-1076.9],crossing,[-211.25,-1084.16]],
 [bend,[-224.93,-1068.84],[-222.18,-1065.98],point(-13.7,10.45),point(-5.65,10.22),
  point(.45,10.6),point(5.65,10.36),point(9.27,8.35),[-195.5,-1050.22],[-194.87,-1049.42]],
 [point(-13.7,10.45),point(-10.1,7.24),point(-6.48,6.83),point(6.78,6.85),point(9.27,8.35)],
 flagstones
]
export const meadow=[[-249.8,-1109.54],[-244.33,-1112.57],[-211.4,-1089.26],[-202.4,-1090],
 [-196.2,-1073.4],[-180.4,-1061.7],[-193.8,-1051.26],[-203.86,-1047.83],
 [-209.69,-1050.45],[-229.78,-1066.61],[-248.15,-1084.42],[-252.71,-1095.15]]
export const rails=[
 [meadow[0],...meadow.slice(7).reverse(),[-197.65,-1049.69]],
 [[-193.96,-1051.82],[-180.4,-1061.7],[-174.21,-1065.2]]
]
// Las tres copas centrales han vuelto a crecer desde las fotos de las obras.
export const lowerTrees=[[-240.6,-1096,4.35,true],[-238.05,-1093.83,4.11,true],[-235.19,-1091.5,4.4,true]]
export const shadeTrees=[
 ...lowerTrees,[-244.45,-1096.82,2.1,true],[-242.23,-1087.81,3.8,true],[-235.1,-1080.42,3.23,true],
 [-230.26,-1074.84,3.1,true],[-226.98,-1072.12,2.48,true],[-229.1,-1094.4,2.18,true],
 [-232.56,-1098.04,2.45,true],[-236.45,-1101.04,2.16,true],[-247.88,-1089.75,2.4,true],
 [-220.2,-1066.39,2.75,true],[...point(-12.28,-2.14),2.24,true],
 [...point(-8.68,8.07),2.52,true],[...point(3.43,8.48),2.68,true],
 [...point(-1.3,-8.25),3.34,true],[...point(11.62,-4.59),3.9,true],
 [-191.05,-1055.68,3.31,true],[-186.88,-1058.69,3.47,true],[-181.95,-1062.07,3.08,true],
 // Entre la grada del campo y la malla, dejando los dos portillos del tenis.
 [-204.22,-1094.83,3.81,true],[-202.27,-1096.82,3.41,true],[-200.1,-1098.04,3.62,false],
 [-196.27,-1103.69,3.25,true],[-192.42,-1109.83,3.42,true],[-189.9,-1113.57,3.4,false],
 [-187.39,-1117.55,3.11,true],[-185.07,-1120.62,3.4,false],
 // Las dos hileras de sombra a los lados del arenero de Viveros.
 [-177.75,-1088.64,3.42,true],[-176.54,-1092.68,3.15,false],[-171.45,-1099.18,3.73,true],
 [-169.15,-1103.45,3.45,true],[-165.5,-1103.53,3.52,false],[-161.16,-1099.04,3.97,true],
 [-158.92,-1094.88,3.25,true],[-158.73,-1087.34,3.15,true],[-162.1,-1081.52,3.56,true],
 [-168.98,-1072.91,3.83,true],[-174.37,-1073.91,3.38,true],[-180.68,-1071.08,3.16,true],
 [-177.22,-1065.92,4.23,true],[-185.29,-1076.37,3.65,true]
]
export const benches=[
 [-237.48,-1087.89,-.705,-.709],[-230.33,-1080.74,-.705,-.709],
 [...point(-3.2,12.12),-dx,-dz],[...point(3.61,12.33),-dx,-dz]
]
export const signs=[[-192.46,-1052.59,-.87,.493],[-174.88,-1066.73,-.642,.767]]
export const gates=[[-197.65,-1049.69],[-193.96,-1051.82]]
export const hut=[-216.68,-1087.43,.8147,.57989]
export const benchPosts=benches.flatMap(([a,b,c,d])=>[-.64,0,.64].map(s=>[a+s*c,b+s*d,.32,.94,.29]))
export const parkPosts=[
 ...gates.map(p=>[...p,.304,1.91]),
 ...signs.flatMap(([a,b,c,d])=>[-.65,.65].map(s=>[a+s*c,b+s*d,.082,2.03])),
 ...[-17.36,-13.32].flatMap(a=>[-1.09,3.09].map(b=>[...point(a,b),.25,.44])),
 [...point(-15.34,1),.83,.81]
]
export const parkEdges=[]
for(const line of rails)for(let i=1;i<line.length;i++)parkEdges.push([...line[i-1],...line[i],.073,0])
for(let i=0;i<4;i++)parkEdges.push([...rim[i],...rim[(i+1)%4],.203,.36])
// Los bancos curvos dejan dos pasos enfrentados, uno hacia la escalera.
export const stoneSeats=[-1,1].map(s=>Array.from({length:9},(_,i)=>{
 const angle=(i-4)*.171
 return [-15.34+1.51*Math.sin(angle),1+s*1.51*Math.cos(angle)]
}))
for(const seat of stoneSeats)for(let i=0;i<8;i+=2){
 parkEdges.push([...point(...seat[i]),...point(...seat[i+2]),.224,.502])
}
parkEdges.push([...point(-18.34,-1.47),...point(-18.34,3.47),.27,.85],
 [...point(-15.81,5.25),...point(-14.36,5.25),.56,2.36],
 [hut[0]-hut[2],hut[1]-hut[3],hut[0]+hut[2],hut[1]+hut[3],1.22,1.94])
