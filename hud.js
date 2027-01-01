import {boundsFor} from './shared/perimeter.js'
import {bonanzaPlaces} from './shared/bonanza.js'
import {mapViewport} from './mapViewport.js'
import {drawPlan} from './routeMap.js'
import {markVega} from './vegaMap.js'
import {inNava} from './shared/nava.js'
import {drawNavaPlan} from './navaMap.js'
import {inLake} from './shared/arquillo.js'
import {drawLakePlan,fishingPoint,lakePanel} from './arquilloMap.js'
import {ITEMS} from './shared/catalog.js'
import {places,dist} from './world.js'
import {path,dot,pins} from './streetMap.js'
import {arrow,createMiniMap,parkingIcons,missionPin} from './miniMap.js'
import {createRadar} from './online/radar.js'
import {createSignals} from './online/signals.js'
export const by=id=>document.getElementById(id)
const pi=Math.PI
function compass(p){
 let g=by('bearing').getContext('2d'),deg=-p.yaw*180/pi
 g.clearRect(0,0,900,102);g.textAlign='center'
 let t=Math.round(deg/5)*5
 for(let k=t-65;k<=t+65;k+=5){
 const x=450+(k-deg)*7.1,major=k%45===0,mid=k%15===0;
 g.globalAlpha=Math.min(1,Math.max(0,(450-Math.abs(x-450))/132));
 g.fillStyle=(k%360===0?'#ffcd48':'#fff');
 let y=63;g.fillRect(x-1.6,y,major?4:2.4,major?20:mid?14:8);
 if(major){g.font=(k%90===0?'37px':'30px')+' Cond, sans-serif';g.fillText(['N','NE','E','SE','S','SO','O','NO'][((k/45)%8+8)%8],x,53)}
 }
 g.globalAlpha=1
}
export function attachHUD(player,cars=[],duel=false){
 const large=by('large'),mctx=large.getContext('2d')
 const standard=mapViewport(large,duel),extension=mapViewport(large,duel,true)
 const layout=()=>player.harinaRoute?extension:standard
 const {mapScale,click}=standard,marker=point=>layout().marker(point)
 const destinations=duel?pins.slice(0,-bonanzaPlaces.length):pins
 const radar=createRadar()
 const miniSignals=createSignals(by('miniSignals'),radar)
 const drawSignals=createSignals(by('mapSignals'),radar,marker,mapScale)
 function mapSignals(time,view,force){
  if(!inLake(player.x,player.z)&&!inNava(player.x,player.z))drawSignals(time,view,force)
 }
 let active=-1,drops=[],pick=null
 function highlight(i){active=i;showMap()}
 let d=by('destinations')
 const showLake=!duel&&lakePanel(d)
 for(let i=0;i<destinations.length;i++){
 const btn=document.createElement('button');btn.innerHTML='<i>'+(i+1)+'</i>'+places[i][2]+'<span></span>';btn.onclick=()=>highlight(i);d.append(btn)
 }
 large.addEventListener('click',e=>{
 if(inLake(player.x,player.z)||inNava(player.x,player.z))return
 const [x,z]=click(e)
 if(pick){
  const [u,v]=layout().worldPoint(x,z)
  return pick({x:u,z:v})
 }
 let n=-1,near=31;destinations.forEach((q,i)=>{let r=dist(x,z,...marker(q));if(r<near){n=i;near=r}})
 highlight(n)
 })
 function showMap(){
 const g=mctx
 if(inNava(player.x,player.z)){
  showLake(player)
  by('mapSignals').getContext('2d').clearRect(0,0,large.width,large.height)
  return drawNavaPlan(g,player,arrow)
 }
 if(showLake&&showLake(player)){
  by('mapSignals').getContext('2d').clearRect(0,0,large.width,large.height)
  return drawLakePlan(g,player,arrow)
 }
 drawPlan(g,layout(),player,boundsFor(duel,player.harinaRoute),drops)
 for(let [i,p] of destinations.entries()){
 let [x,z]=marker(p)
 d.children[i].classList.toggle('active',active===i)
 if(i===active){
  g.save();g.setLineDash([6,7])
  if((p[1]>=-1250)===(player.z>=-1250))path(g,[marker([player.x,player.z]),[x,z]],null,'#ffdc84',4,false)
  g.restore();dot(g,x,z,35,'#ffc94655','#ffdc84',5)
 }
 dot(g,x,z,i>=11?19:22,'#15222d','#ffcb49',3)
 g.fillStyle='#ffdf77';g.font=(i>=11?'24':'28')+'px Cond';g.fillText(i+1,x,z+9)
 d.children[i].lastChild.textContent=Math.round(dist(p[0],p[1],player.x,player.z))+' m'
 }
 parkingIcons(g,cars,marker,!duel)
 if(!duel)markVega(g,marker,player.navaUnlocked)
 missionPin(g,marker,player.missionMarker)
 missionPin(g,marker,player.forageMarker)
 if(!duel)missionPin(g,marker,player.julesMarker)
 if(!duel)missionPin(g,marker,player.bikeMarker)
 if(!duel)missionPin(g,marker,player.builderMarker)
 missionPin(g,marker,player.housingMarker)
 missionPin(g,marker,player.fiestaMarker)
 missionPin(g,marker,player.corderoMarker)
 missionPin(g,marker,player.harinaMarker)
 missionPin(g,marker,player.huntMarker)
 missionPin(g,marker,player.wineMarker)
 missionPin(g,marker,player.wineOther)
 if(!duel)missionPin(g,marker,fishingPoint(player))
 if(!duel)missionPin(g,marker,player.crayfishMarker)
 if(!duel)missionPin(g,marker,player.birdMarker)
 if(!duel)missionPin(g,marker,player.riverMarker)
 arrow(g,...marker([player.x,player.z]),player.yaw,19)
 mapSignals(performance.now(),null,true)
 }
 const miniMap=createMiniMap(player,102,boundsFor(duel),cars)
 let lastYaw
 return {showMap,radar,mapSignals,selectTarget(fn){pick=fn},setLoot(loot){drops=loot.filter(q=>ITEMS[q.item].type==='weapon'||q.item==='knife')},
 paint(time,reload,kick,aim,sprint,hit,hidden,force=false){
 const view=miniMap(time,force,drops)
 miniSignals(time,view,view.time===time)
 if(force||player.yaw!==lastYaw){compass(player);lastYaw=player.yaw}
 by('hit').style.opacity=hit>0?1:0
 by('reticle').style.opacity=hidden||reload?0:1-aim*.7
 by('reticle').style.transform='translate(-50%,-50%) scale('+(1+kick*.66+sprint*.32)+')'
 }}
}
