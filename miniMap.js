import {street,roads} from './world.js'
import {inCubillo,mechanic,cubilloEntry} from './shared/cubillo.js'
import {west,east} from './shared/n322.js'
import {atFarEnd,farEnd} from './shared/vegaTravel.js'
import {bikeParks,townBikeParks} from './shared/bikeParks.js'
import {inVega} from './shared/vega.js'
import {inNava,navaEntry,navaEnd} from './shared/nava.js'
import {localNavaMap} from './navaMap.js'
import {localMap,cubilloMap} from './vegaMap.js'
import {inLake,onBeach,beach} from './shared/arquillo.js'
import {lakeMap,fishingPoint} from './arquilloMap.js'
import {approachN322} from './shared/bonanza.js'
import {drawCorderoRoute} from './corderoRoutes.js'
import {drawHarinaRoute} from './harinaRoute.js'
import {drawRiverRoute} from './riverRoute.js'
import {TITLE as feastTitle} from './shared/cordero.js'
import {TITLE as huntTitle} from './shared/huntTutorial.js'
import {TITLE as poachingTitle} from './shared/poaching.js'
import {TITLE as ambushTitle} from './shared/ambush.js'
import {rings,DUEL_BOUNDS,boundsFor} from './shared/perimeter.js'
import {underfoot} from './underpass.js'
import {dot,path,pois,pins,streetMap} from './streetMap.js'
import {TITLE as fairTitle,PARK,HOTEL,STOP,TURN} from './shared/fiesta.js'
import {TITLE as housingTitle} from './shared/housing.js'

// En el radar se sigue la calzada, incluida la entrada al aparcamiento del hostal.
const casetas=[[PARK.x,PARK.z],...roads[24].pts.slice(1),...roads[29].pts.slice(8,10).reverse()]
const town=roads[29].pts.slice(5,8).reverse()
const highway=[...town,...approachN322.slice(1).filter(([,z])=>z> -2280)]
const short=[...highway.filter(([,z])=>z>TURN.z),[TURN.x,TURN.z]]
const routes={
 load:[...casetas,...highway,[-43,-2288],[-29,-2316],[HOTEL.x,HOTEL.z]],
 checkpoint:[[STOP.x,STOP.z],...highway,[-46,-2293],[-48,-2322],[-39,-2350],[-29,-2354],[HOTEL.x,HOTEL.z]],
 turn:[[STOP.x,STOP.z],...short],
 dump:[...casetas,...short]
}
const centre=208, radius=96, scale=centre/radius
const margin=Math.ceil(Math.SQRT2*radius)+2

function layer(size){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 return canvas.getContext('2d')
}

export function arrow(g,x,z,yaw,r){
 g.save();g.translate(x,z);g.rotate(-yaw);g.shadowColor='#17232e';g.shadowBlur=6
 path(g,[[0,-r],[r*.735,r*.75],[0,r*.37],[-r*.735,r*.75]],'#ffca42','#16232d',r*.231)
 g.shadowBlur=0;g.strokeStyle='white';g.lineWidth=r*.099;g.stroke()
 g.restore()
}

// Dos centros de proyección evitan perder detalle en las calles. Conservar
// una sola textura en memoria y repintar únicamente al cambiar de tramo.
function backdrop(perimeter){
 const g=layer(2048),duel=perimeter===DUEL_BOUNDS
 const home=perimeter||[[-632,-2486],[645,-288]]
 let south=false,active=false,paint=project(home)
 function project(bounds){
  const xs=bounds.map(p=>p[0]),zs=bounds.map(p=>p[1])
  const x0=Math.min(...xs)-margin,z0=Math.min(...zs)-margin
  const span=Math.max(Math.max(...xs)-x0,Math.max(...zs)-z0)+margin
  const size=2048,ratio=size/span
  g.resetTransform()
  g.fillStyle='#374449';g.fillRect(0,0,size,size)
  g.scale(ratio,ratio);g.translate(-x0,-z0)
  streetMap(g,x0+span/2,z0+span/2,span/2,active)
  if(perimeter)for(const ring of rings(active?boundsFor(false,active):perimeter))path(g,ring,null,'#ff565b',2)
  const side=margin*2*ratio
  return (ctx,p)=>{
   const u=(p.x-x0-margin)*ratio,v=(p.z-z0-margin)*ratio
   ctx.drawImage(g.canvas,u,v,side,side,p.x-margin,p.z-margin,margin*2,margin*2)
  }
 }
 return (ctx,p)=>{
  const open=!duel&&p.harinaRoute||false
  const sector=open&&p.z>(south?-312:-186)
  if(open!==active||sector!==south){
   active=open
   south=sector
   paint=project(south?[[-1592,-346],[-250,2013]]:active?[[-632,-2486],[645,-160]]:home)
  }
  paint(ctx,p)
 }
}

function overlay(){
 const n=centre,g=layer(2*n)
 const grad=g.createRadialGradient(n,n,5,n,n,124)
 grad.addColorStop(0,'#ffcb479c');grad.addColorStop(1,'#ffcb4700')
 g.beginPath();g.moveTo(n,n);g.arc(n,n,124,-2.16,-.98);g.fillStyle=grad;g.fill()
 const shade=g.createRadialGradient(n,n,123,n,n,212)
 shade.addColorStop(0,'#06172b00');shade.addColorStop(1,'#05152366')
 g.fillStyle=shade;g.fillRect(0,0,2*n,2*n)
 arrow(g,n,n,0,34)
 return g.canvas
}

function vehicleIcon(g,x,y,r){
 g.save()
 g.translate(x,y);g.scale(r/16,r/16)
 dot(g,0,0,16,'#135368','#e3ffff',2)
 g.lineJoin='round'
 path(g,[[-10,5],[-10,0],[-7,-2],[-5,-7],[5,-7],[7,-2],[10,0],[10,5]],'#fff')
 path(g,[[-5,-2],[-3.5,-5.5],[3.5,-5.5],[5,-2]],'#135368')
 g.fillStyle='white'
 for(const side of [-1,1]){
  g.fillRect(side*7-1.6,4,3.2,3)
  g.fillStyle='#135368';g.fillRect(side*7-1.5,1,3,2);g.fillStyle='white'
 }
 g.restore()
}

function missionIcon(g,x,y,kind,r){
 const color=['dump','load','return','roof','lake','birdReady'].includes(kind)?'#65f9d1':kind==='busy'||kind==='birdWait'?'#b4c0c6':'#ffce46'
 g.save()
 g.translate(x,y)
 g.shadowBlur=10;g.shadowColor='#17232e'
 dot(g,0,0,r,'#15222d',color,3)
 g.shadowBlur=0
 g.textAlign='center';g.fillStyle=color;g.font='bold '+r*1.52+'px Cond'
 if(kind==='birdWait'){
  path(g,[[-.42*r,-.5*r],[.42*r,-.5*r],[-.42*r,.5*r],[.42*r,.5*r],[-.42*r,-.5*r]],null,color,3,false)
 }else if(kind==='birdReady')g.fillText('!',0,r*.5)
 else if(kind==='lake'){
  path(g,[[-.67*r,-.08*r],[.67*r,-.08*r],[.41*r,.28*r],[-.41*r,.28*r]],color)
  path(g,[[-.45*r,-.22*r],[.06*r,-.68*r],[.06*r,-.22*r]],color)
  path(g,[[-.55*r,.46*r],[.55*r,.46*r]],null,color,2,false)
 }else g.fillText(kind==='dump'||kind==='return'?'↓':kind==='load'||kind==='roof'?'↑':kind==='grass'?'!':'M',0,r*.5)
 g.restore()
}

export function missionPinLayout(marker,point){
 const [u,v]=marker([point.x,point.z])
 // La entrada coincide con el 21 y la mini está entre el 10 y el 19.
 const stable=point.mission==='forage'&&['start','busy','dump'].includes(point.kind)
 const overlap=point.kind==='mini'&&pins.some(pin=>{
  const [a,b]=marker(pin)
  return Math.hypot(u-a,v-b)<41
 })
 // La casa roja está junto al 6. Su etiqueta va hacia Cubillico.
 const housing=point.mission==='housing'||point.mission==='sphinx'
 // Las dos entradas de la era se ven casi juntas a esta escala.
 // Separar los iconos y dejar los dos títulos debajo de la vivienda.
 if(point.mission==='jules'){
  const x=u+65,y=v+94
  return {u,v,x,y,width:170,left:x-113,top:y+31}
 }
 if(point.mission==='bikeShop'){
  const x=u-80,y=v+122
  return {u,v,x,y,width:175,left:x-9,top:y+54}
 }
 if(point.mission==='builder'){
  const x=u+30,y=v+48
  return {u,v,x,y,width:236,left:x-118,top:y+35}
 }
 // Por encima del rótulo de la siega y a la izquierda del campo de fútbol.
 const axel=point.mission==='wood'||point.mission==='hens'
 if(point.mission==='birds'||axel&&point.kind==='start')return {u,v,x:u-90,y:v-67,left:10,top:v-164,width:242}
 if(point.mission==='crayfish'){
  if(u>862)return {u,v,x:u-28,y:v-17,left:869,top:v-91,width:149}
  if(point.x< -290)return {u,v,x:u+14,y:v+43,left:12,top:v+70,width:179}
  return {u,v,x:u-103,y:v-24,left:10,top:v+5,width:197}
 }
 if(point.mission==='fishing'){
  if(point.kind==='lake')return {u,v,x:u+44,y:v,left:1006,top:v-23,width:169}
  return {u,v,x:u-103,y:v-24,left:10,top:v+5,width:197}
 }
 if(point.mission==='ambush'||point.mission==='hunt'||point.mission==='poaching'||axel&&point.kind==='load'){
  const x=u+32,y=v+51
  return {u,v,x,y,width:192,left:x-60,top:y+28}
 }
 if(point.mission==='harina'){
  if(u>862)return {u,v,x:u-14,y:v-35,left:866,top:v-103,width:142}
  const start=point.kind==='start'||point.kind==='busy'
  return {u,v,x:u+55,y:v+(start?52:5),left:595,top:v+(start?94:51),width:237}
 }
 if(point.mission==='cordero'){
  if(point.kind==='start'||point.kind==='busy'){
   const x=u-140,y=v-110
   return {u,v,x,y,width:292,left:14,top:y-73}
  }
  if(u>862)return {u,v,x:Math.min(u,1156),y:v-30,width:163,left:977,top:Math.max(458,Math.min(565,v-97))}
  const x=u,y=v-30
  return {u,v,x,y,width:175,left:x>265?x-208:x+30,top:y-46}
 }
 if(point.mission==='wine'){
  // El inicio queda justo encima del rótulo de la vivienda y junto al
  // recuadro del Bonanza. Sacar el título hacia la zona libre del norte.
  if(point.kind!=='load'){
   const x=u+9,y=v-113
   return {u,v,x,y,width:254,left:x-118,top:y-82}
  }
  const x=u-42,y=v-32
  return {u,v,x,y,width:188,left:Math.max(14,x-218),top:y-37}
 }
 if(point.mission==='fiesta'){
  const start=point.kind==='start'||point.kind==='busy'
  // Debajo de las casetas para dejar libre el acceso a la pista.
  if(start)return {u,v,x:u-106,y:v-20,width:243,left:14,top:v+28}
  const x=u+(point.kind==='load'?48:0),y=v
  return {u,v,x,y,width:213,left:Math.min(958,x+30),top:y+30}
 }
 const shift=stable?-47:overlap||housing?48:0
 const x=u+shift,y=v
 const left=point.kind==='load'?x-103:shift>0||x<265?x+36:x-242
 return {u,v,x,y,left,top:point.kind==='load'?y-85:y-50,width:housing?246:206}
}
export function missionPin(g,marker,point){
 if(!point)return
 const {u,v,x,y,left,top,width}=missionPinLayout(marker,point)
 const title=point.mission==='ambush'?ambushTitle:point.mission==='poaching'?poachingTitle:point.mission==='hunt'?huntTitle:point.mission==='cordero'?feastTitle:point.mission==='fiesta'?fairTitle:point.mission==='housing'?housingTitle:point.mission==='forage'?'Cuatro alpacas':'La primera siega'
 const label=point.label||{start:title,busy:'Misión ocupada',mower:'Cortacésped',mini:'Mini',load:'Cargar paja',dump:'Descarga',grass:'Césped pendiente',roof:'Azotea de la obra',return:'Patio del inversor'}[point.kind]
 g.save()
 const house=point.mission==='builder'||point.mission==='bikeShop'||point.mission==='jules'||point.mission==='ambush'||point.mission==='birds'||point.mission==='crayfish'||point.mission==='fishing'||point.mission==='hunt'||point.mission==='poaching'||point.mission==='housing'||point.mission==='sphinx'||point.mission==='wine'||point.mission==='cordero'||point.mission==='harina'
 path(g,[[house?u:u+Math.sign(x-u)*18,v],[x,y],[left+width/2,top+23]],null,'#ffcb49',3,false)
 if(house)dot(g,u,v,5,'#ffcb49','#101e29',2)
 g.fillStyle='#101e29f5';g.fillRect(left,top,width,46)
 g.font='26px Cond';g.textAlign='center';g.fillStyle='#ffdc78'
 g.fillText(label,left+width/2,top+32,width-16)
 missionIcon(g,x,y,point.kind,18)
 g.restore()
}

export function parkingIcons(g,cars,marker,showBikes=false){
 const labels=pins.map(marker)
 if(showBikes)for(const {x,z} of townBikeParks)labels.push(marker([x,z]))
 for(const c of cars){
  if(c.driver||c.destroyed||c.owner!=null)continue
  const [x,y]=marker([c.x,c.z])
  // En la era, apartar el coche del 10 sin colocarlo encima del 19.
  const overlap=labels.find(([u,v])=>Math.hypot(u-x,v-y)<41)
  if(overlap){
   const [u,v]=overlap,a=Math.atan2(y-v,x-u)
   let best=0,px,py
   for(let i=0;i<24;i++){
    const angle=a+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/12
    const X=u+42*Math.cos(angle),Y=v+42*Math.sin(angle)
    const space=Math.min(...labels.map(([p,q])=>Math.hypot(p-X,q-Y)))
    if(space>best){best=space;px=X;py=Y}
    if(space>=41)break
   }
   vehicleIcon(g,px,py,18)
  }else vehicleIcon(g,x,y,18)
 }
}

export function createMiniMap(p,interval,perimeter,cars=[]){
 const g=document.getElementById('mini').getContext('2d')
 const name=document.getElementById('street'),alt=document.getElementById('alt')
 const draw=backdrop(perimeter)
 const face=overlay(),n=centre
 // Overlays need the camera of the last painted frame, even when the
 // underlying map is throttled and the player is still turning.
 const view={centre,scale}
 let previousFlour,previousHunt,previousFishing,previousRiver
 let last=-Infinity,tunnel,previousDrops,previousFree,previousMission,previousForage,previousHousing,previousFiesta,previousCordero,previousWine,previousOther
 return (time,force,drops)=>{
  if(!force&&time-last<=interval)return view
  last=time
  const {x,z,yaw}=p
  const moved=x!==view.x||z!==view.z||tunnel!==p.tunnel||view.harinaRoute!==p.harinaRoute||view.hasVespino!==p.hasVespino
  // Only free, driveable cars get a marker.
  const free=cars.reduce((mask,c,i)=>c.driver||c.destroyed?mask:mask|(1<<i),0)
  const job=p.missionMarker
  const lake=inLake(x,z),fishing=perimeter===DUEL_BOUNDS||lake?null:fishingPoint(p)
  const river=perimeter===DUEL_BOUNDS||lake?null:p.crayfishMarker
  const birdKey=[p.birdMarker?.kind,p.birdMarker?.label,p.birdMarker?.x,p.birdMarker?.z,...(p.birdPins??[]).map(s=>s.id+s.kind)].join('|')
  const julesKey=[p.julesMarker?.kind,p.julesMarker?.x,p.julesMarker?.z,p.bikeMarker?.x,p.builderMarker?.x,p.pigMarker?.x,p.pigMarker?.z,p.navaOwned?.join(),p.navaRented?.join(),p.vegaRented?.join()].join('|')
  if(!force&&julesKey===view.julesKey&&birdKey===view.birdKey&&!moved&&yaw===view.yaw&&drops===previousDrops&&free===previousFree&&
   job?.x===previousMission?.x&&job?.z===previousMission?.z&&job?.kind===previousMission?.kind&&
   p.forageMarker?.kind===previousForage&&p.housingMarker?.kind===previousHousing&&
   p.corderoMarker?.kind===previousCordero?.kind&&p.corderoMarker?.x===previousCordero?.x&&
   p.corderoMarker?.z===previousCordero?.z&&p.corderoMarker?.route===previousCordero?.route&&
   p.harinaMarker?.x===previousFlour?.x&&p.harinaMarker?.z===previousFlour?.z&&p.harinaMarker?.kind===previousFlour?.kind&&
   p.huntMarker?.x===previousHunt?.x&&p.huntMarker?.z===previousHunt?.z&&p.huntMarker?.kind===previousHunt?.kind&&p.huntMarker?.mission===previousHunt?.mission&&
   p.wineMarker===previousWine&&p.wineOther===previousOther&&previousFishing===fishing&&
   view.riverGate===!!p.riverMarker&&river?.kind===previousRiver?.kind&&river?.x===previousRiver?.x&&river?.z===previousRiver?.z&&river?.route===previousRiver?.route&&
   p.fiestaMarker?.kind===previousFiesta?.kind&&p.fiestaMarker?.x===previousFiesta?.x&&p.fiestaMarker?.z===previousFiesta?.z)return view
  view.birdKey=birdKey
  view.julesKey=julesKey
  previousMission=job
  previousFiesta=p.fiestaMarker
  previousCordero=p.corderoMarker
  previousFlour=p.harinaMarker
  previousHunt=p.huntMarker
  previousFishing=fishing
  previousRiver=river
  view.riverGate=!!p.riverMarker
  view.harinaRoute=p.harinaRoute
  view.hasVespino=p.hasVespino
  previousWine=p.wineMarker
  previousOther=p.wineOther
  previousForage=p.forageMarker?.kind
  previousHousing=p.housingMarker?.kind
  previousFree=free
  view.x=x;view.z=z;view.yaw=yaw;view.time=time
  tunnel=p.tunnel;previousDrops=drops
  g.save();g.translate(n,n);g.rotate(yaw);g.scale(scale,scale);g.translate(-x,-z)
  const vega=perimeter!==DUEL_BOUNDS&&inVega(x,z)
  const cubillo=inCubillo(x,z)
  const nava=inNava(x,z)
  if(cubillo)cubilloMap(g)
  else if(nava)localNavaMap(g,p)
  else if(lake)lakeMap(g)
  else if(vega)localMap(g,p)
  else draw(g,p)
  drawCorderoRoute(g,p.corderoMarker?.route,2.45)
  drawHarinaRoute(g,p.harinaMarker,2.45)
  drawRiverRoute(g,river,2.45)
  const route=routes[p.fiestaMarker?.kind]
  if(route)path(g,route,null,'#09c5ad',2.45,false)
  if(drops)for(const q of drops){
   if((q.x-x)**2+(q.z-z)**2<=75**2)dot(g,q.x,q.z,2.55,'#ffcf50','#312815',1)
  }
  g.restore()
  for(const [a,b,token] of pois){
   const u=a-x,v=b-z,ds=Math.hypot(u,v)
   if(ds>118||ds<18)continue
   const t=Math.atan2(v,u)+yaw,r=Math.min(182,scale*ds)
   const X=n+Math.cos(t)*r,Y=n+Math.sin(t)*r
   dot(g,X,Y,15,token==='★'?'#faca45':'#69dfd7','#1b2932',3)
   g.font='bold 22px Arial';g.fillStyle='#172531';g.textAlign='center';g.fillText(token,X,Y+8)
  }
  const a=Math.cos(yaw),b=Math.sin(yaw)
  for(const c of cars){
   if(c.driver||c.destroyed||c.owner!=null)continue
   const u=c.x-x,v=c.z-z,d=u*u+v*v
   if(d<15**2||d>86**2)continue
   vehicleIcon(g,n+scale*(u*a-v*b),n+scale*(u*b+v*a),17)
  }
  if(p.hasVespino)for(const park of bikeParks){
   const u=park.x-x,v=park.z-z,d=u*u+v*v
   if(d<11**2||d>86**2)continue
   const X=n+scale*(u*a-v*b),Y=n+scale*(u*b+v*a)
   // Junto a la farmacia, la P queda al lado del icono del turismo.
   const next=cars.some(c=>!c.driver&&!c.destroyed&&c.owner==null&&Math.hypot(c.x-park.x,c.z-park.z)<12)
   const px=next?X+(X<n?24:-24):X
   dot(g,px,Y,15,'#104993','#fff',2)
   g.font='bold 22px Arial';g.fillStyle='white';g.textAlign='center';g.fillText('P',px,Y+8)
  }
  g.drawImage(face,0,0)
  const northX=n+b*177,northY=n-a*177
  dot(g,northX,northY,24,'#1b272df7','#fffa',2)
  g.font='31px Cond, sans-serif';g.textAlign='center';g.fillStyle='white';g.fillText('N',northX,northY+11)
  const points=nava?[p.pigMarker,p.julesMarker&&inNava(p.julesMarker.x,p.julesMarker.z)&&p.julesMarker,
   ...[navaEntry,navaEnd].filter(t=>Math.abs(t.x-x)<155).map(t=>({...t,kind:'return'}))]:
   lake?[]:cubillo?[perimeter&&{...mechanic,kind:'start'},perimeter&&{...cubilloEntry,kind:'return'},{...west,kind:'return'},p.fishingDone&&{...east,kind:'lake'}]:
   vega?[p.huntMission&&p.huntMarker,perimeter&&!p.huntMission&&Math.abs(z-farEnd.z)<180&&!atFarEnd(p)&&{...farEnd,kind:'load'}]:[job,p.forageMarker,p.housingMarker,p.fiestaMarker,p.corderoMarker,p.harinaMarker,p.wineMarker,p.wineOther,p.huntMarker,fishing,river,p.riverMarker]
  if(!lake&&!cubillo&&!nava&&perimeter!==DUEL_BOUNDS){
   if(!vega)points.push(p.julesMarker,p.bikeMarker,p.builderMarker)
   if(!vega||p.woodRun)points.push(p.birdMarker)
   for(const s of p.birdPins??[])if(!!vega===inVega(s.x,s.z))points.push(s)
  }
  if(lake&&p.lakeTrip)points.push({...beach,kind:'lake'})
  for(const point of points){
   if(!point)continue
   const u=point.x-x,v=point.z-z,ds=Math.hypot(u,v)
   if(point.kind==='lake'&&(ds>280||ds<6))continue
   // Al bajar a la N-322 el objetivo queda casi al norte de la mini.
   const r=Math.min(v<0&&Math.abs(u)<ds*.27?126:179,Math.max(46,ds*scale)),angle=Math.atan2(v,u)+yaw
   if(ds>2)missionIcon(g,n+Math.cos(angle)*r,n+Math.sin(angle)*r,point.kind,22)
   // En los rellanos se pasa justo debajo del objetivo de la azotea.
   else if(point.kind==='roof')missionIcon(g,n,n-60,point.kind,22)
  }
  if(moved||force){
   const label=lake?'Laguna del Arquillo':tunnel?'Calle Mayor':street(x,z)
   const height=lake?(onBeach(x,z)?'Playeta':'Hidropedal'):Math.round(1000+underfoot(p,x,z))+' m'
   if(name.textContent!==label)name.textContent=label
   if(alt.textContent!==height)alt.textContent=height
  }
  return view
 }
}
