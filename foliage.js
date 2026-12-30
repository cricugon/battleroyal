import {dist,ground,solid,groveTrees,mapTrees,plazaTrees} from './world.js'
import {northTree} from './shared/bonanza.js'
import {poplars} from './shared/povedillaScenery.js'
import {laneTrunk} from './shared/cementerio.js'
import {prunedTrees} from './shared/mayor.js'
import {parkTrees} from './shared/parqueCorreos.js'
import {detailed as highDetail} from './quality.js'
import * as THREE from 'three'

// Plaza Mayor. All eight trees share one atlas of leafy branchlets and one
// seamless bark map. The tree seed is independent of the rest of the town.
const TAU=Math.PI*2
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const sat=n=>Math.min(1,Math.max(0,n))
const plants=[],moisture=new Map()
let bark,canopy

// Put the weather field on the GPU once per frame. The harmonic clock wraps
// without a jump and keeps fast leaf motions precise on a long-running server.
const windField={value:new THREE.Vector4()}
export function updatePlants({wx,wz,time,wet}) {
  windField.value.set(wx*.1,wz*.1,(time%600)*TAU/600,wet)
  for(const [m,absorption] of moisture)m.color.setScalar(1-absorption*wet)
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
// A leaf card has one radial normal for both sides. Retain the soft light
// passing through a backlit leaf, including the shadow of the branch above it.
function animateLeaves(shader){
  animateBranches(shader)
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
      #ifdef DOUBLE_SIDED
        normal *= faceDirection;
      #endif`)
    .replace('#include <lights_lambert_pars_fragment>',
      THREE.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',`
        float through = saturate(-dot(geometryNormal,directLight.direction));
        float forwardLight = saturate(-dot(geometryViewDir,directLight.direction));
        vec3 transmitted = vec3(.32,.35,.17) * through * (.6+.65*forwardLight*forwardLight);
        vec3 irradiance = (vec3(.09+.91*dotNL)+transmitted)*directLight.color;
      `))
}
// The shadow camera runs exactly the same deformation on the same buffers.
const shadowMaterials=new WeakMap()
function attachWind(mesh,leaves){
  const m=mesh.material
  if(!shadowMaterials.has(m)){
    moisture.set(m,leaves?.135:m===bark?.24:.16)
    if(leaves){
      m.side=m.shadowSide=THREE.DoubleSide
      m.alphaToCoverage=highDetail
    }
    const shadow=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest})
    for(const material of [m,shadow]){
      if(leaves)material.defines={...material.defines,LEAF_FLUTTER:1}
      const lit=leaves&&material===m
      material.onBeforeCompile=lit?animateLeaves:animateBranches
      material.customProgramCacheKey=()=>lit?'leaf-light-2':'branch-wind-2'
    }
    shadowMaterials.set(m,shadow)
  }
  mesh.customDepthMaterial=shadowMaterials.get(m)
}

export function mapTexture(w,h,paint,repeat=false) {
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint(c.getContext('2d'),w,h)
  const map=new THREE.CanvasTexture(c)
  map.colorSpace=THREE.SRGBColorSpace
  map.anisotropy=highDetail?4:2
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
    let u=x+.069*noise(x,y,8,4)+.019*noise(x,y,32,8)+.006*noise(x,y,64,32)
    let cracks=noise(u,y,64,16),ridges=noise(u,y,32,8),splotch=noise(u,y,8,8)+noise(u,y,32,32)*.43
    let moss=sat((splotch-.18)*8)
    let l=109+44*cracks+24*ridges+26*noise(u,y,128,64)+r()*29-14+24*moss
    l-=sat((-cracks-.174)*8)*31+sat((-ridges-.287)*11)*13
    const flake=noise(u,y,16,16)+.52*noise(u,y,64,64)+.25*noise(u,y,128,128)
    l+=sat((flake-.152)*13)*22-sat((-flake-.288)*16)*13
    let k=4*(i+j*w)
    a[k]=l+7-8*moss;a[k+1]=l-5+4*moss;a[k+2]=l-18+6*moss;a[k+3]=255
  }
  g.putImageData(tex,0,0)
}
function sprigs(g,w) {
  const r=rng(17395)
  g.scale(w/1024,w/1024)
  // Leaves grow alternately along secondary twigs. The two sides of each
  // folded leaf have different values, with the smaller new leaves paler.
  function leaf(x,y,heading,size,light) {
    g.save();g.translate(x,y);g.rotate(heading);g.scale(size*(.53+r()*.49),size)
    const hue=73+28*r(),chrom=28+19*r(),lum=light+12*r()
    for(let i=0;i<2;i++){
      const tone=lum+(i===0?0:6)
      const grad=g.createLinearGradient(0,.08,0,-1)
      grad.addColorStop(0,'hsl('+hue+','+chrom+'%,'+(tone-8)+'%)')
      grad.addColorStop(1,'hsl('+(hue-5)+','+chrom+'%,'+(tone+5)+'%)')
      g.fillStyle=grad
      g.beginPath();g.moveTo(0,.06)
      g.quadraticCurveTo(.42,.01,.38,-.31)
      g.lineTo(.43,-.44);g.lineTo(.36,-.43)
      g.quadraticCurveTo(.34,-.53,.39,-.64)
      g.lineTo(.27,-.6);g.lineTo(.29,-.74)
      g.lineTo(.19,-.7);g.quadraticCurveTo(.09,-.8,.02,-1)
      g.lineTo(-.025,-.38);g.closePath();g.fill()
      g.scale(-1,1)
    }
    g.lineWidth=.024;g.strokeStyle='rgba(227,228,151,.47)'
    g.beginPath();g.moveTo(0,.05);g.quadraticCurveTo(-.021,-.45,.02,-.91)
    for(let j=0;j<4;j++){
      const v=-.08-j*.111
      g.moveTo(0,v);g.lineTo(j%2?.28:-.28,v-.184)
    }
    g.stroke()
    g.restore()
  }
  for(let n=0;n<8;n++){
    g.save();g.translate((n%4)*256+128,(n>>2)*256+128)
    g.beginPath();g.rect(-124,-124,248,248);g.clip()
    const tips=[],bend=r()*27-14
    function twig(x,y,u,v,s,count){
      g.strokeStyle='#665735';g.lineWidth=.72+s*.32
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(u-x)*.6+3,y+(v-y)*.36,u,v);g.stroke()
      let angle=Math.atan2(u-x,y-v)
      for(let j=0;j<count;j++){
        let t=(j+r())/count
        let head=angle+(j%2?1:-1)*(.33+r()*1.04)+(.5-r())*.81
        let sz=11+r()*17-(n>5?3:0)
        tips.push([x+(u-x)*t+r()*17-8,y+(v-y)*t+r()*17-8,head,sz,24+r()*10+8*t])
      }
      tips.push([u,v,angle,22,44])
    }
    twig(0,106,bend,-99,5,21)
    for(let j=0;j<12;j++){
      const side=j%2?1:-1,t=(j+1)/13
      const bx=bend*t,by=86-t*147,ax=side*(72+r()*22)*(.72+Math.sin(t*3)*.28)+.15*bend
      const ay=by-28-r()*24
      twig(bx,by,ax,ay,1.3,12)
      twig((ax+bx)*.5,(ay+by)*.5,ax*.83,ay+31+r()*19,.4,6)
    }
    for(let arg of tips)leaf(...arg)
    g.restore()
  }
}
function setup() {
  const scale=highDetail?2:1
  const wood=mapTexture(256*scale,512*scale,barkSurface,true)
  bark=new THREE.MeshLambertMaterial({name:'Corteza',vertexColors:true,map:wood,
    bumpMap:highDetail?wood:null,bumpScale:.053})
  canopy=new THREE.MeshLambertMaterial({name:'Hojas',vertexColors:true,map:mapTexture(1024*scale,512*scale,sprigs),alphaTest:.38})
}
function batch() {
  const p=[],n=[],c=[],uv=[],idx=[],branch=[],flutter=[]
  function vertex(pos,normal,r,g,b,s,t,bend,amplitude,phase) {
    p.push(pos.x,pos.y,pos.z);n.push(normal.x,normal.y,normal.z)
    c.push(r,g,b);uv.push(s,t)
    branch.push(...bend)
    if(amplitude!==undefined)flutter.push(amplitude,phase)
  }
  function finish(parent,m,instances) {
    const geo=new THREE.BufferGeometry()
    for(let [key,data,size] of [['position',p,3],['normal',n,3],['color',c,3],['uv',uv,2]]){
      geo.setAttribute(key,new THREE.Float32BufferAttribute(data,size))
    }
    geo.setAttribute('branchFlex',new THREE.Float32BufferAttribute(branch,4))
    if(flutter.length)geo.setAttribute('leafFlex',new THREE.Float32BufferAttribute(flutter,2))
    geo.setIndex(idx);geo.computeBoundingSphere()
    geo.boundingSphere.radius+=1.2
    const mesh=instances?new THREE.InstancedMesh(geo,m,instances):new THREE.Mesh(geo,m)
    attachWind(mesh,flutter.length>0)
    mesh.castShadow=mesh.receiveShadow=true
    parent.add(mesh)
    return mesh
  }
  return {idx,vertex,finish,next:()=>p.length/3}
}
export function plant(scene,x,y,z,r,i) {
  if(!bark)setup()
  if(!plazaTrees.some(([a,b])=>x===a&&z===b))mapTrees.push([x,z,r])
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
    // Interpolate the main limbs, leaving fine twigs and their anchors intact.
    const curve=highDetail&&count>=7?new THREE.CatmullRomCurve3(pts):null
    if(curve){
      const rings=pts.length*2-1
      pts=curve.getPoints(rings-1)
      widths=Array.from({length:rings},(_,k)=>k%2?(widths[k>>1]+widths[(k>>1)+1])*.5:widths[k>>1])
    }
    const start=wood.next(),l=pts.length,seed=R()*28
    let dist=0,axis=V(0,0,1)
    for(let k=0;k<l;k++){
      let ctr=pts[k],bend=flex(ctr)
      if(k)dist+=ctr.distanceTo(pts[k-1])
      let dir=pts[Math.min(l-1,k+1)].clone().sub(pts[Math.max(0,k-1)]).normalize()
      let right=V().crossVectors(dir,axis).normalize()
      axis=V().crossVectors(right,dir).normalize()
      const ao=(.43+.64*sat(ctr.y/.55))*(1-.23*sat((ctr.y-H+.32)*.85))
      for(let j=0;j<=count;j++){
        let a=TAU*j/count
        let normal=right.clone().multiplyScalar(Math.cos(a)).addScaledVector(axis,Math.sin(a))
        let radius=widths[k]*(1+.09*Math.sin(3*a+seed+k*.16)+.07*Math.sin(a*5+seed))
        let pos=ctr.clone().addScaledVector(normal,radius)
        const shade=ao*(.9+.126*Math.sin(a*3+seed+k*.16)+.07*normal.y)
        wood.vertex(pos,normal,shade,shade*.99,shade*.94,j/count,dist*(count<7?1.54:.56)+seed,bend)
        if(k&&j){
          let b=start+k*(count+1)+j,a=b-count-1
          wood.idx.push(a-1,b-1,b,a-1,b,a)
        }
      }
    }
    let last=start+(l-1)*(count+1)
    for(let i=1;i<count-1;i++)wood.idx.push(last,last+i+1,last+i)
    return curve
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
    const ao=sat((center.y-H-.63)/span)
    const edge=sat(Math.hypot(center.x,center.z)/span)
    let exposure=.36+.41*ao+.16*Math.max(0,normal.dot(sun))+.19*edge
    let intensity=gain*exposure
    for(let k=0;k<4;k++){
      const u=k===0||k===3?0:1,v=k<2?0:1
      let pt=center.clone().addScaledVector(side,(u-.5)*w).addScaledVector(up,(v-.5)*s)
      const n=normal.clone().addScaledVector(side,(u-.5)*.24).addScaledVector(up,(v-.5)*.27).normalize()
      const light=intensity*(v?1.09:.78)
      leaf.vertex(pt,n,light*(.82+.22*shade),light*(.83+.14*shade),light*(1.06-.13*shade),
                  (tile%4+.012+.976*u)/4,((tile>>2)+.012+.976*v)/2,
                  bend,s*(v?.073:.009),a+tile*2.17)
    }
    const j=first
    leaf.idx.push(j,j+1,j+2,j,j+2,j+3)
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
    const curve=limb([base,b,c,d],[radius*.648,radius*.49,radius*.297,radius*.144],7)
    for(let j=0;j<5;j++){
      let az=a+(j-2)*.24+random(.13)
      let extent=j===0||j===4?.63+random(.144):j===2?.37+random(.115):.843+random(.12)
      let tall=j===2?1.06:j===0||j===4?.719:.455
      if(core){az=a+j*1.257;extent=.25;tall=1.145}
      let top=radial(az,H+.82+span*tall+random(.386),extent*span)
      const t=.42+random(.29)
      let join=curve?curve.getPoint(((j%2?2:1)+t)/3):(j%2?c:b).clone().lerp(j%2?d:c,t)
      let mid=join.clone().lerp(top,.54).add(V(random(.21),random(.22),random(.21)))
      limb([join,mid,top],[.044,.028,.009],5)
      const bend=flex(top)
      const number=span>2.42?11:8
      for(let h=0;h<number;h++){
        const ratio=.26+R()*.82
        let off=V(random(1),random(.959),random(1)).normalize().multiplyScalar(ratio)
        let ctr=top.clone().addScaledVector(off,span*.331)
        ctr.y=Math.max(2.78+off.x*.143,ctr.y)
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
  if(!hedgeCore)hedgeCore=new THREE.MeshLambertMaterial({name:'Boj',map:mapTexture(256,256,(g,w,h)=>{
    const r=rng(43)
    g.fillStyle='#324725';g.fillRect(0,0,w,h)
    for(let i=0;i<1900;i++){
      const x=w*r(),y=h*r(),a=r()*2.9,l=4+r()*6,v=18+21*r()
      g.beginPath();g.ellipse(x,y,l*.48,l,a,0,TAU)
      g.fillStyle='hsl('+(76+24*r())+',32%,'+v+'%)';g.fill()
      g.fillStyle='#e3f39830';g.beginPath();g.ellipse(x,y,l*.48,l,a,0,Math.PI);g.fill()
    }
  },true),vertexColors:true})
  const r=rng(112+Math.floor(x*681+z*732)),tree=new THREE.Group(),core=batch(),leaf=batch()
  tree.position.set(x,y,z);tree.rotation.y=.438;tree.name='Seto'
  const flex=rootFlex(x,y,z,1.04,2.88,.21,true)
  const sp=x=>Math.sign(x)*Math.pow(Math.abs(x),.61)
  function point(a,b) {
    const cap=sat((b-2.36)/.53),s=.98+sat(b*.61)*.05+.021*Math.sin(a*5+b*6)+.018*Math.cos(a*4-b*9)
    const width=Math.sqrt(Math.max(.003,1-cap*cap))*s
    return V(.683*width*sp(Math.cos(a)),b,.50*width*sp(Math.sin(a)))
  }
  const ring=highDetail?24:18,rows=highDetail?20:16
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
      tone=.43+.42*sat(b*.51)+.21*r()
      for(let k=0;k<4;k++){
        let u=k===0||k===3?0:1,v=k<2?0:1
        const pt=origin.clone().addScaledVector(side,u-.5).addScaledVector(up,v-.5)
        let q=tone*(v?1:.73)
        leaf.vertex(pt,normal,q*.64,q*.74,q*.78,((tile%4)+.012+.976*u)/4,((tile>>2)+.012+.976*v)/2,
          bend,(v?.033:.003)*sat(b),i*2.77+j*.94)
      }
      const l=first
      leaf.idx.push(l,l+1,l+2,l,l+2,l+3)
    }
  }
  core.finish(tree,hedgeCore);leaf.finish(tree,canopy)
  scene.add(tree);plants.push(tree)
  return tree
}

// More distant trees share large sprays assembled from the same branchlets.
// One pair of geometry buffers per sector covers all trunks and foliage.
const sectors=[],evergreens=new Map()
// Fence lines, the sports ground and the churchyard share one pair of
// indexed buffers per block. The collision shapes belong to the callers.
export function evergreenCluster(x,y,z,height,clipped,coreMaterial,tipMaterial){
  const key=Math.floor(x/50)+':'+Math.floor(z/50)
  let group=evergreens.get(key)
  if(!group){
    group={core:batch(),tips:batch(),coreMaterial,tipMaterial}
    evergreens.set(key,group)
  }
  return {core:group.core,tips:group.tips,flex:rootFlex(x,y,z,height*.24,height,clipped?.093:.245)}
}
let sprayMaterial
function crownAtlas(g,w) {
  const R=rng(754),src=canopy.map.image,tileSize=src.width/4
  g.save();g.scale(w/1024,w/1024)
  for(let n=0;n<8;n++){
    g.save()
    g.translate((n%4)*256,(n>>2)*256)
    g.beginPath();g.rect(1,1,254,254);g.clip()
    for(let i=0;i<24;i++){
      const a=i*2.39996,r=Math.sqrt(i/24),pine=n>=6
      const w=62+R()*39,h=68+R()*45,tile=Math.floor(R()*8)
      const x=128+Math.cos(a)*r*(69+R()*20),y=126+Math.sin(a)*r*(pine?69:74)
      g.save();g.translate(x,y);g.rotate(a+1.57+(R()-.5)*.8)
      g.drawImage(src,(tile%4)*tileSize,(tile>>2)*tileSize,tileSize,tileSize,-w/2,-h/2,w,h)
      g.restore()
    }
    g.restore()
  }
  // Tint two tiles towards the wine-red colour of the purple-leaf plums.
  g.restore()
  const data=g.getImageData(0,w/4,w/2,w/4),a=data.data
  for(let i=0;i<a.length;i+=4){
    let l=a[i+1]
    a[i]=Math.min(255,l*.77+9)
    a[i+1]=l*.372;a[i+2]=l*.481
  }
  g.putImageData(data,0,w/4)
}
// Brotes de poda en la calle Mayor. Comparten la corteza, el viento y el
// lote de geometría del arbolado de la calle, sin generar copas de hojas.
function pollard(start,join,span,radius,branch,R){
  const mature=radius>.1
  branch(start,join,radius*1.08,radius*.98,highDetail?12:8,true)
  branch(join.clone().lerp(start,.11),join.clone().add(V(.018,.22,0)),radius*.88,radius*.19,8)
  for(let i=0;i<(mature?7:4);i++){
    const a=2.4*i+R()*.38
    const stem=join.clone().lerp(start,.06+.095*R())
    const reach=radius*1.73
    const knot=join.clone().add(V(Math.cos(a)*reach,.26+R()*.48,Math.sin(a)*reach))
    branch(stem,knot,radius*.61,radius*.31,6)
    if(mature)branch(knot.clone().lerp(stem,.22),knot.clone().add(V(0,.026,0)),.089,.018,7)
    for(let k=0;k<(mature?5:3);k++){
      const b=a+R()*2.2-1.1,s=span*(.21+R()*.66)
      const tip=knot.clone().add(V(Math.cos(b)*s,.82+R()*1.43,Math.sin(b)*s))
      const mid=knot.clone().lerp(tip,.42).add(V(.06*R(),.11,-.09*R()))
      branch(knot,mid,.023,.013,4)
      branch(mid,tip,.014,.002,3)
      if(highDetail)for(const d of [-1,1]){
        const bud=mid.clone().lerp(tip,.24*R())
        branch(bud,bud.clone().add(V(.41*Math.cos(b+d),.34+.42*R(),.41*Math.sin(b+d))),.008,.001,3)
      }
    }
  }
}
function lesserTree(group,x,y,z,r,type,street,detailed,R,pruned,cuttable=false){
  const {wood,leaf}=group,spin=R()*TAU
  const pine=type===2,plum=type===1,olive=type===3,poplar=type===4
  const height=(poplar?3.74:olive?.81:street?1.98:pine?2.36:1.55)+R()*(pine?1.42:.38)
  const spread=r*(olive?1.11:pine?1.04:.97)
  const half=Math.max(1.13,spread*(poplar?2.36:olive?.59:pine?.64:.84))
  const center=V(x,y+height+half,z)
  const seed=Math.floor(R()*100)
  const flex=rootFlex(x,y,z,height*.84,height+2*half,pine?.66:plum?1.09:.87)
  function branch(a,b,base,tip,n,trunk=false){
    const first=wood.next(),axis=b.clone().sub(a).normalize()
    const right=V().crossVectors(axis,V(1,0,0)).normalize(),front=V().crossVectors(right,axis)
    const curved=detailed&&(trunk||highDetail&&street&&(!pruned||a.distanceToSquared(b)>.14)),rings=curved?2:1
    for(let k=0;k<=rings;k++){
      const t=k/rings,ctr=a.clone().lerp(b,t)
      const root=trunk&&!k
      let radius=base*(1-t)+tip*t
      if(curved&&k===1){
        if(trunk){
          ctr.y=a.y+(b.y-a.y)*.26
          const bend=olive?.153:.037
          ctr.x+=Math.cos(seed)*bend;ctr.z+=Math.sin(seed)*bend
        }else{
          ctr.y+=.083*Math.cos(b.x+b.z)
          ctr.addScaledVector(right,Math.sin(b.x-b.z)*.137)
        }
      }
      const bend=flex(ctr),light=root?.36:trunk?1.01-.18*t:.81-.17*t
      for(let j=0;j<=n;j++){
        const ang=TAU*j/n+spin
        const dir=right.clone().multiplyScalar(Math.sin(ang)).addScaledVector(front,Math.cos(ang))
        const w=radius*(root?1.31+.13*Math.cos(ang*3+seed):1+.06*Math.sin(ang*3+seed))
        wood.vertex(ctr.clone().addScaledVector(dir,w),dir,light,light,light*.95,j/n,seed+a.distanceTo(ctr)*(trunk?.49:.89),bend)
        if(j&&k){
          const l=first+k*(n+1)+j,prev=l-n-1
          wood.idx.push(prev-1,prev,l-1,prev,l,l-1)
        }
      }
    }
    if(pruned&&tip>.018){
      const top=first+rings*(n+1)
      for(let j=1;j<n-1;j++)wood.idx.push(top,top+j+1,top+j)
    }
  }
  // En las sendas, incluso el olivo bajo deja un fuste a la altura del
  // hacha. La anchura y la altura de la copa siguen siendo las originales.
  const fork=cuttable?Math.max(1.8,height*.84):height*.84
  const start=V(x,y-.22,z),join=V(x+R()*.22-.105,y+fork,z+R()*.22-.105)
  if(pruned)return pollard(start,join,r,pruned,branch,R)
  const radius=poplar?.126+r*.024:olive?.163:street?.105:.117+r*.024
  branch(start,detailed?join:center,radius*1.12,detailed?radius*.85:.052,detailed?(street&&highDetail?9:6):4,true)
  if(detailed){
    for(let k=0;k<4;k++){
      const a=spin+k*1.57+R()*.61,reach=spread*(.43+.139*Math.sin(seed+k*1.9))
      const end=V(x+Math.cos(a)*reach,center.y+half*(R()*.45-.34),z+Math.sin(a)*reach)
      const base=join.clone().lerp(start,.037*(k%3))
      branch(base,end,radius*(.604+.106*Math.cos(k+spin)),.018,4)
    }
  }
  const tint=plum?[.89,.81,.76]:pine?[.43,.57,.99]:[.79+R()*.34,.77+R()*.19,.82+R()*.37]
  if(poplar){tint[0]*=.92;tint[1]*=1.19;tint[2]*=.82}
  if(olive){tint[0]*=.82;tint[1]*=.93;tint[2]*=1.65}
  let q=.68+R()*.29
  function crown(origin,a,lean,w,h,core=false){
    const tile=plum?4+Math.floor(R()*2):pine?6+Math.floor(R()*2):Math.floor(R()*4)
    const first=leaf.next(),right=V(Math.cos(a),0,Math.sin(a))
    const up=V(-Math.sin(a)*Math.sin(lean),Math.cos(lean),Math.cos(a)*Math.sin(lean))
    const gain=q*(.82+.31*R())
    for(let j=0;j<4;j++){
      let u=j===0||j===3?0:1,v=j<2?0:1
      const pos=origin.clone().addScaledVector(right,(u-.5)*w).addScaledVector(up,(v-.5)*h)
      const normal=pos.clone().sub(center).add(V(0,half*.32,0)).normalize()
      const light=gain*(core?.72:1)*(.55+.76*sat(.5+(pos.y-center.y)/(half*1.93)))
      leaf.vertex(pos,normal,light*tint[0],light*tint[1],light*tint[2],(tile%4+.011+.978*u)/4,(1-(tile>>2)+.011+.978*v)/2,
        flex(pos),v?(pine?.028:core?.034:.064):.008,a+tile*2.11)
    }
    const j=first
    leaf.idx.push(j,j+1,j+2,j,j+2,j+3)
  }
  if(poplar){
    // Grupos de hojas superpuestos en torno al tronco vertical. Las
    // ramas altas son más cortas y cierran la copa por arriba.
    for(let i=0;i<5;i++){
      const ctr=V(center.x,center.y+half*(i-2)*.34,center.z)
      const w=spread*[1.46,2.1,2.33,1.93,1.21][i]
      for(let j=0;j<3;j++)crown(ctr,spin+i*.63+j*1.047,(R()-.5)*.33,w,half*.92,i<2)
    }
    return
  }
  for(let k=0;k<3;k++)crown(center,spin+k*1.047,(R()-.5)*.5,spread*2.16,half*2.08,true)
  if(!detailed)return
  for(let k=0;k<14;k++){
    let a=spin+2.39996*k,top=k%3===0,dist=spread*((top?.39:.64)+.102*Math.sin(seed*.37+k))
    let ctr=V(x-Math.sin(a)*dist,center.y+half*(top?.47+R()*.14:R()*.36-.26),z+Math.cos(a)*dist)
    crown(ctr,a+(R()-.5)*.84,top?-.893+(R()-.5)*.43:(R()-.5)*1.39,spread*((top?.96:1.04)+R()*.32),half*(1.16+R()*.19))
  }
}
function groveMaterials(){
  if(!bark)setup()
  if(!sprayMaterial){
    const w=highDetail?2048:1024
    sprayMaterial=new THREE.MeshLambertMaterial({name:'Copas',vertexColors:true,map:mapTexture(w,w/2,crownAtlas),alphaTest:.395})
  }
}
// Grupo independiente para parajes cargados al viajar. Comparte las
// texturas y el viento del pueblo, sin registrar colisiones allí.
export function ruralGrove(parent,trees,seed,ranges){
  if(!trees.length)return
  groveMaterials()
  const wood=batch(),leaf=batch(),R=rng(seed)
  // En la ladera conviven árboles de dos niveles de detalle. Registrar
  // dónde termina cada uno permite moverlo sin separar las dos mallas.
  for(const [x,y,z,r,type,detail] of trees){
    lesserTree({wood,leaf},x,y,z,r,type,false,detail,R,undefined,!!ranges)
    if(ranges){
      ranges.trunk.push(wood.next())
      ranges.crown.push(leaf.next())
      ranges.index.push(wood.idx.length)
    }
  }
  wood.finish(parent,bark)
  leaf.finish(parent,sprayMaterial)
}

// El rebrote sale del borde del tocón. Cada edad tiene su propia guía,
// ramas alternas y ramillas con las hojas y el viento del resto de la Vega.
export function poplarShoot(parent,count,{height,radius,reach,arms,cards}){
  groveMaterials()
  const wood=batch(),leaf=batch(),R=rng(411+arms)
  const flex=rootFlex(0,0,0,height*.31,height,.82,true)
  const base=V(.21,0,0),tip=V(-.04,height,.04)
  function stem(a,b,r,s,n){
    const axis=b.clone().sub(a).normalize()
    const side=V().crossVectors(axis,V(0,0,1)).normalize(),front=V().crossVectors(side,axis)
    const first=wood.next()
    for(let i=0;i<2;i++){
      const p=i?b:a,bend=flex(p),light=.66+.45*sat(p.y/.64)
      for(let j=0;j<=n;j++){
        const angle=TAU*j/n
        const normal=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(front,Math.sin(angle))
        const pos=p.clone().addScaledVector(normal,i?s:r)
        wood.vertex(pos,normal,light,light*1.08,light*.87,j/n,p.y*.84,bend)
        if(i&&j){
          const k=first+j,l=k+n+1
          wood.idx.push(k-1,l-1,l,k-1,l,k)
        }
      }
    }
  }
  function spray(end,a,t,size,top=false){
    const n=top?3:2
    const up=V(Math.cos(a),top?6:1.32+R(),Math.sin(a)).normalize()
    for(let j=0;j<n;j++){
      const bearing=a+j*Math.PI/n
      const side=V(-Math.sin(a),0,Math.cos(a)).applyAxisAngle(up,bearing-a)
      const first=leaf.next(),tile=Math.floor(8*R())
      for(let k=0;k<4;k++){
        const u=k===0||k===3?0:1,v=k<2?0:1
        const pos=end.clone().addScaledVector(side,(u-.5)*size).addScaledVector(up,(v-.21)*size*1.18)
        const normal=V(Math.cos(a),.25+.49*v,Math.sin(a)).addScaledVector(side,u-.5).normalize()
        const light=.64+.29*t+.21*v
        leaf.vertex(pos,normal,light,light*1.18,light*.84,(tile%4+.012+.976*u)/4,
          ((tile>>2)+.012+.976*v)/2,flex(pos),size*(v?.043:.005),bearing)
      }
      leaf.idx.push(first,first+1,first+2,first,first+2,first+3)
    }
  }
  stem(base,tip,radius,.006,7)
  for(let i=0;i<arms;i++){
    const t=i/arms,a=i*2.39996
    const start=base.clone().lerp(tip,.29+t*.55)
    const span=reach*(.46+.48*Math.sin(Math.PI*t))*(.86+.25*R())
    const end=start.clone().add(V(Math.cos(a)*span,height*(.14+.09*R()),Math.sin(a)*span))
    const size=reach*(1.31-.38*t)
    stem(start,end,radius*(.41-.19*t),.004,4)
    spray(end,a,t,size)
    for(let j=1;j<cards;j++){
      const b=a+(j%2?1:-1)*1.12
      const fork=start.clone().lerp(end,.26*j)
      const bud=fork.clone().add(V(Math.cos(b)*size*.24,size*.31,Math.sin(b)*size*.24))
      stem(fork,bud,radius*.14,.004,3)
      spray(bud,b,t,size*.84)
    }
  }
  spray(tip,0,1,reach,true)
  return [wood.finish(parent,bark,count),leaf.finish(parent,canopy,count)]
}
export function grove(scene){
  groveMaterials()
  for(const {core,tips,coreMaterial,tipMaterial} of evergreens.values()){
    const group=new THREE.Group()
    core.finish(group,coreMaterial);tips.finish(group,tipMaterial)
    const sphere=group.children[1].geometry.boundingSphere
    sectors.push({group,c:sphere.center,range:sphere.radius+166,liteRange:sphere.radius+81})
    scene.add(group)
  }
  evergreens.clear()
  const R=rng(834),byCell=new Map()
  function add(x,z,r,detailed,street,plum,pruned,poplar=false){
    const cell=detailed?88:199,k=(detailed?'u':'r')+Math.floor(x/cell)+':'+Math.floor(z/cell)
    let rec=byCell.get(k)
    if(!rec){rec={wood:batch(),leaf:batch(),detailed};byCell.set(k,rec)}
    if(detailed&&!poplar)solid(x,z,pruned||.15)
    const nearPool=dist(x,z,-133,-1031)<76
    const pinarBolea=x< -220&&x> -280&&z< -790&&z> -818
    const type=poplar?4:plum?1:!street&&(nearPool||pinarBolea||R()<.33)?2:0
    const olive=x> -23&&x<106&&z> -644&&z< -550||
      x===226.85&&z===-865.16||x>231&&x<295&&z< -895&&z> -938
    lesserTree(rec,x,ground(x,z),z,r,olive?3:type,street,detailed,R,pruned)
  }
  for(const [x,z,r,street,plum,pruned] of groveTrees){
    add(x,z,r,dist(x,z,0,-936)<380||northTree(x,z)||laneTrunk(x,z),street,plum,pruned)
  }
  for(const [x,z,r,trunk] of prunedTrees)add(x,z,r,true,true,false,trunk)
  for(const [x,z,r] of parkTrees)add(x,z,r,true,true,false)
  for(const [x,z,r] of poplars)add(x,z,r,true,true,false,false,true)
  for(let {wood,leaf,detailed} of byCell.values()){
    const group=new THREE.Group()
    wood.finish(group,bark);leaf.finish(group,sprayMaterial)
    const sphere=group.children[1].geometry.boundingSphere
    for(let m of group.children){m.castShadow=detailed;m.receiveShadow=detailed}
    sectors.push({group,c:sphere.center,range:sphere.radius+(detailed?175:625),liteRange:sphere.radius+(detailed?87:236)})
    scene.add(group)
  }
}
