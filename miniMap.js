import {street} from './world.js'
import {underfoot} from './underpass.js'
import {dot,path,pois,streetMap} from './streetMap.js'

const centre=208, radius=96, scale=centre/radius
const margin=Math.ceil(Math.SQRT2*radius)+2

function layer(size){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 return canvas.getContext('2d')
}

export function arrow(g,x,z,yaw,r){
 g.save();g.translate(x,z);g.rotate(-yaw);g.shadowColor='#17232e';g.shadowBlur=6
 path(g,[[0,-r],[r*.735,r*.75],[0,r*.37],[-r*.735,r*.75]],'#ffca42','#16232d',r*.231)
 g.shadowBlur=0;g.strokeStyle='white';g.lineWidth=r*.099;g.stroke()
 g.restore()
}

// Keep the maximum size at 2048² even in solo. The extra margin covers
// all four corners at any heading, including the edge of the playable area.
function backdrop(perimeter){
 // In solo the player can leave the village and reach the rural map limits.
 const bounds=perimeter||[[-632,-1640],[645,-288]]
 const xs=bounds.map(p=>p[0]),zs=bounds.map(p=>p[1])
 const x0=Math.min(...xs)-margin,z0=Math.min(...zs)-margin
 const span=Math.max(Math.max(...xs)-x0,Math.max(...zs)-z0)+margin
 const size=2048,ratio=size/span
 const g=layer(size)
 g.fillStyle='#374449';g.fillRect(0,0,size,size)
 g.scale(ratio,ratio);g.translate(-x0,-z0)
 streetMap(g,x0+span/2,z0+span/2,span/2)
 if(perimeter)path(g,perimeter,null,'#ff565b',2)
 const side=margin*2*ratio
 return (ctx,p)=>{
  const u=(p.x-x0-margin)*ratio,v=(p.z-z0-margin)*ratio
  ctx.drawImage(g.canvas,u,v,side,side,p.x-margin,p.z-margin,margin*2,margin*2)
 }
}

function overlay(){
 const n=centre,g=layer(2*n)
 const grad=g.createRadialGradient(n,n,5,n,n,124)
 grad.addColorStop(0,'#ffcb479c');grad.addColorStop(1,'#ffcb4700')
 g.beginPath();g.moveTo(n,n);g.arc(n,n,124,-2.16,-.98);g.fillStyle=grad;g.fill()
 const shade=g.createRadialGradient(n,n,123,n,n,212)
 shade.addColorStop(0,'#06172b00');shade.addColorStop(1,'#05152366')
 g.fillStyle=shade;g.fillRect(0,0,2*n,2*n)
 arrow(g,n,n,0,34)
 return g.canvas
}

export function createMiniMap(p,interval,perimeter){
 const g=document.getElementById('mini').getContext('2d')
 const name=document.getElementById('street'),alt=document.getElementById('alt')
 const draw=backdrop(perimeter)
 const face=overlay(),n=centre
 // Overlays need the camera of the last painted frame, even when the
 // underlying map is throttled and the player is still turning.
 const view={centre,scale}
 let last=-Infinity,tunnel,previousDrops
 return (time,force,drops)=>{
  if(!force&&time-last<=interval)return view
  last=time
  const {x,z,yaw}=p
  const moved=x!==view.x||z!==view.z||tunnel!==p.tunnel
  if(!force&&!moved&&yaw===view.yaw&&drops===previousDrops)return view
  view.x=x;view.z=z;view.yaw=yaw;view.time=time
  tunnel=p.tunnel;previousDrops=drops
  g.save();g.translate(n,n);g.rotate(yaw);g.scale(scale,scale);g.translate(-x,-z)
  draw(g,p)
  if(drops)for(const q of drops){
   if((q.x-x)**2+(q.z-z)**2<=75**2)dot(g,q.x,q.z,2.55,'#ffcf50','#312815',1)
  }
  g.restore()
  for(const [a,b,token] of pois){
   const u=a-x,v=b-z,ds=Math.hypot(u,v)
   if(ds>118||ds<18)continue
   const t=Math.atan2(v,u)+yaw,r=Math.min(182,scale*ds)
   const X=n+Math.cos(t)*r,Y=n+Math.sin(t)*r
   dot(g,X,Y,15,token==='★'?'#faca45':'#69dfd7','#1b2932',3)
   g.font='bold 22px Arial';g.fillStyle='#172531';g.textAlign='center';g.fillText(token,X,Y+8)
  }
  g.drawImage(face,0,0)
  const a=n+Math.sin(yaw)*177,b=n-Math.cos(yaw)*177
  dot(g,a,b,24,'#1b272df7','#fffa',2)
  g.font='31px Cond, sans-serif';g.textAlign='center';g.fillStyle='white';g.fillText('N',a,b+11)
  if(moved||force){
   const label=tunnel?'Calle Mayor':street(x,z),height=Math.round(1000+underfoot(p,x,z))+' m'
   if(name.textContent!==label)name.textContent=label
   if(alt.textContent!==height)alt.textContent=height
  }
  return view
 }
}
