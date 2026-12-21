import * as T from 'three'
import {canvas,texture,blob} from './geometry.js'

// Painted at a 3:2 ratio. The reverse side naturally shows the reverse print.
function fabric(regional){
 const ink=canvas(768,512,(g,w,h)=>{
  const gold='#f9c23f',red='#b3172c',navy='#25395c'
  function rect(c,x,y,width,height){g.fillStyle=c;g.fillRect(x,y,width,height)}
  function oval(c,x,y,a,b=a){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fill()}
  function castle(x,y,s){
   g.save();g.translate(x,y);g.scale(s,s)
   g.strokeStyle='#6e4327';g.lineWidth=1.6
   function tower(x,y,w,h){
    const t=w/7
    rect(gold,x-w/2,y,w,h)
    g.strokeRect(x-w/2,y,w,h)
    rect(gold,x-w/2-t/2,y-t,w+t,t*1.6)
    for(let i=0;i<3;i++)rect(gold,x-w/2-t/2+i*t*3,y-2.6*t,2*t,t*2)
    oval(navy,x,y+9,3,5)
   }
   tower(-37,-28,24,31);tower(37,-28,24,31);tower(0,-46,27,51)
   rect(gold,-52,-2,104,53);g.strokeRect(-52,-2,104,53)
   for(let i=-4;i<=4;i++)rect(gold,i*13-4,-11,8,11)
   rect(gold,-56,46,112,8)
   g.strokeStyle='#aa732e';g.lineWidth=1
   for(let i=0;i<5;i++){
    rect('#b68438',-52,5+i*10,104,1)
    for(let j=0;j<5;j++)rect('#b68438',-42+j*21+9*(i%2),5+i*10,1,10)
   }
   oval(navy,0,32,12);rect(navy,-12,32,24,22)
   oval(navy,35,17,4,7);oval(navy,-35,17,4,7)
   g.restore()
  }
  if(regional){
   rect('#fdfbf4',0,0,w,h);rect('#9b1138',0,0,w/2,h);castle(192,256,2.38)
  }else{
   rect('#c80f2a',0,0,w,h);rect('#ffbe15',0,128,w,256)
   g.save();g.translate(256,256)
   for(const sign of [-1,1]){
    const x=sign*90
    rect('#f3f0de',x-8,-43,16,104)
    for(const y of [-52,58])rect(gold,x-13,y,26,10)
    oval(red,x,-58,11,7);rect(gold,x-10,-57,20,5)
    for(let j=0;j<3;j++){
     g.save();g.translate(x,-16+j*22);g.rotate(sign*.25);rect(red,-17,-6,34,11);g.restore()
    }
    for(let i=0;i<3;i++)rect('#4983ae',x-13,68+5*i,26,3)
   }
   g.beginPath();g.moveTo(-64,-56);g.lineTo(64,-56);g.lineTo(64,31)
   g.quadraticCurveTo(64,68,0,86);g.quadraticCurveTo(-64,68,-64,31);g.closePath()
   g.save();g.clip();rect('#fbfbef',-64,-56,128,142)
   rect(red,-64,-56,64,59);castle(-32,-22,.42)
   // León. Small paths keep the badge independent of platform fonts.
   g.save();g.fillStyle=g.strokeStyle='#a22d61';g.lineCap='round'
   oval(g.fillStyle,31,-40,8);rect(g.fillStyle,19,-42,10,5)
   g.lineWidth=7;g.beginPath();g.moveTo(32,-37);g.lineTo(39,-18)
   g.lineTo(30,-16);g.lineTo(23,-5);g.moveTo(37,-19);g.lineTo(48,-6)
   g.lineTo(43,-5);g.moveTo(34,-32);g.lineTo(22,-28);g.lineTo(16,-36)
   g.moveTo(35,-25);g.lineTo(19,-17);g.stroke()
   g.lineWidth=3;g.beginPath();g.moveTo(38,-18)
   g.bezierCurveTo(63,-18,42,-46,53,-50);g.stroke()
   oval(g.fillStyle,52,-47,3,5);rect(gold,24,-50,14,4);g.restore()
   rect(gold,-64,3,64,63)
   for(let i=0;i<4;i++)rect(red,-58+i*15,3,7,63)
   rect(red,0,3,64,63);g.strokeStyle=gold;g.lineWidth=4
   g.strokeRect(7,10,50,45);g.beginPath()
   for(const [x,y] of [[7,10],[32,10],[57,10],[7,32],[57,32],[7,55],[32,55],[57,55]]){
    g.moveTo(32,32);g.lineTo(x,y)
   }
   g.stroke();oval('#1d8244',32,32,5);oval(red,0,72,5);g.restore()
   g.strokeStyle=gold;g.lineWidth=3;g.stroke()
   oval(red,0,4,19,24);oval(navy,0,4,15,20)
   oval(gold,-6,-2,3);oval(gold,6,-2,3);oval(gold,0,11,3)
   oval(red,0,-76,53,18)
   for(let i=-2;i<=2;i++){
    g.beginPath();g.ellipse(17*i,-80,15,17,0,0,2*Math.PI);g.stroke()
   }
   rect(gold,-46,-70,92,12);rect('#975124',-42,-65,84,3)
   oval(navy,0,-101,7);rect(gold,-2,-118,4,14);rect(gold,-6,-114,12,4)
   g.restore()
  }
  rect('#fff8e961',0,0,12,h);rect('#31120435',12,0,3,h)
  g.setLineDash([4,3]);g.lineWidth=1.5;g.strokeStyle='#f9ead5c4'
  g.strokeRect(18,6,w-25,h-12)
  for(let i=0;i<w;i+=3)rect('#281d1211',i,0,1,h)
  for(let i=0;i<h;i+=4)rect('#ffefd91c',0,i,w,1)
 })
 return texture(ink,false)
}

// Local coordinates are relative to the upper hoist corner. Each column
// follows the inclined flagstaff. The entire first column is fixed.
const cols=18,rows=12,stride=rows+1,unit=.085
const hoist=new T.Vector3(-.09,-2.33,-1.24).normalize()
const links=[],indices=[],uv=[]
const lead=stride*3,step=1/90
for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
 const k=i*stride+j
 uv.push(i/cols,1-j/rows)
 if(i&&j)indices.push(k-stride-1,k-stride,k,k-stride-1,k,k-1)
 function link(neighbor,rest,stiffness){
  const fixed=neighbor<stride
  links.push(3*k,3*neighbor,rest*unit,stiffness*(fixed?1:.5),fixed?0:1)
 }
 if(!i)continue
 link(k-stride,1,1)
 if(j)link(k-1,1,1)
 if(j)link(k-stride-1,Math.SQRT2,.56)
 if(j<rows)link(k-stride+1,Math.SQRT2,.56)
 if(i>1)link(k-2*stride,2,.19)
 if(j>1)link(k-2,2,.14)
}
const weave=new Float32Array(links)

function relax(p,reverse){
 for(let q=0;q<weave.length;q+=5){
  const k=reverse?weave.length-5-q:q
  const i=weave[k]|0,j=weave[k+1]|0
  const x=p[i]-p[j],y=p[i+1]-p[j+1],z=p[i+2]-p[j+2]
  const scale=(1-weave[k+2]/Math.sqrt(x*x+y*y+z*z+1e-12))*weave[k+3]
  p[i]-=x*scale;p[i+1]-=y*scale;p[i+2]-=z*scale
  if(weave[k+4]){p[j]+=x*scale;p[j+1]+=y*scale;p[j+2]+=z*scale}
 }
}
function cloth(scene,f,u,regional){
 const [x,y,z]=f.pt(u+.089,6.821,1.325)
 const [x1,,z1]=f.pt(u+1.089,6.821,1.325)
 const dx=x1-x,dz=z1-z
 const p=new Float32Array(3*stride*(cols+1))
 const phase=regional?1.69:0
 for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
  const k=(i*stride+j)*3,s=i*unit,v=j*unit
  p[k]=hoist.x*v-.035-s*.84
  p[k+1]=hoist.y*v-s*.51
  p[k+2]=hoist.z*v+.019+s*(.12+.099*Math.sin(i*.68+j*.33+phase))
 }
 const last=p.slice()
 const geo=new T.BufferGeometry()
 const pos=new T.BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',pos);geo.setIndex(indices)
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,-.46,-.24),2.3)
 geo.computeVertexNormals();geo.attributes.normal.setUsage(T.DynamicDrawUsage)
 const map=fabric(regional)
 const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,emissive:0x393435,
  emissiveMap:map,specular:0x24211d,shininess:12})
 // Cotton transmits some backlight through the folds. Three computes
 // direct reflection only for the side facing the viewer.
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
    float backLight=max(0.0, -dot(normal,directionalLights[0].direction));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.083*backLight);
   #endif
  `)
 }
 const mesh=new T.Mesh(geo,mat)
 mesh.name=regional?'Castilla-La Mancha':'España'
 mesh.position.set(x,y,z);mesh.rotation.y=-Math.atan2(dz,dx)
 mesh.castShadow=mesh.receiveShadow=true
 scene.add(mesh)
 // Verlet integration with fixed steps. A wind-driven disturbance travels
 // from the hoist to the fly. Water increases inertia and suppresses flutter.
 let timeLeft=0,flutter=phase
 function advance(w,t){
  const wet=.75*w.wet+.25*w.rain
  const wind=w.wind
  const along=w.wx*dx+w.wz*dz,away=Math.max(0,w.wz*dx-w.wx*dz)
  const speed=Math.hypot(along,away)
  const strength=speed/(1+.63*wet)
  const drag=.7*strength/(1+.011*speed*speed)
  const ax=along*drag,az=away*drag
  const nx=away/Math.max(.5,speed),nz=-along/Math.max(.5,speed)
  const damp=Math.exp(-step*(2.1+.36*wind+wet))
  const gust=Math.sin(t*2.7+phase)*.14+Math.cos(t*4.3+phase)*.09
  const force=(.98+gust)*(.66+strength*(3.25+.46*speed))
  flutter+=step*(5.2+wind*1.65)
  const normals=geo.attributes.normal.array
  for(let i=1;i<=cols;i++){
   const s=i/cols
   const wave=flutter-s*8.6
   for(let j=0;j<=rows;j++){
    const k=3*(i*stride+j),v=j/rows
    const incidence=along*normals[k]+away*normals[k+2]
    const pressure=.40*strength*incidence
    const lift=force*(.55+.81*s)*(
     Math.sin(wave+v*1.41)+.55*Math.sin(wave*1.83-v*3.1+phase)+.21*Math.cos(wave*2.74+v*5))
    const x=p[k],y=p[k+1],z=p[k+2]
    p[k]+=(x-last[k])*damp+step*step*(ax+pressure*normals[k]+nx*lift)
    p[k+1]+=(y-last[k+1])*damp+step*step*(-9.81+pressure*normals[k+1]+.32*lift)
    p[k+2]+=(z-last[k+2])*damp+step*step*(az+pressure*normals[k+2]+nz*lift)
    last[k]=x;last[k+1]=y;last[k+2]=z
   }
  }
  // Alternate passes to remove directional solver bias. Keep the cloth
  // outside the balcony and the nearby wall lantern under reversing winds.
  for(let n=0;n<4;n++){
   relax(p,n%2===0)
   for(let k=lead;k<p.length;k+=3){
    const lantern=p[k]+u+.089-Math.sign(u)*1.59
    const gap=Math.max(0,1-lantern*lantern*6.8-(p[k+1]+1.35)**2*2.6)
    p[k+2]=Math.max(p[k+2],-.58+.35*gap)
   }
  }
 }
 return (w,dt,player)=>{
  if(player){
   const distance=(x-player.x)**2+(z-player.z)**2
   mesh.visible=distance<98*98
   if(!mesh.visible){timeLeft=0;return}
  }
  // Start from the draped mesh. Limit stalls to three physics steps and
  // keep only the fractional remainder for the next frame.
  timeLeft+=Math.min(3*step,Math.max(0,dt))
  if(timeLeft<step)return
  while(timeLeft>=step){advance(w,w.time-timeLeft);timeLeft-=step}
  pos.needsUpdate=true
  geo.computeVertexNormals()
  mat.color.setScalar(1-.17*w.wet)
 }
}
const flags=[]
export function hallFlags(scene,f){
 flags.length=0
 for(const sign of [-1,1]){
  const u=sign*1.18
  f.rod(u,4.52,.1,u+.09,6.85,1.34,.026,0xd2cabb,10,.019)
  f.box(u,4.52,.109,.13,.21,.08,0x535553)
  for(const s of [.015,.20,.40]){
   const y=6.85-2.33*s,z=1.34-1.24*s,x=u+.09*(1-s)
   f.rod(x,y,z,x-.001,y-.037,z-.02,.036,0xe7dcb6,9)
  }
  blob(...f.pt(u+.09,6.89,1.36),.065,.047,.061,0x383d3a,1)
  flags.push(cloth(scene,f,u,sign<0))
 }
}
export function updateFlags(w,dt=0,player){for(const update of flags)update(w,dt,player)}
