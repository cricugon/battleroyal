import {inSports} from './sportsGround.js'
import {dist,blocked,ground,solid,roads,trees,closestRoad} from './world.js'
import * as THREE from 'three'

// Plaza Mayor. All eight trees share one atlas of leafy branchlets and one
// seamless bark map. The tree seed is independent of the rest of the town.
const TAU=Math.PI*2
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const sat=n=>Math.min(1,Math.max(0,n))
const plants=[]
let bark,canopy

// Put the weather field on the GPU once per frame. The harmonic clock wraps
// without a jump and keeps fast leaf motions precise on a long-running server.
const windField={value:new THREE.Vector4()}
export function updatePlants({wx,wz,time,wet}) {
  windField.value.set(wx*.1,wz*.1,(time%600)*TAU/600,wet)
  if(!bark)return
  bark.color.setScalar(1-.24*wet)
  canopy.color.setScalar(1-.135*wet)
  hedgeCore?.color.setScalar(1-.16*wet)
  sprayMaterial?.color.setScalar(1-.135*wet)
}

// Rest-pose levers in metres at 10 m/s. All vertices in a branch ring
// share the same centre, so a bending branch keeps its cross-section.
function rootFlex(x,y,z,stem,tip,flex,local=false){
  const front=x*.129-(z+910)*.156
  const phase=2.3*Math.sin(x*1.173+z*.717)
  return point=>{
    const dx=local?point.x:point.x-x,dz=local?point.z:point.z-z
    const h=Math.max(0,local?point.y:point.y-y)
    const branch=Math.max(0,h-stem)
    const reach=branch+Math.hypot(dx,dz)*sat(branch*1.8)*.64
    return [flex*.042*h*h/tip,flex*.044*reach,front,
      phase+.77*dx+.64*dz-.42*branch]
  }
}
const windAttributes=`
  uniform vec4 treeWind;
  attribute vec4 branchFlex;
  #ifdef LEAF_FLUTTER
    attribute vec2 leafFlex;
  #endif
`
const windMotion=`
  // Convert the shared wind direction to local axes, including rotated hedges.
  vec3 air3 = vec3(treeWind.x,0.,treeWind.y);
  vec2 air = vec2(dot(air3,normalize(modelMatrix[0].xyz)),
                  dot(air3,normalize(modelMatrix[2].xyz)));
  vec2 lateral = vec2(-air.y,air.x);
  float clockPhase=treeWind.z;
  float water=treeWind.w;
  float front=branchFlex.z;
  float localPhase=branchFlex.w;
  // A broad gust passes across the street before the smaller, more elastic
  // secondary branches and the end of each spray flutter independently.
  vec4 waves=sin(clockPhase*vec4(104.,183.,317.,564.)+
    vec4(front,front*1.72,front*2.13+localPhase,localPhase*2.18));
  float push=.72+.32*waves.x+.19*waves.y;
  float swing=branchFlex.x*push+branchFlex.y*(push+.42*waves.z+.24*waves.w);
  float across=branchFlex.x*(.18*waves.y-.085*waves.x)+branchFlex.y*(.32*waves.w+.23*waves.z);
  vec2 shift=air*swing+lateral*across;
  float drop=-.12*dot(shift,shift)-.23*water*branchFlex.y;
  vec2 tilt=shift*.35;
  #ifdef LEAF_FLUTTER
    vec2 tremor=sin(clockPhase*vec2(1023.,2191.)+vec2(leafFlex.y,2.77*leafFlex.y));
    float lift=leafFlex.x*(1.-.24*water);
    vec2 twist=air*(.68*tremor.x+.32*tremor.y)+lateral*(.57*tremor.y-.36*tremor.x);
    shift+=lift*twist;
    tilt+=twist*lift*2.4;
    drop+=lift*(.49*tremor.x-.27*tremor.y)*length(air);
  #endif
`
function animateBranches(shader) {
  shader.uniforms.treeWind=windField
  shader.vertexShader=windAttributes+shader.vertexShader
    .replace('void main() {','void main() {\n'+windMotion)
    .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      objectNormal.y-=dot(objectNormal.xz,tilt);
      objectNormal.xz+=tilt*objectNormal.y;`)
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.xz+=shift;
      transformed.y+=drop;`)
}
// The shadow camera runs exactly the same deformation on the same buffers.
const shadowMaterials=new WeakMap()
function attachWind(mesh,leaves){
  const m=mesh.material
  if(!shadowMaterials.has(m)){
    const shadow=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest})
    for(const material of [m,shadow]){
      if(leaves)material.defines={...material.defines,LEAF_FLUTTER:1}
      material.onBeforeCompile=animateBranches
      material.customProgramCacheKey=()=>'branch-wind-1'
    }
    shadowMaterials.set(m,shadow)
  }
  mesh.customDepthMaterial=shadowMaterials.get(m)
}

function mapTexture(w,h,paint,repeat=false) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  if(repeat)map.wrapS=map.wrapT=THREE.RepeatWrapping
  return map
}
function barkSurface(g,w,h) {
  const r=rng(433)
  const tex=g.createImageData(w,h),a=tex.data
  const grid=Float32Array.from({length:256*256},()=>r()-.5)
  function noise(x,y,n,m){
    const u=x*n, v=y*m, i=Math.floor(u),j=Math.floor(v)
    let f=u-i,t=v-j
    f=f*f*(3-2*f);t=t*t*(3-2*t)
    const p=(u,v)=>grid[(u&(n-1))+((v&(m-1))<<8)]
    return ((1-f)*p(i,j)+f*p(i+1,j))*(1-t)+((1-f)*p(i,j+1)+f*p(i+1,j+1))*t
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    let x=i/w,y=j/h
    let u=x+.036*noise(x,y,8,4)+.011*noise(x,y,32,8)+.004*noise(x,y,64,32)
    let cracks=noise(u,y,64,16),ridges=noise(u,y,32,8),splotch=noise(u,y,8,8)+noise(u,y,32,32)*.43
    let moss=sat((splotch-.028)*7)
    let l=125+52*cracks+27*ridges+31*noise(u,y,128,64)+r()*36-18+31*moss
    l-=sat((-cracks-.184)*8)*39
    let k=4*(i+j*w)
    a[k]=l+1;a[k+1]=l-5+4*moss;a[k+2]=l-15+6*moss;a[k+3]=255
  }
  g.putImageData(tex,0,0)
}
function sprigs(g) {
  const r=rng(17395)
  // Leaves grow alternately along secondary twigs. The two sides of each
  // folded leaf have different values, with the smaller new leaves paler.
  function leaf(x,y,heading,size,light) {
    g.save();g.translate(x,y);g.rotate(heading);g.scale(size*(.53+r()*.49),size)
    const hue=76+26*r(),chrom=29+24*r(),lum=light+14*r()
    for(let i=0;i<2;i++){
      g.fillStyle='hsl('+hue+', '+chrom+'%, '+(lum+(i===0?0:6))+'%)'
      g.beginPath();g.moveTo(0,.06)
      g.quadraticCurveTo(.47,.02,.36,-.38)
      g.lineTo(.46,-.47);g.lineTo(.28,-.48);g.lineTo(.32,-.7)
      g.lineTo(.17,-.65);g.lineTo(.02,-1)
      g.lineTo(-.025,-.38);g.closePath();g.fill()
      g.scale(-1,1)
    }
    g.restore()
  }
  for(let n=0;n<8;n++){
    g.save();g.translate((n%4)*256+128,(n>>2)*256+128)
    const tips=[],bend=r()*27-14
    function twig(x,y,u,v,s,count){
      g.strokeStyle='#665735';g.lineWidth=.72+s*.32
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(u-x)*.6+3,y+(v-y)*.36,u,v);g.stroke()
      let angle=Math.atan2(u-x,y-v)
      for(let j=0;j<count;j++){
        let t=(j+r())/count
        let head=angle+(j%2?1:-1)*(.33+r()*1.04)+(.5-r())*.81
        let sz=13+r()*18-(n>5?5:0)
        tips.push([x+(u-x)*t+r()*18-9,y+(v-y)*t+r()*18-9,head,sz,25+r()*9+8*t])
      }
      tips.push([u,v,angle,22,44])
    }
    twig(0,106,bend,-99,5,21)
    for(let j=0;j<12;j++){
      const side=j%2?1:-1,t=(j+1)/13
      const bx=bend*t,by=86-t*147,ax=side*(78+r()*24)*(.72+Math.sin(t*3)*.28)+.15*bend
      const ay=by-28-r()*24
      twig(bx,by,ax,ay,1.3,12)
      twig((ax+bx)*.5,(ay+by)*.5,ax*.83,ay+31+r()*19,.4,6)
    }
    for(let arg of tips)leaf(...arg)
    g.restore()
  }
}
function setup() {
  bark=new THREE.MeshLambertMaterial({vertexColors:true,map:mapTexture(256,512,barkSurface,true)})
  canopy=new THREE.MeshLambertMaterial({vertexColors:true,map:mapTexture(1024,512,sprigs),alphaTest:.405})
  canopy.alphaToCoverage=false
  canopy.map.anisotropy=2
}
function batch() {
  const p=[],n=[],c=[],uv=[],idx=[],branch=[],flutter=[]
  function vertex(pos,normal,r,g,b,s,t,bend,amplitude,phase) {
    p.push(pos.x,pos.y,pos.z);n.push(normal.x,normal.y,normal.z)
    c.push(r,g,b);uv.push(s,t)
    branch.push(...bend)
    if(amplitude!==undefined)flutter.push(amplitude,phase)
  }
  function finish(parent,m) {
    const geo=new THREE.BufferGeometry()
    for(let [key,data,size] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]]){
      geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size))
    }
    geo.setAttribute('branchFlex',new THREE.Float32BufferAttribute(branch,4))
    if(flutter.length)geo.setAttribute('leafFlex',new THREE.Float32BufferAttribute(flutter,2))
    geo.setIndex(idx);geo.computeBoundingSphere()
    geo.boundingSphere.radius+=1.2
    const mesh=new THREE.Mesh(geo,m)
    attachWind(mesh,flutter.length>0)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
  }
  return {idx,vertex,finish,next:()=>p.length/3}
}
export function plant(scene,x,y,z,r,i) {
  if(!bark)setup()
  const tree=new THREE.Group(),R=rng(91423+3161*i)
  tree.position.set(x,y,z);tree.name='Árbol de la plaza'
  const wood=batch(),leaf=batch()
  const random=b=>b*(2*R()-1)
  const span=Math.min(3.21,r*.834),H=i===0?2.36:2.08+random(.13),radius=i===0?.183:.101+span*.019
  const flex=rootFlex(x,y,z,H+.16,H+.82+span*1.15,.88,true)
  const sun=V(-.35,.72,.62).normalize()
  const trunkTilt=V(random(.144),0,random(.118))
  const radial=(a,h,v)=>V(Math.sin(a)*v,h,Math.cos(a)*v)
  const limb=(pts,widths,count)=>{
    const start=wood.next(),l=pts.length,seed=R()*28
    let dist=0,axis=V(0,0,1)
    for(let k=0;k<l;k++){
      let ctr=pts[k],bend=flex(ctr)
      if(k)dist+=ctr.distanceTo(pts[k-1])
      let dir=pts[Math.min(l-1,k+1)].clone().sub(pts[Math.max(0,k-1)]).normalize()
      let right=V().crossVectors(dir,axis).normalize()
      axis=V().crossVectors(right,dir).normalize()
      let ao=(i===0?1:1.28)*(.59+.45*sat(ctr.y/.46))
      for(let j=0;j<=count;j++){
        let a=TAU*j/count
        let normal=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis,Math.sin(a))
        let radius=widths[k]*(1+.09*Math.sin(3*a+seed+k*.16)+.07*Math.sin(a*5+seed))
        let pos=ctr.clone().addScaledVector(normal,radius)
        wood.vertex(pos,normal,ao,ao,ao,j/count,dist*.51+seed,bend)
        if(k&&j){
          let b=start+k*(count+1)+j,a=b-count-1
          wood.idx.push(a-1,b-1,b,a-1,b,a)
        }
      }
    }
    let last=start+(l-1)*(count+1)
    for(let i=1;i<count-1;i++)wood.idx.push(last,last+i+1,last+i)
  }
  const fork=(s,h)=>trunkTilt.clone().setY(h).add(V(s*.326,.0,s*.044))
  if(i===0){
    for(let s of [-1,1]){
      const root=V(s*.102,.0,s*.052)
      limb([root.clone().setY(-.05),root.clone().setY(.28),V(s*.185,.72,s*.08),
        V(s*.268,1.12,s*.025),fork(s,1.68),fork(s,H-.07),fork(s,H+.21),fork(s,H+.52)],
        [.211,.162,.148,.127,.121,.137,.134,.069],12)
    }
  }else limb([V(0,-.08,0),V(0,.23,0),trunkTilt.clone().multiplyScalar(.73).setY(.69),
        trunkTilt.clone().multiplyScalar(.86).setY(1.28),trunkTilt.clone().setY(H-.18),
        trunkTilt.clone().setY(H+.34),V(0,H+1,0)],
       [radius*1.63,radius*1.13,radius,radius*.98,radius*1.07,radius*.75,radius*.38],14)
  const shade=R(),card=(center,s,offset,bend)=>{
    const a=R()*TAU
    let up=radial(a,.69+random(.9),.61+random(.31)).normalize()
    let side=V().crossVectors(up,radial(R()*TAU,random(.78),1)).normalize()
    let first=leaf.next(),tile=Math.floor(8*R())
    let gain=.77+R()*.33,w=s*(.88+random(.19))
    const normal=V(center.x,center.y-H-span*.54,center.z).normalize()
    normal.addScaledVector(offset,.21).add(V(random(.21),.27,random(.21))).normalize()
    const ao=sat((center.y-H-.79)/span)
    let exposure= .41+.35*ao+.25*Math.max(0,normal.dot(sun))+.14*sat(center.length()/span-.77)
    let intensity=gain*exposure
    for(let k=0;k<4;k++){
      const u=k===0||k===3?0:1,v=k<2?0:1
      let pt=center.clone().addScaledVector(side,(u-.5)*w).addScaledVector(up,(v-.5)*s)
      const n=normal.clone().addScaledVector(side,(u-.5)*.24).addScaledVector(up,(v-.5)*.27).normalize()
      const light=intensity*(v?.991:.82)
      leaf.vertex(pt,n,light*(.81+.22*shade),light*(.83+.14*shade),light*(1.12-.13*shade),
                  (tile%4+.012+.976*u)/4,((tile>>2)+.012+.976*v)/2,
                  bend,s*(v?.073:.009),a+tile*2.17)
    }
    // Back-facing leaves retain the radial normals of their parent spray.
    const j=first
    leaf.idx.push(j,j+1,j+2,j,j+2,j+3,j+2,j+1,j,j+3,j+2,j)
  }
  const arms=7,angle=R()*TAU
  for(let k=0;k<=arms;k++){
    const a=angle+k*TAU/arms+random(.185),core=k===arms
    const stem=Math.sin(a)>0?1:-1
    const base=i===0?fork(stem,H+random(.163)):trunkTilt.clone().setY(H+random(.22))
    const b=radial(a,H+.51+random(.26),span*(core?.08:.275))
    const c=radial(a+random(.24),H+.89+random(.37)+(core?.45:0),span*(core?.129:.423))
    const d=radial(a+random(.26),H+(core?span:span*.49)+.71+random(.37),span*(core?.101:.623))
    if(i===0)b.x+=stem*.116
    limb([base,b,c,d],[radius*.637,radius*.45,radius*.312,radius*.144],7)
    for(let j=0;j<5;j++){
      let az=a+(j-2)*.24+random(.13)
      let extent=j===0||j===4?.63+random(.144):j===2?.37+random(.115):.843+random(.12)
      let tall=j===2?1.06:j===0||j===4?.719:.455
      if(core){az=a+j*1.257;extent=.25;tall=1.145}
      let top=radial(az,H+.82+span*tall+random(.386),extent*span)
      let join=(j%2?c:b).clone().lerp(j%2?d:c,.42+random(.29))
      let mid=join.clone().lerp(top,.54).add(V(random(.21),random(.22),random(.21)))
      limb([join,mid,top],[.044,.028,.009],5)
      const bend=flex(top)
      const number=span>2.42?11:8
      for(let h=0;h<number;h++){
        const ratio=.285+R()*.715
        let off=V(random(1),random(.959),random(1)).normalize().multiplyScalar(ratio)
        let ctr=top.clone().addScaledVector(off,span*.302)
        ctr.y=Math.max(2.94,ctr.y)
        let s=(.85+R()*.46)*(1.12-ratio*.22)*Math.min(1.32,.37+span*.31)
        card(ctr,s,off,bend)
      }
    }
  }
  wood.finish(tree,bark);leaf.finish(tree,canopy)
  scene.add(tree);plants.push(tree)
  return tree
}
export function cullPlants(x,z,soft=false) {
  for(let {group,c,range,liteRange} of sectors)group.visible=(x-c.x)**2+(z-c.z)**2<=(soft?liteRange:range)**2
  for(let t of plants)t.visible=(x-t.position.x)**2+(z-t.position.z)**2<=125**2
}

// Clipped evergreen shrubs flanking the town hall.
let hedgeCore
export function hedge(scene,x,y,z) {
  if(!bark)setup()
  if(!hedgeCore)hedgeCore=new THREE.MeshLambertMaterial({map:mapTexture(128,128,(g,w,h)=>{
    const r=rng(43)
    g.fillStyle='#4b672f';g.fillRect(0,0,w,h)
    for(let i=0;i<3200;i++){
      const v=19+27*r()
      g.fillStyle='hsl('+(73+23*r())+',34%,'+v+'%)'
      g.fillRect(w*r(),h*r(),r()*5+1,r()*8)
    }
  },true),vertexColors:true})
  const r=rng(112+Math.floor(x*681+z*732)),tree=new THREE.Group(),core=batch(),leaf=batch()
  tree.position.set(x,y,z);tree.rotation.y=.438;tree.name='Seto'
  const flex=rootFlex(x,y,z,1.04,2.88,.21,true)
  const sp=x=>Math.sign(x)*Math.pow(Math.abs(x),.61)
  function point(a,b) {
    const cap=sat((b-2.36)/.53),s=.98+sat(b*.61)*.05
    const width=Math.sqrt(Math.max(.003,1-cap*cap))*s
    return V(.683*width*sp(Math.cos(a)),b,.50*width*sp(Math.sin(a)))
  }
  const ring=24,rows=20
  for(let j=0;j<=rows;j++){
    const b=j/rows*3.06-.17
    for(let i=0;i<=ring;i++){
      let a=i/ring*TAU
      const center=point(a,b)
      const normal=V(Math.cos(a),sat((b-2.23)/.59)*1.61,Math.sin(a)).normalize()
      let tone=.34+.29*sat(b*.47)+.15*r()
      core.vertex(center,normal,tone,tone,tone,i/ring*4,b*1.38,flex(center))
      if(!i||!j)continue
      const d=j*(ring+1)+i,c=d-ring-1
      core.idx.push(c-1,d-1,d,c-1,d,c)
      let origin=point(a-r()*TAU/ring,b-.122*r()).addScaledVector(normal,r()*.057)
      const side=V(-Math.sin(a),.31*(r()-.5),Math.cos(a)).multiplyScalar(.279+r()*.227)
      const up=V(r()*.11-.055,.262+r()*.156,r()*.11-.055).addScaledVector(normal,.17*r())
      const bend=flex(origin)
      let first=leaf.next(),tile=Math.floor(8*r())
      tone=.52+.35*sat(b*.63)+.22*r()
      for(let k=0;k<4;k++){
        let u=k===0||k===3?0:1,v=k<2?0:1
        const pt=origin.clone().addScaledVector(side,u-.5).addScaledVector(up,v-.5)
        let q=tone*(v?1:.73)
        leaf.vertex(pt,normal,q*.85,q*.79,q*.88,((tile%4)+.012+.976*u)/4,((tile>>2)+.012+.976*v)/2,
          bend,(v?.033:.003)*sat(b),i*2.77+j*.94)
      }
      const l=first
      leaf.idx.push(l,l+1,l+2,l,l+2,l+3,l+2,l+1,l,l+3,l+2,l)
    }
  }
  core.finish(tree,hedgeCore);leaf.finish(tree,canopy)
  scene.add(tree);plants.push(tree)
  return tree
}

// More distant trees share large sprays assembled from the same branchlets.
// One pair of geometry buffers per sector covers all trunks and foliage.
const sectors=[]
let sprayMaterial
function crownAtlas(g) {
  const R=rng(754),src=canopy.map.image
  for(let n=0;n<8;n++){
    g.save()
    g.translate((n%4)*256,(n>>2)*256)
    g.beginPath();g.rect(1,1,254,254);g.clip()
    for(let i=0;i<32;i++){
      const a=i*2.39996,r=Math.sqrt(i/32),pine=n>=6
      const w=75+R()*40,h=69+R()*45,tile=Math.floor(R()*8)
      const x=128+Math.cos(a)*r*(80+R()*6),y=126+Math.sin(a)*r*(pine?80:73)
      g.save();g.translate(x,y);g.rotate(a+1.57+(R()-.5)*.8)
      g.drawImage(src,(tile%4)*256,(tile>>2)*256,256,256,-w/2,-h/2,w,h)
      g.restore()
    }
    g.restore()
  }
  // Tint two tiles towards the wine-red colour of the purple-leaf plums.
  const data=g.getImageData(0,256,512,256),a=data.data
  for(let i=0;i<a.length;i+=4){
    let l=a[i+1]
    a[i]=Math.min(255,l*.77+6)
    a[i+1]=l*.396;a[i+2]=l*.469
  }
  g.putImageData(data,0,256)
}
function lesserTree(group,x,y,z,r,type,street,detailed,R){
  const {wood,leaf}=group,spin=R()*TAU
  const pine=type===2,plum=type===1
  const height=(street?1.98:pine?2.36:1.55)+R()*(pine?1.42:.38)
  const spread=r*(pine?1.04:.97)
  const half=Math.max(1.13,spread*(pine?.64:.84))
  const center=V(x,y+height+half,z)
  const seed=Math.floor(R()*100)
  const flex=rootFlex(x,y,z,height*.84,height+2*half,pine?.66:plum?1.09:.87)
  function branch(a,b,base,tip,n){
    const first=wood.next(),axis=b.clone().sub(a).normalize()
    const right=V().crossVectors(axis,V(1,0,0)).normalize(),front=V().crossVectors(right,axis)
    const root=flex(a),end=flex(b)
    for(let j=0;j<=n;j++){
      const t=TAU*j/n+spin,dir=right.clone().multiplyScalar(Math.sin(t)).addScaledVector(front,Math.cos(t))
      wood.vertex(a.clone().addScaledVector(dir,base),dir,.72,.72,.72,j/n,seed,root)
      wood.vertex(b.clone().addScaledVector(dir,tip),dir,.98,.98,.98,j/n,seed+.93,end)
      if(j){let l=first+j*2;wood.idx.push(l-2,l,l-1,l,l+1,l-1)}
    }
  }
  const start=V(x,y-.22,z),join=V(x+R()*.22-.105,y+height*.84,z+R()*.22-.105)
  const radius=street?.105:.117+r*.024
  branch(start,detailed?join:center,radius*1.17,detailed?radius*.82:.052,detailed?6:4)
  if(detailed){
    for(let k=0;k<4;k++){
      const a=spin+k*1.57+R()*.44
      const end=V(x+Math.cos(a)*spread*.52,center.y+half*(R()*.35-.36),z+Math.sin(a)*spread*.52)
      branch(join,end,radius*.61,.021,4)
    }
  }
  const tint=plum?[.84,.77,.71]:pine?[.49,.62,1.08]:[.85+R()*.36,.82+R()*.16,.90+R()*.37]
  let q=.68+R()*.29
  function crown(origin,a,lean,w,h,core=false){
    const tile=plum?4+Math.floor(R()*2):pine?6+Math.floor(R()*2):Math.floor(R()*4)
    const first=leaf.next(),right=V(Math.cos(a),0,Math.sin(a))
    const up=V(-Math.sin(a)*Math.sin(lean),Math.cos(lean),Math.cos(a)*Math.sin(lean))
    const gain=q*(.84+.24*R())
    for(let j=0;j<4;j++){
      let u=j===0||j===3?0:1,v=j<2?0:1
      const pos=origin.clone().addScaledVector(right,(u-.5)*w).addScaledVector(up,(v-.5)*h)
      const normal=pos.clone().sub(center).add(V(0,half*.32,0)).normalize()
      const light=gain*(core?.85:1)*(.63+.62*sat(.5+(pos.y-center.y)/(half*1.93)))
      leaf.vertex(pos,normal,light*tint[0],light*tint[1],light*tint[2],(tile%4+.011+.978*u)/4,(1-(tile>>2)+.011+.978*v)/2,
        flex(pos),v?(pine?.028:core?.034:.064):.008,a+tile*2.11)
    }
    const j=first
    leaf.idx.push(j,j+1,j+2,j,j+2,j+3,j+2,j+1,j,j+3,j+2,j)
  }
  for(let k=0;k<3;k++)crown(center,spin+k*1.047,(R()-.5)*.5,spread*2.16,half*2.08,true)
  if(!detailed)return
  for(let k=0;k<14;k++){
    let a=spin+2.39996*k,top=k%3===0,dist=spread*(top?.39:.67)
    let ctr=V(x-Math.sin(a)*dist,center.y+half*(top?.47+R()*.14:R()*.36-.26),z+Math.cos(a)*dist)
    crown(ctr,a+(R()-.5)*.84,top?-1.11+(R()-.5)*.74:(R()-.5)*1.42,spread*(1.09+R()*.32),half*(1.18+R()*.19))
  }
}
export function grove(scene){
  if(!bark)setup()
  if(!sprayMaterial){
    sprayMaterial=new THREE.MeshLambertMaterial({vertexColors:true,map:mapTexture(1024,512,crownAtlas),alphaTest:.47})
  }
  const R=rng(834),byCell=new Map(),placed=[]
  function add(x,z,r,detailed,street,plum){
    const cell=detailed?88:199,k=(detailed?'u':'r')+Math.floor(x/cell)+':'+Math.floor(z/cell)
    let rec=byCell.get(k)
    if(!rec){rec={wood:batch(),leaf:batch(),detailed};byCell.set(k,rec)}
    if(detailed){solid(x,z,.15);placed.push([x,z])}
    const nearPool=dist(x,z,-133,-1031)<76
    const type=plum?1:!street&&(nearPool||R()<.33)?2:0
    lesserTree(rec,x,ground(x,z),z,r,type,street,detailed,R)
  }
  for(let i=13;i<trees.length;i++){
    let [x,z,r]=trees[i]
    if(inSports(x,z,1.3)||x>48&&x<87&&z< -1090&&z> -1155||x>56&&x<110&&z> -1106&&z< -1057)continue
    if(dist(x,z,-164,-965.08)<20.46||dist(x,z,-124.885,-1031.29)<17.78||dist(x,z,-68.59,-985.89)<16||blocked(x,z,.43,true)||dist(x,z,110,-1026)<16||dist(x,z,-40,-884)<20)continue
    const {d,road}=closestRoad(x,z)
    if(d<2.96||d<5&&road.type==='trunk')continue
    const detailed=dist(x,z,0,-936)<380,street=detailed&&d<5&&road.type==='residential'
    const plum=street&&R()<(road.name==='Calle Mayor'||road.name==='Calle Huertas'?.72:.29)
    r=Math.min(r,detailed?street?2.16:3.52:4.7)
    add(x,z,r,detailed,street,plum)
  }
  // Fill the clear verges along the two main streets; leave entrances,
  // crossroads and the ramp under the highway open.
  for(let road of roads){
    if(road.type!=='residential'||!['Calle Mayor','Calle Huertas'].includes(road.name))continue
    const pts=road.pts
    let along=5.1,side=R()>.5?-1:1
    for(let k=1;k<pts.length;k++){
      const [a,b]=pts[k-1],[u,v]=pts[k],len=dist(a,b,u,v)
      if(len<.1)continue
      const dx=(u-a)/len,dz=(v-b)/len
      while(along<len){
        for(let which of [side,-side]){
          const x=a+dx*along-dz*3.08*which,z=b+dz*along+dx*3.08*which
          if(x>79&&x<119&&z< -1048||x>99&&x<116&&z> -829&&z< -793||dist(x,z,-68.59,-985.89)<23||dist(x,z,110,-1026)<16||dist(x,z,-40,-884)<24)continue
          if(blocked(x,z,.89)||closestRoad(x,z).d<2.95||placed.some(([A,B])=>dist(A,B,x,z)<6.13))continue
          if(blocked(x+dx*.94,z+dz*.94,.62)||blocked(x-dx*.94,z-dz*.94,.62))continue
          add(x,z,1.36+R()*.36,true,true,R()<.76)
          break
        }
        along+=8.7+R()*2.2
        if(R()<.25)side=-side
      }
      along-=len
    }
  }
  for(let {wood,leaf,detailed} of byCell.values()){
    const group=new THREE.Group()
    wood.finish(group,bark);leaf.finish(group,sprayMaterial)
    const sphere=group.children[1].geometry.boundingSphere
    for(let m of group.children){m.castShadow=detailed;m.receiveShadow=detailed}
    sectors.push({group,c:sphere.center,range:sphere.radius+(detailed?175:625),liteRange:sphere.radius+(detailed?87:236)})
    scene.add(group)
  }
}
