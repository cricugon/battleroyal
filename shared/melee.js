import {ITEMS} from './catalog.js'
import {shotDirection,traceShot} from './ballistics.js'
import {bodyHeight} from './stance.js'
import {rayLimit} from './physics.js'

// El arco admite un pequeño error al apuntar de cerca. Para cada candidato
// comprobamos el alcance tridimensional y la línea hasta el cuerpo. Gana
// el más cercano y un coche o una pared siempre detienen el golpe.
export function meleeTarget(origin,yaw,pitch,id,actors,cars,bounded=true,duel=false,harinaRoute=false,cabins,homes,floor=0){
 const {range}=ITEMS[id],dir=shotDirection(yaw,pitch)
 // También se filtran los obstáculos de traceShot para que alguien en
 // otra planta no pueda absorber un golpe dirigido a un rival cercano.
 if(homes||floor)actors=actors.filter(a=>(a.homeFloor??0)===floor)
 if(floor)cars=[]
 let target=null,nearest=Infinity
 let end={endX:origin.x+range*dir.x,endY:origin.y+range*dir.y,endZ:origin.z+range*dir.z}
 for(const a of actors){
  if(a.dead||a.car||a.vehicle)continue
  const x=a.x-origin.x,z=a.z-origin.z,r=Math.hypot(x,z)
  if(r>range||r<.001)continue
  const height=bodyHeight(a)
  const y=Math.min(height*.86,Math.max(height*.25,origin.y-a.y+dir.y*r))+a.y-origin.y
  const len=Math.hypot(x,y,z)
  if(len>range||len>=nearest||(x*dir.x+y*dir.y+z*dir.z)<len*.83)continue
  const d={x:x/len,y:y/len,z:z/len}
  if(rayLimit(origin.x,origin.y,origin.z,d.x,d.y,d.z,len,bounded,duel,harinaRoute,cabins,homes,floor)<len-.02)continue
  const contact=traceShot(origin,d,len+.02,actors,cars)
  if(contact.target!==a)continue
  nearest=len
  target=a
  end={endX:a.x,endY:origin.y+y,endZ:a.z}
 }
 const knife=id==='knife'
 const fallHit={zone:'torso',angle:Math.atan2(end.endX-origin.x,end.endZ-origin.z),
  power:knife?.48:.35,side:0,...(knife&&{knife:true})}
 return {target,end,fallHit}
}
