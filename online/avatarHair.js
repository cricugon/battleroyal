import * as T from 'three'
import {hairColors,skinColors} from './avatarCatalog.js'

const {cos,sin,PI,abs,max,min,pow}=Math
const TAU=2*PI
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const clamp=v=>max(0,min(1,v))
const mix=(x,y,t)=>x+(y-x)*t

// Local dimensions in millimetres, relative to the Head joint. Corrections
// to the two scalp ellipsoids were sampled on each Rocketbox mesh from
// crown to nape, in order from forehead to the back of the head.
const profiles=[
 [
  [0,0,0,0,0,0,0],
  [-2,-2,0,3,2,0,-1],
  [-1,0,0,6,6,1,0],
  [2,3,-4,-1,5,0,-3],
  [10,4,-4,-6,0,-4,-5],
  [10,10,10,1,2,2,1],
  [10,10,10,1,4,8,7]
 ],
 [
  [0,0,0,0,0,0,0],
  [2,2,2,2,1,0,0],
  [10,11,8,10,8,3,6],
  [9,10,1,4,3,-1,-4],
  [10,8,-2,-2,-4,0,0],
  [10,10,4,-4,-6,-2,0],
  [10,10,4,-4,-6,-2,0]
 ]
]
function scalp(body,t,a){
 const u=min(5.999,abs(t)*6/PI),v=min(5.999,a*7/PI)
 const j=Math.floor(u),i=Math.floor(v)
 const line=row=>mix(row[j],row[j+1],u-j)
 const c=profiles[body],k=1+mix(line(c[i]),line(c[i+1]),v-i)*.01
 const x=sin(a)*sin(t),y=cos(a),z=sin(a)*cos(t)
 return body?vec(1+79*x*k,90+109*y*k,11+102*z*k):vec(84*x*k,100+108*y*k,16+106*z*k)
}

const hairline=[[0,1.07],[.28,1.02],[.64,1.065],[.87,1.17],[1.08,1.21],[1.19,1.45],[1.32,1.8],[1.44,1.46],[1.71,1.44],[1.86,1.58],[2.12,2.21],[2.54,2.34],[PI,2.33]]
function edge(t){
 const a=abs(t)
 for(let i=1;i<hairline.length;i++){
  const [x,y]=hairline[i]
  if(a<=x){
   const [u,v]=hairline[i-1]
   return mix(v,y,(a-u)/(x-u))+.018*sin(19*t)+.012*sin(47*t)
  }
 }
 return 2.33
}

// Share the two small tiles across all wearers. V follows the strand
// direction, except on the stubble. Mipmaps stabilise fine detail at range.
function fibres(buzz=false){
 const n=256,data=new Uint8Array(n*n*4)
 let seed=341
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const shade=Array.from({length:n},()=>rand())
 for(let j=0;j<n;j++){
  const a=j*TAU/n
  for(let i=0;i<n;i++){
   const k=i+2.6*sin(a+i*.052)+1.2*sin(3*a+i*.025)
   const b=Math.floor(k),f=k-b
   const v=89+152*mix(shade[b&255],shade[(b+1)&255],f)+33*rand()+28*sin(k*.29+a)+16*sin(k*.66)
   const c=buzz?76+rand()*167:min(255,v),id=(j*n+i)*4
   data[id]=data[id+1]=data[id+2]=c;data[id+3]=255
  }
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.anisotropy=4;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}

let hairMaterial,cropMaterial,framesMaterial,fabricMaterial
// Batch the scalp and shaped locks into a single draw. The same builder
// joins lenses, frames, temples and bridge for a second optional draw.
function surface(){
 const positions=[],tints=[],uv=[],indices=[]
 function grid(cols,rows,sample){
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [p,c,k,u,v]=sample(i/cols,j/rows,i,j)
   const n=positions.length/3
   positions.push(p.x*.001,p.y*.001,p.z*.001)
   tints.push(c.r*k,c.g*k,c.b*k)
   uv.push(u||0,v||0)
   if(i&&j)indices.push(n-cols-2,n-1,n,n,n-cols-1,n-cols-2)
  }
 }
 function geometry(){
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',positions,3],['color',tints,3],['uv',uv,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  g.setIndex(indices);g.computeVertexNormals()
  return g
 }
 return {grid,geometry}
}

function style({body,hair:cut,hairColor,skin,hat,outfit},lite){
 const {grid,geometry}=surface()
 const grocer=outfit==='tendero',tobacconist=outfit==='estanquero',id=grocer?outfit:cut
 const keeper=id==='alguacil',javier=id==='javier'
 const shortCurls=(outfit==='municipal'||outfit==='mechanic')&&id===4
 const hair=new T.Color(keeper?'#524942':grocer?'#3f302c':tobacconist?'#fffef9':hairColors[hairColor]),shaved=hair.clone().lerp(new T.Color(skinColors[skin]),grocer?.17:.39)
 const grey=keeper&&new T.Color('#928b85')
 const h=body?-9:0
 const crop=id===0||id===1||id===5||javier||grocer
 const volume=keeper||grocer?2:javier?5:shortCurls?6:[1,2,6,6,23,2,9,9,7,7,7,7][id]
 const layers=lite?9:12
 if(id!=='echato')grid(lite?36:48,layers,(u,v,i,j)=>{
  const t=(u-.5)*TAU
  const depth=clamp(v*layers/(layers-1))
  // La coronilla del alguacil clareada deja ver el cuero cabelludo entre mechones.
  const recess=keeper?(.58+.085*sin(t*2.3)**2)*clamp((1.38-abs(t))*1.76):grocer?.13*clamp((1.18-abs(t))*2.4):0
  const crown=keeper?.12-.088*cos(t)+.014*sin(9*t)+.012*cos(17*t):0
  // En el Caballista la patilla sigue la mejilla en la piel del personaje.
  const border=hat==='caballista'&&abs(t)<1.56?min(1.5,edge(t)):edge(t)
  const a=mix(crown,border-(id===0?.035:0)-recess,max(.003,depth))
  const p=scalp(body,t,a),n=vec(sin(a)*sin(t),cos(a),sin(a)*cos(t))
  const tuft=sin(21*t+.87*sin(8*t+a)-a*2)
  const front=clamp(1.4-a*.78+.32*cos(t))
  let r=volume
  if(id===1)r+=9*clamp((front-.56)*2)
  if(id===3)r+=8*front
  if(tobacconist)r=3
  else if(id===2||id===4)r+=(shortCurls?2:6)*front
  const k=clamp((1-depth)*6)
  const thickness=(grocer?.7:3.3)+k+r*(.08+.92*k)+(crop?.17:1.35)*tuft
  p.addScaledVector(n,j===layers?-13:keeper?mix(-3,thickness,clamp((a-crown)*4.5)):thickness)
  const fade=id===0?.18+.25*depth:clamp((a-.76)*1.38)*clamp((1.2-cos(t))*1.18)
  const tint=crop?hair.clone().lerp(shaved,fade*fade):hair
  const factor=(.8+.4*k)*(.96+(crop?.025:.11)*tuft+.07*sin(35*t+a))*(.91+.18*front)
  const tone=keeper?tint.clone().lerp(grey,.07+.61*fade+.09*(tuft+1)):tint
  return [p,tone,factor,u*(crop?1.8:2.35)+.021*sin(6*t+a*2),a*(crop?.42:.58)]
 })
 // Each section follows a smooth centreline. Independent width, thickness
 // and taper keep fringe tips light and gathered hair full near the tie.
 let index=0
 function lock(path,width,thickness,normal,taper=.8,steps=9,cols=7,tone=1){
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>vec(x,y+h,z)))
  const seed=++index*13.8
  const shade=tone*(1.12+.2*cos(seed*8))
  const ref=vec(...normal)
  let centre,across,out
  if(lite){cols=max(4,cols-2);steps=max(5,Math.round(steps*.68))}
  grid(cols,steps,(u,v,i)=>{
   if(!i){
    centre=curve.getPoint(v)
    const tangent=curve.getTangent(v)
    across=vec().crossVectors(ref,tangent).normalize()
    out=vec().crossVectors(tangent,across).normalize()
   }
   const a=u*TAU
   const radius=pow(max(.002,sin(PI*v)),.23)*mix(1,1-v*v,taper)
   const p=centre.clone().addScaledVector(across,width*radius*sin(a)).addScaledVector(out,thickness*radius*cos(a))
   const k=(.88+.2*cos(a))*(1+.19*sin(seed+u*19+v*3))*(.8+.34*sin(v*PI))
   return [p,hair,k*shade,u*width*.019+seed,v*.68]
  })
 }
 if(hat==='investor'){
  for(const s of [-1,1]){
   // Melena peinada hacia atrás, con mechas algo más sueltas sobre el cuello.
   for(let i=0;i<13;i++){
    const t=s*(1.3+.15*i),x=sin(t),z=cos(t),end=-141+21*sin(i*7+s)
    lock([[70*x,148,19+95*z],[89*x,105,14+109*z],[90*x,44,3+112*z],
     [97*x,6,104*z],[x*(114+5*cos(i)),end*.63,12+107*z],[x*(141+9*sin(i)),end,26+135*z]],
     20,14,[x,0,z],.57,14,8,1.05)
   }
   for(let i=0;i<5;i++){
    const d=i*8
    lock([[70*s,139,62-d],[79*s,111,53-d],[86*s,70,44-d],[84*s,19,51-d],
     [101*s,-50,37-d],[s*(123+3*i),-113+11*sin(i),83-d]],11,8,[s,0,.4],.99,13,6,1.46)
   }
   // Cejas gruesas y bigote en herradura. Los mechones salen del labio
   // superior y se abren a cada lado para dejar visible la boca al hablar.
   lock([[7*s,105,118],[26*s,111,115],[43*s,111,110],[62*s,99,94]],6,4,[0,0,1],.42,9,7,1.2)
   for(let i=0;i<6;i++){
    const k=i/5,w=39+k*12
    lock([[0,37+k*3,116],[11*s,36+3*k,122],[23*s,31+5*k,119],
     [s*(31+9*k),24+7*k,113],[s*w,7+13*k,110-5*k],
     [s*(w+4),-14+14*k,101-6*k],[s*(w-1),-44+28*k+4*sin(5*i+s),92+6*cos(i)]],
     5.5,6.6,[0,0,1],.86,14,7,1.62-.5*k)
   }
   for(let i=0;i<3;i++)lock([[4*s,40,120],[22*s,37-i*3,124],[s*(38-i*2),28-i*3,116],
    [s*(56-i*4),10-i*7,107],[s*(62-i*3),-10-i*8,94]],2,1.9,[0,0,1],.98,10,5,1.6)
  }
 }else if(grocer){
  // Laterales a máquina y flequillo corto levantado hacia un lado.
  for(let row=0;row<4;row++)for(let i=row-8;i<=8-row;i++){
   const t=i*.116+.046*sin(i*7+row),a=.89-row*.27+.037*cos(i*4)
   const {x,y,z}=scalp(body,t,a)
   const lift=14-2*row-6*t*t+4*sin(7*i+row),tip=x-8+6*sin(i*3+row)
   lock([[x,y-8,z-4],[x-2,y+4,z+5],[tip+3,y+lift*.7,z+10],[tip,y+lift,z+14+6*cos(i*2)]],
    7,5.5,[1,0,0],.99,5,5,1.14)
  }
 }else if(javier){
  // Laterales cortos y puntas levantadas desde la frente hacia la coronilla.
  for(let row=0;row<3;row++)for(let i=row-5;i<=5-row;i++){
   const t=i*.21+.08*sin(i*7+row),a=.85-row*.33+.035*cos(i*4)
   const {x,y,z}=scalp(body,t,a)
   const rise=37+5*sin(7*i+row)-10*t*t,lean=7*cos(i*11+row)+4
   lock([[x,y-9,z],[x,y+8,z+5],[x+lean,y+rise-8,z+9],[x+lean+2,y+rise,z+5]],
    13,11,[1,0,0],.95,7,6,1.22)
  }
 }else if(keeper){
  // Mechones finos y separados sobre la frente despejada.
  for(let i=-13;i<=13;i++){
   const x=i*2.4+sin(i*31),z=54-.017*x*x+4*sin(i*2),y=192-.003*x*x
   const drift=10+7*sin(i*11),tip=x+drift+4*sin(i*7)
   lock([[x,y,z],[x+drift*.45,205-.007*x*x+3*sin(i*6),47],[x+drift,211-.009*tip*tip+2*sin(i*3),27],[tip,202-.01*tip*tip,15+8*cos(i*27)]],
    1.25+.52*sin(i*7),.8,[0,1,.4],.9,10,5,1.45+.35*sin(i*4))
  }
 }else if(id==='echato'){
  // Leave the crown bare. Thin tufts curl behind the ears and a few
  // loose strands sweep back. The brows follow the same joint.
  for(const s of [-1,1]){
   for(let i=0;i<5;i++){
    const z=36-i*11,y=140-i*2
    lock([[s*70,y,z+8],[s*81,y+3,z],[s*85,y-9,z-15],[s*83,y-23,z-22]],
     5,3,[s,0,0],.92,7,5)
   }
   lock([[s*71,124,57],[s*78,113,51],[s*80,89,41],[s*78,76,43]],5,2,[s,0,0])
   lock([[s*9,99,118],[s*25,104,116],[s*41,106,113],[s*56,98,99]],
    5,3,[0,0,1],.6,10,7,.89)
  }
  for(let i=0;i<3;i++){
   lock([[-54,177,20+i*9],[-41,199,21+i*8],[-15,211-i,14+i*10],[14+i*4,208-i,7+i*10]],
    1.15,.84,[0,1,0],.95,10,4)
  }
 }
 if(id===1){
  for(let i=-5;i<=5;i++){
   const x=i*12,k=1-(i/6)**2
   lock([[x,141,74],[x-3,156+25*k,59*k+45],[x+4,166+52*k,47],[x+4,170+42*k,-3],[x*.86,143,-45]],15,15,[1,0,0],.38,10)
  }
 }
 if(tobacconist){
  // Canas peinadas de lado, casi a ras de la coronilla y largas en las sienes.
  for(let i=0;i<8;i++){
   const z=100-i*15,y=210-.0066*(z-16)**2
   lock([[-41,y-17,z-5],[-23,y+3,z],[12,y+5,z+4],[54,y-19,z*.83],[79,y-56,z*.58],[80,96,z*.37]],13,6,[0,1,.55],.53,12,7,1.3)
   lock([[-41,y-17,z-7],[-59,y-24,z*.83],[-79,y-54,z*.62],[-80,94,z*.44]],10,7,[0,1,.7],.5,8,7,1.25)
  }
 }else if(id===2){
  // Off-centre part and swept forelock.
  for(let i=0;i<8;i++){
   const z=102-i*17,y=153+52*sin((i+.5)*.298)
   lock([[-39,y-17,z-11],[-21,y+11,z],[17,y+20,z+6],[54,y-4,z*.82],[76,y-39,z*.6],[73,118,z*.37]],19,18,[0,1,.55],.45,12)
   lock([[-39,y-12,z-15],[-52,y+2,z*.83],[-72,y-17,z*.64],[-76,117,z*.47]],14,12,[0,1,.7],.5,8)
  }
 }
 if(id===3){
  for(let i=-6;i<=6;i++){
   const x=i*11,k=1-(i/6.6)**2
   lock([[x*.85,136,68],[x*.96+4,166+7*k,41+72*k],[x-6,181+49*k,37+51*k],[x-11,176+62*k,21],[x*.86,168+37*k,-32],[x*.76,139,-59]],15,16,[1,0,0],.52,13,8)
  }
 }
 if(id===4){
  // Vary curl size, direction and elevation across the crown.
  const count=shortCurls?85:65,height=shortCurls?.49:1,width=shortCurls?.76:1
  for(let i=0;i<count;i++){
   const t=i*2.39996%TAU-PI,a=Math.sqrt(i/(count-1))*min(edge(t)*.98,1.38)
   const c=scalp(body,t,a),n=vec(sin(a)*sin(t),cos(a),sin(a)*cos(t))
   c.addScaledVector(n,height*(17+5*sin(9*i)))
   const u=vec(cos(t),0,-sin(t)),v=vec().crossVectors(n,u)
   const path=[]
   for(let j=0;j<=5;j++){
    const f=j/5,b=f*5.7+i*2.5
    const p=c.clone().addScaledVector(n,height*(19*sin(PI*f)-6)).addScaledVector(u,width*11*cos(b)).addScaledVector(v,width*15*sin(b))
    path.push([p.x,p.y-h,p.z])
   }
   lock(path,13*width,15*height,n.toArray(),.28,8,6,.86)
  }
 }
 if(id===5){
  for(let i=-5;i<=6;i++){
   const a=i*.211+.18
   const path=[84,109,129+6*sin(i*4),148+9*cos(i*.66)].map((r,j)=>
    [sin(i*7+j)*5,103+r*cos(a+j*.06),15-r*sin(a+j*.06)])
   lock(path,20,20,[0,-sin(a),cos(a)],.83,6,8)
  }
 }
 if(id===6){
  for(let i=-7;i<=7;i++){
   const x=i*11,k=1-(i/7.8)**2
   lock([[x*.26,202,0],[x*.61,218-33*(1-k),45],[x+6,179-18*(1-k),50+51*k],[x+2,149,56+k*61],[x-10+4*cos(i),118+8*cos(i*4),39+86*k]],16,13,[0,0,1],.72,10)
  }
 }
 if((id===7||id===8)&&hat!=='investor'){
  const long=id===8
  for(const s of [-1,1])for(let i=0;i<15;i++){
   const t=s*(.83+i*.161)
   const x=sin(t),z=cos(t),endY=(long?-149:-17)+14*cos(8*i),wave=long?cos(3*t)*6:0
   lock([[(long?-25:0),197,i<5?53:9],[56*x,193+wave,16+66*z],[89*x-wave,142,14+104*z],[96*x,73,13+118*z],
    [(long?104:96)*x+wave,21,16+109*z],[x*(long?116+7*cos(i):89),endY*.63,20+109*z],[x*(long?144:82),endY,17+(long?141:96)*z]],
    19,14,[x,0,z],long?.67:.34,14)
  }
  for(const s of [-1,1])for(let i=0;i<4;i++){
   const k=i*4,part=long?-28:0
   lock([[part,166,81],[part+24*s,188,77-k],[s*(57+k),154,98-k],
    [s*(72+k),89,82-k],[s*(77+k),40,76-k],[s*(long?124:85),long?-101:-14,90-k]],
    13,11,[s,0,1],.93,11)
  }
 }
 if(id>=9){
  // Fine wisps in front of the ears.
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const d=i*5
   lock([[53*s,160,63],[77*s,121,55+d],[77*s,73,41+d],[81*s,32+19*i,50+d]],5,5,[s,0,1],1,7,5)
  }
  if(id===10){
   for(let i=0;i<14;i++){
    const t=i*TAU/14
    const path=[0,.18,.39,.61,.82,1].map(f=>{
     const x=sin(t+f),z=cos(t+f),r=13+27*sin(f*PI)
     return [r*x,174+86*f,-38+r*z-11*f]
    })
    lock(path,17,14,[sin(t),0,cos(t)],.2,9,7)
   }
  }else{
   const twin=id===11
   for(const s of twin?[-1,1]:[0])for(let i=0;i<10;i++){
    const t=i*TAU/10,x=sin(t),z=cos(t)
    const path=twin?
     [[60*s,128,-24],[98*s+12*x,149,-36+17*z],[127*s+25*x,116,-25+26*z],
      [134*s+23*x,63,-14+27*z],[132*s+25*x,14,30*z],[142*s+11*x,-39+24*z,20+26*z]]:
     [[4*x,172,-30],[20*x,202,-73+19*z],[28+33*x,164,-121+31*z],[57+34*x,85,-117+30*z],
      [77+38*x,25,-105+27*z],[116+30*x,-56+30*z,-110+37*z]]
    lock(path,19,17,[x,0,z],.41,12)
   }
  }
 }
 const g=geometry()
 if(hat){
  // Tuck the crown under the hat, keeping the lengths over the shoulders.
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const y=p.getY(i),z=p.getZ(i)-.012
   const top=clamp((y-h*.001-.063-.17*z)/.065)
   const radius=Math.hypot(p.getX(i)/.078,z/.094)
   const scale=mix(1,1/max(1,radius),top)
   p.setXYZ(i,p.getX(i)*scale,min(y,.168+h*.001),z*scale+.012)
  }
 }
 return g
}

function glasses(grid,{body,glasses:id,hat},lite){
 const aviator=id===2,clear=id===3
 const retro=id===4,snow=id===5,race=id===6,hex=id===7
 const frame=new T.Color([0,0x15161a,0xd4ac62,0x2d1f1b,0xf2bc76,0xe5f1ff,0x1e1e2d,0xf1ba4f][id])
 const highlight=new T.Color(aviator||retro||hex?0xffefb5:0xb8c3d0)
 const lens=new T.Color([0,0x101822,0x295062,0,0x972953,0x198dd9,0xee4e19,0x221f31][id])
 if(hat==='investor')lens.set(0x253448)
 const y=body?84:94,z=body?125:131
 const r=aviator||retro?1.18:clear?1.74:snow?4.7:race?3.5:2.66
 function tube(points,radius,color=frame){
  const curve=new T.CatmullRomCurve3(points.map(p=>vec(...p)))
  const length=points.length*(lite?1:2)
  curve.arcLengthDivisions=length*2
  const frames=curve.computeFrenetFrames(length,false)
  grid(lite?4:6,length,(u,v,i,j)=>{
   const p=curve.getPointAt(v).addScaledVector(frames.normals[j],radius*cos(TAU*u))
    .addScaledVector(frames.binormals[j],radius*sin(TAU*u))
   return [p,color,.83+.17*cos(TAU*u)]
  })
 }
 if(snow||race){
  // One curved mirrored shield, recessed over the bridge of the nose.
  const rim=(u,v)=>{
   const x=(body?73:77)*u
   const top=(snow?26:19)-8*u*u
   const low=(snow?-27:-14)+10*u*u+17*max(0,1-abs(u)*3.9)
   const dy=mix(low,top,v)
   return vec(x,y+dy,z+10+.19*dy-42*u*u)
  }
  const cols=lite?18:32
  const amber=new T.Color(race?0xffe973:0x74f4fb)
  grid(cols,8,(u,v)=>{
   const x=u*2-1,k=clamp((v-.52+.26*x)*3)
   return [rim(x,v),lens.clone().lerp(amber,k),.23+v*v*1.35+.3*sin(v*13+x)]
  })
  for(const v of [0,1]){
   tube(Array.from({length:15},(_,i)=>rim(i/7-1,v).toArray()),v?r:r*.65)
  }
  for(const s of [-1,1]){
   const a=rim(s,1),b=rim(s,0)
   tube([a.toArray(),b.toArray()],r)
   for(const yy of snow?[-6,0,6]:[3]){
    tube([[a.x,y+yy,a.z],[86*s,y+yy,46],[89*s,y+yy,4],[79*s,y+yy,-42]],r*1.25,yy===0?lens:frame)
   }
  }
  return
 }
 function profile(t){
  const p=aviator?.84:clear?.71:.55
  const shape=x=>Math.sign(x)*pow(abs(x),p)
  const radius=hex?.866/cos(t%(PI/3)-PI/6):1
  const a=hex||retro?cos(t)*radius:shape(cos(t)),b=hex||retro?sin(t)*radius:shape(sin(t))
  const x=(body?33.8:35.4)+(retro?22:body?25.5:27.5)*a
  const h=clear?18:aviator||hex?24:retro?22:21
  return vec(x,y+b*h+a*(aviator?-4:1),z+.15*b*h-x*x*.00435)
 }
 const cols=hex?24:lite?20:32
 for(const s of [-1,1]){
  const side=body?76:80
  grid(cols,lite?4:6,(u,v)=>{
   const c=profile(TAU*u),a=TAU*v
   const dir=profile(TAU*u+.01).sub(c).normalize()
   c.x+=r*cos(a)*dir.y;c.y-=r*cos(a)*dir.x;c.z+=r*sin(a);c.x*=s
   return [c,frame,.93+.42*sin(a)]
  })
  if(!clear){
   grid(cols,hat==='investor'?7:lite?2:5,(u,v)=>{
    const p=profile(TAU*u)
    p.lerp(vec(body?34:35,y,z-1.6),v);p.x*=s
    const k=clamp((p.y-y+17)*.029)
    const reflection=hat==='investor'?.18+.66*k*k+.84*max(0,1-abs(k-.7)*7):
     .35+1.5*k*k+.23*sin(12*k)+(hex||retro?max(0,1-abs(k-.76)*9):0)
    return [p,lens,reflection]
   })
  }
  const corner=profile(.45),X=corner.x
  tube([[s*X,corner.y,corner.z],[s*(X+4),y+9,corner.z-3],
   [s*side,y+9,59],[s*side,y+6,10],[s*(side-2),y-6,-18]],r*.92)
  tube([[s*(X-.8),corner.y,corner.z+r],[s*(X+1.7),corner.y,corner.z+r-.1]],1,highlight)
 }
 const bridge=retro?15:10
 tube([[-bridge,y+6,z],[0,y+9,z+1],[bridge,y+6,z]],r)
 if(aviator)tube([[-21,y+21,z+1],[0,y+21,z+2],[21,y+21,z+1]],1.35)
}

// Millimetres in the same Head space as the hair. Each horizontal ring
// gives height, radii, forward tilt, and optionally the lateral offset.
// Batch the hat, brim, badge and spectacles into a single accessory mesh.
function headwear(grid,{hat,body},lite){
 const cols=lite?28:48
 const h=body?-9:0
 const point=(x,y,z)=>vec(x*(body?.97:1),y+h,z-(body?5:0))
 const dark=new T.Color('#161b26'),gold=new T.Color('#ffbf43'),light=new T.Color('#fff7d1')
 function rings(color,profile,sculpt,n=cols){
  grid(n,profile.length-1,(u,v,i,j)=>{
   const [y,rx,rz,tilt=0,dx=0]=profile[j],t=u*TAU
   const p=point(dx+sin(t)*rx,y+cos(t)*tilt,16+cos(t)*rz)
   const shade=sculpt?.(p,t,j)??1
   return [p,color,shade*(.83+.24*v)]
  })
 }
 function visor(color,width,depth,down){
  grid(cols,4,(u,v)=>{
   const a=(u-.5)*PI,outer=cos(a)
   return [point(sin(a)*width,138-17*sin(a)**2-down*v,65+outer*(43+v*depth)),color,.7+.39*v]
  })
 }
 function emblem(x,y,z,r,letter){
  // Seat the metal edge into the curved front, including at the temples.
  const badge=(a,size,depth)=>{
   const dx=sin(a)*size,dy=cos(a)*size
   return point(x+dx,y+dy,z+depth-.27*dy+(hat===5?.26*dx:0))
  }
  grid(24,1,(u,v)=>[badge(TAU*u,r,-18*v),dark,1])
  for(const [color,size,dz] of [[gold,r,0],[dark,r*.82,1],[light,r*.7,2]]){
   if(letter&&dz===2)break
   grid(24,1,(u,v,i)=>{
    return [badge(TAU*u,v*size*(dz!==2||i%4===0?1:.5),dz),color,1]
   })
  }
  if(letter){
   // Raised varsity R on the front patch.
   for(const [x0,y0,x1,y1] of [[-7,-11,-3,11],[-3,7,5,11],[4,0,8,9],[-3,-2,6,2],[-1,-6,5,-2],[3,-11,9,-6]]){
    grid(1,1,(u,v)=>{
     const dy=mix(y0,y1,v)
     return [point(x+mix(x0,x1,u),y+dy,z+2-dy*.27),light,1]
    })
   }
  }
 }
 if(hat==='caballista'){
  const white=new T.Color('#ffffff'),edge=new T.Color('#bda47d')
  const crown=[[108,78,95,28],[108,94,119,28],[134,96,120,15],[171,88,111,8],[198,70,89],[216,43,59],[225,1,1]]
  grid(48,crown.length-1,(u,v,i,j)=>{
   const [y,rx,rz,rise=0]=crown[j],a=TAU*u
   return [point(rx*sin(a),y+cos(a)*rise,16+rz*cos(a)),white,
    .87+.15*v-.26*cos(3*a)**18,20*u,.028*(y+cos(a)*rise)]
  })
  rings(dark,[[221,9,10],[227,8,9],[230,1,1]],null,12)
  // Visera curvada con ribete claro y envés oscuro.
  for(const [color,depth,down] of [[dark,83,14],[edge,83,11],[white,81,9]]){
   grid(cols,6,(u,v)=>{
    const a=PI*(u-.5),x=87*sin(a),z=65+cos(a)*(43+depth*v)
    return [point(x,141-27*sin(a)**2-down*v,z),color,.74+.33*v,.031*x,.031*z]
   })
  }
 }else if(hat===1){
  const red=new T.Color('#ad2131')
  rings(red,[[108,78,95,28],[108,94,119,28],[134,96,120,15],[171,88,111,8],[198,70,89],[216,43,59],[225,1,1]],
   (p,t)=>.93-.16*cos(6*t)**18)
  rings(dark,[[221,9,10],[227,8,9],[230,1,1]],null,12)
  visor(dark,86,85,11)
  visor(red,86,81,8)
  emblem(0,168,135,20,true)
 }else if(hat===2){
  const sea=new T.Color('#146f78')
  const rib=(p,t)=>.84+.24*cos(t*32)
  rings(sea,[[113,95,114,15],[163,94,115,8],[198,82,91],[221,55,61],[235,2,2]],rib,64)
  rings(sea,[[101,91,112,29],[104,99,124,29],[148,100,124,18],[152,91,109,16]],rib,64)
  rings(light,[[114,101,125,26],[120,101,125,25]])
  rings(gold,[[126,101,125,24],[129,101,125,24]])
 }else if(hat==='investor'){
  // Fieltro tabaco, ala curvada a ambos lados y hendiduras en la copa.
  const felt=new T.Color('#70402c'),cord=new T.Color('#cb975b'),turquoise=new T.Color('#178283')
  rings(felt,[[133,100,122,10],[180,99,118,7],[233,93,110,4],[252,84,101],[260,67,82],[252,51,70],[234,24,46],[227,1,1]],
   (p,t,j)=>{
    const dent=clamp((j-1)/2)*abs(sin(t))**2*cos(t)**6
    p.z-=48*dent;p.y-=j>1?11*cos(t)**2:0
    return 1-1.6*dent
   })
  const brim=(p,t,j)=>{
   const k=[0,.24,.63,1][j]
   p.y+=k*(47*sin(t)**4-17*cos(t))
   return 1
  }
  rings(felt,[[135,83,106,11],[137,136,157,11],[136,178,191,11],[136,197,220,11]],brim)
  rings(cord,[[134,197,220,11],[138,197,220,11]],(p,t)=>brim(p,t,3))
  rings(dark,[[140,101,123,12],[167,100,122,9]])
  for(const y of [142,164])rings(cord,[[y,102,124,11],[y+2,102,124,11]])
  for(let i=0;i<18;i++){
   const a=TAU*i/18
   grid(10,2,(u,v)=>{
    const r=(i?5:12)*v,t=a+sin(u*TAU)*r/104
    const k=1.02-.016*v
    return [point(k*102*sin(t),154+cos(a)*10+r*cos(u*TAU),16+k*124*cos(t)),i||v>.6?gold:turquoise,1]
   })
  }
 }else if(hat===3){
  const leather=new T.Color('#935332')
  rings(leather,[[128,98,123,14],[219,83,108],[233,68,99],[217,43,63],[216,1,1]],
   (p,t,j)=>{if(j>1)p.y-=13*abs(cos(t));return 1})
  const brim=(p,t,j)=>{p.y+=j*11*sin(t)**2-j*4*cos(t);return 1}
  rings(leather,[[132,85,108,11],[134,128,157,11],[133,162,183,11],[132,178,193,11]],brim)
  rings(dark,[[139,99,124,13],[160,95,119,10]])
  emblem(0,160,142,12)
 }else if(hat===4){
  const yellow=new T.Color('#ffb618')
  rings(yellow,[[96,90,116,29],[106,107,132,27],[159,102,124,10],[198,84,101],[221,51,64],[232,2,2]])
  rings(dark,[[100,108,134,29],[107,108,134,29]])
  rings(light,[[132,106,131,19],[148,106,131,14]])
  visor(yellow,98,72,8)
  for(const x of [-36,0,36]){
   grid(6,14,(u,v)=>{
    const a=PI*(v-.5)*1.02,k=Math.sqrt(1-(x/106)**2)
    return [point(x+10*cos(TAU*u),125+(115+6*sin(TAU*u))*cos(a)*k,16+(132+6*sin(TAU*u))*sin(a)*k),yellow,.86+.18*sin(u*TAU)]
   })
  }
  emblem(0,178,143,21)
 }else{
  rings(dark,[[113,93,119,22],[133,96,121,15]])
  rings(new T.Color('#252837'),[[128,95,116,18],[99,101,114,37,21],[128,125,126,31,16],
   [169,121,125,14,9],[211,90,109,0,-12],[224,38,53,0,-19],[229,1,1,0,-24]],
   (p,t,j)=>{p.y-=min(1,(6-j)*.5)*22*sin(t);return .88+.1*cos(t*9)})
  emblem(-32,176,141,23)
 }
}

function riderCap(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const c=canvas.getContext('2d')
 c.fillStyle='#858672';c.fillRect(0,0,64,64)
 for(const [color,x,w] of [['#10222dcc',5,17],['#264347a8',31,7],['#d9b469aa',50,3],['#e1ddc2dd',42,2]]){
  c.fillStyle=color;c.fillRect(x,0,w,64);c.fillRect(0,x,64,w)
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.85,side:T.DoubleSide})
}

export function wearHair(person,avatar){
 const head=person.userData.joints.Head
 const lite=person.children[0].material.map.image.width<1024
 // High buns, crests and ponytails are tied under the hat. Keep the saved
 // haircut unchanged so removing the hat immediately restores it.
 const cut=avatar.hat&&![7,8].includes(avatar.hair)?{...avatar,hair:0}:avatar
 if(cut.hair)hairMaterial??=new T.MeshStandardMaterial({map:fibres(),vertexColors:true,roughness:.8,side:T.DoubleSide})
 else cropMaterial??=new T.MeshStandardMaterial({map:fibres(true),vertexColors:true,roughness:.89,side:T.DoubleSide})
 const hair=new T.Mesh(style(cut,lite),cut.hair?hairMaterial:cropMaterial)
 head.add(hair)
 let accessories,cap
 if(avatar.glasses||avatar.hat){
  const cloth=avatar.hat&&avatar.hat!==4
  if(cloth)fabricMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,side:T.DoubleSide})
  else framesMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,side:T.DoubleSide})
  const {grid,geometry}=surface()
  if(avatar.glasses)glasses(grid,avatar,lite)
  if(avatar.hat)headwear(grid,avatar,lite)
  if(avatar.hat==='caballista')cap=riderCap()
  accessories=new T.Mesh(geometry(),cap??(cloth?fabricMaterial:framesMaterial))
  head.add(accessories)
 }
 return ()=>{
  head.remove(hair);hair.geometry.dispose()
  if(accessories){head.remove(accessories);accessories.geometry.dispose()}
  if(cap){cap.map.dispose();cap.dispose()}
 }
}
