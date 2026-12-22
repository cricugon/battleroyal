import {blocked,clamp,mix} from '../world.js'
import {walkingY} from '../walking.js'
import {grate,lip,point,local,dx,dz} from './rejaZapateros.js'
import {openEdges,roofY} from './tejadoZapateros.js'
import {correosDeck,correosFronts,streetEdges,withinCorreos,correosY} from './tejadosCorreos.js'

export const nearCorreos=p=>p.x>105&&p.x<111&&p.z> -919&&p.z< -898

export function roofJump(p,from,occupied){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const launch=p.deck??null
 const common={climb:true,roof:true,from,launch,yaw:p.yaw,elapsed:0,startX:p.x,startZ:p.z}
 if(launch===lip.top||launch===correosDeck){
  // Desde el centro o mirando hacia una medianera, el salto normal
  // conserva la cubierta. Solo se puede desembarcar en la vía pública.
  let edge,best=.56
  for(const side of launch===correosDeck?streetEdges:openEdges){
   const facing=s*side.dz-c*side.dx
   if(facing>best&&side.gap(p.x,p.z)>=-1.12){edge=side;best=facing}
  }
  if(!edge)return
  const u=clamp(edge.along(p.x,p.z),.66,edge.length-.66)
  const [endX,endZ]=edge.point(u,1.18)
  if(blocked(endX,endZ,.328)||occupied?.(endX,endZ,null))return
  const [x,z]=edge.point(u,lip.depth)
  const top=launch===correosDeck?correosY(...edge.point(u,0)):lip.top
  return {...common,endX,endZ,x,z,nx:-edge.dz,nz:edge.dx,top,
   to:walkingY(endX,endZ),target:null,duration:.96}
 }
 if(launch!=null||Math.abs(p.pitch)>1.18)return
 // Al subir se busca el alero que se esté mirando, sin exigir un punto
 // concreto en la fachada. Dejar sitio a ambas manos en las esquinas.
 if(nearCorreos(p)){
  for(const side of correosFronts){
   const gap=side.gap(p.x,p.z),u=side.along(p.x,p.z)
   if(gap<.29||gap>1.36||u<-.14||u>side.length+.14||-side.dz*s+side.dx*c<.74)continue
   const grip=clamp(u,.82,side.length-.64)
   const [endX,endZ]=side.point(grip,-.88),to=correosY(endX,endZ)
   if(!withinCorreos(endX,endZ)||occupied?.(endX,endZ,to))return
   const [x,z]=side.point(grip,.21),turn=Math.atan2(-side.dz,side.dx)-p.yaw
   return {...common,correos:true,endX,endZ,x,z,nx:side.dz,nz:-side.dx,top:side.top,
    turn:Math.atan2(Math.sin(turn),Math.cos(turn)),to,target:correosDeck,duration:1.42}
  }
  return
 }
 const [u,d]=local(p.x,p.z)
 if(d<.29||d>1.3||Math.abs(u-grate.u)>.75||-dz*s+dx*c<.82)return
 const [endX,,endZ]=point(grate.u,0,-.88),to=roofY(endX,endZ)
 if(occupied?.(endX,endZ,to))return
 const [x,,z]=point(grate.u,0,grate.depth)
 const turn=Math.atan2(-dz,dx)-p.yaw
 return {...common,grille:true,endX,endZ,x,z,nx:dz,nz:-dx,top:grate.top,
  turn:Math.atan2(Math.sin(turn),Math.cos(turn)),to,target:lip.top,duration:1.86}
}

function ease(t,a,b){
 const u=clamp((t-a)/(b-a))
 return u*u*(3-2*u)
}

export function advanceRoof(p,v,t){
 if(v.correos){
  const hold=ease(t,0,.22),pass=ease(t,.7,1)
  p.x=mix(mix(v.startX,v.x-v.nx*.5,hold),v.endX,pass)
  p.z=mix(mix(v.startZ,v.z-v.nz*.5,hold),v.endZ,pass)
  p.yaw=v.yaw+v.turn*hold
  // Impulso, tirón de brazos y apoyo de la rodilla antes de pisar la teja.
  const jump=1-(1-clamp(t/.28))**2
  p.y=mix(v.from,v.top-1.78,jump)+.98*ease(t,.28,.6)+
   .98*ease(t,.55,.82)+(v.to-v.top-.18)*ease(t,.82,1)
  return
 }
 if(!v.grille){
  const f=ease(t,0,.91),fall=clamp((t-.36)/.64)
  p.x=mix(v.startX,v.endX,f);p.z=mix(v.startZ,v.endZ,f)
  p.y=mix(v.from+.34*Math.sin(Math.PI*clamp(t/.72)),v.to,fall*fall)
  return
 }
 // Centrar el cuerpo en la ventana antes de sujetar el hierro. El
 // segundo tirón lleva los pies por encima de las tejas antes de entrar.
 const hold=ease(t,0,.16),pass=ease(t,.73,1)
 const gap=.48+(lip.depth-grate.depth)*ease(t,.35,.55)
 p.x=mix(mix(v.startX,v.x-v.nx*gap,hold),v.endX,pass)
 p.z=mix(mix(v.startZ,v.z-v.nz*gap,hold),v.endZ,pass)
 p.yaw=v.yaw+v.turn*hold
 const jump=1-(1-clamp(t/.29))**2
 p.y=mix(v.from,grate.top-1.71,jump)+.64*ease(t,.24,.54)+
  2*ease(t,.49,.9)-(grate.top+.93-v.to)*ease(t,.9,1)
}
