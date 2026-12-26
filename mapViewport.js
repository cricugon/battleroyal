import {DUEL_BOUNDS} from './shared/perimeter.js'
import {roadX} from './shared/bonanza.js'

// Encuadrar el mismo plano en los tres modos. Reservar un margen para que
// la flecha del jugador siga visible incluso en los extremos del perímetro.
const xs=DUEL_BOUNDS.map(p=>p[0]),zs=DUEL_BOUNDS.map(p=>p[1])
const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),southEdge=Math.max(...zs)
export const mapCenter=[(west+east)/2,(north+southEdge)/2]

// La banda derecha conserva el norte arriba. El área de la Venta tiene
// su propia escala y el tramo de Jaén arranca tras la franja de Robledo.
export function mapViewport(canvas,duel=false,harinaRoute=false){
 const {width:w,height:h}=canvas
 const margin=34,townWidth=duel?w:Math.round(w*.73)
 const mapScale=Math.min((townWidth-2*margin)/(east-west),(h-2*margin)/(southEdge-north))
 function section(cx,cz,u,v,scale){
  const marker=([x,z])=>[u+(x-cx)*scale,v+(z-cz)*scale]
  const worldPoint=(a,b)=>[cx+(a-u)/scale,cz+(b-v)/scale]
  return {marker,worldPoint,scale,cx,cz}
 }
 const town=section(...mapCenter,townWidth/2,h/2,mapScale)
 const active=harinaRoute&&!duel
 const split=active?332:400,mid=(w+townWidth)/2,link=-2250,exit=active?668:h
 const yard=section(21,link,mid,split,active?1.09:1.35)
 const road=section(roadX(link),link,yard.marker([roadX(link),link])[0],split,active?.294:.45)
 const south=active&&section(-490,-835,mid,exit+5,.11)
 function marker(p){
  if(duel)return town.marker(p)
  if(p[1]< -1250)return (p[1]<link?yard:road).marker(p)
  if(active&&(p[1]> -526||p[0]< -337&&p[1]> -840))return south.marker(p)
  return town.marker(p)
 }
 const worldPoint=(u,v)=>duel||u<townWidth?town.worldPoint(u,v):
  (v<split?yard:active&&v>=exit?south:road).worldPoint(u,v)
 function click(e){
  const r=canvas.getBoundingClientRect()
  return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]
 }
 return {mapScale,marker,worldPoint,click,town,road,yard,split,south,exit,townWidth,duel}
}
