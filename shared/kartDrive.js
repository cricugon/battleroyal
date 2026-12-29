import {practice} from './cubillo.js'

// Ejes 66, 21, 43, 25, 46, 22, 23, 40 y 67 de data.json. Perfil medido sobre el
// relieve de Robledo (x,z,semiancho,cota,pendiente hacia la derecha).
// Las curvas se retranquean donde el eje municipal roza las fachadas.
// Esta tabla permite verificar una vuelta sin cargar Three ni recalcular
// el mapa por fotograma. El origen está al pie de la fuente de Correos.
const townLine=[
 [98.27,-838.7,2.4,38.797,0.095],
 [99.07,-842.19,2.25,38.744,0.099],
 [100.6,-850.12,2.05,38.555,0.094],
 [101.85,-858.3,1.66,38.272,0.093],
 [102.61,-864.3,1.26,38.057,0.095],
 [103.19,-868,1.14,37.94,0.095],
 [103.17,-874.55,1.3,37.659,0.101],
 [103.87,-877.21,1.32,37.621,0.108],
 [104.6,-880.35,1.43,37.572,0.107],
 [104.2,-885.85,2.06,37.28,0.116],
 [104.62,-889.43,2.11,37.127,0.134],
 [107.91,-898.2,1.65,36.845,0.143],
 [110.37,-905.13,1.8,36.399,0.092],
 [110.96,-915.72,1.83,35.712,0.066],
 [112.36,-926.71,2.2,35.229,0.057],
 [113.47,-936.65,2.2,34.699,0.053],
 [114.58,-946.59,2.69,33.975,0.051],
 [116.26,-956.48,2.4,33.245,0.042],
 [118.285,-969.43,2.05,32.381,0.038],
 [120.31,-982.38,2.05,31.851,0.008],
 [121.65,-991.475,2.19,31.438,0.017],
 [122.99,-1000.57,2.4,30.727,0.036],
 [123.25,-1005.15,3.21,30.327,0.023],
 [122.88,-1007.7,3.43,30.13,-0.007],
 [121.5,-1009.64,3.57,29.957,-0.043],
 [118.91,-1010.86,2.81,29.806,-0.046],
 [111.11,-1013.3,2.2,29.304,-0.035],
 [105.52,-1015.29,2.89,28.875,-0.023],
 [101.47,-1017.79,2.61,28.536,-0.015],
 [97.51,-1021.21,1.99,28.186,-0.009],
 [95.65,-1024.3,2.42,27.952,0.003],
 [87.45,-1037.98,3.05,26.958,-0.002],
 [83.48,-1043.78,3.28,26.445,-0.004],
 [81.24,-1044.61,2.56,26.279,-0.068],
 [77.93,-1043.18,2.28,26.164,-0.095],
 [73.95,-1039.13,2.1,26.126,-0.122],
 [70.25,-1034.61,2.1,26.166,-0.124],
 [58.41,-1024.06,2.15,26.25,-0.156],
 [52.03,-1018.37,2,26.519,-0.155],
 [45.33,-1013.37,2.24,26.731,-0.133],
 [41.81,-1009.52,1.84,26.88,-0.114],
 [38.24,-1005.77,1.58,26.924,-0.089],
 [27.87,-993.08,1.46,26.892,-0.057],
 [24.44,-987.99,1.96,26.845,-0.068],
 [21.64,-981.52,1.96,26.899,-0.059],
 [15.24,-970.115,1.8,26.876,-0.042],
 [8.84,-958.71,1.8,27.047,-0.029],
 // Cruce con Mayor. Seguir por Huertas hasta la curva de Barcelona.
 [4.95,-952.88,1.71,27.129,-0.03],
 [1.31,-947.6,1.99,27.286,-0.026],
 [-0.8,-942.72,2.52,27.535,-0.021],
 [-2.65,-940.13,2.68,27.715,-0.039],
 [-6.3,-938.78,2.03,27.867,-0.05],
 [-9,-937.8,1.59,27.983,-0.049],
 [-12,-937.11,1.46,28.071,-0.048],
 [-13.45,-936.71,1.46,28.113,-0.046],
 [-22,-934.1,1.5,28.339,-0.056],
 [-29,-931.91,1.5,28.553,-0.059],
 [-35.75,-929.54,1.41,28.743,-0.061],
 [-40.7,-927.99,1.17,28.797,-0.06],
 [-43.37,-926.92,1.28,28.823,-0.057],
 [-44.86,-925.18,1.9,28.911,-0.031],
 // Barcelona y vuelta por la derecha de la rotonda de la plaza.
 [-44.87,-922.92,2.12,29.046,0.011],
 [-42.86,-920.43,2.2,29.212,0.032],
 [-40.69,-917.78,1.72,29.402,0.027],
 [-37.47,-910.02,1.9,29.969,0.022],
 [-34.45,-902.25,1.9,30.489,0.018],
 [-33.52,-898.5,2,30.727,-0.003],
 [-34.2,-895.8,2,30.884,-0.029],
 [-38.85,-891.05,2.45,31.202,-0.033],
 [-41.5,-888,2.65,31.455,-0.008],
 [-41.7,-885,2.65,31.678,0.04],
 [-40.1,-881.9,2.65,31.863,0.068],
 [-37.1,-879.96,2.6,31.956,0.073],
 [-33.4,-879.5,2.3,31.969,0.076],
 [-27.8,-880.3,1.9,31.962,0.086],
 [-21.7,-881.4,1.8,31.954,0.086],
 // Zapateros y giro a la derecha para subir Mayor hasta la fuente.
 [-17,-882.33,2,31.9,0.081],
 [-13,-884.1,2.1,31.748,0.073],
 [-8,-885.6,2.6,31.612,0.065],
 [-2,-889.19,2.4,31.363,0.051],
 [5,-893.73,2.15,31.156,0.035],
 [10,-896.7,1.75,31.029,0.021],
 [17,-900.3,1.63,30.699,0.036],
 [22.3,-903.03,1.55,30.382,0.054],
 [24.5,-904,1.63,30.279,0.062],
 [26.1,-904.13,1.94,30.273,0.062],
 [27.8,-903.2,2.02,30.356,0.047],
 [30.36,-900.46,2,30.569,0.033],
 [35,-895.59,2.03,31.028,0.033],
 [40.3,-889.52,2.03,31.654,0.035],
 [50.35,-878.735,2.03,32.915,0.019],
 [60.4,-867.95,2.44,34.185,0.014],
 [63.61,-865.63,1.8,34.538,0.031],
 [66.51,-864.31,1.55,34.821,0.005],
 [69.68,-860.58,1.88,35.292,-0.016],
 [74.2,-854.37,2.48,36.004,-0.012],
 [88.1,-838.86,2.53,37.874,-0.03],
 [91.84,-834.47,2.14,38.425,-0.025],
 [93.32,-833.18,1.85,38.639,0.008],
 [95.12,-832.94,1.83,38.783,0.062],
 [96.53,-834.03,1.97,38.83,0.09],
 [97.46,-835.95,2.31,38.826,0.092]
]

// Dos horquillas y una ese. Se conserva libre una franja alrededor del
// circuito de conos para caminar entre la nave y el aparcamiento.
const trialLine=[
 [0,15],[17,15],[25,14.4],[30.4,11.7],[33,6],[33,-5],[30.7,-11.2],[25,-14.5],
 [18,-15],[13,-13.7],[7,-9],[-1,-6.8],[-8,-9],[-15,-14.2],[-23,-15],
 [-29,-12.6],[-32.4,-7.2],[-33,0],[-32.3,7.3],[-28.8,12.4],[-23,14.6],[-15,15]
].map(([x,z])=>[practice.x+x,practice.z+z,3.8,0,0])

const {sin,cos,hypot,atan2,abs,min,max,sqrt,sign,PI}=Math
const TAU=2*PI
const clip=(n,a,b)=>max(a,min(b,n))
const mix=(a,b,t)=>a+(b-a)*t
const wrap=a=>a>PI?a-TAU:a< -PI?a+TAU:a
const diff=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])

// Curva de Hermite con tangentes unitarias. Muestras a menos de un metro
// para que una proyección local nunca salte al otro lado de una horquilla.
function track(id,knots,width,gateCount){
 const points=[],n=knots.length
 const tangent=(a,b,c,k)=>((c[k]-b[k])/diff(b,c)+(b[k]-a[k])/diff(a,b))*.5
 for(let i=0;i<n;i++){
  const a=knots[(i+n-1)%n],b=knots[i],c=knots[(i+1)%n],d=knots[(i+2)%n]
  const len=diff(b,c),steps=Math.ceil(len/.85)
  for(let j=0;j<steps;j++){
   const t=j/steps,q=t*t*(3-2*t)
   const coord=k=>mix(b[k],c[k],q)+len*t*(1-t)*((1-t)*tangent(a,b,c,k)-t*tangent(b,c,d,k))
   points.push({x:coord(0),z:coord(1),y:coord(3),half:mix(b[2],c[2],t),bank:mix(b[4],c[4],t)})
  }
 }
 let length=0
 for(const [i,p] of points.entries()){
  const b=points[(i+1)%points.length],dx=b.x-p.x,dz=b.z-p.z
  const l=hypot(dx,dz)
  Object.assign(p,{s:length,len:l,dx:dx/l,dz:dz/l,slope:(b.y-p.y)/l})
  length+=l
 }
 for(const [i,p] of points.entries()){
  const a=points[(i+points.length-1)%points.length]
  p.yaw=atan2(-p.dx-a.dx,-p.dz-a.dz)
 }
 const gates=Array.from({length:gateCount},(_,i)=>points.find(p=>p.s>=length*i/gateCount))
 return {id,points,gates,width,length}
}
export const tracks={
 town:track('town',townLine,5,20),
 trial:track('trial',trialLine,7.6,8)
}
export const driveHz=60

// Una muestra por paso, también para los gatillos analógicos. Los ocho
// bits altos conservan cero exacto y los extremos de dirección.
export function packDrive(throttle=0,steer=0,brake=0){
 return Math.round(clip(throttle,0,1)*15)|(Math.round(clip(brake,0,1)*15)<<4)|
  ((Math.round(clip(steer,-1,1)*127)&255)<<8)
}

export function resetKart(track=tracks.town){
 const {x,y,z,yaw,slope,bank}=track.points[0]
 return {x,y,z,yaw,pitch:Math.atan(slope),roll:Math.atan(bank),speed:0,steer:0,
  slip:0,side:0,spin:0,wheelspin:0,gas:0,crash:0,distance:0,index:0,offset:0,
  lap:0,next:1,elapsedMs:0,lastMs:0,wrongWay:false,ticks:0,startMs:0,progress:0}
}

// Modelo de bicicleta de dos ejes. La aceleración consume parte del agarre
// de las ruedas traseras. Un pisotón genera patinaje, incluso con un kart
// de serie. El deslizamiento lateral se conserva al girar el chasis.
function chassis(k,stats,throttle,brake){
 const power=stats.accel??1,grip=stats.grip??1,stability=stats.stability??1
 const top=76/3.6*(stats.speed??1),reverse=brake>0&&k.speed<.18&&!throttle
 const v=k.speed,u=k.side,w=k.spin,dt=1/(driveHz*2),speed=abs(v)
 const drive=reverse?-3.2*brake:throttle*6.2*power
 const drag=.37+(6.2*power-.37)*(v/top)**2
 const braking=reverse?0:(v<0?throttle:brake)*11.5*(stats.brake??1)
 const long=drive-sign(v)*min(speed/dt,drag+braking)-9.8*sin(k.pitch)*min(speed,1)
 const delta=k.steer*(stats.turn??1)*.605/(1+(speed/10.5)**1.85)
 const denom=max(2.5,speed)
 const front=(v*delta-u-.61*w)/denom
 const rear=(.55*w-u)/denom
 const load=clip(long*.027,-.17,.16)
 const budget=clip((abs(drive)*.107+k.wheelspin*.38)/grip,0,.967)
 const f=grip*(.48-load)*12.6*sqrt(1-.42*brake*brake)
 const r=grip*(.52+load)*12.6*sqrt(1-budget*budget)
 const frontForce=f*Math.tanh(front*8)
 const rearForce=r*Math.tanh(rear*9*stability)
 const rate=(.61*frontForce-.55*rearForce)/.375-w*(.85*stability+.8)
 k.spin=clip(w+rate*dt,-3.9,3.9)
 const angle=(k.spin+w)*.5*dt
 k.yaw=wrap(k.yaw-angle)
 const a=v+(long-frontForce*sin(delta))*dt,b=u+(frontForce*cos(delta)+rearForce)*dt
 k.speed=clip(a*cos(angle)+b*sin(angle),-4.1,top*1.08)
 k.side=b*cos(angle)-a*sin(angle)
 const c=cos(k.yaw),s=sin(k.yaw)
 k.x+=(-s*k.speed+c*k.side)*dt
 k.z+=(-c*k.speed-s*k.side)*dt
}

export function constrain(k,track,contact=false){
 const points=track.points,n=points.length
 let best=Infinity,index=k.index,t=0
 for(let i=-4;i<=4;i++){
  const j=(k.index+i+n)%n,p=points[j]
  const x=k.x-p.x,z=k.z-p.z,d=clip(x*p.dx+z*p.dz,0,p.len)
  const sq=(x-p.dx*d)**2+(z-p.dz*d)**2
  if(sq<best){best=sq;index=j;t=d/p.len}
 }
 const a=points[index],b=points[(index+1)%n]
 const x=mix(a.x,b.x,t),z=mix(a.z,b.z,t)
 const yaw=a.yaw+wrap(b.yaw-a.yaw)*t,c=cos(yaw),s=sin(yaw)
 const diff=wrap(k.yaw-yaw)
 const side=(k.x-x)*c-(k.z-z)*s
 const maxSide=mix(a.half,b.half,t)-.76-.18*abs(sin(diff))
 const offset=clip(side,-maxSide,maxSide)
 if(side!==offset){
  // Quitamos la componente normal contra la valla. Un roce deja avanzar
  // a lo largo del guardarraíl, un impacto frontal obliga a maniobrar.
  const dot=cos(diff),lat=-sin(diff),out=sign(side)
  const impact=max(0,(k.speed*lat+k.side*dot)*out)
  k.x+=(offset-side)*c
  k.z-=(offset-side)*s
  // En las iteraciones de contacto se proyecta el impulso sobre la
  // valla. El rozamiento y la ayuda al volante se aplican una vez al
  // conducir, no en cada corrección de la posición de los pilotos.
  k.speed=(k.speed-1.11*lat*impact*out)*(contact?1:.983)
  k.side=(k.side-1.11*dot*impact*out)*(contact?1:.92)
  if(!contact)k.spin*=.7
  // La defensa ayuda a enderezar el morro solo si se gira para salir.
  // Sin corregir, el kart apoyado en la valla no se conduce solo.
  if(impact>0&&dot<.86&&abs(k.speed)<.35&&abs(k.side)<.35&&k.steer*out>=-.05)k.speed=k.side=k.spin=0
  if(!contact&&impact>0&&dot>.64&&k.speed>0&&k.steer*out<-.03)k.yaw=wrap(k.yaw-diff*.048)
  k.crash=max(k.crash,impact)
 }
 const bank=mix(a.bank,b.bank,t)
 k.y=mix(a.y,b.y,t)+bank*offset
 k.pitch=Math.atan(a.slope*cos(diff)-bank*sin(diff))
 k.roll=Math.atan(a.slope*sin(diff)+bank*cos(diff))
 k.offset=offset
 k.index=index
 return (a.s+t*a.len)%track.length
}

// El cronómetro se interpola en el plano de meta, sin redondear las
// vueltas a fotogramas. Retroceder por meta no completa una vuelta.
export function driveKart(k,track,stats,input){
 const gas=(input&15)/15,brake=((input>>4)&15)/15
 const steer=clip(((input<<16)>>24)/127,-1,1)
 k.steer+=clip(steer-k.steer,-.102,.102)
 k.crash=0
 k.wheelspin=max(k.wheelspin*.963,(gas-k.gas)*min(1,abs(k.speed)/2+.34))
 k.gas=gas
 chassis(k,stats,gas,brake)
 chassis(k,stats,gas,brake)
 k.slip=atan2(k.side,max(1.4,abs(k.speed)))
 const distance=constrain(k,track)
 let delta=distance-k.distance
 const {length,gates}=track
 if(delta>length*.5)delta-=length
 if(delta< -length*.5)delta+=length
 k.distance=distance
 k.progress+=delta
 k.wrongWay=delta<-.018
 const time=++k.ticks*1000/driveHz
 k.elapsedMs=Math.round(time-k.startMs)
 if(k.next<gates.length&&k.progress>=gates[k.next].s)k.next++
 if(k.progress<length||k.next!==gates.length||delta<=0)return 0
 const crossing=time-(k.progress-length)/delta*1000/driveHz
 k.lastMs=Math.round(crossing-k.startMs)
 k.startMs=crossing
 k.elapsedMs=Math.round(time-crossing)
 k.progress-=length
 k.lap++
 k.next=1
 return k.lastMs
}
