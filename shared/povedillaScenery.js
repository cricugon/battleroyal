import {southX,spurZ} from './povedilla.js'
import {quarrySolids} from './quarry.js'
import {RIVER_ROAD,streamX} from './river.js'

// Centros, frente, altura al alero y volumen. Solo se puede llegar a
// las primeras casas de cada margen y al atrio del fondo del ramal.
export const frontages=[]
const front=(x,z,dx,dz,w,h,d,kind='house')=>frontages.push({x,z,dx,dz,w,h,d,kind})
for(const s of [-1,1]){
 for(const [i,z] of [420,431,454,464,475,487,499,524,534,545,574,585].entries()){
  if(i%5===(s===1?2:0)||s===1&&z<548)continue
  front(-450+s*(12.67+1.12*(i%3)),z,0,s,9.85,3.55+2.67*((i+s+2)%2),9.2)
 }
 for(const [i,x] of [-1516,-1528,-1540,-1554,-1567,-1579].entries()){
  const kind=(s>0?['balcony','house','balcony','house','balcony','house']:
   ['garage','brick','house','brick','house','house'])[i]
  const h=kind==='house'?(i%2?5.85:3.74):6.25+.48*(i%3)
  front(x,1990+s*((x< -1540?13.5:9.78)+(i%3)*1.01),-s,0,11.86,h,8.34,kind)
 }
}
front(-438,464,0,1,18.3,4.22,17,'workshop')
front(-441.8,500,0,1,5.1,2.77,2.06,'shelter')
export function footprint({x,z,dx,dz,w,h,d}){
 const corners=[[-w/2,0],[w/2,0],[w/2,d],[-w/2,d]]
 return {x,z,h,pts:corners.map(([a,b])=>[x+a*dx+b*dz,z+a*dz-b*dx])}
}
export const buildings=[
 ...quarrySolids,
 footprint({x:-1588,z:1990,dx:0,dz:-1,w:11.8,h:6.93,d:16}),
 ...frontages.map(footprint)
]

// Positivo en la ida, negativo en la vuelta. Los soportes se mantienen
// fuera de los carriles y del radio de giro en el cruce de Povedilla.
export const signs=[]
function placard(x,z,dx,dz,text,info){
 const w=text.startsWith('VILLANUEVA')?5.4:info?3.96:3.34,h=info?1.67:.96
 signs.push({x,z,dx,dz,text,info,w,h})
}
function highway(z,side,text,info){
 const slope=(southX(z+1)-southX(z-1))*.5
 const a=-side/Math.hypot(1,slope),b=-a*slope
 placard(southX(z)+a*7.42,z+b*7.42,a,b,text,info)
}
highway(-456,1,'ALCARAZ','N-322')
highway(-535,-1,'ROBLEDO','N-322')
highway(164,1,'CANTERA  →','100 m')
highway(252,1,'CANTERA  →')
highway(302,1,'Río de El Horcajo','river')
highway(380,1,'EL HORCAJO')
highway(604,-1,'EL HORCAJO')
highway(1100,1,'ALCARAZ','N-322')
highway(1370,1,'←  ALCARAZ','180 m')
placard(-480.18,1547,-1,0,'←  ALCARAZ','0,4 km')
highway(1514,-1,'ROBLEDO','N-322')
highway(1690,1,'POVEDILLA  →','CM-3208 · 300 m')
highway(1730,1,'VILLANUEVA','DE LA FUENTE  →   100 m')
placard(-503.5,1840,-1,0,'VILLANUEVA','DE LA FUENTE  →')
placard(-525,1836,0,1,'←  ROBLEDO','N-322')
highway(1890,1,'POVEDILLA  →','CM-3208 · 100 m')
placard(-504,2003,-1,0,'POVEDILLA  →','CM-3208')
placard(-479,1990,0,1,'←  ROBLEDO','N-322')
placard(-614,1998,0,1,'←  ROBLEDO','100 m')
placard(-1465,spurZ(-1465)-7,0,-1,'POVEDILLA')

export const posts=[]
export const riverParking=[-678,1784]
posts.push([...riverParking,.084,2.7])
export const speedSigns=[[1168,1],[1662,0]]
for(const [z] of speedSigns)posts.push([southX(z)-7.53,z,.067,3.14])
export const poplars=[]
for(let i=0;i<36;i++){
 const s=i%2?1:-1,z=252+i*4.97,x=southX(z)+s*(9.55+5.73*Math.sin(i*1.6)**2)
 if(s<0&&Math.abs(z-264)<12)continue
 poplars.push([x,z,2.1+.54*Math.cos(i*2.7)])
}
for(const s of [-1,1])for(let i=0;i<14;i++){
 const x=-1372-i*9.73+s*2.13,z=spurZ(x)+s*(8.47+6.6*Math.sin(i*4.88)**2)
 if(s>0||x>-1481)poplars.push([x,z,2.11+.53*Math.cos(i*7.41+s)])
}
for(const z of [475,483,491,525,534,541])poplars.push([-438.32,z,2.47])
for(let i=0;i<32;i++){
 const z=1727+i*4.08,side=i%3===0?1:-1
 if(side>0&&Math.abs(z-1790)<18)continue
 poplars.push([streamX(z)+side*(7.75+2.86*Math.cos(i*.83)**2),z,2.35+.59*Math.sin(5.2*i)])
}
for(const [x,z,r] of poplars)posts.push([x,z,.126+r*.024,5])
for(let i=0;i<5;i++)posts.push([-457.2-i*.57,504+i*1.41,.111,.89])
posts.push([-538,1983.5,.077,2.67],[-509,1997.5,.077,2.65],[-1508,2001,.104,7.46],[-1496,1973,.104,7.46])
for(const {x,z,dx,dz,w,h} of signs){
 for(const a of [-w*.296,w*.296])posts.push([x+a*dx,z+a*dz,.065,h+1.46])
}
export const reflectors=[]
for(let z=-510;z<1940;z+=50){
 if(z>335&&z<628||z>1450&&z<1600||z>=1800)continue
 for(const s of [-1,1])reflectors.push([southX(z)+s*5.79,z])
}
for(let x=-600;x> -1494;x-=50)for(const s of [-1,1])reflectors.push([x,spurZ(x)+s*5.29])
for(const [x,z] of reflectors)posts.push([x,z,.069,.94])
// Barandillas de la vaguada. Las marcas en el centro y el arcén
// describen un arco continuo entre el cruce y la vista de Alcaraz.
export const railRuns=[]
for(const [a,b,side] of [[10,254,-1],[275,391,-1],[249,411,1],[647,875,1],[856,997,-1],[1043,1175,-1],[1043,1175,1],[1751,1801,-1],[1806,1816,-1],[1846,1961,-1]]){
 const pts=[]
 for(let z=a;z<=b;z+=5)pts.push([southX(z)+side*(a>=1806?9.8:5.32),z])
 railRuns.push(pts)
}
for(const s of [-1,1]){
 const pts=[]
 for(let x=-831;x>=-1051;x-=5)pts.push([x,spurZ(x)+s*4.97])
 railRuns.push(pts)
 const village=[]
 for(let x=-1272;x>=-1488;x-=5)village.push([x,spurZ(x)+s*5.13])
 railRuns.push(village)
}
// Empalmes del ramal. Las líneas, el asfalto y las barreras comparten centros.
const arc=(cx,cz,s)=>r=>Array.from({length:17},(_,i)=>
 [cx+r*Math.cos(i*Math.PI/32),cz+s*r*Math.sin(i*Math.PI/32)])
export const rightTurn=arc(-517.68,1966,1),returnTurn=arc(-515,2015,-1)
export const laneWidth=z=>3.63+3.68*Math.min(1,Math.max(0,(z-1805)/49))
const railEast=[],railSouth=[]
for(let z=1770;z<=2090;z+=5){
 railEast.push([southX(z)+5.59,z])
 if(z>=2015)railSouth.push([-495.5,z])
}
const inner=[[-499.8,1961],...rightTurn(18.47)]
const outer=[...railSouth.reverse(),...returnTurn(19.5).slice(1)]
for(let i=1;i<=12;i++){
 inner.push([-517.68-5*i,1984.47])
 outer.push([-515-5*i,1995.5])
}
railRuns.push(railEast,inner,outer)
// Quitamiedos en la bajada, liberando la entrada y el apartadero.
for(const side of [-1,1]){
 const run=[]
 for(let i=2;i<7;i++){
  const [x,z]=RIVER_ROAD[i],[u,v]=RIVER_ROAD[i+1],n=Math.ceil((x-u)/4)
  for(let j=0;j<n;j++)run.push([x+(u-x)*j/n,z+(v-z)*j/n+side*5.2])
 }
 railRuns.push(run)
}
export const railSegments=[]
for(const run of railRuns)for(let i=1;i<run.length;i++)
 railSegments.push([...run[i-1],...run[i],.091,.794])
export const stoneWall=Array.from({length:36},(_,i)=>{
 const z=259+3*i
 return [southX(z)+7.07,z]
})
export const enclosures=[
 [-1507.5,1980.49,-1482.5,1980.49,.14,.854],
 ...stoneWall.slice(1).map((p,i)=>[...stoneWall[i],...p,.235,1.14])
]

// Encinares y alineaciones de olivos, todos al otro lado de las cunetas.
// Usar la misma vegetación agrupada que en el resto del paisaje rural.
export const countryside=[]
for(let i=0;i<78;i++){
 const x=-661+i*3.92,z=2080+58*Math.sin(i*.931)
 if(Math.abs(x+490)>22)countryside.push([x,z,1.52+.71*Math.cos(i*.631),true])
}
// Alcaraz. Dejar una visual despejada desde la isleta hasta el arco.
for(const s of [-1,1]){
 for(const z of [1068,1084,1106,1132,1145,1161,1183,1195,1228,1232,1274,1282,1313,1321]){
  countryside.push([southX(z)+s*(16.03+1.02*Math.sin(z)),z,2.38+.71*Math.cos(z),true])
 }
}
for(const z of [1384,1390,1437,1441,1449])countryside.push([southX(z)+22+3.4*Math.cos(z),z,4.35])
for(let i=0;i<32;i++){
 const z=1451+i*3.13,x=-463+9*Math.cos(i*.38)
 if(z<1531||x< -456)countryside.push([x,z,2.7+.85*Math.cos(i*.63)])
}
for(let j=0;j<4;j++)for(let i=0;i<15;i++)countryside.push([-466+j*10.4,1648+i*8.46,1.81,true])
for(const z of [1576,1584,1617,1621,1628,1635,1648,1654,1678,1684,1695,1700,1706])
 countryside.push([southX(z)+19.71+3.46*Math.cos(z),z,2.14+.92*Math.sin(z)])
for(let i=0;i<32;i++)countryside.push([-411+14*Math.sin(i),1651+43*Math.sin(2.51*i)**2,4.23+1.2*Math.cos(i)])
for(let i=0;i<221;i++){
 const z=-425+10.7*i,s=i%3===0?1:-1
 if(s<0&&Math.abs(z-264)<24)continue
 if(z>380&&z<610||z>1040&&z<1460||s>0&&z>1460&&z<1680||s<0&&z>1813&&z<1847)continue
 const x=southX(z)+s*(17+30*Math.sin(i*1.3)**2)
 const r=2.57+1.55*Math.cos(i*.76)
 countryside.push([x,z,r],[x+s*8.46,z+4.83,1.56+r*.43])
}
for(let i=0;i<105;i++){
 const s=i%2?1:-1,z=231+i*3.09,x=southX(z)+s*(20+26*Math.sin(i*1.4)**2)
 if(s<0&&Math.abs(z-264)<20)continue
 countryside.push([x,z,4.4+.98*Math.cos(i*2.7),true])
}
for(const s of [-1,1])for(let i=0;i<37;i++){
 const x=-1376-i*5.98,z=spurZ(x)+s*(26+20*Math.sin(i*.32)**2)
 countryside.push([x,z,4.75+1.49*Math.sin(i*8+s),true])
}
for(const s of [-1,1])for(let i=0;i<86;i++){
 const x=-582-i*10.489
 if(s===1&&i>21&&i<56){
  for(let j=0;j<4;j++)countryside.push([x,2009+j*10,1.711,true])
 }else if(i%3!==0)countryside.push([x,spurZ(x)+s*(17+32*Math.sin(i*1.52)**2),2.7+Math.sin(i*4.85)])
}
for(let i=0;i<13;i++)countryside.push([-1603-8*Math.sin(i*7),1955+5.9*i,4.2+1.63*Math.cos(i)])
for(let i=0;i<48;i++){
 const z=1729+2.58*i
 countryside.push([streamX(z)-12-17*Math.sin(i*.47)**2,z,3.8+1.1*Math.cos(i*1.3),true])
}
for(const [x,z] of RIVER_ROAD.slice(2,-1))for(let i=0;i<9;i++){
 const side=i%2?1:-1
 countryside.push([x+9*Math.sin(i+x),z+side*(21+17*Math.cos(x*z+i)**2),3.1+.68*Math.sin(i)])
}
