import {navaPlots,navaDemo,navaRoad,navaEntry,navaEnd,navaRoadZ,navaLimit} from './shared/nava.js'
import {parcelBoard} from './parcelBoard.js'

const area=t=>(t.area/10000).toLocaleString('es-ES',{maximumFractionDigits:4})+' ha'
const path=pts=>pts.map(([x,z])=>Math.round(x)+','+Math.round(z)).join(' ')

// El plano usa la misma rasante en planta y las mismas lindes que el mundo.
// La era de Jules orienta al jugador, pero no se ofrece en el registro.
function plan(){
 const left=navaEntry.x-68,top=Math.min(...navaPlots.map(t=>t.z))-42
 const width=navaEnd.x-left+84,height=navaEnd.z-top+112
 const road=path(navaRoad.filter((_,i)=>i%5===0||i===navaRoad.length-1))
 const fields=navaPlots.map(({id,pts,gate,center:[x,z]})=>
  `<g data-parcel="${id}">
   <path d="M${gate.x} ${gate.z}V${navaRoadZ(gate.x)}" stroke="#dac49e" stroke-width="8"/>
   <polygon points="${path(pts)}"/>
   <circle cx="${gate.x}" cy="${gate.z}" r="7"/>
   <text x="${x}" y="${z}" dominant-baseline="central"><tspan>N</tspan>${id.slice(1)}</text></g>`).join('')
 return `<svg class="nvPlan" viewBox="${left} ${top} ${width} ${height}" aria-hidden="true">
  <defs><pattern id="nvFallow" patternUnits="userSpaceOnUse" width="40" height="40" patternTransform="rotate(32)">
   <path d="M0 0V40" stroke="#dae2b2" stroke-width="5" opacity=".07"/></pattern></defs>
  <rect x="${left}" y="${top}" width="${width}" height="${height}" fill="url(#nvFallow)"/>
  <polygon points="${path(navaDemo.pts)}" fill="#aa9674" stroke="#ded0ab" stroke-width="4"/>
  <polyline points="${road}" stroke="#c6b895" stroke-width="22" stroke-linecap="round" fill="none"/>
  ${fields}
  <g fill="#e1ead5" class="nvLabels" font-size="52" letter-spacing="2">
   <text x="${left+218}" y="${navaEntry.z+84}">← ROBLEDO</text>
   <text x="${navaEnd.x-136}" y="${navaEnd.z+68}">LA VEGA →</text>
   <path d="M${left+134} ${navaEnd.z-64}v24h250v-24" stroke="currentColor" stroke-width="5" fill="none"/>
   <text x="${left+259}" y="${navaEnd.z-90}">250 m</text>
  </g>
 </svg><span class="blNorth" aria-hidden="true">N</span>`
}

export function navaBoard(body,options){
 return parcelBoard(body,options,{
  plots:navaPlots,plan,limit:navaLimit,area,unitPrice:options.money(1000)+' / ha',rent:true,
  readType:'navaLots',buyType:'buyNava',listType:'listNava',
  title:'Parcela',sold:'Vendida',mine:'Tuya',group:'Parcelas de secano',
  saleHelp:'La venta incluye la tierra y lo que tengas sembrado.',
  adHelp:'La parcela sigue contando para el límite hasta que se venda. El cultivo pasa al comprador.',
  ownerHelp:'Puedes venderla con su cultivo o ponerla a rento cuando esté libre. Al alquilarla, ambos estaréis a salvo dentro de ella.',
  limitHelp:()=>'Ya tienes '+navaLimit+' parcelas de secano. Vende una antes de comprar otra.',
  buyHelp:'Máximo '+navaLimit+' parcelas por jugador. Puedes revenderlas aquí con su cultivo.',
  transferHelp:'Incluye el cultivo que haya en la parcela.'
 })
}
