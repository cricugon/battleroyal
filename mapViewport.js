import {DUEL_BOUNDS} from './shared/perimeter.js'
import {roadX} from './shared/bonanza.js'

// Encuadrar el mismo plano en los tres modos. Reservar un margen para que
// la flecha del jugador siga visible incluso en los extremos del perímetro.
const xs=DUEL_BOUNDS.map(p=>p[0]),zs=DUEL_BOUNDS.map(p=>p[1])
const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs)
export const mapCenter=[(west+east)/2,(north+south)/2]

// El recuadro tiene dos escalas y ocupa la franja derecha del lienzo
// de 1180 × 1020. El borde de cada tramo coincide al proyectar e invertir.
export function mapViewport(canvas,duel=false){
 const {width:w,height:h}=canvas
 const margin=34,townWidth=duel?w:Math.round(w*.73)
 const mapScale=Math.min((townWidth-2*margin)/(east-west),(h-2*margin)/(south-north))
 function section(cx,cz,u,v,scale){
  const marker=([x,z])=>[u+(x-cx)*scale,v+(z-cz)*scale]
  const worldPoint=(a,b)=>[cx+(a-u)/scale,cz+(b-v)/scale]
  return {marker,worldPoint,scale,cx,cz}
 }
 const town=section(...mapCenter,townWidth/2,h/2,mapScale)
 const split=400,mid=(w+townWidth)/2,link=-2250
 const yard=section(13,link,mid,split,1.35)
 const road=section(roadX(link),link,yard.marker([roadX(link),link])[0],split,.545)
 const marker=p=>duel||p[1]>=-1250?town.marker(p):p[1]<link?yard.marker(p):road.marker(p)
 const worldPoint=(u,v)=>duel||u<townWidth?town.worldPoint(u,v):
  v<split?yard.worldPoint(u,v):road.worldPoint(u,v)
 function click(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]
 }
 return {mapScale,marker,worldPoint,click,town,road,yard,split,townWidth,duel}
}
