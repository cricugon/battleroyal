import {boleaPlots} from './boleaPlots.js'
import {homeFrame,localPoint,barriers,homePlans} from './homes.js'
import {roofs,storey,threshold} from '../boleaHomeRoof.js'

// Las coordenadas de la habitación activa se representan a ras de suelo.
// La puerta y la cochera comunican con la calle sólo en la planta baja.
const layouts=homePlans.map(({level})=>[barriers(level,0),barriers(level,1)])
export function homeRay(homes,floor,x,y,z,dx,dy,dz,limit,ground){
 if(!homes||Math.min(x,x+dx*limit)>28||Math.max(x,x+dx*limit)<-182||
    Math.min(z,z+dz*limit)>-606||Math.max(z,z+dz*limit)<-739)return limit
 for(const plot of boleaPlots){
  const level=homes[plot.id]?.level
  if(!level)continue
  const {width,depth,garage}=homePlans[level-1],half=width/2
  const {x:u,z:v}=localPoint(plot,x,z),{dx:c,dz:s}=plot.sign
  const du=dx*c+dz*s,dv=dz*c-dx*s
  // Descartar en el marco local también los tiros largos rasantes.
  const roof=roofs[level-1]
  if(Math.min(u,u+du*limit)>roof.span||Math.max(u,u+du*limit)< -roof.span||
     Math.min(v,v+dv*limit)>roof.front||Math.max(v,v+dv*limit)<roof.back)continue
  const origin=homeFrame(plot),h=y-ground(origin.x,origin.z)-threshold
  const slope=roof.rise/roof.span,peak=roof.eave+roof.rise
  // El techo interior impide salir del piso disparando hacia arriba.
  if(dy){
   const t=(storey-h)/dy
   if(t>0&&t<limit&&Math.abs(u+t*du)<=half&&v+t*dv<=0&&v+t*dv>=-depth)limit=t
  }
  for(const side of [-1,1]){
   const d=dy+side*slope*du
   if(!d)continue
   const t=(peak-h-side*slope*u)/d,a=side*(u+t*du),b=v+t*dv
   if(t>0&&t<limit&&a>=0&&a<=roof.span&&b>=roof.back&&b<=roof.front)limit=t
  }
  if(dv){
   const t=-v/dv,a=u+t*du
   if(t>0&&t<limit&&Math.abs(a)<=half){
    const height=h+t*dy
    // Los dinteles y el portón recogido cubren la parte superior del vano.
    if(height<=peak-Math.abs(a)*slope&&(floor||height>=(garage&&a>.9?2.43:2.51)))limit=t
   }
  }
  for(const [x1,z1,x2,z2] of layouts[level-1][floor?1:0]){
   const alongZ=x1===x2,d=alongZ?du:dv
   if(!d)continue
   const t=(alongZ?x1-u:z1-v)/d
   if(t<=0||t>=limit)continue
   const a=u+t*du,b=v+t*dv
   if(alongZ?b<Math.min(z1,z2)||b>Math.max(z1,z2):a<Math.min(x1,x2)||a>Math.max(x1,x2))continue
   const outer=alongZ?Math.abs(x1)===half:z1===0||z1===-depth
   if(h+dy*t<=(outer?peak-Math.abs(a)*slope:storey))limit=t
  }
 }
 return limit
}
