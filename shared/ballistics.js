import {ITEMS,PLAYER_HEIGHT} from './catalog.js'
import {gunSpec} from './store.js'
import {posture,eyeHeight,bodyHeight,proneLength} from './stance.js'
import {monteroSeat} from './montero.js'
import {trailerPoint,trailerLength,trailerWidth,visibleLogs,stackColumns,stackRows} from './woodTruck.js'
import {pilot,pedalSeatX} from './arquillo.js'
export {EYE_HEIGHT} from './catalog.js'

// Keep the clock of the burst across uneven frames. Never accumulate
// multiple shots during a stall or issue two rounds on the same tick.
export function nextShotAt(now,previous,interval,held){
 const late=now-previous
 return (held&&previous>0&&late>=0&&late<interval&&late<=80?previous:now)+interval
}

// Hold the current aim shift for one firing interval plus a little tick
// jitter. Releasing the button does not reset a burst between rapid taps.
function remaining(recoil,now){
 if(!recoil)return 0
 const elapsed=now-recoil.at-ITEMS[recoil.weapon].interval-35
 return 1-Math.max(0,Math.min(1,elapsed/260))
}

export function recoilOffset(recoil,now){
 const f=remaining(recoil,now)
 return f?{yaw:recoil.yaw*f,pitch:recoil.pitch*f}:{yaw:0,pitch:0}
}

// Called only for a round actually fired. Keep the player's input angles
// separate so the camera and the ray apply this offset exactly once.
export function shotAim(actor,id,now,aim,random=Math.random){
 const gun=gunSpec(id,actor.activeUpgrades??actor.storeUpgrades)
 let {yaw,pitch}=actor
 if(!gun.recoil){
  actor.recoil=null
  return {yaw,pitch}
 }
 const last=actor.recoil?.weapon===id?actor.recoil:null
 const f=remaining(last,now)
 const heat=f?last.heat*f:0
 const support=(aim ? .64 : 1)*(1-.16*posture(actor))
 if(f){
  const spread=gun.recoil*.11*heat*heat*support
  const angle=random()*Math.PI*2,r=Math.sqrt(random())*spread
  yaw+=last.yaw*f+Math.cos(angle)*r
  pitch+=last.pitch*f+Math.sin(angle)*r
 }
 // The first bullet is accurate. The lift and horizontal sway below
 // affect the sights after firing and the trajectory of the next round.
 const step=f?last.step+1:1
 const next=Math.min(1,heat+1/9)
 const rise=gun.recoil*support*next*(.56+.44*next)
 const sway=rise*(.24*Math.sin(step*.83)+.11*Math.sin(step*1.72))
 actor.recoil={weapon:id,at:now,heat:next,step,
  yaw:Math.round(sway*1e5)/1e5,pitch:Math.round(rise*1e5)/1e5}
 return {yaw,pitch}
}

// The six surrounding pellets diverge less when using the sights.
export function shotDirection(yaw,pitch,index=0,aim=false,kick=1){
 if(index){
  const spread=(aim?.021:.033)*kick,angle=index*Math.PI/3
  yaw+=spread*Math.cos(angle)
  pitch+=spread*Math.sin(angle)
 }
 return {x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
}

export function shotDamage(gun,zone,distance){
 if(!zone||distance>gun.range)return 0
 const factor=zone==='head'?gun.head:zone==='legs'?.63:zone==='feet'?.32:1
 const fade=Math.max(0,distance-gun.effective)/(gun.range-gun.effective)
 return Math.round(gun.damage*factor*(1-fade*(1-gun.falloff)))
}

// Desvío perpendicular al tiro, medido desde el centro de la zona alcanzada.
// Las coordenadas longitudinales se cancelan al proyectar sobre la tangente.
function sideOfHit(o,a,angle,radius,back=0){
 const lateral=(o.x-a.x)*Math.cos(angle)-(o.z-a.z)*Math.sin(angle)
 const offset=lateral-back*Math.sin((a.yaw||0)-angle)
 return Math.round(Math.max(-1,Math.min(1,offset/radius))*100)/100
}

function shotSide(o,a,angle,zone){
 const t=posture(a),low=Math.min(1,t),flat=t-low
 if(a.vehicle)return sideOfHit(o,vehicleSeat(a,zone==='torso'),angle,zone==='head'?.18:.28)
 const radius=zone==='head'?.19:zone==='torso'?.316:.235
 // Al tumbarse, el origen sigue bajo la cabeza y los pies se alejan.
 const back=zone==='head'?0:zone==='torso'?.195*low+.275*flat:
  zone==='legs'?.21*low+.86*flat:.235*low+(proneLength-.235)*flat
 return sideOfHit(o,a,angle,radius,back)
}

// Un solo impacto por víctima y cartucho. Conserva el primer rayo de la
// zona que se anuncia (cabeza si la alcanza alguno de los perdigones).
export function addShotHit(hits,gun,o,d,target,zone,distance){
 let hit=hits.get(target)
 if(!hit){
  hit={amount:0,torso:0,energy:0}
  hits.set(target,hit)
 }
 const amount=shotDamage(gun,zone,distance)
 hit.amount+=amount
 if(zone==='torso')hit.torso+=amount
 if(!hit.zone||zone==='head'&&hit.zone!=='head'){
  hit.zone=zone
  if(zone!=='car'&&zone!=='dog'){
   const angle=Math.atan2(d.x,d.z)
   hit.fallHit={zone,angle:Math.round(angle*1000)/1000,side:shotSide(o,target,angle,zone)}
  }
 }
 // El impulso visual depende del arma y del alcance, sin multiplicadores
 // anatómicos. Los perdigones que no alcanzaron a esta víctima no cuentan.
 if(hit.fallHit){
  hit.energy+=zone==='torso'?amount:shotDamage(gun,'torso',distance)
  hit.fallHit.power=Math.min(1,Math.round(100*Math.sqrt(hit.energy/ITEMS.sniper.damage))/100)
 }
}

export function vehicleFallHit(car,target){
 if(!car)return
 const yaw=car.yaw+(car.speed<0?Math.PI:0)
 const angle=Math.atan2(Math.sin(yaw),Math.cos(yaw))
 return {zone:'legs',angle:Math.round(angle*1000)/1000,side:sideOfHit(car,target,angle,1.2),
  power:Math.min(1,(55+Math.round(Math.abs(car.speed)*5))/100)}
}

function hitDistance(o,d,target,radius,height,base=0){
 if(d.x*d.x+d.z*d.z<1e-10)return Infinity
 const x=o.x-target.x,z=o.z-target.z,y=o.y-target.y
 return cylinder(x,y,z,d.x,d.y,d.z,radius,height,base)
}

function cylinder(x,y,z,dx,dy,dz,radius,height,base){
 const A=dx*dx+dz*dz,B=x*dx+z*dz,C=x*x+z*z-radius*radius
 const det=B*B-A*C
 if(det<0)return Infinity
 let near=.02,far=Infinity
 if(A<1e-10){if(C>0)return Infinity}
 else{
  near=Math.max(near,(-B-Math.sqrt(det))/A)
  far=(-B+Math.sqrt(det))/A
 }
 if(Math.abs(dy)<.00001){if(y<base||y>height)return Infinity}
 else{
  const lo=(base-y)/dy,hi=(height-y)/dy
  near=Math.max(near,Math.min(lo,hi));far=Math.min(far,Math.max(lo,hi))
 }
 return near<=far?near:Infinity
}

// La cabeza queda en la vertical de la cámara. Al doblar las rodillas y
// tenderse, el cuerpo se extiende hacia atrás en el eje Z local del jugador.
function lowPlayer(o,d,a,t,limit){
 const s=Math.sin(a.yaw??0),c=Math.cos(a.yaw??0),u=o.x-a.x,v=o.z-a.z
 const x=u*c-v*s,y=o.y-a.y,z=u*s+v*c
 const dx=d.x*c-d.z*s,dz=d.x*s+d.z*c
 const crouch=Math.min(t,1),prone=t-crouch
 const slope=a.backSlope||0
 const blend=(up,low,flat)=>up+(low-up)*crouch+(flat-low)*prone
 // Cilindros de sección elíptica. La misma escala en origen y dirección
 // conserva la distancia en metros al comparar el impacto con la cobertura.
 function part(radius,front,back,base,top){
  const scale=2*radius/(back-front)
  return cylinder(x,y-slope*z,(z-(front+back)/2)*scale,dx,d.y-slope*dz,dz*scale,radius,top,base)
 }
 const neck=eyeHeight(a)-.13
 const head=cylinder(x,y,z,dx,d.y,dz,.19,bodyHeight(a),neck)
 const torso=part(.316,blend(-.316,-.15,.1),blend(.316,.54,.84),
  blend(.86,.38,.015),neck+.2*prone)
 const legs=part(.235,blend(-.235,-.16,.65),blend(.235,.58,proneLength-.06),
  blend(.21,.17,0),blend(.86,.41,.285))
 const feet=part(.235,blend(-.235,-.18,proneLength-.16),blend(.235,.65,proneLength+.16),
  0,blend(.21,.17,.22))
 const distance=Math.min(head,torso,legs,feet)
 if(distance>=limit)return
 // A la misma altura puede quedar la nuca o la espalda. Cuenta el primer contacto.
 const zone=distance===head?'head':distance===torso?'torso':distance===legs?'legs':'feet'
 return {distance,zone}
}
// In car space a shot can hit the bodywork or pass through the windows
// to the driver's seat. Test the roof independently of the bonnet.
function hitCar(o,d,c,limit){
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw),x=o.x-c.x,z=o.z-c.z
 const origins=[x*v-z*s,o.y-c.y,x*s+z*v],dir=[d.x*v-d.z*s,d.y,d.x*s+d.z*v]
 function box(w,h,l,y,z=0,x=0){
  let a=.01,b=limit
  for(let i=0;i<3;i++){
   const r=i===0?w:i===1?h:l,q=origins[i]-(i===0?x:i===1?y:z)
   if(Math.abs(dir[i])<1e-8){if(Math.abs(q)>r)return;continue}
   const lo=(-r-q)/dir[i],hi=(r-q)/dir[i]
   a=Math.max(a,Math.min(lo,hi));b=Math.min(b,Math.max(lo,hi))
   if(a>b)return
  }
  limit=a
 }
 if(c.trailerBody){
  // El cajón está abierto por arriba. Las trozas se apilan de atrás
  // hacia delante en cinco filas de diez por piso, como en el modelo.
  const end=trailerLength/2,width=trailerWidth/2-.19
  box(width,.074,end,.5)
  for(const sign of [-1,1]){
   box(.026,.235,end,.78,0,sign*width)
   box(width,.235,.026,.78,sign*end)
   box(.083,.31,.31,.31,0,sign*(width+.095))
  }
  const pieces=visibleLogs(c.logs),perLayer=stackRows*stackColumns
  const layers=Math.floor(pieces/perLayer),rest=pieces%perLayer
  if(layers)box(.69,.064*layers,1.27,.574+.064*layers)
  for(let row=0;row*stackColumns<rest;row++){
   const count=Math.min(stackColumns,rest-row*stackColumns)
   box(.068*count,.064,.24,.64+.128*layers,(row-2)*.516,count%2?-.068:0)
  }
 }else if(c.montero||c.woodTruck){
  // El techo del turismo normal cortaría los tiros a la altura de los ojos
  // del Montero. Aquí solo la chapa, el techo y los pilares dan cobertura.
  box(.86,.43,1.98,.72,.07)
  box(.84,.055,1.12,1.78,-.71)
  box(.36,.36,.15,1.03,-1.99,.15)
  for(const sign of [-1,1]){
   for(const z of [-1.218,1.218])box(.155,.385,.38,.388,z,.777*sign)
   box(.055,.31,.095,1.44,-.47,.794*sign)
   box(.09,.31,.11,1.44,-1.76,.75*sign)
  }
  // Los montantes delanteros siguen la inclinación del parabrisas.
  origins[2]+=.68*(origins[1]-1.44)
  dir[2]+=.68*dir[1]
  for(const sign of [-1,1])box(.054,.31,.064,1.44,.565,.81*sign)
 }else if(c.vespino){
  // Ruedas, bastidor, sillín y manillar. La moto no sirve de techo
  // ni protege al conductor a la altura de las ventanillas de un coche.
  box(.065,.275,.27,.294,-.55)
  box(.065,.275,.27,.294,.55)
  box(.14,.155,.39,.39,-.06)
  box(.137,.14,.215,.655,-.25)
  box(.07,.28,.065,.715,.435)
  box(.33,.045,.052,1.005,.435)
 }else if(c.mower){
  // Open seat. The deck, engine and rear basket stop shots independently.
  box(.81,.125,.36,.19)
  box(.55,.28,.8,.39)
  box(.33,.22,.38,.76,.67)
  box(.49,.29,.26,.68,-.96)
 }else if(c.mini){
  // Orugas, bloque motor, techo de seguridad y pala. Los laterales de
  // la cabina están abiertos y las alpacas suben al recoger el forraje.
  box(.77,.31,1.08,.35,-.21)
  box(.64,.27,.68,.86,-.26)
  box(.68,.4,.36,.91,-1.07)
  box(.57,.065,.63,2.18,-.21)
  box(.8,.275,.35,c.fill?1.09:.43,c.fill?1.42:1.23)
  if(c.fill)box(.72,.34,.25,1.29,1.46)
 }else if(c.pickup){
  // La carga es decorativa. Las balas atraviesan la caja abierta por
  // encima de los laterales y llegan al conductor por las ventanillas.
  box(.96,.43,2.24,.57)
  box(.96,.16,1.03,1.16,-1.23)
  box(.92,.10,1.18,1.08,.96)
  box(.85,.055,.65,1.85,.35)
 }else{
  box(.92,.43,2.1,.54);box(.78,.055,1.08,1.48)
 }
 if(c.woodTruck)return hitCar(o,d,{...trailerPoint(c),yaw:c.trailerYaw??c.yaw,trailerBody:true,logs:c.logs??0},limit)
 return limit
}

// Offsets from the seated heads in the four vehicle models, in local +Z.
const cabinZ=[-.26,-.33,-.49,-.29],cabinY=[1.18,1.17,1.08,1.23]
function vehicleSeat(a,torso=false){
 const c=a.vehicle
 if(c.montero||c.woodTruck)return monteroSeat(c,a.copilot,torso)
 const s=Math.sin(c.yaw),v=Math.cos(c.yaw),type=c.seed%4,z=cabinZ[type]
 if(c.vespino){
  // En las curvas la cabeza puede desplazarse 34 cm. Estimar la
  // inclinación del modelo a partir del giro de la horquilla y la marcha.
  const lateral=(c.speed||0)**2*Math.tan(c.steer||0)/1.1
  const lean=4.7*Math.max(-.046,Math.min(.046,lateral*.008))
  const dx=1.61*Math.sin(lean)
  return {x:c.x-.13*s+dx*v,y:c.y+1.61*Math.cos(lean),z:c.z-.13*v-dx*s}
 }
 if(c.mower)return {x:c.x-.34*s,y:c.y+1.57,z:c.z-.34*v}
 if(c.mini)return {x:c.x-.44*s,y:c.y+1.84,z:c.z-.44*v}
 if(c.pickup)return {x:c.x+.375*v+.16*s,y:c.y+1.48,z:c.z+.16*v-.375*s}
 return {x:c.x+.35*v+z*s,y:c.y+cabinY[type],z:c.z+z*v-.35*s}
}

// Compare all intersections before applying damage. A wall, bonnet, or
// nearer target must stop even a headshot that lines up behind it.
export function traceShot(o,d,limit,actors,cars,dogs=[]){
 let distance=limit,target=null,zone=null
 function bodywork(c){
  const t=hitCar(o,d,c,distance)
  if(t>=distance)return
  distance=t
  target=c.destroyed?null:c
  zone=target?'car':null
 }
 for(const c of cars){
  if((c.x-o.x)**2+(c.z-o.z)**2<(distance+(c.woodTruck?7:2.5))**2)bodywork(c)
 }
 for(const a of actors){
  if(a.dead||(a.x-o.x)**2+(a.z-o.z)**2>(distance+2.5)**2)continue
  if(a.car){
   bodywork(a)
   continue
  }
  if(a.vehicle){
   const seat=vehicleSeat(a)
   const head=hitDistance(o,d,seat,.18,.16,-.13)
   // El copiloto solo sobresale por encima del borde de la puerta.
   const torso=a.copilot?hitDistance(o,d,vehicleSeat(a,true),.28,-.13,-.31):hitDistance(o,d,seat,.28,-.13,-.65)
   const legs=a.vehicle.vespino?hitDistance(o,d,a.vehicle,.28,.96,.35):Infinity
   const t=Math.min(head,torso,legs)
   if(t<distance){distance=t;target=a;zone=t===head?'head':t===legs?'legs':'torso'}
   continue
  }
  if(a.pedal||a.fishing?.kind==='angling'||a.fishing?.boardedAt!=null){
   // El estado indica el centro del hidropedal. Pasamos el rayo al
   // asiento de cada ocupante, que gira con la barca y mira a proa.
   const s=Math.sin(a.yaw+Math.PI),c=Math.cos(a.yaw+Math.PI),u=o.x-a.x,v=o.z-a.z
   const x=u*c-v*s-pedalSeatX(a.pedal??a.fishing),y=o.y-a.y-pilot.y,z=u*s+v*c-pilot.z
   const dx=d.x*c-d.z*s,dz=d.x*s+d.z*c
   const head=cylinder(x,y,z-.13,dx,d.y,dz,.19,1.04,.73)
   const torso=cylinder(x,y,z-.04,dx,d.y,dz,.28,.73,0)
   const legs=cylinder(x,y,z-.38,dx,d.y,dz,.215,.34,-.34)
   const t=Math.min(head,torso,legs)
   if(t<distance){distance=t;target=a;zone=t===head?'head':t===legs?'legs':'torso'}
   continue
  }
  const pose=posture(a)
  if(pose>0){
   const hit=lowPlayer(o,d,a,pose,distance)
   if(hit){distance=hit.distance;target=a;zone=hit.zone}
   continue
  }
  const head=hitDistance(o,d,a,.19,PLAYER_HEIGHT,1.49)
  const torso=hitDistance(o,d,a,.316,1.49,.86)
  const legs=hitDistance(o,d,a,.235,.86)
  const entry=Math.min(head,torso,legs)
  if(entry>=distance)continue
  // Keep the first contact for cover and ordering. Classify at the
  // closest point to the body's axis: up close, a ray aimed at a shoe
  // can enter the front of the broad collision volume at waist height.
  const axis=((a.x-o.x)*d.x+(a.z-o.z)*d.z)/(d.x*d.x+d.z*d.z)
  const height=o.y+Math.min(distance,Math.max(entry,axis))*d.y-a.y
  if(height>=1.49&&head<distance)zone='head'
  else if(height>=.86&&height<1.49&&torso<distance)zone='torso'
  else if(height<.86&&legs<distance)zone=height<.21?'feet':'legs'
  else zone=entry===head?'head':entry===torso?'torso':'legs'
  distance=entry;target=a
 }
 for(const dog of dogs){
  const t=hitDistance(o,d,dog,.42,.94)
  if(t<distance){distance=t;target=dog;zone='dog'}
 }
 return {target,distance,zone}
}
