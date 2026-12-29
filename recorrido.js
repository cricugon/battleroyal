import {locations,viewpoint} from './shared/views.js'
import {municipalStreets} from './streetNames.js'
import {mapFences} from './shared/enclosures.js'
import {prado,cocheras,terraza} from './shared/bolea.js'
import {pradosAltos,corralAlto,carrilesAltos,sembrado,arbolesAltos,almendro,vistasAltas} from './shared/caminoAlto.js'
import {mapCenter} from './mapViewport.js'
import {bonanzaTrees,continuation,serviceYard,inspectionYard,industrialTurn} from './shared/bonanza.js'
import {lane,laneTrees,shedFootprints} from './shared/cementerio.js'
import {ventaOutline} from './shared/ventaBonanza.js'
import {itv,canoil,almacen,vuelos} from './shared/bonanzaServicios.js'
import {mallaNave} from './shared/boleaInicio.js'
import {arbolesSalida,chaletBolea} from './shared/boleaSalida.js'
import {footprint} from './shared/obra.js'
import {plinto,era,solarFragua,esquina} from './shared/calvario.js'
import {apron,canopy,eye,eyeRadius,laneWall} from './shared/fair.js'
import {fairBoundary} from './shared/fairWall.js'
import streetTrees from './geo/streetTrees.json'
import {gardenTrees} from './shared/tunnelPlan.js'
import {openPlot,concrete,kerb,prunedTrees,estancoTree,solarPlaceta} from './shared/mayor.js'
import {barracksGarden,parkMeadow,parkOutline,parkPaths,stoneWalls,ironFence,parkTrees} from './shared/parqueCorreos.js'
import {explanada} from './shared/fuenteCorreos.js'
import {patioOutline,palms,fountain} from './shared/casaRoja.js'
import {garden,railings,tableOutline} from './libraryGround.js'
import {meadow,walks as parkWalks,shadeTrees,rim,rails} from './shared/charca.js'
import {poolTrees} from './shared/poolLane.js'
import {viverosTrees} from './shared/viveros.js'
import {tennis,football,court,workout} from './sportsGround.js'
import {gardenLayout} from './shared/jardinIglesia.js'
import {walks} from './shared/sidewalkCorners.js'
import {anexoPts,alaBarcelona} from './shared/anexoMunicipal.js'
import {solarPlot,medianera,curveBarcelona,solarBarcelona,plazaPass,bendAsphalt} from './shared/barcelona.js'
import {yardAsphalt,yardIsland} from './shared/cubillicoPatio.js'

const by=id=>document.getElementById(id)
const select=by('point'),canvas=by('map'),g=canvas.getContext('2d')
const roads=ROADS,outlines=OUTLINES,solar=outlines[solarPlaceta]
curveBarcelona(roads)
for(const i of [109,111])outlines[i]=outlines[i].map(medianera)
const houses=[...outlines.filter((p,i)=>p&&p!==solar&&i!==solarPlot),anexoPts,alaBarcelona,footprint,esquina,cocheras,terraza,chaletBolea.pts]
const {gardenOutline,lawns,trees:churchTrees}=gardenLayout(houses[12])
const boundaries=mapFences(roads)
const trees=[...streetTrees,...gardenTrees,...prunedTrees,estancoTree,...parkTrees,...shadeTrees,...poolTrees,...viverosTrees,...churchTrees,...arbolesSalida,...arbolesAltos,[...almendro,2.1]]
const named=municipalStreets(roads.map((r,i)=>({...r,i})))
const missing=new Set(['19-0','19-1','19-2','19-3','30-1','30-2','33-1','64-0'])
const nearby=new Set([0,1,2,9,11,19,24,27,30,33,37,47,60,61,62,63,64,65,68])
const groups=new Map()
for(const [id,x,z,,,,title] of locations){
 const i=Number(id.split('-')[0])
 const names=named.filter(r=>r.i===i)
 let name=names[0]?.name
 if(i===17||i===24){
  const distance=r=>Math.min(...r.pts.map(([a,b])=>Math.hypot(x-a,z-b)))
  name=names.sort((a,b)=>distance(a)-distance(b))[0].name
 }
 const kind=roads[i]?.type
 const fallback=kind==='steps'?'Escaleras':kind==='track'?'Camino':kind==='footway'?'Senda':'Acceso'
 const label=title?'Lugares destacados':name||fallback+' · tramo '+i
 if(!groups.has(label))groups.set(label,[])
 const points=groups.get(label)
 const status=missing.has(id)?' (sin imagen)':''
 points.push(new Option(title||label+' · punto '+(points.length+1)+status,id))
}
for(const [key,options] of groups){
 const group=document.createElement('optgroup')
 group.label=key
 group.append(...options)
 select.append(group)
}
let side='frente',zoom=1,current,project
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2)
 canvas.width=w*ratio;canvas.height=h*ratio
 const north=current.z< -2250,country=!north&&current.z< -1250,extent=north?260:country?920:760
 const s=Math.min(w,h)*zoom/extent,half=extent*.5*(1-1/zoom)
 const cap=v=>Math.max(-half,Math.min(half,v))
 const [x0,z0]=north?[12,-2378]:country?[200,-1590]:mapCenter
 const cx=cap(current.x-x0)+x0,cz=cap(current.z-z0)+z0
 project=(x,z)=>[w/2+(x-cx)*s,h/2+(z-cz)*s]
 g.setTransform(ratio,0,0,ratio,0,0)
 g.fillStyle='#dce4cf';g.fillRect(0,0,w,h)
 g.save();g.translate(w/2,h/2);g.scale(s,s);g.translate(-cx,-cz)
 g.lineJoin=g.lineCap='round'
 const path=(pts,color,width)=>{
  g.beginPath()
  for(const [x,z] of pts)g.lineTo(x,z)
  if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}
  else{g.fillStyle=color;g.fill()}
 }
 if(north){
  path(serviceYard,'#fffdf3');path(inspectionYard,'#b7bcb8')
  path(industrialTurn,'#fffdf3',7);path(continuation,'#cfa973',9.4)
  path(ventaOutline,'#b67856');path(vuelos.map(p=>canoil.point(...p)),'#bd4120')
  for(const area of [itv,canoil,almacen])for(const {x,z,w,d,base} of area.boxes){
   if(base<=.15)path([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>area.point(x+u*w/2,z+v*d/2)),'#7393a4')
  }
  for(const [x,z,r] of bonanzaTrees){g.fillStyle='#72906b';g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
 }
 path(era,'#d7c09a')
 path(solarFragua,'#b3b786')
 path(prado,'#b3b786')
 for(const pts of pradosAltos)path(pts,'#b3b786')
 path(corralAlto,'#d7c09a')
 path(sembrado,'#bc906a')
 for(const pts of carrilesAltos)path(pts,'#efe0c9',2.92)
 path(mallaNave,'#d7c09a')
 for(const r of roads)path(r.pts,r.type==='trunk'?'#cfa973':'#fffdf3',r.type==='trunk'?9:r.type==='track'?3:5.7)
 if(country){
  path(lane,'#fffdf3',5)
  for(const pts of shedFootprints)path(pts,'#a69b90')
  for(const [x,z,r] of laneTrees){g.fillStyle='#72906b';g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
 }
 path(plinto,'#b86745')
 g.fillStyle='#ddc09a';g.beginPath();g.arc(-164,-965.08,14.65,0,Math.PI*2);g.fill()
 path(apron,'#fffdf3')
 path(solarBarcelona,'#ae815f')
 path(plazaPass,'#ddd8ca')
 path(bendAsphalt,'#c7c8c6')
 path(yardAsphalt,'#c7c8c6')
 path(yardIsland,'#b8ab82')
 path(concrete,'#ede2d1')
 path(explanada,'#ede2d1')
 path(patioOutline,'#93b576')
 g.fillStyle='#56a6b0';g.beginPath();g.arc(...fountain.slice(0,3),0,Math.PI*2);g.fill()
 path(garden,'#a8c494')
 path(tableOutline,'#2873b9')
 path(gardenOutline,'#ddd1bb')
 for(const lawn of lawns)path(lawn,'#82a368')
 path(meadow,'#9bb383')
 for(const line of parkWalks)path(line,'#f3e8d2',1.74)
 for(const line of rails)path(line,'#8a6c4a',.47)
 path(rim,'#609aa7')
 for(const [p,fill] of [[football,'#678d5d'],[tennis,'#8293ac'],[court,'#c6866a'],[workout,'#a55650']]){
  const {x,z,dx,dz,L,W}=p
  path([[-L,-W],[-L,W],[L,W],[L,-W]].map(([u,v])=>[x+dx*u-dz*v,z+dz*u+dx*v]),fill)
 }
 for(const pts of [parkOutline,barracksGarden,parkMeadow])path(pts,'#99b58a')
 for(const pts of parkPaths)path(pts,'#e1bd9d')
 path(openPlot,'#b3b786')
 path(solar,'#b3b786')
 path([...solar,solar[0]],'#938571',.52)
 path(kerb,'#938571',.32)
 path(canopy,'#8895a4')
 g.fillStyle='#70b9bc';g.beginPath();g.arc(...eye,eyeRadius,0,Math.PI*2);g.fill()
 path(laneWall,'#785647',.5)
 path(fairBoundary,'#dca62a',.77)
 if(zoom>=3){
  for(const [x,z,a,b] of walks)path([[x,z],[a,b]],'#bb9584',1.25)
  for(const q of boundaries)path(q.pts,'#785647',.5)
  for(const [a,b] of railings)path([a,b],'#785647',.5)
  for(const [x,z,a,b] of [...stoneWalls,...ironFence])path([[x,z],[a,b]],'#785647',.5)
  for(const [x,z,r] of trees){g.fillStyle='#72906b';g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
  for(const [x,z] of palms){g.fillStyle='#41765b';g.beginPath();g.arc(x,z,1.35,0,Math.PI*2);g.fill()}
 }
 for(const pts of houses)path(pts,'#98a99c')
 g.restore()
 for(const [id,x,z,,,,title] of locations){
  const [u,v]=project(x,z)
  g.fillStyle=title?'#be532e':missing.has(id)?'#fffef6':'#21544a'
  g.beginPath();g.arc(u,v,title?5:3.3,0,Math.PI*2);g.fill()
  g.strokeStyle=missing.has(id)?'#21544a':'#fffef6';g.lineWidth=missing.has(id)?1.8:1;g.stroke()
 }
 g.save();g.translate(...project(current.x,current.z));g.rotate(-current.yaw)
 g.beginPath();g.moveTo(0,-23);g.lineTo(11,10);g.lineTo(0,5);g.lineTo(-11,10);g.closePath()
 g.fillStyle='#bd4120';g.fill();g.lineWidth=2;g.strokeStyle='white';g.stroke();g.restore()
 g.fillStyle='#183d36';g.font='600 13px system-ui';g.fillText('↑ N',16,26)
}
function update(){
 const id=select.value,i=Number(id.split('-')[0])
 current=viewpoint(id,side)
 const {lat,lng,heading}=current,loc=lat+','+lng
 by('number').textContent=(select.selectedIndex+1)+' / '+locations.length
 by('coord').textContent=loc.replace(',',', ')+' · '+heading+'°'
 by('note').textContent=current.z< -2250?
  'El acceso a Bonanza está a la derecha de la N-322 al salir hacia Albacete. Usa la vista aérea para comparar las explanadas y los edificios.':
  current.z< -1250?
  'El camino une Huertas y Correos con la N-322. Pasa por el cementerio y gira junto a la nave del portón rojo.':
  ['ferial','casetas','toros'].includes(id)?
  'Esta zona se recreó con fotos del recinto y la vista aérea. Street View puede situarte en la carretera.':
  id==='barra'?'Acércate al portón verde. Salta a la barra y vuelve a saltar para subir al tejadillo. Para bajar, salta desde la barandilla mirando a la calle.':
  id==='bidon'?'Salta al bidón junto a la bajante y vuelve a saltar para subir al balcón. Para bajar, mira hacia Zapateros y salta.':
  id==='reja'?'Acércate de frente a la reja y salta para trepar al tejado. Para bajar, salta desde el borde mirando a la calle.':
  vistasAltas.some(v=>v[0]===id)?'El camino rodea las cuadras entre Bolea y Mayor. Street View puede situarte en la pista más cercana.':
  current.underBridge||['paso','subida','puente','aletas'].includes(id)?'Esta vista está a pie de calle. Street View puede situarte en la N-322, encima del túnel.':
  missing.has(id)?'Sin imagen útil en la revisión. Para este punto se usó la ortofoto del IGN.':
  nearby.has(i)?'Street View puede mostrar una vía cercana. Comprueba el cruce en la vista aérea.':
  'Abre las dos vistas para comparar el entorno desde la misma orientación.'
 by('game').href='individual.html?vista='+encodeURIComponent(id)+'&lado='+side
 by('link').href='#'+id+'/'+side
 by('street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint='+loc+'&heading='+heading+'&pitch=0&fov=90'
 by('air').href='https://www.google.com/maps/@?api=1&map_action=map&center='+loc+'&zoom=20&basemap=satellite'
 by('earth').href='https://earth.google.com/web/search/'+loc
 for(const b of document.querySelectorAll('[data-side]'))b.setAttribute('aria-pressed',String(b.dataset.side===side))
 draw()
}
select.onchange=update
for(const b of document.querySelectorAll('[data-side]'))b.onclick=()=>{side=b.dataset.side;update()}
for(const [button,delta] of [['prev',-1],['next',1]])by(button).onclick=()=>{
 select.selectedIndex=(select.selectedIndex+delta+locations.length)%locations.length
 update()
}
by('in').onclick=()=>{zoom=Math.min(16,zoom*2);draw()}
by('out').onclick=()=>{zoom=Math.max(1,zoom/2);draw()}
by('whole').onclick=()=>{zoom=1;draw()}
canvas.onclick=e=>{
 let best=24
 for(const [id,x,z] of locations){
  const [u,v]=project(x,z),d=Math.hypot(e.offsetX-u,e.offsetY-v)
  if(d<best){best=d;select.value=id}
 }
 update()
}
function openLocation(){
 const [id,direction]=window.location.hash.slice(1).split('/')
 if(viewpoint(id,direction)){
  select.value=id
  side=['izq','der'].includes(direction)?direction:'frente'
 }
 update()
}
window.addEventListener('resize',draw)
window.addEventListener('hashchange',openLocation)
openLocation()
