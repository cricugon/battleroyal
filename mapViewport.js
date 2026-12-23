import {BOUNDS} from './shared/perimeter.js'

// Encuadrar el mismo plano en los tres modos. Reservar un margen para que
// la flecha del jugador siga visible incluso en los extremos del perímetro.
const xs=BOUNDS.map(p=>p[0]),zs=BOUNDS.map(p=>p[1])
const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs)
export const mapCenter=[(west+east)/2,(north+south)/2]

export function mapViewport(canvas){
 const {width:w,height:h}=canvas
 const margin=34
 const mapScale=Math.min((w-2*margin)/(east-west),(h-2*margin)/(south-north))
 const [cx,cz]=mapCenter
 const marker=([x,z])=>[w/2+(x-cx)*mapScale,h/2+(z-cz)*mapScale]
 const worldPoint=(u,v)=>[cx+(u-w/2)/mapScale,cz+(v-h/2)/mapScale]
 function click(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]
 }
 return {mapScale,marker,worldPoint,click}
}
