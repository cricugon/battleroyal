import {path,streetMap,streetLabels} from './streetMap.js'
import {approachN322} from './shared/bonanza.js'
import {HORCAJO,ALCARAZ,POVEDILLA,JUNCTION,ROUTE} from './shared/povedilla.js'
import {drawCorderoRoute} from './corderoRoutes.js'
import {drawHarinaRoute} from './harinaRoute.js'
import {riverHighway,quarryHighway,drawRiverRoute} from './riverRoute.js'
import {quarry} from './shared/quarry.js'
import {RIVER_TURN} from './shared/river.js'
import {rings} from './shared/perimeter.js'

export function drawPlan(g,view,player,bounds,drops=[]){
 const {town,road,yard,split,townWidth,duel,marker,mapScale,south,exit}=view
 const {width:w,height:h}=g.canvas
 const river=player.harinaRoute==='river'&&!duel
 const pit=player.harinaRoute==='quarry'&&!duel
 function draw(part,x,y,width,height,range){
  g.save()
  g.beginPath();g.rect(x,y,width,height);g.clip()
  g.fillStyle='#334149';g.fillRect(x,y,width,height)
  g.save();g.translate(...part.marker([0,0]));g.scale(part.scale,part.scale)
  if(part===south)path(g,pit?quarryHighway:river?riverHighway:ROUTE,null,'#edaf54',5/part.scale,false)
  else streetMap(g,part.cx,part.cz,range)
  if(part!==yard)drawCorderoRoute(g,player.corderoMarker?.route,4/part.scale)
  if(part===town||part===south)drawHarinaRoute(g,player.harinaMarker,4/part.scale)
  if((river||pit)&&(part===town||part===south))drawRiverRoute(g,player.crayfishMarker,4/part.scale)
  if(bounds&&part!==south)for(const ring of rings(bounds))path(g,ring,null,'#ff565b',Math.max(3,2.4/part.scale))
  g.restore()
  if(part===town)streetLabels(g,marker,player)
  g.restore()
 }
 draw(town,0,0,townWidth,h,500)
 if(!duel){
  const width=w-townWidth
  draw(yard,townWidth,0,width,split,270)
  draw(road,townWidth,split,width,exit-split,1100)
  if(south)draw(south,townWidth,exit,width,h-exit,3200)
  g.save()
  const ribbon=south?39:61
  g.fillStyle='#182a32';g.fillRect(townWidth,0,width,56);g.fillRect(townWidth,exit-ribbon,width,ribbon)
  g.strokeStyle='#9cb6bc';g.lineWidth=2
  path(g,[[townWidth,0],[townWidth,h]],null,'#9cb6bc',2,false)
  path(g,[[townWidth,split],[w,split]],null,'#9cb6bc',1,false)
  g.textAlign='center';g.fillStyle='#ffcf5c';g.font='27px Cond'
  g.fillText('VENTA BONANZA',townWidth+width/2,25,width-18)
  g.font='20px Cond'
  g.fillText('↑  EL CUBILLO  ·  ARQUILLO',townWidth+width/2,48,width-18)
  g.font='27px Cond'
  g.fillText(south?'ROBLEDO':'↓  ROBLEDO',townWidth+width/2,exit-ribbon/2+8)
  for(const [top,dist] of south?[[406,'1 km'],[724,pit?'1 km':'4 km']]:[[645,'1 km']]){
   g.fillStyle='#b72931';g.fillRect(townWidth+9,top,71,35)
   g.font='22px Cond';g.fillStyle='#fff';g.fillText('N-322',townWidth+44,top+25)
   g.font='20px Cond';g.fillStyle='#fffaed';g.fillText(dist,townWidth+44,top+60)
  }
  const branch=river?[[RIVER_TURN,'← Villanueva']]:[[JUNCTION,'←  CM-3208'],[POVEDILLA,'Povedilla']]
  if(south)for(const [point,label] of [[quarry,'Cantera'],...pit?[]:[[HORCAJO,'El Horcajo'],[ALCARAZ,'Alcaraz'],...branch]]){
   const [a,b]=south.marker([point.x,point.z])
   g.fillStyle='#fff3c9';g.beginPath();g.arc(a,b,5,0,Math.PI*2);g.fill()
   g.font='23px Cond';g.textAlign='left'
   if(point===POVEDILLA)g.fillText(label,a-23,b-31)
   else g.fillText(label,a+13,b+7)
  }
  const [cx,cz]=road.marker([214,-1496])
  g.textAlign='left';g.fillText('Cementerio',cx+12,cz+48)
  const [x,y]=town.marker(approachN322[0])
  g.textAlign='right';g.fillText('BONANZA  ↑',x-24,y-37)
  const [u,v]=town.marker([189,-1250])
  g.textAlign='left';g.fillText('↑  Cementerio',u+22,v-11,townWidth-u-112)
  if(south)g.fillText(pit?'↙  Cantera de El Horcajo':river?'↙  Villanueva de la Fuente':'↙  Povedilla',20,h-105)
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
