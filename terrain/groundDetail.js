import {builtPlots,mapTrees,roads,prng} from '../world.js'
import {anexoPts,alaBarcelona} from '../shared/anexoMunicipal.js'
import {allFences} from '../shared/enclosures.js'
import {fairBoundary} from '../shared/fairWall.js'
import {kerb} from '../shared/mayor.js'
import {platform,laneWall,room,rail} from '../shared/fair.js'
import {containerSolids} from '../shared/containers.js'
import {drum,drumX,drumZ} from '../shared/balconZapateros.js'
import cubillico from '../geo/cubillico.json'
import lamps from '../geo/streetLamps.json'
import {walks} from '../shared/sidewalkCorners.js'
import {canvas,texture} from '../geometry.js'

// Keep the two RGB survey layers intact. Canvas unpremultiplies the colour
// on upload, so their alpha channels can hold independent soft masks.
function stroke(g,points,width,alpha){
 g.beginPath()
 for(const [x,z] of points)g.lineTo(x,z)
 g.lineWidth=width;g.globalAlpha=alpha;g.stroke()
}

export function contact(g){
 g.save()
 g.globalCompositeOperation='destination-out'
 g.lineJoin=g.lineCap='round'
 const building=pts=>{
  const loop=[...pts,pts[0]]
  stroke(g,loop,2.38,.13)
  stroke(g,loop,1.12,.22)
  stroke(g,loop,.44,.47)
 }
 for(const [,{pts}] of builtPlots)building(pts)
 building(anexoPts)
 building(alaBarcelona)
 for(const {pts} of allFences)stroke(g,pts,.85,.39)
 stroke(g,kerb,.63,.36)
 for(const line of [fairBoundary,laneWall,rail,platform,[...room,room[0]]]){
  stroke(g,line,1.9,.13)
  stroke(g,line,.65,.31)
 }
 for(const [x,z,X,Z] of cubillico.walls)stroke(g,[[x,z],[X,Z]],.72,.35)
 for(const [x,z,X,Z] of walks)stroke(g,[[x,z],[X,Z]],.49,.31)
 function spot(x,z,r,alpha){
  g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.globalAlpha=alpha;g.fill()
 }
 for(const [x,z,r,bed] of mapTrees){
  if(Math.abs(x+10)>540||Math.abs(z+935)>540)continue
  // The round stone ring in the plaza projects well past the trunk.
  if(bed===0){spot(x,z,2.95,.17);spot(x,z,2.57,.46)}
  else spot(x,z,Math.min(1.38,r*.51),.21)
  spot(x,z,.41,.42)
 }
 for(const [x,z] of lamps)spot(x,z,.36,.53)
 for(const [x,z,r] of containerSolids())spot(x,z,r+.23,.49)
 spot(drumX,drumZ,drum.r+.13,.53)
 for(const [x,z,r] of cubillico.circles)spot(x,z,r+.23,.44)
 g.restore()
}

// Tracks follow the road centreline, including bends. Faint broad lanes on
// asphalt become narrow compressed wheel paths on the unpaved approaches.
export function rolling(g){
 g.save()
 g.globalCompositeOperation='destination-out'
 g.lineJoin=g.lineCap='round'
 for(const {pts,type,tunnel} of roads){
  if(tunnel||!['trunk','residential','track'].includes(type))continue
  const lane=type==='trunk'?[.99,2.52]:[.755]
  for(const off of lane)for(const side of [-1,1]){
   const track=pts.map(([x,z],i)=>{
    const [a,b]=pts[Math.max(0,i-1)],[c,d]=pts[Math.min(pts.length-1,i+1)]
    const scale=side*off/Math.max(.01,Math.hypot(c-a,d-b))
    return [x-(d-b)*scale,z+(c-a)*scale]
   })
   stroke(g,track,1.07,.23)
   stroke(g,track,type==='track'?.37:.55,.52)
  }
 }
 g.restore()
}

// One tile carries two scales of continuous variation, aggregate and
// hairline cracks. A separate coverage field breaks up the repetition.
export function groundNoise(){
 const random=prng(29391),grid=Float32Array.from({length:64*64},random)
 function noise(u,v,n){
  const x=u|0,y=v|0,s=u-x,t=v-y,a=s*s*(3-2*s),b=t*t*(3-2*t)
  const i=x+y*n,j=(x+1)%n+y*n,k=(y+1)%n*n
  return ((1-a)*grid[i]+a*grid[j])*(1-b)+((1-a)*grid[k+x]+a*grid[k+(x+1)%n])*b
 }
 const tile=canvas(512,512,(g,w,h)=>{
  const image=g.createImageData(w,h),pixels=image.data
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   pixels[i]=180*noise(x/32,y/32,16)+75*noise(x/8,y/8,64)
   pixels[i+1]=255*random()
   pixels[i+3]=255
  }
  g.putImageData(image,0,0)
  // Addition only touches blue, leaving the two noise channels intact.
  g.globalCompositeOperation='lighter'
  g.strokeStyle='#0000ff';g.lineCap='round'
  function crack(x,y,a,n,thick){
   for(let i=0;i<n;i++){
    const t=a+random()*.97-.485,d=1+random()*5
    const X=x+d*Math.cos(t),Y=y+d*Math.sin(t)
    if(X<1||X>w-1||Y<1||Y>h-1)break
    stroke(g,[[x,y],[X,Y]],thick*(1-.63*i/n),.48+.5*random())
    if(thick>.8&&random()<.107)crack(X,Y,a+(random()<.5?-1:1),7,.56)
    x=X;y=Y;a+=random()*.52-.26
   }
  }
  for(let i=0;i<14;i++)crack(42+428*random(),42+428*random(),random()*6.28,12+random()*21,.64+.63*random())
 })
 const map=texture(tile,true,false)
 map.anisotropy=2
 return map
}

// Each terrain tile has its own vertex buffer. Reconcile only the shared
// boundary normals, keeping the relief mesh and collision heights identical.
export function smoothSeams(terrain){
 const border=new Map()
 for(const {geometry} of terrain.children){
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox,{position,normal}=geometry.attributes
  for(let i=0;i<position.count;i++){
   const x=position.getX(i),z=position.getZ(i)
   if(x!==min.x&&x!==max.x&&z!==min.z&&z!==max.z)continue
   const key=x*10000+z
   if(!border.has(key))border.set(key,[])
   border.get(key).push([normal,i])
  }
 }
 for(const points of border.values()){
  if(points.length<2)continue
  let x=0,y=0,z=0
  for(const [n,i] of points){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i)}
  const scale=1/Math.hypot(x,y,z)
  for(const [n,i] of points)n.setXYZ(i,x*scale,y*scale,z*scale)
 }
}
