import * as THREE from 'three'
import {prng} from './world.js'
import {evergreenCluster,mapTexture} from './foliage.js'
import {detailed} from './quality.js'

const tau=2*Math.PI
let heart,sprays

// Small, overlapping fans of scale foliage. The same shoots form the dense
// interior of a clipped hedge and the sparse tips along its silhouette.
function needles(){
 const R=prng(2013),s=detailed?192:128
 const atlas=mapTexture(s*4,s*2,(g,w,h)=>{
  for(let i=0;i<4;i++){
   g.save();g.translate((i+.5)*s,h*.96);g.scale(s/128,s/128)
   g.beginPath();g.rect(-61,-236,122,238);g.clip()
   const lean=R()*26-13
   g.strokeStyle='#525435';g.lineWidth=2.7
   g.beginPath();g.moveTo(0,0);g.lineTo(lean,-210);g.stroke()
   for(let j=0;j<21;j++){
    const side=j%2?1:-1,t=j/21
    const x=t*lean,y=-t*190-8
    const dx=(.38+.62*Math.sin(1.04+t*2))*side*(26+R()*22)
    const dy=-(27+R()*43)*(1-.42*t)
    const hue=86+R()*25,lit=19+R()*12+8*t
    g.strokeStyle='hsl('+hue+',30%,'+lit+'%)'
    g.lineWidth=2.3
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.72*dx,y+.32*dy,x+dx,y+dy);g.stroke()
    for(let k=0;k<19;k++){
     const q=k/19,a=x+dx*q*(1.44-.44*q),b=y+dy*q*(.64+.36*q)
     const vx=(k%2?-.4:1)*side*(4+R()*9),vy=-(6+R()*14)
     const tone=lit+q*9+R()*9-4
     g.beginPath();g.moveTo(a-1,b+3)
     g.quadraticCurveTo(a+vx*.74-6,b+vy*.38,a+vx,b+vy)
     g.quadraticCurveTo(a+vx*.74+6,b+vy*.38,a+2,b+3)
     g.fillStyle='hsl('+hue+',33%,'+tone+'%)';g.fill()
    }
   }
   g.restore()
  }
 })
 const cover=mapTexture(s*2,s*3,(g,w,h)=>{
  g.fillStyle='#283e27';g.fillRect(0,0,w,h)
  for(let k=0;k<222;k++){
   const x=R()*w,y=R()*h,width=(.22+R()*.32)*s
   const tile=Math.floor(R()*4),a=R()*.89-.44
   for(let X of [x,x<w/2?x+w:x-w])for(let Y of [y,y+h]){
    if(X< -width*1.52||X>w+width*1.52||Y>h+width*2.15)continue
    g.save();g.translate(X,Y);g.rotate(a)
    g.drawImage(atlas.image,tile*s,0,s,2*s,-width/2,-width*2,width,width*2)
    g.restore()
   }
  }
  const image=g.getImageData(0,0,w,h),a=image.data
  for(let k=0;k<a.length;k+=4){
   const variation=18*(R()-.5)
   a[k]+=variation;a[k+1]+=variation;a[k+2]+=variation
  }
  g.putImageData(image,0,0)
 },true)
 heart=new THREE.MeshLambertMaterial({name:'Ciprés',vertexColors:true,map:cover})
 sprays=new THREE.MeshLambertMaterial({name:'Ramillas de ciprés',vertexColors:true,map:atlas,alphaTest:.39})
}

// Keep the original site seed progression so the next tree's size, the
// garden collision radii and the coping along each fence stay unchanged.
function treeSeed(R,clipped,raised){
 const samples=raised?254:clipped?32:384
 const seed=Math.floor(R()*4294967296)
 for(let i=1;i<samples;i++)R()
 return prng(seed)
}

export function cypress({pt},u,y,v,height,rx,rz,R,clipped=false,raised=false,columnar=false){
 if(!heart)needles()
 const random=treeSeed(R,clipped,raised)
 const [x0,y0,z0]=pt(u,y,v)
 const {core,tips,flex}=evergreenCluster(x0,y0,z0,height,clipped,heart,sprays)
 const pos=(u,y,v)=>new THREE.Vector3(...pt(u,y,v))
 const axis=pos(u+1,y,v).sub(pos(u,y,v)).normalize()
 const front=pos(u,y,v+1).sub(pos(u,y,v)).normalize()
 const clearWall=p=>{
   // Keep the foliage behind the pool coping and the low garden walls.
   if(!raised&&p.y-y0<1.05){
     const gap=(p.x-x0)*front.x+(p.z-z0)*front.z+v
     if(gap<.15)p.addScaledVector(front,.15-gap)
   }
   return p
 }
 const phase=random()*tau,tilt=clipped?0:(random()-.5)*.24
 // Las tuyas del jardín de la iglesia ramifican desde la base y acaban
 // en varias puntas. Conservan el ancho hasta el tercio superior.
 const rings=columnar?[.005,.074,.24,.46,.66,.82,.925,1]:clipped?[-.12,.32,.72,.92,.987,1]:
   raised?[.095,.153,.28,.46,.66,.82,.941,1]:[-.06,.22,.46,.65,.79,.87,.954,1]
 const radius=columnar?[.71,.89,.98,1,.985,.942,.765,.006]:clipped?[1,1,1,.978,.829,.004]:
   raised?[.48,.861,1,.946,.762,.58,.253,.009]:[.86,1,.98,.92,.802,.65,.36,.011]
 const point=(a,h,r)=>{
   const variation=1+(clipped?.019:columnar?.084:.061)*(Math.cos(a*4+phase+h*9)+.79*Math.sin(a*7-h*12))
   const dx=Math.cos(a)*rx*r*variation+tilt*h*h
   const dz=Math.sin(a)*rz*r*variation+tilt*.7*h*h
   const tip=columnar?Math.max(0,(h-.66)*.39)*Math.cos(5*a+phase)*r:0
   return clearWall(pos(u+dx,y+height*(h+tip),v+dz))
 }
 const normal=(a,h)=>{
   const outward=axis.clone().multiplyScalar(Math.cos(a)/rx).addScaledVector(front,Math.sin(a)/rz).normalize()
   outward.y=clipped?Math.max(0,(h-.88)*13):Math.max(-.1,(h-.48)*1.44)
   return outward.normalize()
 }
 const count=clipped?(detailed?12:9):columnar?(detailed?21:15):(detailed?14:10)
 const turns=Math.max(2,Math.round((rx+rz)*Math.PI/1.82))
 const start=core.next(),warm=columnar?1.24+random()*.53:.83+random()*.23
 const blue=columnar?.72:.98
 for(let j=0;j<rings.length;j++){
   const h=rings[j]
   for(let k=0;k<=count;k++){
     const a=tau*k/count
     const p=point(a,h,radius[j]),n=normal(a,h)
     const tone=(.47+.48*h)*(.95+.092*Math.cos(a*3+phase+h*8))
     core.vertex(p,n,tone*warm,tone,tone*blue,k/count*turns+phase,h*height/2.54,flex(p))
     if(k&&j){
       const d=start+j*(count+1)+k,c=d-count-1
       core.idx.push(c-1,d-1,d,c-1,d,c)
     }
   }
 }
 // Only small clusters protrude beyond the opaque heart, keeping overdraw low.
 if(raised)for(let k=1;k<count-1;k++)core.idx.push(start,start+k,start+k+1)
 const shoots=Math.round((clipped?38:columnar?129:68)*(detailed?1:.61))
 for(let i=0;i<shoots;i++){
   const t0=(i+random())/shoots
   const h=columnar?.052+.919*t0:(raised?.15:.09)+t0*(raised?.831:.893)
   const j=rings.findIndex(e=>e>h),a=i*2.399963+phase
   const t=(h-rings[j-1])/(rings[j]-rings[j-1]),r=radius[j-1]*(1-t)+radius[j]*t
   const n=normal(a,h),center=point(a,h,r*1.013)
   const length=(clipped?.25:.46)*(.83+random()*.63)*(1-.52*Math.max(0,(h-.77)/.23))
   const side=axis.clone().multiplyScalar(-Math.sin(a)).addScaledVector(front,Math.cos(a))
   const up=n.clone().multiplyScalar(.39+random()*.27).addScaledVector(side,(random()-.5)*.57)
   up.y+=1;up.normalize().multiplyScalar(length)
   side.multiplyScalar(length*(.67+random()*.47))
   const tile=Math.floor(random()*4),base=tips.next(),bend=flex(center)
   const shade=(.63+.51*h)*(.78+.36*random())
   for(let k=0;k<4;k++){
     const s=k===1||k===2?1:0,t=k<2?0:1
     const p=clearWall(center.clone().addScaledVector(up,t-.41).addScaledVector(side,s-.5))
     const light=shade*(t?1.13:.64)
     tips.vertex(p,n,light*warm,light,light*(blue-.01),(tile+.006+s*.988)/4,t,bend,t?.026:.003,phase+i*1.311)
   }
   tips.idx.push(base,base+1,base+2,base,base+2,base+3)
 }
}
