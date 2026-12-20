import {BOUNDS} from './shared/perimeter.js'
import {ITEMS} from './shared/catalog.js'
let drops=[]
import {allFences} from './walls.js'
import lots from './geo/lots.json'
import {garden} from './libraryGround.js'
import {schoolParcel} from './schoolGround.js'
import {football,tennis,court} from './sportsGround.js'
import {underfoot} from './underpass.js';
import {houses,squares,grounds,roads,ground,places,trees,dist,street} from './world.js'
export const by=id=>document.getElementById(id)
const pi=Math.PI,tau=2*pi
const marker=([x,z])=>[590+(x+5)*1.41,510+(z+911)*1.41]
function path(g,points,fill,stroke,width=1,loop=true){
 g.beginPath();for(let [x,z] of points)g.lineTo(x,z)
 if(loop)g.closePath()
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
function dot(g,x,z,r,c,border,width=2){
 g.beginPath();g.arc(x,z,r,0,tau);g.fillStyle=c;g.fill()
 if(border){g.lineWidth=width;g.strokeStyle=border;g.stroke()}
}
function layout(g,x,z,size,scale,big,px=x,pz=z){
 g.lineJoin=g.lineCap='round'
 for(let k of grounds){
 if(['grassland','park','cemetery','pitch','tennis','soccer','swimming','bullfighting'].includes(k.type))
 path(g,k.pts,k.type==='swimming'?'#5595a8':k.type==='bullfighting'?'#b99058':'#4a7763')
 }
 const near=(a,b)=>Math.abs(a-x)<size+42&&Math.abs(b-z)<size+42
 for(let q of lots)if(near(...q.pts[0]))path(g,q.pts,({grass:'#455d52',dirt:'#5b5650',concrete:'#525b5f',gravel:'#525651'})[q.type])
 for(let q of allFences)if(near(...q.pts[0]))path(g,q.pts,null,q.type==='gate'?'#d4b68e':'#8c8a7f',q.type==='gate'?.88:.535,false)
 path(g,garden,'#4e745d','#a7aa8e',.725)
 path(g,schoolParcel,'#9b795a','#d2b88a',.787)
 for(let [pitch,color] of [[football,'#578255'],[tennis,'#808bab'],[court,'#b57762']]){
    let {x:X,z:Z,dx,dz,L,W}=pitch
    if(!near(X,Z))continue
    let pt=(a,b)=>[X+dx*a-dz*b,Z+dz*a+dx*b]
    path(g,[pt(-L,-W),pt(-L,W),pt(L,W),pt(L,-W)],color,'#a2ac94',.667)
    path(g,[pt(0,W),pt(0,-W)],null,'#dcdac3',.583,false)
 }
 for(let [a,b,r] of trees)if(Math.abs(a-x)<size&&Math.abs(b-z)<size)dot(g,a,b,r*1.12,'#517461')
 for(let h of houses)if(Math.abs(h.ctr[0]-x)<size+25&&Math.abs(h.ctr[1]-z)<size+25)path(g,h.pts,'#676e70','#343d43',.92)
 for(let s of squares)path(g,s.pts,'#dcd7c6')
 for(let r of roads){
 let n=r.type==='trunk'?9.5:r.type==='residential'?5.2:3.3
 path(g,r.pts,null,n===9.5?'#edaf54':n===5.2?'#e1ddce':'#a6a99f',n,false)
 }
 path(g,BOUNDS,null,'#ff565b',big?3:2)
 for(const q of drops)if(Math.hypot(q.x-px,q.z-pz)<=75)dot(g,q.x,q.z,big?3.5:2.55,'#ffcf50','#312815',big?1.4:1)
}
function arrow(g,x,z,yaw,r){
 g.save();g.translate(x,z);g.rotate(-yaw);g.shadowColor='#17232e';g.shadowBlur=6;
 path(g,[[0,-r],[r*.735,r*.75],[0,r*.37],[-r*.735,r*.75]],'#ffca42','#16232d',r*.231)
 g.shadowBlur=0;g.strokeStyle='white';g.lineWidth=r*.099;g.stroke()
 g.restore()
}
const pois=[[-42.1,-898,'★'],[108,-1031,'✝'],[-165,-965,'◉'],[-120,-1031,'≈'],[13,-956,'+'],[-144,-871,'+']]
function miniMap(p){
 let g=by('mini').getContext('2d'),n=208,r=96,s=n/r
 g.fillStyle='#374449';g.fillRect(0,0,416,416)
 g.save();g.translate(n,n);g.rotate(p.yaw);g.scale(s,s);g.translate(-p.x,-p.z)
 layout(g,p.x,p.z,r,s,false)
 g.restore()
 for(let [x,z,token] of pois){
 let u=x-p.x,v=z-p.z,ds=Math.hypot(u,v)
 if(ds>118||ds<18)continue
 let t=Math.atan2(v,u)+p.yaw,X=n+Math.cos(t)*Math.min(182,s*ds),Y=n+Math.sin(t)*Math.min(182,s*ds)
 dot(g,X,Y,15,token==='★'?'#faca45':'#69dfd7','#1b2932',3);g.font='bold 22px Arial';g.fillStyle='#172531';g.textAlign='center';g.fillText(token,X,Y+8)
 }
 let grad=g.createRadialGradient(n,n,5,n,n,124);grad.addColorStop(0,'#ffcb479c');grad.addColorStop(1,'#ffcb4700')
 g.beginPath();g.moveTo(n,n);g.arc(n,n,124,-2.16,-.98);g.fillStyle=grad;g.fill()
 let shade=g.createRadialGradient(n,n,123,n,n,212);shade.addColorStop(0,'#06172b00');shade.addColorStop(1,'#05152366');g.fillStyle=shade;g.fillRect(0,0,416,416)
 let a=n+Math.sin(p.yaw)*177,b=n-Math.cos(p.yaw)*177
 dot(g,a,b,24,'#1b272df7','#fffa',2)
 g.font='31px Cond, sans-serif';g.textAlign='center';g.fillStyle='white';g.fillText('N',a,b+11)
 arrow(g,n,n,0,34)
 by('street').textContent=p.tunnel?'Calle Mayor':street(p.x,p.z)
 by('alt').textContent=Math.round(1000+underfoot(p,p.x,p.z))+' m'
}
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
export function attachHUD(player){
 let active=-1
 function highlight(i){active=i;showMap()}
 let d=by('destinations'),large=by('large'),mctx=large.getContext('2d')
 for(let i=0;i<places.length;i++){
 const btn=document.createElement('button');btn.innerHTML='<i>'+(i+1)+'</i>'+places[i][2]+'<span></span>';btn.onclick=()=>highlight(i);d.append(btn)
 }
 large.addEventListener('click',e=>{
 let r=large.getBoundingClientRect(),x=(e.clientX-r.left)*1180/r.width,z=(e.clientY-r.top)*1020/r.height
 let n=-1,near=31;places.forEach((q,i)=>{let r=dist(x,z,...marker(q));if(r<near){n=i;near=r}})
 highlight(n)
 })
 function showMap(){
 let g=mctx;g.fillStyle='#334149';g.fillRect(0,0,1180,1020)
 g.save();g.translate(...marker([0,0]));g.scale(1.41,1.41)
 layout(g,-5,-911,500,1.41,true,player.x,player.z)
 g.restore()
 g.strokeStyle='#fffd';g.lineWidth=2;g.fillStyle='#fff';g.textAlign='center';g.font='30px Cond';g.fillText('N',1122,57)
 path(g,[[1122,69],[1135,113],[1122,101],[1109,113]],'#fcfcf8')
 g.lineWidth=3;g.strokeStyle='#fefefa';g.strokeRect(40,970,141,4);g.font='21px Barlow';g.fillText('100 m',110,956)
 for(let [i,p] of places.entries()){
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
 arrow(g,...marker([player.x,player.z]),player.yaw,19)
 }
 let prev=0,lastYaw
 return {showMap,setLoot(loot){drops=loot.filter(q=>ITEMS[q.item].type==='weapon')},
 paint(time,reload,kick,aim,sprint,hit,hidden,force=false){
 if(force||time-prev>102){miniMap(player);prev=time}
 if(force||player.yaw!==lastYaw){compass(player);lastYaw=player.yaw}
 by('hit').style.opacity=hit>0?1:0
 by('reticle').style.opacity=hidden||reload?0:1-aim*.7
 by('reticle').style.transform='translate(-50%,-50%) scale('+(1+kick*.66+sprint*.32)+')'
 }}
}
