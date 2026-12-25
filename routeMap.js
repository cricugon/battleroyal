import {path,streetMap,streetLabels} from './streetMap.js'
import {approachN322} from './shared/bonanza.js'
import {drawCorderoRoute} from './corderoRoutes.js'
import {rings} from './shared/perimeter.js'

export function drawPlan(g,view,player,bounds,drops=[]){
 const {town,road,yard,split,townWidth,duel,marker,mapScale}=view
 const {width:w,height:h}=g.canvas
 function draw(part,x,y,width,height,range){
  g.save()
  g.beginPath();g.rect(x,y,width,height);g.clip()
  g.fillStyle='#334149';g.fillRect(x,y,width,height)
  g.save();g.translate(...part.marker([0,0]));g.scale(part.scale,part.scale)
  streetMap(g,part.cx,part.cz,range)
  if(part!==yard)drawCorderoRoute(g,player.corderoMarker?.route,4/part.scale)
  if(bounds)for(const ring of rings(bounds))path(g,ring,null,'#ff565b',Math.max(3,2.4/part.scale))
  g.restore()
  if(part===town)streetLabels(g,marker,player)
  g.restore()
 }
 draw(town,0,0,townWidth,h,500)
 if(!duel){
  const width=w-townWidth
  draw(yard,townWidth,0,width,split,270)
  draw(road,townWidth,split,width,h-split,1100)
  g.save()
  g.fillStyle='#182a32';g.fillRect(townWidth,0,width,56);g.fillRect(townWidth,h-61,width,61)
  g.strokeStyle='#9cb6bc';g.lineWidth=2
  path(g,[[townWidth,0],[townWidth,h]],null,'#9cb6bc',2,false)
  path(g,[[townWidth,split],[w,split]],null,'#9cb6bc',1,false)
  g.textAlign='center';g.fillStyle='#ffcf5c';g.font='27px Cond'
  g.fillText('VENTA BONANZA',townWidth+width/2,36)
  g.fillText('↓  ROBLEDO',townWidth+width/2,h-23)
  g.fillStyle='#b72931';g.fillRect(townWidth+9,645,71,35)
  g.font='22px Cond';g.fillStyle='#fff';g.fillText('N-322',townWidth+44,670)
  g.font='20px Cond';g.fillStyle='#fffaed';g.fillText('1 km',townWidth+44,705)
  const [cx,cz]=road.marker([214,-1496])
  g.textAlign='left';g.fillText('Cementerio',cx+12,cz+48)
  const [x,y]=town.marker(approachN322[0])
  g.textAlign='right';g.fillText('BONANZA  ↑',x-24,y-37)
  const [u,v]=town.marker([189,-1250])
  g.textAlign='left';g.fillText('↑  Cementerio',u+22,v-11,townWidth-u-112)
  g.restore()
 }
 for(const q of drops)if((q.x-player.x)**2+(q.z-player.z)**2<=75**2){
  const [x,y]=marker([q.x,q.z])
  g.beginPath();g.arc(x,y,4.6,0,Math.PI*2);g.fillStyle='#ffcf50';g.fill()
  g.strokeStyle='#312815';g.lineWidth=1.6;g.stroke()
 }
 g.save()
 g.translate(townWidth-58,0)
 g.strokeStyle='#fffd';g.lineWidth=2;g.fillStyle='#fff';g.textAlign='center';g.font='30px Cond';g.fillText('N',0,57)
 path(g,[[0,69],[13,113],[0,101],[-13,113]],'#fcfcf8')
 g.restore()
 g.textAlign='center';g.lineWidth=3;g.strokeStyle='#fefefa';g.fillStyle='#fff'
 g.strokeRect(40,970,100*mapScale,4);g.font='21px Barlow';g.fillText('100 m',40+50*mapScale,956)
}
