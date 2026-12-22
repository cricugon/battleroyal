import {clamp,mix} from '../world.js'
import {walkingY} from '../walking.js'
import {garageDeck,onGarage,garageJump,landingHint as garageHint} from './garage.js'
import {drum,drumX,drumZ,point,dx,dz,local,balconyY,railingY,wing} from './balconZapateros.js'
import {lip} from './rejaZapateros.js'
import {withinRoof} from './tejadoZapateros.js'
import {correosDeck,withinCorreos} from './tejadosCorreos.js'

export const onLedge=y=>garageDeck(y)||y===drum.top||y===balconyY||y===lip.top||y===correosDeck
export function withinLedge(y,x,z){
 if(garageDeck(y))return onGarage(y,x,z)
 if(y===lip.top)return withinRoof(x,z)
 if(y===correosDeck)return withinCorreos(x,z)
 if(y===drum.top)return (x-drumX)**2+(z-drumZ)**2<.072**2
 const [u,d]=local(x,z)
 // Junto a la barandilla se puede rodear la esquina de la medianera.
 const minDepth=clamp(.34-1.4*(u-.35),-.23,.34)
 return u>=wing+.35&&u<=2.79&&d>=minDepth&&d<=.59
}

export function landingHint(deck){
 if(deck===correosDeck)return 'Para bajar, salta desde el borde hacia Correos o el callejón'
 if(deck===lip.top)return 'Para bajar, salta desde el borde mirando hacia la calle'
 if(deck===drum.top)return 'Vuelve a saltar hacia la fachada para subir al balcón'
 if(deck===balconyY)return 'Para bajar del balcón, salta mirando a la calle'
 return garageHint(deck)
}

export function ledgeJump(p,from,occupied){
 if(p.tunnel||garageDeck(p.deck))return garageJump(p,from,occupied)
 const [u,d]=local(p.x,p.z)
 const barrel=p.deck===drum.top,balcony=p.deck===balconyY
 const outward=Math.sin(p.yaw)*dz-Math.cos(p.yaw)*dx
 if(balcony&&outward<.42)return
 if(!balcony&&!barrel){
  const dist=Math.hypot(p.x-drumX,p.z-drumZ)
  const facing=(p.x-drumX)*Math.sin(p.yaw)+(p.z-drumZ)*Math.cos(p.yaw)
  if(p.deck!=null||dist>1.36||facing<.46*dist||d<.26||outward>.36)return
 }
 const down=balcony||barrel&&outward>.42
 const U=balcony?clamp(u,1.04,2.7):barrel&&!down?1.31:drum.u
 const D=down?1.54:barrel?.11:drum.d
 const target=down?null:barrel?balconyY:drum.top
 const [X,,Z]=point(U,0,D),to=target??walkingY(X,Z)
 // En la calzada comprueba también coches, tráfico y peatones.
 if(occupied?.(X,Z,target))return
 const overRail=balcony||barrel&&!down
 const sign=down?1:-1
 const [x,,z]=point(U,0,overRail?.93:drum.d+drum.r)
 return {climb:true,balcony:true,overRail,x,z,nx:-dz*sign,nz:dx*sign,
  startX:p.x,startZ:p.z,endX:X,endZ:Z,
  from,to,top:overRail?railingY:drum.top,yaw:p.yaw,turn:0,
  elapsed:0,duration:balcony?.98:overRail?1.19:.64,launch:p.deck??null,target}
}

// El bidón está bajo el vuelo. Salir primero del alero inferior, elevarse
// por fuera de la barandilla y recoger las piernas al pasar sobre el hierro.
export function balconyPose(p,v,t){
 const down=v.to<v.from
 const ease=(a,b)=>{
  const k=clamp((t-a)/(b-a))
  return k*k*(3-2*k)
 }
 if(!v.overRail){
  const f=ease(.03,.97)
  p.x=mix(v.startX,v.endX,f);p.z=mix(v.startZ,v.endZ,f)
  p.y=down?mix(v.from,v.to,t*t):mix(v.from,v.to,1-(1-t)**3)
  return
 }
 const high=v.top+.09
 const rise=down?0:.24,peak=down?.24:.67,fall=down?.48:.83
 const up=clamp((t-rise)/(peak-rise)),drop=clamp((t-fall)/(1-fall))
 p.y=mix(mix(v.from,high,1-(1-up)**2),v.to,drop*drop)
 if(down){
  const f=ease(0,.66)
  p.x=mix(v.startX,v.endX,f);p.z=mix(v.startZ,v.endZ,f)
 }else{
  const out=ease(0,rise),back=ease(.56,.95)
  p.x=mix(mix(v.startX,v.x-.42*v.nx,out),v.endX,back)
  p.z=mix(mix(v.startZ,v.z-.42*v.nz,out),v.endZ,back)
 }
}
