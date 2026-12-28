import {AIR_RADIUS} from '../shared/streaks.js'
import {inCubillo} from '../shared/cubillo.js'
import {inVega} from '../shared/vega.js'
import {inLake} from '../shared/arquillo.js'
const red='#ff304e',orange='#ff892b',cyan='#45ecff',ink='#301723',navy='#052535'
const violet='#c881ff',plum='#271038'

function ring(g,x,y,r,width,color){
 g.beginPath()
 g.arc(x,y,r,0,Math.PI*2)
 g.lineWidth=width;g.strokeStyle=color;g.stroke()
}

function symbol(g,mark,alpha,now,x,y,r,bearing){
 const color=mark.echato?violet:mark.ally?cyan:mark.shot?orange:red
 g.save()
 g.translate(x,y)
 g.globalAlpha=alpha
 if(bearing!==undefined){
  // Off the minimap: point outwards rather than implying a nearby contact.
  g.rotate(bearing)
  g.beginPath()
  g.moveTo(1.25*r,0);g.lineTo(-r,r);g.lineTo(-.5*r,0);g.lineTo(-r,-r)
  g.closePath()
 }else if(mark.echato){
  g.beginPath()
  g.moveTo(1.25*r,0);g.lineTo(.625*r,1.08*r);g.lineTo(-.625*r,1.08*r)
  g.lineTo(-1.25*r,0);g.lineTo(-.625*r,-1.08*r);g.lineTo(.625*r,-1.08*r)
  g.closePath()
 }else if(mark.ally){
  g.beginPath()
  g.moveTo(-.9*r,0);g.lineTo(.9*r,0);g.moveTo(0,-.9*r);g.lineTo(0,.9*r)
  g.lineCap='square'
  g.lineWidth=r*1.36;g.strokeStyle=navy;g.stroke()
  g.lineWidth=r*.72;g.strokeStyle=cyan;g.stroke()
  g.restore()
  return
 }else if(mark.shot){
  const wave=Math.max(0,now-mark.time)%800/800
  g.globalAlpha=alpha*(1-wave)
  ring(g,0,0,r*(1.9+wave*1.6),.5*r,ink)
  ring(g,0,0,r*(1.9+wave*1.6),.3*r,orange)
  g.globalAlpha=alpha
  g.rotate(Math.PI/4)
  g.beginPath();g.rect(-r,-r,2*r,2*r)
 }else{
  g.beginPath();g.arc(0,0,r,0,Math.PI*2)
 }
 g.lineWidth=r*.76;g.strokeStyle=mark.echato?plum:mark.ally?navy:ink;g.stroke()
 g.fillStyle=color;g.fill()
 g.lineWidth=r*.18;g.strokeStyle='#fff9ed';g.stroke()
 if(mark.echato&&bearing===undefined){
  g.beginPath();g.arc(0,0,r*.42,0,Math.PI*2)
  g.fillStyle=plum;g.fill()
 }
 g.restore()
}

// Only clear and animate the transparent layer while there is something
// to show. The street plan and the 3D scene keep their own refresh rates.
export function createSignals(canvas,radar,marker,mapScale){
 const g=canvas.getContext('2d')
 const r=matchMedia('(pointer:coarse)').matches?15:11
 g.lineJoin='round'
 let painted=false,last=-Infinity,staticRevision=-1
 return (now,view,force=false)=>{
  // A stationary teammate shouldn't require clearing the entire village
  // overlay each frame. Keep drawing whenever a wave or fade is in flight.
  if(!force&&(now-last<32||staticRevision===radar.revision))return
  last=now
  staticRevision=radar.revision
  if(painted)g.clearRect(0,0,canvas.width,canvas.height)
  painted=false
  if(view){
   const wave=radar.sweep(now),n=view.centre
   if(wave>=0&&wave<1){
    staticRevision=-1
    g.globalAlpha=.72*(1-wave*wave)
    ring(g,n,n,30+(n-30)*wave,4,'#74ffdf')
    g.globalAlpha=1
    painted=true
   }
  }
  radar.areas((zone,preview,friendly)=>{
   let x,y,radius
   if(view){
    const dx=zone.x-view.x,dz=zone.z-view.z
    const a=Math.atan2(dz,dx)+view.yaw,d=Math.hypot(dx,dz)*view.scale
    radius=AIR_RADIUS*view.scale
    if(d>view.centre+radius)return
    x=view.centre+d*Math.cos(a);y=view.centre+d*Math.sin(a)
   }else{
    [x,y]=marker([zone.x,zone.z])
    radius=AIR_RADIUS*mapScale
   }
   painted=true
   g.save()
   ring(g,x,y,radius,7,ink)
   g.fillStyle=preview?'#ffcd4866':friendly?'#45ecff40':'#ff343c66';g.fill()
   const color=preview?'#ffdc64':friendly?cyan:'#ff5448'
   ring(g,x,y,radius,4,color)
   if(preview){
    g.translate(x,y)
    for(let i=0;i<4;i++){
     g.rotate(Math.PI/2)
     g.fillStyle=color;g.fillRect(-2,radius*.65,4,radius*.85)
    }
   }
   g.restore()
  })
  radar.each(now,(mark,alpha)=>{
   if(inCubillo(mark.x,mark.z)!==!!(view&&inCubillo(view.x,view.z)))return
   if(inVega(mark.x,mark.z)!==!!(view&&inVega(view.x,view.z)))return
   if(inLake(mark.x,mark.z)!==!!(view&&inLake(view.x,view.z)))return
   if(!mark.ally&&!mark.echato)staticRevision=-1
   painted=true
   if(!view){
    const [x,y]=marker([mark.x,mark.z])
    symbol(g,mark,alpha,now,x,y,r)
    return
   }
   const dx=mark.x-view.x,dz=mark.z-view.z
   const a=Math.atan2(dz,dx)+view.yaw,n=view.centre
   const distance=Math.hypot(dx,dz)*view.scale
   const size=mark.echato&&distance>n?r*1.3:r
   const d=Math.min(n-size*1.7,distance)
   symbol(g,mark,alpha,now,n+d*Math.cos(a),n+d*Math.sin(a),size,distance>n?a:undefined)
  })
 }
}
