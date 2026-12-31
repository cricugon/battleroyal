import {plots,groves,groveFenceLength,frontage,vegaEntry,vegaEnd,cellSize,inVega,trailHeads,trailZ,ridgeX,mountainEdge} from './shared/vega.js'
import {cubillo,forecourtCars,exhibits,workshopWalls} from './shared/cubillo.js'
import {vegaTurn} from './shared/vegaTravel.js'
import {townBikeParks,vegaBikeParks,cubilloBikeParks} from './shared/bikeParks.js'
import {hallNotice} from './shared/townHall.js'
import {huntTowers} from './shared/huntTowers.js'

// El plano de compraventa gira el catastro para seguir el camino de
// izquierda a derecha. Las lindes son las de la colisión, a escala.
export const hectares=plot=>(plot.area/10000).toFixed(3).replace('.',',')+' ha'
const dist=z=>vegaEntry.z-z+19
const scale=1.84
const px=v=>Math.round(v*scale)+'px'
const ridgeStart=vegaEntry.z-9,ridgeEnd=vegaEnd+13
function paths(from,to,draw){
 let line=[]
 for(let z=Math.min(ridgeStart,from);z>=Math.max(ridgeEnd,to);z-=2)line.push([ridgeX(z),z])
 if(line.length)draw(line)
 for(const head of trailHeads){
  if(head>from+14||head<to-14)continue
  const ramp=[]
  for(let x=vegaEntry.x;x<=vegaEntry.x+31;x++){
   const z=trailZ(head,x)
   ramp.push([x,z])
   if(x>=ridgeX(z))break
  }
  draw(ramp)
 }
}
export function atlas(p){
 const width=dist(vegaEnd)+18
 let ground=`<rect width="100%" height="170" fill="#809150"/>
 <path d="M0 25 ${plots.map(t=>'L'+dist(t.z+t.rows*cellSize)+' '+(110+t.x-frontage)+' H'+dist(t.z)).join(' ')} H${width} V0 H0Z" fill="#37979f" stroke="#90d5c6" stroke-width="3"/>
 <rect width="100%" y="120" height="50" fill="#415737"/>
 <path d="M0 119 H${width}" stroke="#d8bb82" stroke-width="15"/>
 <path d="M0 116 H${width} M0 122 H${width}" stroke="#e8cd96" stroke-width="2"/>`
 paths(ridgeStart,ridgeEnd,line=>{
  ground+='<polyline fill="none" stroke="#eac281" stroke-width="2" points="'+
   line.map(([x,z])=>dist(z)+','+Math.round(110+x-frontage)).join(' ')+'"/>'
 })
 for(const t of groves){
  const left=dist(t.z+t.depth),right=dist(t.z)
  for(let y=45;y<105;y+=10)for(let x=0;x<30;x+=10){
   ground+=`<circle cx="${right-x-5}" cy="${y}" r="5" fill="#225c43" stroke="#438453" stroke-width="2"/>`
  }
  ground+=`<g><title>Chopera · Peatones y vehículos</title>
   <rect x="${left+groveFenceLength}" y="105" width="${t.depth-2*groveFenceLength}" height="8" fill="#d8bb82"/>
   <path d="M${left} 110h${groveFenceLength} M${right} 110h-${groveFenceLength}" stroke="#49372b" stroke-width="1.5"/></g>`
 }
 for(const t of huntTowers){
  ground+=`<g transform="translate(${dist(t.z)} ${110+t.x-frontage})">
   <title>Torreta de caza T${t.id}</title>
   <path d="M-9-3L0-9L9-3V8H-9Z" fill="#143d34" stroke="#f3cd81"/>
   <text y="5" text-anchor="middle" fill="#fff4d2" font-size="9" font-weight="bold">T${t.id}</text></g>`
 }
 for(const park of vegaBikeParks){
  ground+=`<g transform="translate(${dist(park.z)} ${110+park.x-frontage})">
   <title>Aparcamiento de Vespino</title>
   <path d="M0 0V12" stroke="white" stroke-width="2"/>
   <rect x="-8" y="10" width="16" height="16" rx="3" fill="#104993" stroke="white"/>
   <text y="23" text-anchor="middle" fill="white" font-size="14" font-weight="bold">P</text></g>`
 }
 if(inVega(p.x,p.z)){
  const target=p.woodRun&&p.birdMarker
  if(target&&inVega(target.x,target.z)){
   ground+=`<circle cx="${dist(target.z)}" cy="${110+target.x-frontage}" r="8" fill="#ffc94b" stroke="#382818" stroke-width="2"/>`
  }
  ground+=`<circle cx="${dist(p.z)}" cy="${110+p.x-frontage}" r="5" fill="#182939" stroke="#fff" stroke-width="2"/>`
 }
 const parcels=plots.map(t=>{
  const d=dist(t.z),w=t.rows*cellSize,h=t.cols*cellSize
  const points=t.outline.map(([x,y])=>[w-y*cellSize,x*cellSize].join(',')).join(' ')
  return `<button type="button" class="vgLot" data-lot="${t.id}" tabindex="-1" style="left:${px(d-w)};top:${px(110-h)};width:${px(w)};height:${px(h)}">
   <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polygon points="${points}"/></svg><strong>${t.id}</strong></button>`
 }).join('')
 return `<div class="vgScroll"><div class="vgAtlas" style="width:${px(width)};height:${px(170)}">
 <svg viewBox="0 0 ${width} 170">${ground}</svg>${parcels}
 <span>RÍO EL CUBILLO</span><span>← ROBLEDO　 ·　 CAMINO DE LA VEGA　 ·　 TALLER DE EL CUBILLO →</span></div></div>`
}

// El minimapa ya está centrado y girado. La consulta en pausa añade
// la leyenda y el triángulo de orientación en el mismo plano.
export function cubilloMap(g,p,solo=false){
 g.save()
 if(!p)g.translate(cubillo.x,cubillo.z)
 function box(x,z,w,d,c){g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)}
 box(0,0,520,520,'#476540')
 box(0,3,196,106,'#8e925d')
 box(0,31,500,12.5,'#283945')
 for(const z of [25.8,36.2])box(0,z,500,.45,'#f1e7cd')
 for(let x=-144;x<=144;x+=10)box(x,31,5,.36,'#f1e7cd')
 box(0,1,190,43,'#c7af86')
 box(-57.4,-20,34.8,19,'#9b6447')
 box(-63,-21,23,14,'#de8854')
 box(0,-24,76,13,'#b4a893')
 box(0,-34,44,20,'#88bdcf')
 box(30,-33,16,17,'#5b7682')
 box(-27,-33,10,17,'#5b7682')
 for(const [x,z,w,d] of workshopWalls)box(x,z,Math.max(w,1.1),Math.max(d,1.1),'#1a506c')
 for(const [,x,z,w,d] of exhibits)box(x,z,w,d,'#405465')
 for(const [x,z] of forecourtCars)box(x,z,2,4.4,'#405465')
 box(4,51,13,35,'#dabb8b')
 if(p){
  g.textAlign='center';g.font='bold 4px Arial'
  const labels=[[-65,-20,'Hostal La Vega'],[0,-35,'Taller García González'],[0,-2,'Explanada'],
   [-83,32,'← Robledo'],[0,32,'N-322'],[74,32,'Albacete · Arquillo →']]
  if(!solo){
   labels.push([4,53,'↓ Volver a la Vega'])
   for(const park of cubilloBikeParks){
    const x=park.x-cubillo.x,z=park.z-cubillo.z
    // Apartar los rótulos de la flecha del jugador y del viaje a la Vega.
    const u=Math.abs(x)<30?x+20:x,v=z+8
    g.strokeStyle='#104993';g.lineWidth=.55
    g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke()
    box(x,z,1.5,1.5,'#104993')
    box(u,v,25,6.6,'#104993')
    g.fillStyle='white';g.fillText('P · Vespino',u,v+1.5,23)
   }
  }
  for(const [x,z,str] of labels){
   const w=g.measureText(str).width
   box(x,z-1.42,w+6,7.5,'#102325')
   g.fillStyle='#f8f6e8';g.fillText(str,x,z)
  }
  g.translate(p.x-cubillo.x,p.z-cubillo.z);g.rotate(-p.yaw)
  g.fillStyle='#ffce46';g.strokeStyle='#142631';g.lineWidth=.6
  g.beginPath();g.moveTo(0,-4);g.lineTo(3,3);g.lineTo(0,2);g.lineTo(-3,3);g.closePath();g.fill();g.stroke()
 }
 g.restore()
}

export function localMap(g,p,range=150){
 const {x,z}=p
 g.fillStyle='#505f3f'
 g.fillRect(x-range,z-range,2*range,2*range)
 g.fillStyle='#418a9a'
 g.fillRect(x-range-15,z-range,frontage-x+range+15,2*range)
 g.fillStyle='#debc87'
 g.fillRect(frontage,vegaEnd,10,vegaEntry.z+5-vegaEnd)
 g.fillStyle='#67793c'
 g.beginPath()
 const top=Math.min(ridgeStart,z+range),bottom=Math.max(ridgeEnd,z-range)
 g.moveTo(frontage+10,top)
 for(let v=top;v>=bottom;v-=2)g.lineTo(mountainEdge(v),v)
 g.lineTo(frontage+10,bottom)
 g.fill()
 g.strokeStyle='#e7c186';g.lineWidth=2.2
 paths(top,bottom,line=>{
  g.beginPath()
  for(const [u,v] of line)g.lineTo(u,v)
  g.stroke()
 })
 for(const t of groves){
  if(Math.abs(t.gateZ-z)>range+t.depth/2)continue
  g.fillStyle='#31603d'
  g.fillRect(t.x,t.z,t.width,t.depth)
  g.fillStyle='#debc87'
  g.fillRect(frontage-5,t.z+groveFenceLength,5,t.depth-2*groveFenceLength)
  g.fillStyle='#49372b'
  for(const end of [t.z,t.z+t.depth-groveFenceLength])g.fillRect(frontage-.8,end,1.6,groveFenceLength)
  g.fillStyle='#fff5ca';g.font='6px Cond';g.textAlign='center'
  g.fillText('Chopera',t.x+t.width/2,t.gateZ+2)
 }
 for(const t of plots){
  if(Math.abs(t.gate.z-z)>range)continue
  g.fillStyle='#74904c'
  g.fillRect(t.x,t.z,cellSize*t.cols,cellSize*t.rows)
  g.fillStyle=p.vegaRented?.includes(t.id)?'#87e2d9':p.vegaOwned?.includes(t.id)?'#e5b443':'#ab835a'
  g.beginPath()
  for(const [a,b] of t.outline)g.lineTo(t.x+a*cellSize,t.z+b*cellSize)
  g.closePath()
  g.strokeStyle='#49372b'
  g.lineWidth=1.2
  g.fill();g.stroke()
  g.fillStyle='#fff5ca'
  g.fillRect(frontage-1,t.gate.z-2,2,4)
  g.font='6px Cond';g.textAlign='center'
  g.fillText(t.id,frontage-13,t.gate.z+2)
 }
 for(const t of huntTowers){
  if(Math.abs(t.z-z)>150)continue
  g.fillStyle='#e9aa60';g.fillRect(t.x-1,t.z,2,t.entryZ-t.z)
  g.fillStyle='#143d34';g.strokeStyle='#f3cd81';g.lineWidth=.6
  g.beginPath();g.moveTo(t.x-4,t.z-2);g.lineTo(t.x,t.z-5);g.lineTo(t.x+4,t.z-2)
  g.lineTo(t.x+4,t.z+3.4);g.lineTo(t.x-4,t.z+3.4);g.closePath();g.fill();g.stroke()
  g.fillStyle='#fff4d2';g.font='bold 4.5px Arial';g.textAlign='center'
  g.fillText('T'+t.id,t.x,t.z+2)
 }
}
// En Individual se consulta la Vega sin abrir el tablón de compraventa.
export function drawVegaPlan(g,p,arrow){
 const {width:w,height:h}=g.canvas,span=vegaEntry.z-vegaEnd
 const scale=(h-186)/span,cx=w*.54,cy=h*.5,z=(vegaEnd+vegaEntry.z)/2
 g.save()
 g.fillStyle='#182929';g.fillRect(0,0,w,h)
 g.save()
 g.beginPath();g.rect(cx-176,66,302,h-132);g.clip()
 g.translate(cx,cy);g.scale(scale,scale);g.translate(-vegaEntry.x,-z)
 localMap(g,{x:vegaEntry.x,z},span)
 g.restore()
 g.fillStyle='#fff0c8';g.font='34px Cond, sans-serif';g.textAlign='center'
 g.fillText('La Vega',cx,49);g.fillText(p.navaUnlocked?'↓ Robledo · La Nava':'↓ Robledo',cx,h-18)
 g.fillText('Río El Cubillo',cx-296,cy);g.fillText('Monte',cx+218,cy)
 arrow(g,cx+(p.x-vegaEntry.x)*scale,cy+(p.z-z)*scale,p.yaw,19)
 g.restore()
}
export function markVega(g,marker,navaUnlocked=false,solo=false){
 g.save()
 g.font='bold 22px Cond';g.textAlign='center'
 const labels=[[vegaTurn,navaUnlocked?'La Nava · La Vega':'La Vega',-13]]
 if(!solo){
  labels.push([hallNotice,'Ayuntamiento',33])
  // Librar los números de Súper M y García Lorca, y el coche de la farmacia.
  for(const q of townBikeParks)labels.push([q,'P · Vespino',q.x<0?34:7,q.x<0?-36:70])
 }
 for(const [q,txt,dy,dx=0] of labels){
  const [x,y]=marker([q.x,q.z])
  g.fillStyle='#122e29';g.strokeStyle='#99e7ad';g.lineWidth=2
  if(dx){
   g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy-7);g.stroke()
  }
  g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();g.stroke()
  const w=g.measureText(txt).width+14
  g.fillRect(x+dx-w/2,y+dy-21,w,27)
  g.fillStyle='#bcffcb';g.fillText(txt,x+dx,y+dy)
 }
 g.restore()
}
