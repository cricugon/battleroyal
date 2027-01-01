import {boleaPlots,boleaStreets,boleaTurn,boleaRoad,roadWidth,rate} from './shared/boleaPlots.js'
import {builtPlots,roads} from './world.js'
import {parcelBoard} from './parcelBoard.js'

// Mantener en las dos filas del selector el mismo orden que en el plano.
const row=north=>boleaPlots.filter(t=>(t.center[1]<t.entry[1])===north)
const ordered=[...row(true),...row(false)]

function plan(){
 const line=pts=>pts.map(p=>p.join(',')).join(' ')
 const road=pts=>`<polyline points="${line(pts)}"/>`
 const {x,z,r}=boleaTurn
 const near=([x,z])=>x>-370&&x<220&&z>-845&&z<-515
 const houses=builtPlots.filter(([,h])=>h.pts.some(near))
 const streets=roads.filter(r=>r.pts.some(near))
 const shapes=boleaPlots.map(({id,pts,center:[cx,cz],entry:[ex,ez]})=>
  `<g data-parcel="${id}"><polygon points="${line(pts)}"/>
   <circle cx="${ex}" cy="${ez}" r=".85"/>
   <text x="${cx}" y="${cz+1.85}">${id}</text></g>`).join('')
 return `<svg viewBox="-198 -747 234 132" aria-hidden="true">
  <g fill="#52695c" stroke="#92a68d" stroke-width=".45">
   ${houses.map(([,h])=>`<polygon points="${line(h.pts)}"/>`).join('')}
  </g>
  <g fill="none" stroke="#788367" stroke-width="4">
   ${streets.map(t=>road(t.pts)).join('')}
  </g>
  <g fill="none" stroke="#c6b895" stroke-width="${roadWidth}">
   ${boleaStreets.map(road).join('')}
   <circle cx="${x}" cy="${z}" r="${r}" fill="#c6b895" stroke="none"/>
  </g>
  <path id="blStreet" d="M${line([...boleaRoad].reverse())}" stroke="#142a30" stroke-width="6.8"/>
  <text fill="#d2e8dd" font-size="5" letter-spacing=".48" dy="1.7">
   <textPath href="#blStreet" startOffset="50%">CALLE DE LA BOLEA</textPath>
  </text>
  <path d="M-183 -627v2h20v-2" stroke="#d2e8dd" stroke-width=".7"/>
  <text x="-173" y="-628" fill="#d2e8dd" font-size="5">20 m</text>
  ${shapes}
 </svg><span class="blNorth" aria-hidden="true">N</span>`
}

export function boleaBoard(body,options){
 return parcelBoard(body,options,{
  plots:boleaPlots,ordered,plan,limit:1,
  area:t=>t.area.toLocaleString('es-ES')+' m²',unitPrice:options.money(rate)+' / m²',
  readType:'lots',buyType:'buyLot',listType:'listLot',
  title:'Solar',sold:'Vendido',mine:'Tuyo',group:'Solares',
  saleHelp:'Se venden juntos el terreno, la casa y los muebles colocados. Las obras se pausan mientras se anuncia.',
  adHelp:'El anuncio incluye la vivienda y los muebles. Retíralo para construir o decorar.',
  ownerHelp:'Visita tu solar para hablar con el albañil o abrir Mi casa. Si vendes, incluyes la casa y sus muebles.',
  transferHelp:'Recibes también la vivienda y los muebles colocados.',
  limitHelp:n=>'El límite es un solar por jugador. Vende '+(n>1?'los tuyos':'el tuyo')+' antes de comprar otro.',
  buyHelp:'Un solar por jugador. Habla con el albañil en tu solar para construir o ampliar tu casa.'
 })
}
