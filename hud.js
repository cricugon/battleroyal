import {BOUNDS} from './shared/perimeter.js'
import {mapCenter,mapViewport} from './mapViewport.js'
import {ITEMS} from './shared/catalog.js'
import {places,dist} from './world.js'
import {path,dot,pins,streetMap,streetLabels} from './streetMap.js'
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
export function attachHUD(player,cars=[]){
 const large=by('large'),mctx=large.getContext('2d')
 const {mapScale,marker,worldPoint,click}=mapViewport(large)
 const radar=createRadar()
 const miniSignals=createSignals(by('miniSignals'),radar)
 const mapSignals=createSignals(by('mapSignals'),radar,marker,mapScale)
 let active=-1,drops=[],pick=null
 function highlight(i){active=i;showMap()}
 let d=by('destinations')
 for(let i=0;i<places.length;i++){
 const btn=document.createElement('button');btn.innerHTML='<i>'+(i+1)+'</i>'+places[i][2]+'<span></span>';btn.onclick=()=>highlight(i);d.append(btn)
 }
 large.addEventListener('click',e=>{
 const [x,z]=click(e)
 if(pick){
  const [u,v]=worldPoint(x,z)
  return pick({x:u,z:v})
 }
 let n=-1,near=31;pins.forEach((q,i)=>{let r=dist(x,z,...marker(q));if(r<near){n=i;near=r}})
 highlight(n)
 })
 function showMap(){
 let g=mctx;g.fillStyle='#334149';g.fillRect(0,0,1180,1020)
 g.save();g.translate(...marker([0,0]));g.scale(mapScale,mapScale)
 streetMap(g,...mapCenter,500)
 path(g,BOUNDS,null,'#ff565b',3)
 for(const q of drops)if((q.x-player.x)**2+(q.z-player.z)**2<=75**2)dot(g,q.x,q.z,3.5,'#ffcf50','#312815',1.4)
 g.restore()
 streetLabels(g,marker,player)
 g.strokeStyle='#fffd';g.lineWidth=2;g.fillStyle='#fff';g.textAlign='center';g.font='30px Cond';g.fillText('N',1122,57)
 path(g,[[1122,69],[1135,113],[1122,101],[1109,113]],'#fcfcf8')
 g.lineWidth=3;g.strokeStyle='#fefefa';g.strokeRect(40,970,100*mapScale,4);g.font='21px Barlow';g.fillText('100 m',40+50*mapScale,956)
 for(let [i,p] of pins.entries()){
 let [x,z]=marker(p)
 d.children[i].classList.toggle('active',active===i)
 if(i===active){
  g.save();g.setLineDash([6,7])
  path(g,[marker([player.x,player.z]),[x,z]],null,'#ffdc84',4,false)
  g.restore();dot(g,x,z,35,'#ffc94655','#ffdc84',5)
 }
 dot(g,x,z,i>=11?19:22,'#15222d','#ffcb49',3)
 g.fillStyle='#ffdf77';g.font=(i>=11?'24':'28')+'px Cond';g.fillText(i+1,x,z+9)
 d.children[i].lastChild.textContent=Math.round(dist(p[0],p[1],player.x,player.z))+' m'
 }
 parkingIcons(g,cars,marker)
 missionPin(g,marker,player.missionMarker)
 missionPin(g,marker,player.forageMarker)
 missionPin(g,marker,player.housingMarker)
 arrow(g,...marker([player.x,player.z]),player.yaw,19)
 mapSignals(performance.now(),null,true)
 }
 const miniMap=createMiniMap(player,102,BOUNDS,cars)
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
