import {inNava,navaDemo,navaEntry,navaEnd,navaPlots,navaRoad,navaRoadZ,navaTrees} from './shared/nava.js'
import {pigBarn,barnPoint,josuaStart} from './shared/pigBarn.js'
import {navaBikeParks} from './shared/bikeParks.js'
import {dot,path} from './streetMap.js'

const ink='#1c272c',paper='#fff1ca',own='#77dbc0',track='#ffe3ac'
const all=[navaDemo,...navaPlots]

function land(g,p,overview){
 g.lineJoin='round'
 g.fillStyle='#827251'
 g.fillRect(navaEntry.x-4500,navaEntry.z-3500,12000,7200)
 function lane(line,width){
  path(g,line,null,'#73573e',width*1.35,false)
  path(g,line,null,track,width,false)
 }
 lane(navaRoad,overview?13:6.4)
 if(overview||Math.abs(p.x-pigBarn.x)<215){
  const access=barnPoint(0,-15)
  lane([[access.x,navaRoadZ(access.x)],[access.x,access.z]],overview?9:5)
  g.save()
  g.translate(pigBarn.x,pigBarn.z)
  g.rotate(-pigBarn.yaw)
  const h=overview?26:15
  g.fillStyle=ink
  g.fillRect(-61,-h,122,h*2)
  g.fillStyle='#ce8057'
  g.fillRect(-60,overview?-24:-14,120,overview?48:28)
  if(!overview){
   g.fillStyle=paper;g.fillRect(-60,-3,120,6);g.fillRect(-5,-15,10,30)
   if(p.pigPen){
    const i=(p.pigPen-1)%10
    g.fillStyle=own
    g.fillRect(11*(i<5?i-5:i-4)-5,p.pigPen<=10?-15:3,10,12)
   }
  }
  g.restore()
 }
 for(const t of all){
  const [x,z]=t.center,gate=t.gate
  if(!overview&&Math.abs(p.x-x)>215)continue
  const mine=p.navaOwned?.includes(t.id),rented=p.navaRented?.includes(t.id)
  const colour=rented?'#87e2d9':mine?own:t===navaDemo?'#dcba7e':p.navaFields?.[t.id]?.owner?'#b59872':'#e2bd82'
  lane([[x,navaRoadZ(x)],[x,gate.z-2]],overview?7:4)
  path(g,t.pts,colour,mine?'#236553':'#61442d',overview?4:1.6)
  g.save()
  g.translate(x,overview?z:gate.z-10)
  if(!overview)g.rotate(-p.yaw)
  g.fillStyle=ink;g.textAlign='center'
  g.font=overview?'bold 42px Cond, sans-serif':'bold 12px Cond, sans-serif'
  g.fillText(t.id,0,overview?14:4,t.width-10)
  g.restore()
 }
 for(const t of navaTrees){
  if(overview||Math.abs(p.x-t.x)<150)dot(g,t.x,t.z,t.r*(overview?1.9:1),'#405937')
 }
}
export function localNavaMap(g,p){
 g.save()
 land(g,p,false)
 g.restore()
}

// El atlas mantiene la orientación norte y las mismas lindes de los
// campos. La flecha no se oculta al acercarse a una esquina del mapa.
export function drawNavaPlan(g,p,arrow,solo=false){
 const {width:w,height:h}=g.canvas
 const scale=Math.min((w-120)/(navaEnd.x-navaEntry.x),(h-126)/1160)
 const left=(w-scale*(navaEnd.x-navaEntry.x))/2,mid=h/2
 const marker=(x,z)=>[left+(x-navaEntry.x)*scale,mid+(z-navaEntry.z-105)*scale]
 g.save()
 g.save()
 g.translate(...marker(0,0));g.scale(scale,scale)
 land(g,p,true)
 g.restore()
 g.textAlign='left'
 g.fillStyle=ink;g.fillRect(0,0,w,78);g.fillRect(0,h-55,w,55)
 g.fillStyle=paper;g.font='42px Cond, sans-serif';g.fillText('La Nava',30,52)
 g.textAlign='right';g.font='27px Cond, sans-serif';g.fillText('Camino del Cementerio   ·   20 parcelas de secano',w-32,49)
 g.textAlign='left'
 for(const [colour,x,text] of [['#e2bd82',32,'Libre'],['#b59872',198,'Con dueño'],[own,420,'Tu parcela']]){
  g.fillStyle=colour;g.fillRect(x,h-37,20,20)
  g.fillStyle=paper;g.fillText(text,x+34,h-17)
 }
 function label(t,name,dx){
  const [u,v]=marker(t.x,t.z)
  const width=g.measureText(name).width+22,left=u+dx
  dot(g,u,v,6,track,ink)
  g.fillStyle=ink;g.fillRect(left,v+21,width,39)
  g.fillStyle=paper;g.fillText(name,left+11,v+50)
 }
 label(navaEntry,'← Robledo',-20)
 label(navaEnd,'La Vega →',-114)
 if(!solo)for(const park of navaBikeParks){
  const [u,v]=marker(park.x,park.z)
  const x=u<w/2?u-22:u-116
  dot(g,u,v,6,'#104993',paper)
  g.fillStyle='#104993';g.fillRect(x,v+68,138,39)
  g.fillStyle='white';g.fillText('P · Vespino',x+11,v+97,116)
 }
 const [jx,jy]=marker(josuaStart.x,josuaStart.z)
 const target=p.pigMarker
 const tag=p.pigPen?'Josua · Corral '+p.pigPen:'Granja de Josua'
 const span=g.measureText(tag).width+26
 path(g,[[jx,jy],[jx-68,jy+10],[jx-140,jy+10]],null,track,3,false)
 g.fillStyle=ink;g.fillRect(jx-140-span,jy-10,span,40)
 g.fillStyle=target?'#ffdc78':paper;g.fillText(tag,jx-127-span,jy+19)
 if(target){
  const [x,y]=marker(target.x,target.z)
  dot(g,x,y,17,ink,'#ffcb49',3)
  g.textAlign='center';g.fillStyle='#ffcb49';g.fillText('M',x,y+9)
 }
 const job=p.julesMarker
 if(job&&inNava(job.x,job.z)){
  const [x,y]=marker(job.x,job.z)
  dot(g,x,y,17,ink,'#ffcb49',3)
  g.textAlign='center';g.fillStyle='#ffcb49';g.fillText('M',x,y+9)
 }
 arrow(g,...marker(p.x,p.z),p.yaw,19)
 g.restore()
}
