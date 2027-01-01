import {inLake,lakeCenter,shore,track,beach,docks,jetties,parking} from './shared/arquillo.js'
import {START,TITLE,GATE} from './shared/fishing.js'
import {inCubillo} from './shared/cubillo.js'
import {inNava} from './shared/nava.js'
import {inVega} from './shared/vega.js'
import {dot,path} from './streetMap.js'

const lesson={...START,mission:'fishing',kind:'start',label:TITLE}
const gate={...GATE,mission:'fishing',kind:'lake',label:'Laguna del Arquillo'}
export const fishingPoint=p=>p.fishingMarker?.trip?p.fishingMarker:p.fishingDone?gate:lesson

const bank=Array.from({length:28},(_,i)=>{
 const t=i*Math.PI/14,z=51+16*Math.sin(t)
 return [-46+(.7*Math.sin(z*.49)+15)*Math.cos(t)-.31*(z-50),z]
})
const cliff=[[40,-4],[46,7],[49,15],[55,24],[58,34],[62,50]]
const {x:cx,z:cz}=lakeCenter
const ink='#15282f',pale='#fff5cd',teal='#67f0de'

export function lakeMap(g,detail=false){
 g.save()
 g.translate(cx,cz)
 g.lineJoin=g.lineCap='round'
 g.fillStyle='#455a42'
 g.fillRect(-240,-255,480,510)
 if(detail){
  // Curvas de nivel esquemáticas, fuera de la zona navegable.
  for(let i=8;i>0;i--){
   const contour=shore.map(([x,z])=>[x+(x-.29*z)*.26*i,z*(1+.105*i)])
   path(g,contour,i===1?'#76834f':i<=3?'#667448':null,'#273b3380',.7)
  }
  for(let i=0;i<660;i++){
   const x=157*Math.sin(i*28.31),z=131*Math.cos(i*13.97)
   dot(g,x,z,1.3+Math.sin(i)*.78,'#304d3a99')
  }
 }
 path(g,track,null,'#d7ba84',3.65,false)
 path(g,cliff,null,'#c7ae8c',9,false)
 path(g,bank,'#4c796b','#8e9b64',4)
 g.fillStyle='#e7ca8e'
 g.fillRect(-47,-111,30,17)
 const water=g.createLinearGradient(0,-95,0,100)
 water.addColorStop(0,'#2b8a90')
 water.addColorStop(.52,'#1b687c')
 water.addColorStop(1,'#237988')
 path(g,shore,water,'#83cbb8',1.45)
 g.fillStyle=ink
 for(const x of jetties)g.fillRect(x-.65,-96,1.3,4)
 for(const d of docks)dot(g,d.x-cx,d.z-cz,1,pale)
 g.restore()
}

// El panel de viaje rápido del pueblo no debe sacar al jugador de la barca.
export function lakePanel(destinations){
 const parent=destinations.parentElement
 const note=document.createElement('div')
 note.hidden=true
 parent.after(note)
 let mode=''
 return p=>{
  const here=inLake(p.x,p.z)
  const next=here?(p.lakeTrip?'visit':'lesson'):inCubillo(p.x,p.z)?'cubillo':inNava(p.x,p.z)?'nava':inVega(p.x,p.z)?'vega':''
  if(mode===next)return here
  mode=next
  parent.hidden=!!next
  note.hidden=!next
  if(next==='vega')note.innerHTML='<h3>La Vega</h3><p>El camino discurre entre los huertos y el monte. Para volver a Robledo, ve al extremo sur.</p>'
  if(next==='nava')note.innerHTML='<h3>La Nava</h3><p>Entra por el camino del Cementerio desde Robledo. Sigue hacia el sureste para llegar a la Vega. Para regresar, elige <b>Pausa → Volver a Robledo</b>.</p><p>En Todos contra todos puedes comprar hasta dos parcelas de secano en el Ayuntamiento. En el campo estás a salvo en las tuyas.</p><p>Al final, a la derecha, están las naves de Josua. Son zona segura para todos. Con una parcela puedes aprender a criar gorrinos.</p>'
  if(next==='cubillo')note.innerHTML='<h3>El Cubillo</h3><p>Al oeste vuelves a la Venta Bonanza. Al este, sigue hacia Albacete para ir al Arquillo.</p><p>La Vega y la prueba del Mecánico están disponibles en Todos contra todos.</p>'
  if(here)note.innerHTML=next==='visit'?
   '<h3>De vuelta a la N-322</h3><p>Atraca el hidropedal en la playeta del norte. Solo puedes bajar junto a los pantalanes.</p><p>Acércate al aparcamiento para volver a '+(p.lakeFromCubillo?'El Cubillo':'la Venta Bonanza')+'.</p>':
   '<h3>'+TITLE+'</h3><p>El inversor lleva el timón. Sigue sus indicaciones para pescar y volver a Robledo.</p>'
  return here
 }
}

export function drawLakePlan(g,p,arrow){
 const {width:w,height:h}=g.canvas,scale=Math.min(w/288,h/258)
 const marker=(x,z)=>[w/2+(x-cx)*scale,h/2+(z-cz)*scale]
 g.save()
 g.save()
 g.translate(...marker(0,0));g.scale(scale,scale)
 lakeMap(g,true)
 g.restore()
 function label(x,z,text,dx,dy,color=pale){
  const [a,b]=marker(x,z),u=a+dx,v=b+dy
  g.font='28px Cond, sans-serif';g.textAlign='center'
  const half=g.measureText(text).width*.5+14
  path(g,[[a,b],[u,v]],null,color,3,false)
  dot(g,a,b,6,ink,color,2)
  g.fillStyle=ink;g.fillRect(u-half,v-24,half*2,48)
  g.fillStyle=color;g.fillText(text,u,v+10)
 }
 label(parking.x,parking.z,'Aparcamiento',186,-21)
 label(beach.x,beach.z,'Hidropedales',-192,24,teal)
 label(cx+54,cz+21,'Abrigos calizos',157,-36)
 label(cx-46,cz+51,'Marjal',-104,37)
 g.font='36px Cond, sans-serif';g.textAlign='left'
 g.fillStyle=pale;g.fillText('Laguna del Arquillo',34,55)
 g.textAlign='center';g.fillText('N',w-57,55)
 path(g,[[w-57,67],[w-44,111],[w-57,99],[w-70,111]],pale)
 g.fillStyle=pale;g.fillRect(40,h-50,50*scale,5)
 g.font='24px Cond, sans-serif';g.fillText('50 m',40+25*scale,h-63)
 arrow(g,...marker(p.x,p.z),p.yaw,22)
 g.restore()
}
