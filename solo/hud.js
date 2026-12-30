import {places,dist} from '../world.js'
import {mapViewport} from '../mapViewport.js'
import {roadX} from '../shared/bonanza.js'
import {JUNCTION,POVEDILLA,southX,spurZ} from '../shared/povedilla.js'
import {nearestLane} from '../shared/cementerio.js'
import {inSoloBounds} from '../shared/perimeter.js'
import {dot,pins} from '../streetMap.js'
import {drawPlan} from '../routeMap.js'
import {inLake} from '../shared/arquillo.js'
import {inCubillo} from '../shared/cubillo.js'
import {cubilloMap,drawVegaPlan,markVega} from '../vegaMap.js'
import {inVega} from '../shared/vega.js'
import {inNava} from '../shared/nava.js'
import {julesStart} from '../shared/julesYard.js'
import {TITLE as JULES_TITLE} from '../shared/jules.js'
import {drawNavaPlan} from '../navaMap.js'
import {RIVER_GATE} from '../shared/river.js'
import {START as CRAYFISH_START,TITLE as CRAYFISH_TITLE} from '../shared/crayfish.js'
import {START as ANGLING,TITLE as FISHING_TITLE} from '../shared/fishing.js'
import {drawLakePlan,fishingPoint,lakePanel} from '../arquilloMap.js'
import {arrow,createMiniMap,parkingIcons,missionPin,missionPinLayout} from '../miniMap.js'
import {START} from '../shared/mowing.js'
import {START as CORDERO,TITLE as CORDERO_TITLE} from '../shared/cordero.js'
import {START as ALTAR,TITLE as FLOUR_TITLE} from '../shared/harina.js'
import {START as FAIR,TITLE as FAIR_TITLE} from '../shared/fiesta.js'
import {START as STABLES} from '../shared/forage.js'
import {START as CUBILLICO,TITLE as WINE_TITLE} from '../shared/wine.js'
import {ITEMS,rate} from '../shared/catalog.js'
import {gunSpec} from '../shared/store.js'
import {itemIcon,attackControls,reachText} from '../online/bag.js'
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
export function attachHUD(player,jump,cars,guns,select){
 let d=by('destinations'),large=by('large'),mctx=large.getContext('2d')
 const standard=mapViewport(large),extension=mapViewport(large,false,true)
 const layout=()=>player.harinaRoute?extension:standard
 const showLake=lakePanel(d)
 for(let i=0;i<places.length;i++){
 const btn=document.createElement('button');btn.innerHTML='<i>'+(i+1)+'</i>'+places[i][2]+'<span></span>';btn.onclick=()=>jump(i);d.append(btn)
 }
 const jobs=[['missionMarker','La primera siega',START],['forageMarker','Cuatro alpacas',STABLES],
  ['fiestaMarker',FAIR_TITLE,FAIR],['wineMarker',WINE_TITLE,CUBILLICO],['corderoMarker',CORDERO_TITLE,CORDERO],
  ['harinaMarker',FLOUR_TITLE,ALTAR],['fishingMarker',FISHING_TITLE,ANGLING],['crayfishMarker',CRAYFISH_TITLE,CRAYFISH_START],
  ['julesMarker',JULES_TITLE,julesStart],['riverMarker','Ir al río',RIVER_GATE]].map(([key,title,point])=>{
  const btn=document.createElement('button')
  btn.innerHTML='<i>M</i>'+title+'<span></span>'
  btn.onclick=()=>jump(-1,point.x,point.z,point.yaw)
  d.append(btn)
  const pin=()=>key==='fishingMarker'?fishingPoint(player):player[key]
  return {pin,btn,point}
 })
 large.addEventListener('click',e=>{
 if(inLake(player.x,player.z)||inCubillo(player.x,player.z)||inNava(player.x,player.z)||inVega(player.x,player.z))return
 const view=layout(),{marker,worldPoint,click}=view
 const [x,z]=click(e)
 for(const {pin,btn} of jobs)if(pin()?.kind==='start'){
  const {x:a,y:b,left,top,width}=missionPinLayout(marker,pin())
  if(dist(x,z,a,b)<22||x>=left&&x<=left+width&&z>=top&&z<=top+46)return btn.click()
 }
 let n=-1,near=31;pins.forEach((q,i)=>{let r=dist(x,z,...marker(q));if(r<near){n=i;near=r}})
 if(n!==-1)return jump(n)
 const [u,v]=worldPoint(x,z)
 if(x>=view.townWidth){
  // En móvil el corredor mide apenas unos píxeles. Llevar un toque
  // impreciso a la calzada a esa altura, nunca de vuelta a la plaza.
  if(view.south&&z>=view.exit){
   if(v>JUNCTION.z-140&&u<JUNCTION.x-80)return jump(-1,Math.max(POVEDILLA.x,u),spurZ(u))
   const south=Math.max(-795,Math.min(JUNCTION.z,v))
   return jump(-1,southX(south),south)
  }
  if(z<56||z>view.exit-(view.south?39:61))return
  if(z>=view.split){
   const lane=nearestLane(u,v,Math.min(49,Math.abs(u-roadX(v))))
   if(lane)return jump(-1,...lane)
   if(v< -1236)return jump(-1,roadX(v),v)
  }
  if(!inSoloBounds(u,v))return
 }
 jump(-1,u,v)
 })
 function showMap(){
 const view=layout(),{marker}=view
 const g=mctx
 if(inVega(player.x,player.z)){
  showLake(player)
  return drawVegaPlan(g,player,arrow)
 }
 if(inNava(player.x,player.z)){
  showLake(player)
  return drawNavaPlan(g,player,arrow,true)
 }
 if(inCubillo(player.x,player.z)){
  showLake(player)
  const {width:w,height:h}=g.canvas,scale=Math.min(w/210,h/124)
  g.save()
  g.translate(w/2,h/2)
  g.scale(scale,scale)
  cubilloMap(g,player,true)
  g.restore()
  return
 }
 if(showLake(player))return drawLakePlan(g,player,arrow)
 drawPlan(g,view,player)
 markVega(g,marker,player.navaUnlocked,true)
 for(let [i,p] of pins.entries()){
 let [x,z]=marker(p)
 dot(g,x,z,i>=11?19:22,'#15222d','#ffcb49',3)
 g.fillStyle='#ffdf77';g.font=(i>=11?'24':'28')+'px Cond';g.fillText(i+1,x,z+9)
 d.children[i].lastChild.textContent=Math.round(dist(p[0],p[1],player.x,player.z))+' m'
 }
 parkingIcons(g,cars,marker)
 for(const {pin,btn,point} of jobs){
  btn.hidden=pin()?.kind!=='start'
  btn.lastChild.textContent=Math.round(dist(point.x,point.z,player.x,player.z))+' m'
  missionPin(g,marker,pin())
 }
 missionPin(g,marker,player.wineOther)
 arrow(g,...marker([player.x,player.z]),player.yaw,19)
 }
 const miniMap=createMiniMap(player,82,null,cars)
 const choices=[...guns,{id:'fists'}]
 const buttons=choices.map(({id},index)=>{
  const btn=document.createElement('button'),def=ITEMS[id]
  btn.innerHTML='<kbd>'+(id==='fists'?'H':index+1)+'</kbd>'+itemIcon(id)+'<span></span><b>'+def.name+'</b><small></small>'
  btn.onclick=()=>select(index)
  by('weaponList').append(btn)
  return btn
 })
 function showWeapons(){
  choices.forEach(({id,mag,skin},index)=>{
   const def=gunSpec(id,player.storeUpgrades),btn=buttons[index]
   const damage=def.pellets?def.pellets+'×'+def.damage:def.damage
   const scope=def.zoom>=3||def.zoom>ITEMS[id].zoom?' · '+def.zoom.toLocaleString('es-ES')+'×':''
   btn.querySelector('small').innerHTML=def.type==='melee'?def.info+'<br>Alcance '+reachText(def):
    'Daño '+damage+' · '+def.range+' m<br>'+rate(def)+(def.auto?' · Auto':'')+scope
   if(skin&&btn.dataset.skin!==skin){
    btn.querySelector('svg').outerHTML=itemIcon(id,skin)
    btn.dataset.skin=skin
   }
   btn.setAttribute('aria-pressed',String(player.weapon===id))
   btn.querySelector('span').textContent=def.mag?mag+'/'+def.mag:''
  })
 }
 let lastYaw,ammo=-1,lastSpec,lastSkin
 return {showMap,showWeapons,paint(time,n,reload,kick,aim,sprint,hit,hidden,force=false){
 miniMap(time,force)
 if(force||player.yaw!==lastYaw){compass(player);lastYaw=player.yaw}
 const def=gunSpec(player.weapon,player.storeUpgrades)
 if(lastSpec!==def||lastSkin!==player.weaponSkin){
  lastSpec=def;lastSkin=player.weaponSkin;ammo=-1
  const label=attackControls(player.weapon,def)
  by('gun').setAttribute('aria-label','Elegir arma · '+label)
  by('number').firstElementChild.outerHTML=itemIcon(player.weapon,lastSkin)
 }
 if(ammo!==n){
 by('ammo').textContent=def.mag?n:reachText(def);ammo=n
 for(let i=0;i<def.mag;i++)by('bars').children[i].classList.toggle('spent',i>=n)
 }
 by('gun').hidden=hidden;by('loadingGun').textContent=reload?'Recargando…':def.mag&&n<=def.mag*.25?'R · Recargar':''
 by('hit').style.opacity=hit>0?1:0
 by('reticle').style.opacity=hidden||reload?0:1-aim;
 by('reticle').style.transform='translate(-50%,-50%) scale('+(1+kick*.66+sprint*.32)+')'
 }}
}
