import {blocked,clamp,mix} from '../world.js'
import {walkingY} from '../walking.js'
import {grate,lip,point,local,dx,dz} from './rejaZapateros.js'
import {openEdges,roofY} from './tejadoZapateros.js'

export function roofJump(p,from,occupied){
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw)
 const launch=p.deck??null
 const common={climb:true,roof:true,from,launch,yaw:p.yaw,elapsed:0,startX:p.x,startZ:p.z}
 if(launch===lip.top){
  // Solo los dos aleros exteriores dan a la calle. Desde el centro o
  // mirando hacia una medianera, saltar no cambia la cubierta de apoyo.
  let edge,best=.56
  for(const side of openEdges){
   const facing=s*side.dz-c*side.dx
   if(facing>best&&side.gap(p.x,p.z)>=-1.12){edge=side;best=facing}
  }
  if(!edge)return
  const u=clamp(edge.along(p.x,p.z),.66,edge.length-.66)
  const [endX,endZ]=edge.point(u,1.18)
  if(blocked(endX,endZ,.328)||occupied?.(endX,endZ,null))return
  const [x,z]=edge.point(u,lip.depth)
  return {...common,endX,endZ,x,z,nx:-edge.dz,nz:edge.dx,top:lip.top,
   to:walkingY(endX,endZ),target:null,duration:.96}
 }
 const [u,d]=local(p.x,p.z)
 if(launch!=null||d<.29||d>1.3||Math.abs(u-grate.u)>.75||
    -dz*s+dx*c<.82||Math.abs(p.pitch)>1.18)return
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
