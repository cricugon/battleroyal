import {plots,plotAt,cellSize,frontage,inVega,canMoveVega,vegaHeight,vegaNormal,vegaEntry,vegaEnd,ridgeX,trailHeads,trailZ,wildlifePassages} from './vega.js'
import {CABIN} from './cabin.js'
import {furnitureLocal} from './furniture.js'
import {COOP} from './coop.js'
import {atAviary} from './aviary.js'
import {huntTowerFootprint,onHuntTower} from './huntTowers.js'
import {illegalGame,illegalPrices,smallGame,specialGame,specialTrophies} from './hunting.js'
import {dayAt} from './farming.js'

const {sin,cos,hypot,atan2,PI,min,max,round}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const bearing=(a,b)=>atan2(b.x-a.x,b.z-a.z)
export const carcassMs=300000,wildlifeRange=245
export const speciesCodes=['boar','deer','lynx','vulture','partridge','pigeon','rabbit']
export const fallMs=height=>1000*Math.sqrt(2*height/9.81)
export const carrionMs=90000
const remainsMs=30000
const bigGame=a=>a.species==='deer'||a.species==='boar'
const smallBird=a=>a.species==='partridge'||a.species==='pigeon'
const smallSpecies=['partridge','pigeon','rabbit']
const walking={deer:1.42,boar:1.13,lynx:1.66,partridge:.85,pigeon:.85,rabbit:.85}
const fleeing={deer:10.6,boar:8.7,lynx:12,partridge:11,pigeon:11,rabbit:7}

// Las dos cercas dejan una franja de seis metros entre ellas. Desde la
// linde (con el margen de los pies) se alcanza incluso una pieza en medio.
export function pickupRange(a){
 const margin=a.species==='vulture'?3.6:.1
 return wildlifePassages.some(p=>p.opposite&&Math.abs(a.x-p.x)<margin&&a.z<=p.z&&a.z>=p.opposite.z)?3.6:3
}

// El cliente interpola x/z. Calculamos con esa misma trayectoria tanto la
// postura dibujada como la altura real de los impactos del servidor.
export function wildlifePose(a){
 if(a.state==='fly'||a.state==='flee')return
 a.y=vegaHeight(a.x,a.z)
 a.leap=a.crouch=0
 if(a.dead||smallGame(a)||a.species==='vulture'||a.x>frontage+3)return
 for(const p of wildlifePassages){
  const dx=Math.abs(a.x-p.x),dz=Math.abs(a.z-p.z)
  if((p.road?dz:dx)>.25)continue
  const d=p.road?dx:dz
  if(d>=2.9)continue
  if(a.species==='deer'){
   a.leap=1-(d/2.9)**2
   a.y+=1.17*a.leap
  }else{
   const t=min(1,(2.9-d)/1.65)
   a.crouch=t*t*(3-2*t)
  }
  break
 }
}

// Importes por pieza entera o por lote tras el despiece. La piel recibe
// casi todo el castigo. El asta o colmillo y la carne apenas se deprecian.
export function huntValue(a){
 const {species,size=1,points=0,damage=0}=a
 if(a.eaten)return {whole:0,hide:0,trophy:0,meat:0,eaten:true}
 const loss=min(1,max(0,damage/100)),boar=species==='boar'
 if(illegalGame(a))return {whole:round(illegalPrices[species]*max(.2,1-loss)),hide:0,trophy:0,meat:0}
 const scale=min(1,max(0,(size-.82)/.42))
 if(smallGame(a))return {whole:round((20+10*scale)*(damage?.5:1)),hide:0,trophy:0,meat:0}
 const rack=min(1,points/(boar?4:6))
 // El ejemplar especial parte de 1.000 monedas entero y conserva la
 // misma proporción de valor en los lotes. Se aplican después los daños.
 const factor=specialGame(a)?5:1
 const perfect=round(factor*(80+75*scale+45*rack))
 const hide=max(1,round(factor*(22+14*scale)*(1-loss)**2))
 const trophy=round(factor*40*rack)-(points?round(loss):0)
 const meat=round(factor*((boar?36:32)+30*scale))-round(loss)
 const whole=round(20+(perfect-20)*(1-loss)**4)
 return {whole,hide,trophy,meat}
}

// Intersección con el modelo en su eje local (+Z hacia el hocico). Se
// conserva la distancia en metros para comparar con muros, coches y personas.
function traceAnimal(a,o,d,limit){
 const c=cos(a.yaw),s=sin(a.yaw),k=1/a.size
 const flying=a.state==='fly',height=flying?max(0,a.y-vegaHeight(a.x,a.z)):0
 // Mismo repliegue de la cabeza al aterrizar que en vegaBirds.js.
 const rise=min(1,height/(smallBird(a)?.2:.81)),air=rise*rise*(3-2*rise)
 const n=flying?{x:0,y:1,z:0}:vegaNormal(a.x,a.z)
 function local(u,h,v){
  // Inversa de la inclinación del terreno seguida de la del rumbo.
  const normal=u*n.x+h*n.y+v*n.z
  const tilt=(h+normal)/(1+n.y)
  u-=tilt*n.x
  v-=tilt*n.z
  return [(u*c-v*s)*k,normal*k,(u*s+v*c)*k]
 }
 const [x,y,z]=local(o.x-a.x,o.y-a.y,o.z-a.z)
 const [dx,dy,dz]=local(d.x,d.y,d.z)
 let zone,distance=limit
 function ellipsoid(part,X,Y,Z,w,h,l){
  const px=(x-X)/w,py=(y-Y)/h,pz=(z-Z)/l
  const vx=dx/w,vy=dy/h,vz=dz/l
  const A=vx*vx+vy*vy+vz*vz,B=px*vx+py*vy+pz*vz,C=px*px+py*py+pz*pz-1
  const disc=B*B-A*C
  if(disc<0||B>0&&C>0)return
  const t=max(0,(-B-Math.sqrt(disc))/A)
  if(t<distance){
   distance=t
   zone=part
  }
 }
 const deer=a.species==='deer',lower=a.head??0,leap=a.leap||0,crouch=a.crouch||0
 if(smallGame(a)){
  const bird=smallBird(a)
  const hy=bird?.232-.16*lower-.064*air:.238-.145*lower
  const hz=bird?.116+.069*lower+.058*air:.175+.053*lower
  if(bird)ellipsoid('torso',0,.138,0,.073,.087,.142)
  else ellipsoid('torso',0,.155,0,.09,.109,.18)
  for(const s of [-1,1]){
   if(flying)ellipsoid('wings',s*.209,.163,-.04,.145,.065,.1)
   else if(bird)ellipsoid('legs',s*.028,.045,0,.02,.045,.028)
   else for(const z of [-.11,.11])ellipsoid('legs',s*.056,.056,z,.027,.056,.05)
  }
  const radius=bird?.052:.075
  ellipsoid('head',0,hy,hz,radius,radius,radius)
  return zone?{animal:a,zone,distance}:null
 }
 if(illegalGame(a)){
  const bird=a.species==='vulture',top=bird?.35:.45-.14*crouch
  const hy=bird?.672-.46*lower-.222*air:.588-.442*lower-.14*crouch
  const hz=bird?.313+.21*lower+.142*air:.455+.08*lower
  ellipsoid('torso',0,top,0,bird?.16:.13,bird?.18:.16,bird?.35:.395)
  if(zone&&y+distance*dy<top-.04)zone='belly'
  for(const s of [-1,1]){
   if(flying)ellipsoid('wings',s*.74,.42,-.05,.60,.1,.22)
   else if(bird)ellipsoid('legs',s*.066,.1,0,.033,.1,.065)
   else for(const z of [-.23,.23])ellipsoid('legs',s*.08,top*.4,z,.045,top*.4,.074)
  }
  ellipsoid('torso',0,(top+hy)*.5,(hz+(bird?.19:.27))*.5,.087,.11,.123)
  const radius=bird?.096:.136
  ellipsoid('head',0,hy,hz,radius,radius,radius)
  return zone?{animal:a,zone,distance}:null
 }
 const top=deer?.92-.076*lower:.56-.029*lower-.18*crouch,leg=(deer?.409-.13*leap:.37)+.04*lower
 const hy=deer?1.47-1.27*lower:.47-.26*lower-.17*crouch,hz=deer?.84+.135*lower:.77-.065*lower
 ellipsoid('torso',0,top,0,deer?.26:.29,deer?.33:.35,deer?.655:.64)
 if(zone&&y+distance*dy<top-.05&&Math.abs(z+distance*dz)<.42)zone='belly'
 for(const side of [-.15,.15])for(const offset of [-leg,leg]){
  const h=deer?.394-.19*leap:.217-.09*crouch
  ellipsoid('legs',side,h+.38*leap,offset+side*.11,deer?.065:.075,h,.10+.01*min(8,a.speed||0))
 }
 // El cuello del ciervo acompaña el gesto de bajar la cabeza al pastar.
 if(deer)for(const f of [.2,.45,.7]){
  ellipsoid('torso',0,top+(hy-top)*f,.408+(hz-.408)*f,.13,.19,.16)
 }
 ellipsoid('head',0,hy,hz,deer?.146:.18,deer?.17:.18,deer?.22:.27)
 return zone?{animal:a,zone,distance}:null
}

// Rutas de la ribera, las cancelas y la vereda alta. Los enlaces se
// recorren en ambos sentidos, también durante una huida o un cambio de rumbo.
function routes(rng){
 const spawns=[],road=[],ridge=[],pastures=new Map()
 const node=(x,z,activity)=>({x,z,activity,links:[]})
 function link(a,b){
  a.links.push(b)
  b.links.push(a)
  return b
 }
 for(const plot of plots){
  const z=plot.gate.z
  const crossing=node(vegaEntry.x,z)
  road.push(crossing)
  // El paso de la cancela permanece abierto además de las gateras.
  const inside=link(crossing,node(frontage-23,z,'graze'))
  const meadow=link(inside,node(plot.x+9+rng()*8,z,'graze'))
  link(meadow,node(plot.x+.45,z,'drink'))
  const rest=node(plot.x+18+rng()*9,plot.z+3+rng()*(plot.rows*cellSize-6),'graze')
  link(inside,rest)
  link(meadow,rest)
  pastures.set(plot,{inside,meadow})
  spawns.push(inside,meadow,rest)
  if(!trailHeads.includes(z))continue
  let step=crossing
  for(let x=vegaEntry.x+3;x<=vegaEntry.x+24;x+=3)step=link(step,node(x,trailZ(z,x)))
  ridge.push(link(step,node(ridgeX(step.z),step.z)))
 }
 // Tomar carrerilla perpendicularmente a cada cerca, lejos de los
 // chaflanes. En el paso doble encadenan dos saltos a seis metros.
 for(const p of wildlifePassages){
  const {x,z,plot,opposite}=p
  if(!p.road&&!opposite)continue
  const a=node(p.road?x-5:x,p.road?z:z+5)
  const b=p.road?node(vegaEntry.x,z):node(x,opposite.z-5)
  a.passage=b.passage=p
  link(a,b)
  link(pastures.get(plot).inside,a)
  if(p.road)road.push(b)
  else{
   link(pastures.get(plot).meadow,a)
   link(pastures.get(opposite.plot).inside,b)
   link(pastures.get(opposite.plot).meadow,b)
  }
 }
 for(let z=vegaEntry.z-13;z>=vegaEnd+14;z-=14){
  if(ridge.some(n=>Math.abs(n.z-z)<5))continue
  const n=node(ridgeX(z),z,'graze')
  ridge.push(n)
  if(rng()<.45)spawns.push(n)
 }
 for(const line of [road,ridge]){
  line.sort((a,b)=>a.z-b.z)
  for(let i=1;i<line.length;i++)link(line[i-1],line[i])
 }
 return {big:spawns,small:spawns.concat(road,ridge)}
}

// Una línea de huida se decide por el ruido, sin seguir la posición
// del tirador una vez que ya no se le oye.
function startled(a,route,x,z,until){
 if(!route.noise||route.until<=until-2000){
  route.noise={x,z}
  const {from,to}=route
  if(to&&!a.leap&&!a.crouch&&(to.x-from.x)*(x-a.x)+(to.z-from.z)*(z-a.z)>0){
   route.from=to
   route.to=from
  }
 }
 route.until=max(until,route.until)
 route.pause=0
 if(a.state!=='fly')a.state='run'
}

function listen(a,r,players,cars,now){
 if(now<r.nextListen)return
 r.nextListen=now+180
 let source,nearest=Infinity
 function hear(p,radius){
  const d=dist(a,p)
  if(d<radius&&d<nearest){
   nearest=d
   source=p
  }
 }
 for(const p of players){
  if(p.vehicle)continue
  const speed=hypot(p.vx||0,p.vz||0)
  hear(p,speed>5?26:speed>2.3?15:speed>.4?7:4)
 }
 for(const car of cars)if(Math.abs(car.speed)>.5)hear(car,min(65,25+2*Math.abs(car.speed)))
 if(source)startled(a,r,source.x,source.z,now+4600)
}

function nextStep(a,r,panic,rng){
 const choices=r.from.links
 if(choices.length===1)return choices[0]
 if(!panic){
  const forward=choices.filter(n=>n!==r.prev)
  return forward[Math.floor(rng()*forward.length)]
 }
 let best,score=-Infinity
 const away=r.noise?bearing(r.noise,a):a.yaw
 for(const n of choices){
  const yaw=bearing(a,n)
  const value=cos(yaw-away)+.32*cos(yaw-a.yaw)+rng()*.12
  if(value>score){best=n;score=value}
 }
 return best
}

function walk(a,r,now,dt,rng){
 const panic=now<r.until
 if(!r.to&&r.pause<=now)r.to=nextStep(a,r,panic,rng)
 const eating=!r.to&&(a.state==='graze'||a.state==='drink')
 a.head=eating?min(1,a.head+dt*1.65):max(0,a.head-dt*3)
 if(!r.to)return
 a.state=panic?'run':'walk'
 const turn=bearing(a,r.to)-a.yaw,angle=atan2(sin(turn),cos(turn))
 const maxTurn=dt*(panic?9:3)
 a.yaw+=max(-maxTurn,min(maxTurn,angle))
 const passage=r.from.passage&&r.from.passage===r.to.passage
 const deer=a.species==='deer',lynx=a.species==='lynx',bird=smallBird(a)
 const pace=(panic?fleeing:walking)[a.species]
 let speed=pace*(.4+.006*a.hp)*(r.limp?.8:1)
 if(passage&&!smallGame(a))speed=deer?max(7.5,speed):min(3.6,speed)
 a.speed=min(speed,a.speed+dt*(panic||passage?18:3))*max(0,cos(angle))
 const length=dist(a,r.to),step=min(length,a.speed*dt)
 if(length>0){
  a.x+=(r.to.x-a.x)*step/length
  a.z+=(r.to.z-a.z)*step/length
  wildlifePose(a)
 }
 if(bird&&(panic||r.height>0)){
  const top=a.species==='pigeon'?5.4:2.6
  r.height=min(top,max(0,(r.height||0)+dt*(panic?4:-3)))
  a.y=vegaHeight(a.x,a.z)+r.height
  if(r.height){
   a.state='fly'
   a.head=0
  }
 }
 if(step<length)return
 r.prev=r.from
 r.from=r.to
 r.to=null
 if(!panic&&!r.height&&r.from.activity){
  a.state=r.from.activity==='drink'||!lynx&&rng()<.64?r.from.activity:'idle'
  r.pause=now+1800+rng()*5300
  a.speed=0
 }
}

// Un buitre abatido en vuelo debe caer cerca de terreno accesible. Se
// busca una entrada de unos 35 m que no sobrevuele el río ni el barranco.
function approach(body,angle){
 let best=0,yaw=angle
 for(let i=0;i<16;i++){
  const turn=angle+(i%2?i+1:-i)*PI/16
  for(let d=3;d<=35;d+=2){
   const p={x:body.x+sin(turn)*d,z:body.z+cos(turn)*d}
   if(!canMoveVega(p,p.x,p.z))break
   if(d>best){best=d;yaw=turn}
  }
  if(best===35)break
 }
 return {yaw,range:max(3,best)}
}

// La cabeza baja hasta el cebo. Buscar el camino desde éste hacia fuera
// permite probar también las lindes, las calles de chopos y los portillos.
function atCabin(p,cabins){
 if(!cabins||p.x>=frontage)return false
 const plot=plotAt(p.x,p.z)
 return plot&&cabins[plot.id]?.some(b=>{
  if(b.kind==='aviary')return atAviary(b,p.x,p.z,.5)
  const {x,z}=furnitureLocal(b,p.x,p.z)
  if(b.kind==='coop')return Math.abs(x)<COOP.halfX+.5&&z>COOP.back-.5&&z<COOP.gate+.5
  return Math.abs(x)<CABIN.halfX+.5&&z> -CABIN.halfZ-.5&&z<CABIN.postZ+.5
 })
}
function lureRoute(point,cabins,rng,away){
 const clear=p=>canMoveVega(p,p.x,p.z)&&!huntTowerFootprint(p.x,p.z,.42)&&!atCabin(p,cabins)
 if(!clear(point))return
 const angle=away??rng()*2*PI,range=44+Math.floor(rng()*56)*.25
 let best=0,from
 for(let i=0;i<36;i++){
  const yaw=i<32?angle+PI*(i%2?i+1:-i)/32:PI*(i-32)/2
  if(away!=null&&cos(yaw-away)<0)continue
  const dx=sin(yaw),dz=cos(yaw)
  for(let d=.25;d<=range;d+=.25){
   const p={x:point.x+dx*d,z:point.z+dz*d}
   if(!clear(p))break
   // Medio paso de holgura a ambos lados. Sin él un segmento diagonal
   // puede recortar unos centímetros de una esquina entre dos muestras.
   if(!canMoveVega(p,p.x+.125,p.z)||!canMoveVega(p,p.x-.125,p.z)||
      !canMoveVega(p,p.x,p.z+.125)||!canMoveVega(p,p.x,p.z-.125))break
   if(d>best){best=d;from=p}
  }
  if(best===range||away!=null&&best>=22)break
 }
 return best>=5?from:null
}

export function createWildlife(rng=Math.random){
 const animals=new Map(),behavior=new WeakMap()
 const lures=new Map(),pending=new Set()
 // Dos turnos de caza mayor, doce de menor y un lince independiente.
 // Cada baja pone en marcha solo el reloj de su propio turno.
 const births=[0,null],delay=()=>45000+rng()*55000
 const lynxQuota={day:null,count:0,nextAt:0}
 const hour=3600000
 let sites,serial=0,reserved,lynxAt,lynxPending=false
 // El venado del tutorial ocupa un turno real. Si ya hay dos animales,
 // se pausa el más alejado de los jugadores, dando prioridad a conservar
 // a los heridos. Al liberar la reserva recupera su estado y su ruta.
 function reserveDeer(point,players){
  if(reserved)return
  let slot=births.findIndex((time,i)=>i<2&&time!==Infinity),paused
  if(slot===-1){
   const watchers=players.filter(p=>inVega(p.x,p.z)&&p.connected&&!p.dead)
   const score=a=>min(1000,...watchers.map(p=>dist(a,p)))-(a.hp<100?1100:0)
   for(const a of animals.values())if(!a.dead&&bigGame(a)&&!behavior.get(a)?.extra&&(!paused||score(a)>score(paused)))paused=a
   if(!paused)return
   slot=behavior.get(paused).slot
   animals.delete(paused.id)
  }
  const deer={...point,id:++serial,state:'idle',speed:0,head:0,hp:100,damage:0,dead:false,locked:true}
  reserved={deer,paused,slot,due:births[slot]}
  births[slot]=Infinity
  behavior.set(deer,{slot,until:0})
  animals.set(deer.id,deer)
  return deer
 }
 function releaseDeer(deer){
  if(!reserved||reserved.deer!==deer)return
  const {slot,paused,due}=reserved
  animals.delete(deer.id)
  if(paused)animals.set(paused.id,paused)
  births[slot]=due
  reserved=null
 }
 // Conserva los mismos límites de talla y trofeo. Cada oportunidad
 // adicional mejora las probabilidades, sin garantizar un ejemplar grande.
 function bestOf(rolls){
  let value=rng()
  for(let i=1;i<rolls;i++)value=max(value,rng())
  return value
 }
 function animal(species,{x,z},rolls=1){
  const points=species==='deer'?Math.floor(7*bestOf(rolls)):species==='boar'?1+Math.floor(4*bestOf(rolls)):0
  const size=(82+Math.floor(43*bestOf(rolls)))/100
  return {id:++serial,species,size,points,x,y:vegaHeight(x,z),z,yaw:rng()*2*PI,
   state:species==='lynx'?'idle':'graze',speed:0,head:0,hp:100,damage:0,dead:false}
 }
 function spawn(slot,players,now){
  sites??=routes(rng)
  const small=slot>=2,lynx=slot===null
  const viewer=players[Math.floor(rng()*players.length)]
  const range=small?20+rng()*115:45+rng()*95
  let site,best=Infinity
  for(const n of small?sites.small:sites.big){
   if(players.some(p=>dist(p,n)<(small?14:34)))continue
   let near=false
   for(const a of animals.values()){
    if(behavior.get(a)?.extra)continue
    const spacing=small?10:lynx?22:bigGame(a)?72:2
    if(dist(a,n)<spacing){near=true;break}
   }
   if(near)continue
   const score=Math.abs(dist(n,viewer)-range)+rng()*28
   if(score<best){site=n;best=score}
  }
  if(!site)return
  const species=small?smallSpecies[(slot-2)%3]:lynx?'lynx':rng()<.5?'deer':'boar'
  const a=animal(species,site)
  const r={slot,from:site,until:0,nextListen:0,pause:now+2000+rng()*3800,check:now}
  behavior.set(a,r)
  if(!lynx){
   animals.set(a.id,a)
   births[slot]=Infinity
   return
  }
  r.leave=now+90000+rng()*60000
  showLynx(a,r,now)
 }
 // Tanto los linces de paso como los atraídos necesitan la misma reserva.
 function showLynx(a,r,now){
  lynxAt=Infinity
  const day=dayAt(now)
  const next={day,count:lynxQuota.day===day?lynxQuota.count+1:1,nextAt:now+hour}
  const show=()=>{
   Object.assign(lynxQuota,next)
   animals.set(a.id,a)
  }
  if(lynxQuota.reserve)lynxQuota.reserve(now,next,show,()=>{
   if(r.bait)lures.delete(r.bait.id)
   lynxAt=now+10000
  })
  else show()
 }
 function lynxBlock(at){
  if(lynxQuota.count>=6&&lynxQuota.day===dayAt(at))return 'daily'
  if(at<lynxQuota.nextAt)return 'hour'
  if(lynxPending)return 'pending'
  if(lynxAt===Infinity)return 'active'
 }
 function lure({id,species,x,z,at},cabins){
  if(id==null||lures.has(id)||!Number.isFinite(at)||!Number.isFinite(x)||!Number.isFinite(z))return false
  const lynx=species==='lynx'
  if(!lynx&&species!=='boar'&&species!=='deer')return false
  if(lynx&&lynxBlock(at))return false
  const from=lureRoute({x,z},cabins,rng)
  if(!from)return false
  const arrival=at+60000+round(rng()*60000)
  const bait={id,species,x,z,at,arrival}
  const start=arrival-1000*dist(from,bait)/walking[species]
  pending.add({bait,from,cabins,start,finish:arrival+20000+round(rng()*10000)})
  if(lynx)lynxPending=true
  lures.set(id,bait)
  return bait
 }
 function callAnimal(r,now,players){
  pending.delete(r)
  const {bait,from}=r,{species}=bait,lynx=species==='lynx'
  if(lynx)lynxPending=false
  if(now>=r.finish||atCabin(from,r.cabins))return lures.delete(bait.id)
  // Se decide una vez, al iniciar la aproximación. Solo cuenta el
  // propietario en la plataforma de una torreta próxima a su cebo.
  const waiting=!lynx&&players.some(p=>p.id===bait.id&&dist(p,bait)<=80&&onHuntTower(p,true))
  const a=animal(species,from,lynx?1:waiting?3:2)
  // Una sola tirada por cebo de maíz o manzanas, independiente de las
  // oportunidades de la torreta. Las apariciones naturales no pasan por aquí.
  if(!lynx&&rng()<.10){
   a.points=specialTrophies[species]
   a.size=1.52
  }
  a.yaw=bearing(from,bait)
  const reach=(lynx?.535:species==='deer'?.975:.705)*a.size
  const to={x:bait.x-sin(a.yaw)*reach,z:bait.z-cos(a.yaw)*reach,links:[from]}
  from.links=[to]
  Object.assign(r,{extra:true,home:from,to,until:0,nextListen:0,pause:0})
  behavior.set(a,r)
  if(lynx){
   r.slot=null
   showLynx(a,r,now)
  }else animals.set(a.id,a)
 }
 function abandon(r){
  if(!r.bait)return
  lures.delete(r.bait.id)
  r.bait=null
 }
 // Si el disparo llega por la misma senda de entrada, procura otra
 // salida antes de dejar que la huida normal controle el movimiento.
 function escape(a,r,x,z){
  const away=bearing({x,z},a)
  if(cos(bearing(a,r.home)-away)>.5)return
  const end=lureRoute(a,r.cabins,rng,away)
  if(!end)return
  r.from={x:a.x,z:a.z,links:[end]}
  end.links=[r.from]
  r.home=r.to=end
 }
 // Reloj absoluto como en el vuelo de los buitres. Al terminar el
 // bocado se vuelve por el mismo camino practicable.
 function drawn(a,r,now){
  const {from,to,bait,start}=r
  const t=min(1,(now-start)/(bait.arrival-start))
  a.x=from.x+(to.x-from.x)*t
  a.z=from.z+(to.z-from.z)*t
  wildlifePose(a)
  if(t<1){
   a.state='walk'
   a.speed=1000*dist(from,to)/(bait.arrival-start)
   return
  }
  a.state='graze'
  a.speed=0
  a.head=min(1,(now-bait.arrival)/600)*(.94+.06*cos(now*.007+a.id))
  if(now>=r.finish){
   abandon(r)
   r.from=to
   r.to=null
  }
 }
 // El turno de los buitres pertenece a la pieza, incluso si se recoge
 // antes de que aterricen y vuelve a dejarse en otro sitio.
 function carcass(a,source,now){
  if(a.locked)return
  const age=now-a.deadAt
  if(age>=carcassMs||now-a.eatenAt>=remainsMs)return source.delete(a.id)
  if(age<=carrionMs||a.visited||a.species==='vulture'||!inVega(a.x,a.z))return
  a.visited=true
  const flock={body:a,source,birds:[]},count=rng()<.5?2:3,angle=rng()*2*PI
  for(let i=0;i<count;i++){
   const side=angle+2*PI*i/count,size=(92+Math.floor(17*rng()))/100
   const {yaw,range}=approach(a,side)
   const reach=.64*size+(bigGame(a)?.21:a.species==='lynx'?.10:.04)*a.size
   const land={x:a.x+sin(side)*reach,z:a.z+cos(side)*reach}
   const b={id:++serial,species:'vulture',points:0,size,x:a.x+sin(yaw)*range,z:a.z+cos(yaw)*range,
    state:'fly',speed:0,head:0,hp:100,damage:0,dead:false}
   b.yaw=bearing(b,land)
   const r={flock,land,x:b.x,z:b.z,yaw:b.yaw,height:12+4*rng(),start:now,duration:6000+2000*rng()}
   behavior.set(b,r)
   animals.set(b.id,b)
   flock.birds.push(b)
  }
 }
 function scatter(flock,now){
  for(const a of flock.birds){
   if(a.dead||a.state==='flee')continue
   const r=behavior.get(a)
   r.takeoff={x:a.x,y:a.y,z:a.z,now}
   a.state='flee'
   a.head=0
  }
 }
 function fly(a,r,now){
  const {flock,land}=r,{body,source}=flock
  if(a.state!=='flee'&&(source.get(body.id)!==body||now-body.eatenAt>=16000))scatter(flock,now)
  if(a.state==='flee'){
   const from=r.takeoff,t=(now-from.now)/1000
   if(t>=6)return animals.delete(a.id)
   a.speed=2+2*t
   a.x=from.x+sin(a.yaw)*t*(2+t)
   a.z=from.z+cos(a.yaw)*t*(2+t)
   a.y=max(vegaHeight(a.x,a.z)+3*t,from.y+5*t)
   return
  }
  const t=min(1,(now-r.start)/r.duration)
  if(t<1){
   const u=(1-t)**1.5
   a.x=land.x+(r.x-land.x)*u
   a.z=land.z+(r.z-land.z)*u
   a.y=vegaHeight(a.x,a.z)+r.height*u
   a.speed=1500*dist(r,land)*Math.sqrt(1-t)/r.duration
   const turn=bearing(land,body)-r.yaw
   a.yaw=r.yaw+atan2(sin(turn),cos(turn))*t**6
   return
  }
  if(a.state==='fly'){
   Object.assign(a,land,{y:vegaHeight(land.x,land.z),yaw:bearing(land,body),speed:0,state:'feed'})
  }
  const feeding=now-r.start-r.duration
  a.head=min(1,feeding/600)*(.85+.15*cos(feeding*.008+a.id))
  if(feeding>=600&&!body.eaten){
   body.eaten=true
   body.eatenAt=now
   body.value=huntValue(body)
  }
 }
 function tick(now,dt,players,cars=[],drops){
  const local=players.filter(p=>p.connected!==false&&!p.bot&&!p.team&&!p.dead&&inVega(p.x,p.z))
  for(const r of pending)if(now>=r.start)callAnimal(r,now,local)
  if(drops)for(const a of drops.values())carcass(a,drops,now)
  for(const a of animals.values()){
   if(a.dead){
    carcass(a,animals,now)
    continue
   }
   const r=behavior.get(a)
   if(a.species==='vulture'){
    fly(a,r,now)
    continue
   }
   if(a.locked)continue
   if(r.extra){
    if(r.bait)drawn(a,r,now)
    if(now>=r.finish+90000||atCabin(a,r.cabins)){
     abandon(r)
     animals.delete(a.id)
     if(r.slot===null)lynxAt=lynxQuota.nextAt
     continue
    }
    if(r.bait)continue
   }else if(!local.length)continue
   // Al recorrer la Vega de punta a punta, no dejar toda la
   // caza menor en la primera huerta. Solo se recoloca fuera de la vista.
   if(r.slot>=2&&now>=r.check){
    r.check=now+1000
    if(local.some(p=>dist(a,p)<=wildlifeRange))r.unseen=null
    else if(now-(r.unseen??=now)>=10000){
     animals.delete(a.id)
     births[r.slot]=now
     continue
    }
   }
   if(now>=r.leave&&local.every(p=>dist(a,p)>80)){
    animals.delete(a.id)
    lynxAt=lynxQuota.nextAt
    continue
   }
   listen(a,r,local,cars,now)
   walk(a,r,now,dt,rng)
   if(r.extra&&!r.to&&r.from===r.home){
    animals.delete(a.id)
    if(r.slot===null)lynxAt=lynxQuota.nextAt
   }
  }
  if(!local.length)return
  births[1]??=now+delay()
  for(let i=0;i<births.length;i++)if(now>=births[i])spawn(i,local,now)
  if(births.length===2){
   lynxAt??=now+120000+rng()*120000
   for(let i=0;i<12;i++)births.push(now+1500*(i+1))
  }
  if(!lynxPending&&now>=lynxAt&&now>=lynxQuota.nextAt){
   // El cupo se renueva a medianoche de Madrid, sin acortar la hora
   // de espera. Con el cupo agotado basta consultar la fecha cada minuto.
   if(lynxQuota.count>=6&&lynxQuota.day===dayAt(now))lynxAt=now-now%60000+60000
   else spawn(null,local,now)
  }
 }
 function noise(x,z,now){
  for(const a of animals.values()){
   if(a.dead||a.locked||a.state==='flee')continue
   if(a.species==='vulture'){
    if(hypot(a.x-x,a.z-z)<wildlifeRange)scatter(behavior.get(a).flock,now)
   }else if(hypot(a.x-x,a.z-z)<140){
    const r=behavior.get(a)
    abandon(r)
    if(r.extra&&!r.noise)escape(a,r,x,z)
    startled(a,r,x,z,now+7500)
   }
  }
 }
 function trace(origin,dir,limit,lesson=false){
  let nearest=null
  for(const a of animals.values()){
   if(a.dead||a.state==='flee'||lesson&&!a.locked||dist(origin,a)>limit+2)continue
   const contact=traceAnimal(a,origin,dir,limit)
   if(contact){
    nearest=contact
    limit=contact.distance
   }
  }
  return nearest
 }
 function hit(a,zone,power,now){
  if(a.dead||a.state==='flee'||!behavior.has(a)||!(power>0))return false
  const r=behavior.get(a),legs=zone==='legs'||zone==='wings',belly=zone==='belly',head=zone==='head'
  abandon(r)
  const wound=round((41+power*.78)*(legs?.64:belly?.79:1))
  a.damage=min(100,a.damage+(head?0:smallGame(a)?100:legs?42:belly?45:28))
  a.hp=head||smallGame(a)||a.species==='vulture'?0:max(0,a.hp-max(34,wound))
  if(a.hp){
   if(legs)r.limp=true
   r.until=max(r.until,now+7500)
   r.pause=0
   a.state='run'
  }else{
   if(a.state==='fly')a.fallHeight=max(0,a.y-vegaHeight(a.x,a.z))
   a.state='dead'
   a.speed=0
   a.dead=true
   a.deadAt=now
   if(a.leap||a.crouch||a.fallHeight)wildlifePose(a)
   if(r.flock)scatter(r.flock,now)
   else if(r.slot===null){
    lynxAt=lynxQuota.nextAt=now+hour
    lynxQuota.died?.(lynxAt)
   }
   else if(!a.locked&&!r.extra)births[r.slot]=now+(r.slot>=2?20000+rng()*25000:delay())
  }
  return true
 }
 return {animals,tick,noise,trace,hit,reserveDeer,releaseDeer,lynxQuota,lynxBlock,lures,lure,nextId:()=>++serial}
}
