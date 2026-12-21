import * as T from 'three'
import {AIR_RADIUS} from '../shared/streaks.js'
import {blocked,clamp,ground,houses,inside,mix,prng} from '../world.js'
import eaves from '../terrain/eaves.json'
import {hash} from './appearance.js'

const {sin,cos,PI,max,min}=Math
const speed=72, altitude=49, end=3.5

// Each aircraft (or store) is one rigid mesh. +X is the nose, +Y is up.
function airframe(bomb){
 const xyz=[],rgb=[],color=new T.Color()
 function face(c,...points){
  color.set(c)
  for(let i=2;i<points.length;i++){
   xyz.push(...points[0],...points[i-1],...points[i])
   for(let j=0;j<3;j++)rgb.push(color.r,color.g,color.b)
  }
 }
 function body(y,z,sections){
  // Elliptical sections, running from exhaust to nose.
  let prev
  for(const [x,h,w,c] of sections){
   const next=[]
   for(let j=0;j<=16;j++){
    next.push([x,y+h*cos(j*PI/8),z+w*sin(j*PI/8)])
    if(prev&&j)face(c,prev[j-1],prev[j],next[j],next[j-1])
   }
   prev=next
  }
 }
 const steel=0x5c6974,edge=0x353c43,belly=0x939fa7,black=0x141619
 if(bomb){
  const shell=0x525846,yellow=0xf5b330
  body(0,0,[[-1,0,0],[-1,.14,.14,edge],[-.65,.18,.18,shell],[-.53,.22,.22,yellow],
   [.56,.22,.22,shell],[.65,.2,.2,yellow],[.85,.13,.13,shell],[1.04,0,0,edge]])
  for(const s of [-1,1]){
   face(edge,[-1.07,.42*s,0],[-1,.12*s,0],[-.43,.12*s,0],[-.8,.42*s,0])
   face(edge,[-1.07,0,.42*s],[-1,0,.12*s],[-.43,0,.12*s],[-.8,0,.42*s])
  }
 }else{
  body(.1,0,[[-6,0,0],[-4,.68,.82,steel],[-1,1,1.31,belly],[2,.89,1.14,belly],
   [5,.64,.67,steel],[5.3,.57,.6,edge],[7.9,.05,.05,steel]])
  body(.76,0,[[.5,0,0],[1.8,.62,.56,edge],[2.5,.78,.62,0x263645],
   [3.8,.64,.56,0x465c6b],[4.8,0,0,0x28353c]])
  for(const s of [-1,1]){
   // Intakes, twin nacelles and dark recessed exhausts.
   body(-.18,s*.94,[[-6.3,0,0],[-6.6,.47,.47,black],[-6.65,.54,.54,edge],
    [-5.64,.72,.72,edge],[-5.4,.74,.74,belly],[-1.3,.89,.83,steel],[1.7,.67,.64,belly],[1.44,0,0,black]])
   const wing=(c,...points)=>face(c,...points.map(([x,z,y=0])=>[x,y,s*z]))
   wing(steel,[2.7,.65],[-2,5.75],[-3.72,5.75],[-3.75,.65])
   wing(belly,[3.2,.65],[-1.8,5.75],[-2,5.75],[2.7,.65])
   wing(edge,[-3.75,.65],[-3.72,5.75],[-3.97,5.75,-.08],[-4.31,.65,-.12])
   wing(edge,[-1.7,5.75],[-1.95,6],[-4,6],[-3.97,5.75])
   wing(steel,[-4.1,.8,.2],[-6.5,3.8],[-7.43,3.8],[-6.8,.8,.2])
   wing(steel,[-2.8,1.2],[-4.99,2.1,3.18],[-6.24,2.1,3.18],[-6.7,1.2])
   wing(edge,[-4.99,2.1,3.18],[-5.18,2.2,3.43],[-6.2,2.2,3.43],[-6.24,2.1,3.18])
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 return geo
}

// Precompute turbulent density, shading and a soft glow in one small texture.
// The fragment shader only samples once, even close to a smoke column.
function plumeTexture(){
 const n=128,random=prng(28476),noise=Float32Array.from({length:n*n},random)
 const pixels=new Uint8Array(n*n*4)
 function density(x,y){
  let sum=0
  for(let f=4,a=.52;f<=64;f*=2,a*=.55){
   const i=Math.floor(x*f),j=Math.floor(y*f),k=j*n+i
   const u=x*f-i,v=y*f-j
   sum+=a*mix(mix(noise[k],noise[k+1],u),mix(noise[k+n],noise[k+n+1],u),v)
  }
  return sum
 }
 for(let i=0;i<n*n;i++){
  const x=(i%n)/n,y=Math.floor(i/n)/n
  const d=clamp(1-4*((x-.5)**2+(y-.5)**2)),v=density(x,y)
  pixels[4*i]=255*clamp((d+v-.75)*1.6)*clamp(d*3)
  pixels[4*i+1]=255*clamp(1.6*v-.17+.24*(y-.5))
  pixels[4*i+2]=255*d**5
  pixels[4*i+3]=255
 }
 const map=new T.DataTexture(pixels,n,n)
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 map.needsUpdate=true
 return map
}

function plumeMaterial(){
 return new T.ShaderMaterial({
  uniforms:{pattern:{value:plumeTexture()}},
  transparent:true,depthWrite:false,blending:T.CustomBlending,
  blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   attribute vec4 centreSize, tint, shape;
   varying vec2 coord,kind;
   varying vec4 paint;
   void main(){
    vec4 center=modelViewMatrix*vec4(centreSize.xyz,1.);
    float c=cos(shape.x),s=sin(shape.x);
    center.xy+=mat2(c,s,-s,c)*(position.xy*vec2(1.,shape.y))*centreSize.w;
    gl_Position=projectionMatrix*center;
    coord=uv;
    kind=shape.zw;
    paint=tint;
    paint.a*=smoothstep(0.,max(.5,centreSize.w*.24),-center.z)*(1.-smoothstep(210.,430.,-center.z));
   }`,
  fragmentShader:`
   uniform sampler2D pattern;
   varying vec2 coord,kind;
   varying vec4 paint;
   void main(){
    vec3 n=texture2D(pattern,coord).rgb;
    float density=mix(n.b,n.r,kind.x);
    gl_FragColor=vec4(paint.rgb*mix(1.,.28+1.25*n.g,kind.x),paint.a*density);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb*=gl_FragColor.a;
    gl_FragColor.a*=1.-kind.y;
   }`
 })
}

// Smoke, engine glow, dust and sparks share a single transparent draw.
function billboards(material){
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry())
 const attrs=['centreSize','tint','shape'].map(name=>{
  const attr=new T.InstancedBufferAttribute(new Float32Array(160*4),4)
  attr.setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,attr)
  return attr
 })
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false
 function add(x,y,z,size,r,g,b,alpha,spin,aspect,cloud,glow){
  if(alpha<=0)return
  const i=geo.instanceCount++
  attrs[0].setXYZW(i,x,y,z,size)
  attrs[1].setXYZW(i,r,g,b,alpha)
  attrs[2].setXYZW(i,spin,aspect,cloud,glow)
 }
 function flush(){
  mesh.visible=geo.instanceCount>0
  for(const attr of attrs)attr.needsUpdate=true
 }
 return {mesh,add,flush}
}

function impacts(strike){
 const random=prng(hash(strike.id))
 return Array.from({length:7},(_,i)=>{
  const theta=i*PI/3+PI/6,r=i?AIR_RADIUS*.63:0
  const x=cos(theta)*r,z=sin(theta)*r,side=z<0?-1:1
  const X=strike.x+x,Z=strike.z+z
  let surface=ground(X,Z)
  // A column rising from a roof should not be hidden inside the building.
  if(blocked(X,Z,0,true)){
   const roof=eaves[houses.findIndex(h=>inside(X,Z,h.pts))]
   if(roof)surface=max(surface,(roof.eave+roof.peak)*.5)
  }
  const y=surface-strike.y,impact=i*.038
  const drop=Math.sqrt(2*max(1,altitude-1-y)/9.81)
  const release=impact-drop
  const particles=Array.from({length:20},(_,j)=>{
   const angle=j*2.4+random()*.72,reach=.65+random()*.65
   return {dx:cos(angle)*reach,dz:sin(angle)*reach,rise:random(),spin:random()*PI*2}
  })
  return {x,y,z,side,impact,drop,release,particles}
 })
}

function explode(add,b,t){
 const {x,y,z,particles}=b
 const fade=clamp((end-t-b.impact)*.85)
 for(let j=0;j<particles.length;j++){
  const {dx,dz,rise,spin}=particles[j]
  if(j<5){
   // Initial fire cools to soot. Individual lobes lift and drift with the wind.
   const a=t*(.84+.4*rise),heat=clamp(1-a*1.35)
   const spread=2.65*(1-Math.exp(-a*5)),size=spread*2.1+2.6*a
   const ash=.045+.035*rise+.042*a
   add(x+dx*spread+1.6*a,y+.65+a*(2.9+rise*3.1),z+dz*spread,size,
    ash+heat**2*4.4,ash*.9+heat**4*.99,ash*.89+heat**7*.085,
    fade*(.94-.13*a),spin+a*(rise-.45),1.18,1,heat*.12)
  }else if(j<10){
   const spread=7.6*(1-Math.exp(-t*3.4))
   add(x+dx*spread,y+.38+t*.52,z+dz*spread,spread*1.1,.49,.35,.23,
    fade*(.68-t*.35),.08*sin(spin),.48,1,0)
  }else if(t<1.6){
   const flight=10*t/(1+t)
   add(x+dx*flight,y+.8+(4+9*rise)*t-7*t*t,z+dz*flight,.6+.5*rise,
    4,.7,.04,1-t*.79,spin,.22,0,.7)
  }
 }
 add(x,y+1.6,z,17+9*t,4,.72,.035,1-t*4.6,0,.88,0,.34)
}

function formation(strike,assets){
 const group=new T.Group()
 group.position.set(strike.x,strike.y,strike.z)
 const planes=[new T.Mesh(assets.jet,assets.paint),new T.Mesh(assets.jet,assets.paint)]
 const targets=impacts(strike),bombs=new T.InstancedMesh(assets.bomb,assets.paint,targets.length)
 const effects=billboards(assets.plume),part=new T.Object3D(),tail=new T.Vector3()
 const {add}=effects
 bombs.frustumCulled=false
 group.add(...planes,bombs,effects.mesh)
 function draw(t,p){
  const near=(p.x-strike.x)**2+(p.z-strike.z)**2<430**2
  effects.mesh.geometry.instanceCount=0
  bombs.count=0
  for(let i=0;i<2;i++){
   const side=i*2-1,x=speed*(t+1)+7*side,z=7*side,climb=max(0,x-45)
   const plane=planes[i],y=altitude+.0011*climb*climb
   plane.position.set(x,y,z)
   plane.rotation.set(side*min(.65,climb*.003),0,Math.atan(.0022*climb),'ZXY')
   for(const s of [-1,1]){
    tail.set(-6.7,-.18,.94*s).applyQuaternion(plane.quaternion).add(plane.position)
    add(tail.x,tail.y,tail.z,2.6,.67,.72,1.5,.85,0,1,0,1)
   }
  }
  if(near)for(const b of targets){
   if(t<b.release)continue
   if(t>=b.impact){explode(add,b,t-b.impact);continue}
   // Inherit the aircraft's velocity on release, then lose forward speed
   // as the bomb falls. The tangent also determines the nose pitch.
   const age=t-b.release,u=age/b.drop,x0=speed*(b.release+1)+7*b.side
   const drag=b.x-x0-speed*b.drop
   const x=x0+speed*age+drag*u*u,y=mix(altitude-1,b.y,u*u),z=mix(7*b.side,b.z,u*u)
   const vx=speed+2*drag*u/b.drop
   part.position.set(x,y,z)
   part.rotation.set(age*2,0,Math.atan2(-9.81*age,vx),'ZXY')
   part.updateMatrix()
   bombs.setMatrixAt(bombs.count++,part.matrix)
   tail.set(-1.05,0,0).applyMatrix4(part.matrix)
   add(tail.x,tail.y,tail.z,1.2,1.8,.37,.025,.78,0,1,0,.56)
  }
  bombs.visible=bombs.count>0
  if(bombs.visible)bombs.instanceMatrix.needsUpdate=true
  effects.flush()
 }
 function dispose(){
  group.removeFromParent()
  bombs.dispose()
  effects.mesh.geometry.dispose()
 }
 return {group,draw,dispose,time:-strike.remaining*.001}
}

export function createAirstrikes(scene){
 const running=new Map()
 let assets
 function sync(strikes=[]){
  for(const [id,f] of running)if(!strikes.some(s=>s.id===id)){
   f.dispose();running.delete(id)
  }
  for(const strike of strikes){
   const existing=running.get(strike.id)
   // Snap forward after a dropped snapshot. Never rewind into the flash.
   if(existing){existing.time=max(existing.time,-strike.remaining*.001);continue}
   assets??={jet:airframe(false),bomb:airframe(true),plume:plumeMaterial(),
    paint:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})}
   const f=formation(strike,assets)
   f.group.visible=false
   scene.add(f.group)
   running.set(strike.id,f)
  }
 }
 function update(dt,p){
  for(const f of running.values()){
   f.group.visible=f.time<end
   if(f.group.visible)f.draw(f.time,p)
   f.time+=dt
  }
 }
 function reset(){
  sync([])
  if(!assets)return
  assets.jet.dispose();assets.bomb.dispose();assets.paint.dispose()
  assets.plume.uniforms.pattern.value.dispose()
  assets.plume.dispose()
  assets=null
 }
 return {sync,update,reset}
}
