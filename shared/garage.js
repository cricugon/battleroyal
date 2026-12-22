import {garageFront,garagePoint,laneEdge,uv} from './tunnelPlan.js'
import {road} from './tunnel.js'
import {clamp} from '../world.js'

export const counterY=road(16,laneEdge(16,1)-.56)+1.08
export const terraceY=garageFront.top[0]
export const garageDeck=y=>y===counterY||y===terraceY
const [[a,b],[A,B]]=garageFront.pts,len=Math.hypot(A-a,B-b)
const inwardX=(b-B)/len,inwardZ=(A-a)/len

// Las dos superficies están dentro de obstáculos sólidos vistos en planta.
// Sólo una trepada completada da acceso a sus cotas de apoyo.
export function onGarage(y,x,z){
 const [u,v]=uv(x,z),d=v-laneEdge(u,1)
 if(y===counterY)return u>=14.91&&u<=16.61&&d>=-.95&&d<=-.63
 return u>=14.48&&u<=17.52&&d>=.43&&d<=3.84
}

export function garageJump(p,from,occupied){
 if(p.x< -61||p.x> -51||p.z< -981||p.z> -971)return
 const [u,v]=uv(p.x,p.z),d=v-laneEdge(u,1)
 const toward=-Math.sin(p.yaw)*inwardX-Math.cos(p.yaw)*inwardZ
 const bar=p.deck===counterY,roof=p.deck===terraceY
 const down=roof||bar&&toward<-.35
 if(roof&&(d>1.55||toward>-.35))return
 if(!roof&&!bar&&(p.deck!=null||u<14.42||u>17.61||d< -2.46||d> -1.03||toward<.38))return
 // El grifo queda en el extremo de u creciente. Desde la calle se centra
 // la pisada sobre la parte libre de la encimera sin mover la cámara.
 const U=clamp(u,15.08,16.51)
 const D=down?-2.12:bar?.81:-.69
 const target=down?null:bar?terraceY:counterY
 const to=target??road(U,laneEdge(U,1)+D)
 const [X,,Z]=garagePoint(U,D,to)
 if(occupied?.(X,Z,to))return
 const dx=X-p.x,dz=Z-p.z,L=Math.hypot(dx,dz)
 const edge=roof||bar&&!down?0:-1.04
 const t=(edge-d)/(D-d)
 const top=edge===0?terraceY+.87:counterY
 return {x:p.x+t*dx,z:p.z+t*dz,nx:dx/L,nz:dz/L,start:L*t,end:L*(1-t),
  from,to,top,yaw:p.yaw,turn:0,elapsed:0,duration:roof?.98:bar&&!down?1.06:.68,
  garage:true,launch:p.deck??null,target}
}

export function landingHint(deck){
 if(deck===counterY)return 'Vuelve a saltar hacia el portón para subir al tejadillo'
 if(deck===terraceY)return 'Para bajar, acércate a la barandilla y salta mirando a la calle'
}

// Misma caja de la encimera y del panel frontal para dibujo y proyectiles.
export const counterTop=[-1.32,1.32,-.05,0,.13,1.04]
export const counterBody=[-1.27,1.27,-.765,-.05,.17,.978]
export const counterPoint=(x,h,d)=>garagePoint(16-x,-d,counterY+h)
export function boxPanels(point,[l,r,h,H,b,f],panel,kind){
 const A=point(l,h,f),B=point(r,h,f),C=point(r,H,f),D=point(l,H,f)
 const E=point(l,h,b),F=point(r,h,b),G=point(r,H,b),J=point(l,H,b)
 for(const pts of [[A,B,C,D],[F,E,J,G],[D,C,G,J],[A,E,F,B],[E,A,D,J],[B,F,G,C]])panel(pts,kind)
}

// Muretes de obra y remates de piedra en los tres lados sin salida.
export function parapets(panel){
 const point=(u,h,d)=>garagePoint(u,d,terraceY+h)
 for(const [a,b,c,d] of [[14,14.17,0,4.35],[17.83,18,0,4.35],[14.17,17.83,4.18,4.35]]){
  boxPanels(point,[a,b,-.04,1.17,c,d],panel,'lime')
  boxPanels(point,[a-.024,b+.024,1.17,1.246,c-.025,d+.025],panel,'cap')
 }
}
