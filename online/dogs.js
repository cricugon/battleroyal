import * as T from 'three'
import {hash} from './appearance.js'

const {sin,cos,hypot,PI,min,max,atan2,acos}=Math
const {lerp,smoothstep,clamp}=T.MathUtils
const circle=2*PI
const front=[[-.225,.514],[-.144,.337],[-.231,.124],[-.249,.043]]
const back=[[.22,.526],[.121,.335],[.313,.183],[.286,.043]]

// Joint positions in the bind pose, in metres. Forward is -Z.
const joints=[
 [-1,0,.51,0],[0,0,.565,-.227],[1,0,.708,-.427],[2,0,.685,-.511],
 [0,0,.597,.292],[4,0,.457,.463]
]
const legs=[]
for(const fore of [true,false]){
 const chain=fore?front:back
 for(const side of [-1,1]){
  const first=joints.length,x=(fore?.081:.084)*side
  const length=[],angle=[]
  for(let i=0;i<chain.length;i++){
   const [z,y]=chain[i]
   joints.push([i?first+i-1:0,x,y,z])
   if(i){
    const dz=chain[i-1][0]-z,dy=chain[i-1][1]-y
    length.push(hypot(dz,dy))
    angle.push(atan2(dz,dy))
   }
  }
  legs.push({first,x,fore,side,chain,length,angle})
 }
}

// The three coats share a single skin. Each vertex stores a shade between
// adjacent entries in a dark mask / saddle / tan / belly gradient.
const coats=[
 [0x231e21,0x44332b,0x9f6131,0xd39858,0xf5dfb1],
 [0x191920,0x302d2e,0x715242,0xb47c51,0xecd4b4],
 [0x272126,0x534a46,0x998576,0xc3b3a5,0xf9f1dd]
]
const band=5,black=6,gum=7,pink=8,ivory=9,amber=10,glint=11,trim=12

function shepherd(){
 const position=[],indices=[],uv=[],bones=[],weights=[],shades=[]
 // Skin successive elliptical sections. The fractional part of a joint
 // index weights its parent, so bending a limb leaves no open seams.
 function tube(joint,rows,paint,n=12,x=0,tilt=0){
  let v=0
  for(let i=0;i<rows.length;i++){
   const [z,y,w,r,b=joint,ox=x]=rows[i],j=Math.floor(b),t=b-j
   const a=rows[max(0,i-1)],c=rows[min(rows.length-1,i+1)]
   const pitch=tilt===null?atan2(c[1]-a[1],c[0]-a[0]):tilt
   if(i)v+=hypot(z-a[0],y-a[1])*9
   for(let k=0;k<n;k++){
    const u=k*circle/n,h=cos(u),s=sin(u),index=position.length/3
    position.push(ox+s*w,y+h*r*cos(pitch),z-h*r*sin(pitch))
    bones.push(j,max(0,joints[j][0]),0,0)
    weights.push(1-t,t,0,0)
    shades.push(typeof paint==='function'?paint(i,h,s):paint)
    uv.push(k/n*5,v)
    if(i){
     const next=k===n-1?index-k:index+1
     indices.push(index-n,index,next,index-n,next,next-n)
    }
   }
  }
 }
 function oval(b,x,y,z,w,h,d,color,n=8){
  tube(b,[[z-d,y,0,0],[z-d*.68,y,w*.74,h*.74],[z,y,w,h],
   [z+d*.68,y,w*.74,h*.74],[z+d,y,0,0]],color,n,x)
 }
 // Taper the abdomen into the haunches, with a deeper, broader chest.
 const ribs=[
  [-.35,.49,0,0],[-.322,.5,.082,.113],[-.276,.507,.119,.162],
  [-.195,.513,.139,.184],[-.109,.515,.146,.178],[-.02,.52,.139,.159],
  [.069,.531,.119,.133],[.139,.548,.102,.107],[.209,.542,.116,.123],
  [.28,.532,.114,.122],[.337,.525,.075,.09],[.355,.529,0,0]
 ]
 tube(0,ribs,(i,h)=>clamp(1.61-h*2.35+(i<3?.95:0),.43,4),16)
 // Neck ruff and reflective collar.
 tube(1,[[-.198,.43,.073,.064,1.89],[-.236,.497,.104,.138,1.72],
  [-.277,.587,.123,.143,1.36],[-.336,.658,.118,.123],
  [-.39,.715,.094,.1],[-.427,.742,.075,.073],[-.457,.747,.02,.02]],
  (i,h)=>clamp(1.78+h*1.76,.34,4),14,0,2.25)
 tube(1,[[-.346,.672,.104,.108],[-.346,.672,.118,.125],[-.35,.677,.119,.125],
  [-.357,.685,.118,.123],[-.38,.71,.105,.112],[-.384,.715,.103,.106],[-.384,.715,.083,.086]],
  i=>[black,black,trim,band,band,black,black][i],16,0,2.29)
 // A wide, team-coloured service harness with dark piping and a reflective seam.
 const jacket=[[-.167,.514,.133,.166],[-.167,.514,.148,.19],[-.159,.515,.152,.19],[-.15,.516,.153,.188],
  [-.113,.517,.155,.187],[-.105,.517,.156,.186],[-.096,.518,.155,.184],
  [-.084,.52,.154,.181],[-.012,.522,.146,.166],[.009,.524,.143,.161],[.018,.526,.14,.158],[.018,.526,.114,.131]]
 tube(0,jacket,(i,h)=>h<-.7?black:[black,black,black,band,band,trim,trim,band,band,black,black,black][i],16)

 // Skull, stop, dark muzzle, nose and separately hinged lower jaw.
 tube(2,[[-.689,.695,.018,.012],[-.666,.7,.038,.03],[-.607,.706,.048,.042],
  [-.564,.72,.061,.053],[-.536,.736,.075,.075],[-.486,.74,.091,.092],
  [-.432,.753,.088,.08],[-.389,.743,.066,.059],[-.376,.74,0,0]],
  (i,h)=>i<3?.05:i<5?clamp(.24+h*.55,0,1.1):clamp(2.2-h*1.3,1,3.8))
 oval(2,0,.713,-.678,.036,.023,.022,.13)
 oval(2,0,.667,-.607,.043,.009,.071,gum)
 tube(3,[[-.672,.652,0,0],[-.65,.65,.032,.011],[-.584,.65,.043,.018],
  [-.534,.663,.052,.025],[-.479,.691,.035,.021],[-.454,.708,0,0]],(i,h)=>h>.3?gum:.49,10)
 oval(3,0,.663,-.614,.025,.007,.054,pink)
 for(const s of [-1,1]){
  const x=.058*s
  // Tapered pinnae with a dark rim and a recessed warm inner surface.
  tube(2,[[-.463,.79,.032,.021],[-.451,.826,.04,.032,2,x+s*.002],
   [-.437,.879,.028,.021,2,x+s*.013],[-.421,.938,.007,.006,2,x+s*.022],
   [-.42,.949,0,0,2,x+s*.024]],(i,h)=>i===1||i===2?h>.63?2.16:h>.1?.15:1.04:.1,10,x,PI/2)
  oval(2,x,.754,-.541,.017,.013,.013,black)
  oval(2,x,.755,-.548,.01,.008,.009,amber)
  oval(2,x,.755,-.553,.007,.007,.007,black)
  oval(2,x-.003,.758,-.56,.0025,.0025,.002,glint,5)
  oval(2,x-.004*s,.779,-.532,.016,.008,.014,2.1)
  oval(2,.018*s,.715,-.697,.007,.005,.002,black,6)
  tube(2,[[-.628,.679,.007,.007],[-.626,.665,.006,.005],[-.62,.65,0,0]],ivory,6,.037*s,-PI/2)
 }
 // Continuously skinned tail from its root to the tapered brush.
 tube(4,[[.274,.59,.041,.045,4.7],[.337,.574,.044,.05],[.399,.514,.045,.054],
  [.461,.455,.049,.061,5.56],[.526,.405,.048,.063,5.12],[.596,.365,.039,.049,5],
  [.675,.348,.024,.031,5],[.743,.371,0,0,5]],(i,h)=>clamp(1.46-h*1.48-.18*i,.19,2.82),10,0,null)
 for(const {first:f,x,fore,chain} of legs){
  const rows=fore?[
   [-.216,.633,.003,.01,f+.89],[-.222,.54,.07,.092,f+.38],[-.195,.447,.061,.078],
   [-.157,.377,.045,.066],[-.144,.334,.036,.046,f+1.6],[-.169,.288,.034,.044,f+1.14],
   [-.218,.172,.022,.03,f+1],[-.231,.123,.023,.031,f+2.6],[-.244,.065,.022,.024,f+2]
  ]:[
   [.222,.618,.003,.01,f+.84],[.23,.543,.071,.104,f+.34],[.203,.455,.073,.103],
   [.149,.389,.059,.089],[.125,.332,.044,.061,f+1.62],[.195,.281,.037,.064,f+1.16],
   [.267,.225,.025,.044,f+1],[.311,.181,.024,.038,f+2.58],[.305,.131,.021,.024,f+2],
   [.29,.063,.021,.024,f+2]
  ]
  tube(f,rows,(i,h)=>clamp(.67+.39*i-.47*h,.51,3.28),10,x,-PI/2)
  const z=chain[3][0]
  oval(f+3,x,.04,z-.015,.037,.037,.055,3.12)
  for(let j=-1;j<2;j++)oval(f+3,x+j*.02,.022,z-.056+.008*Math.abs(j),.014,.018,.027,3.67,6)
 }

 const base=new T.BufferGeometry()
 for(const [key,data,size] of [['position',position,3],['uv',uv,2],['skinWeight',weights,4]]){
  base.setAttribute(key,new T.Float32BufferAttribute(data,size))
 }
 base.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
 base.setIndex(indices)
 base.computeVertexNormals()
 const cache=new Map()
 return (team,coat)=>{
  const key=team+coat
  if(cache.has(key))return cache.get(key)
  const geometry=new T.BufferGeometry()
  for(const [name,attr] of Object.entries(base.attributes))geometry.setAttribute(name,attr)
  geometry.setIndex(base.index)
  const palette=[...coats[coat],team==='blue'?0x299cff:0xff3048,
   0x121116,0x36181f,0xdd7480,0xffefd7,0xf3a03e,0xffffff,0xd3e2e5].map(c=>new T.Color(c))
  const colors=[],color=new T.Color()
  for(const shade of shades){
   const a=Math.floor(shade)
   color.copy(palette[a]).lerp(palette[Math.ceil(shade)],shade-a)
   colors.push(color.r,color.g,color.b)
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cache.set(key,geometry)
  return geometry
 }
}

// Fine, directional grain on the coat and a soft contact shadow even when
// the device has disabled dynamic shadows.
function texture(shadow){
 const n=64,data=new Uint8Array(n*n*4)
 let seed=8147
 for(let x=0;x<n;x++){
  let tone=225
  for(let y=0;y<n;y++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   tone=.78*tone+.22*(162+seed/4294967296*119)
   const i=(y*n+x)*4
   data[i]=data[i+1]=data[i+2]=shadow?255:min(255,tone)
   data[i+3]=shadow?255*max(0,1-((x-31.5)**2+(y-31.5)**2)/1024)**2:255
  }
 }
 const map=new T.DataTexture(data,n,n)
 map.generateMipmaps=true
 map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter
 if(!shadow)map.wrapS=map.wrapT=T.RepeatWrapping
 map.needsUpdate=true
 return map
}

function dog(target,geometry,material,contact){
 const seed=hash(target.id)
 const group=new T.Group(),mesh=new T.SkinnedMesh(geometry(target.team,seed%coats.length),material)
 const bones=[]
 for(const [parent,x,y,z] of joints){
  const bone=new T.Bone()
  bone.position.set(x,y,z)
  if(parent<0)mesh.add(bone)
  else{
   const [,px,py,pz]=joints[parent]
   bone.position.sub(new T.Vector3(px,py,pz))
   bones[parent].add(bone)
  }
  bones.push(bone)
 }
 mesh.bind(new T.Skeleton(bones))
 mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.47,0),1.2)
 mesh.castShadow=mesh.receiveShadow=true
 const shadow=contact.clone()
 shadow.rotation.x=-PI/2
 shadow.position.y=.056
 group.add(mesh,shadow)
 const phase=(seed%137)/137
 group.position.set(target.x,target.y,target.z)
 group.rotation.y=target.yaw
 return {group,mesh,bones,shadow,target,phase,speed:0,vx:0,vz:0,age:phase*8,stamp:phase*8,
  bite:0,turn:0,down:0,retiring:0,lastPose:-1,
  side:seed%2?1:-1}
}

// Solve the elbow/knee in the body's sagittal plane after setting the angle
// of the hock. The point of contact travels backwards at the dog's speed,
// then the paw lifts, folds and swings forward to the next footfall.
function stride(bones,leg,phase,meters,move,run,lift,tilt,fall){
 const {first,fore,side,chain,length,angle}=leg
 const lead=fore?.5:0
 const offset=side>0?lerp(.5,.105,run):0
 const cycle=(phase+lead+offset)%1
 const stance=lerp(.36,.185,run)
 const swing=max(0,(cycle-stance)/(1-stance))
 const raised=sin(PI*swing)*move
 const travel=meters*stance*move
 const touchdown=swing===0?cycle/stance-.5:.5*cos(PI*swing)+.46*sin(circle*swing)
 const footZ=chain[3][0]+touchdown*travel
 const footY=chain[3][1]+raised*raised*(fore?.146:.131)-.51-lift
 const z=footZ*cos(tilt)-footY*sin(tilt)-chain[0][0]
 const y=footY*cos(tilt)+footZ*sin(tilt)+.51-chain[0][1]
 const ankle=angle[2]-.87*atan2(z,-y)+(fore?-.92:lerp(-.52,.62,smoothstep(swing,.28,.66)))*raised
 const dz=z+length[2]*sin(ankle),dy=y+length[2]*cos(ankle)
 const d=clamp(hypot(dz,dy),.075,length[0]+length[1])
 const aim=atan2(-dz,-dy),bend=fore?-1:1
 const upper=aim+bend*acos(clamp((d*d+length[0]**2-length[1]**2)/(2*d*length[0]),-1,1))
 const lower=aim-bend*acos(clamp((d*d+length[1]**2-length[0]**2)/(2*d*length[1]),-1,1))
 const a=upper-angle[0],b=lower-angle[1],c=ankle-angle[2]
 bones[first].rotation.set(lerp(a,bend*.42,fall),0,side*(.018*move+.28*fall))
 bones[first+1].rotation.x=lerp(b-a,-bend*.67,fall)
 bones[first+2].rotation.x=lerp(c-b,bend*.48,fall)
 bones[first+3].rotation.x=lerp(-c-tilt-.61*raised,-.2,fall)
}

function animate(a,dt,p){
 const {group,mesh,bones,shadow,target:t}=a
 const pos=group.position,k=1-Math.exp(-dt*24)
 // Allow up to one 50 ms packet of travel while closing the gap. This
 // limits aim error against a crossing dog if a snapshot arrives late.
 // A bite or fall stops extrapolation immediately.
 const lead=a.down||a.retiring||a.bite?0:min(.05,a.age-a.stamp+.02)
 const dx=(t.x+lead*a.vx-pos.x)*k,dz=(t.z+lead*a.vz-pos.z)*k
 const travel=hypot(dx,dz)
 const diff=t.yaw-group.rotation.y
 const delta=atan2(sin(diff),cos(diff))*k
 group.rotation.y+=delta
 pos.x+=dx;pos.y+=k*(t.y-pos.y);pos.z+=dz
 const distance=hypot(p.x-pos.x,p.z-pos.z)
 group.visible=distance<490
 a.age+=dt
 a.bite=max(0,a.bite-dt)
 if(!group.visible)return
 a.turn=lerp(a.turn,clamp(delta/max(dt,.01),-3,3),k*.54)
 a.speed=lerp(a.speed,min(9,travel/max(.001,dt)),k*.63)
 const move=smoothstep(a.speed,.07,.8)
 const run=smoothstep(a.speed,1.9,4.7)
 const meters=lerp(1.19,2.26,run)
 a.phase=(a.phase+travel/meters)%1
 mesh.castShadow=distance<45&&!a.retiring
 shadow.visible=distance<33&&!a.retiring
 if(distance>38&&a.age-a.lastPose<(distance>90?.12:.055))return
 a.lastPose=a.age
 const fall=smoothstep(a.down,0,.38)
 const lunge=sin(PI*a.bite/.4)*(1-fall)
 const beat=a.phase*circle,pace=run*move
 const tilt=.105*pace*sin(beat+.35)+.25*lunge
 const lift=.004*sin(4*a.age)+move*(.013*cos(beat*2+1)-.012)+.059*lunge
 const [body,neck,head,jaw,tail,brush]=bones
 // Roll about the ribcage, then settle and remove the downed dog.
 body.position.set(0,.51+lift-.36*fall-.37*smoothstep(a.down,.95,1.27),-.072*lunge)
 body.rotation.set(tilt,0,.045*a.turn+a.side*fall*PI/2,'ZXY')
 neck.rotation.set(.043*move*sin(beat)-.52*tilt+.16*lunge,.066*a.turn,0)
 head.rotation.set(.03*sin(5*a.age)-.35*tilt+.075*lunge,.05*sin(2.8*a.age)+.04*a.turn,0)
 jaw.rotation.x=-.11-.08*move-.06*sin(a.age*12)-.42*lunge+.27*smoothstep(a.bite,.115,.2)*(1-smoothstep(a.bite,.2,.29))
 tail.rotation.set(-.21*move+.11*sin(beat-.76)*move,.21*sin(a.age*6)-.12*a.turn,0)
 brush.rotation.set(-.18+.13*sin(beat-1.6)*move,.27*sin(a.age*6-1),0)
 for(const leg of legs)stride(bones,leg,a.phase,meters,move,run,lift,tilt,fall)
}

export function createDogs(scene){
 const active=new Map()
 // Reuse a handful of opacity levels for every wave. The active pack keeps
 // its single opaque material, including when both teams have dogs running.
 const fade=[]
 const retreat=.18
 let geometry,material,contact
 function sync(list,fallen){
  if(!list.length&&!active.size)return
  if(list.length&&!geometry){
   geometry=shepherd()
   material=new T.MeshLambertMaterial({vertexColors:true,map:texture(false)})
   contact=new T.Mesh(new T.PlaneGeometry(.92,1.66),
    new T.MeshBasicMaterial({map:texture(true),color:0x191724,transparent:true,opacity:.48,depthWrite:false}))
  }
  const seen=new Set()
  for(const t of list){
   seen.add(t.id)
   let a=active.get(t.id)
   if(!a){
    a=dog(t,geometry,material,contact)
    scene.add(a.group)
    active.set(t.id,a)
   }else{
    const dx=t.x-a.target.x,dz=t.z-a.target.z
    const elapsed=max(.04,a.age-a.stamp,hypot(dx,dz)/8.5)
    a.vx=dx/elapsed;a.vz=dz/elapsed;a.stamp=a.age
   }
   a.target=t
   a.bite=clamp((t.bite||0)*.001,0,.4)
   a.down=a.retiring=0
   a.mesh.material=material
  }
  for(const [id,a] of active)if(!seen.has(id)&&!a.down&&!a.retiring){
   // Older servers only reported the live list. Now only a confirmed hit
   // rolls a dog onto its side. A patrol rotating out fades where it was.
   if(fallen===undefined||fallen.includes(id))a.down=.001
   else a.retiring=.001
  }
 }
 function remove(id,a){
  scene.remove(a.group)
  a.mesh.skeleton.dispose()
  active.delete(id)
 }
 function update(dt,p){
  dt=clamp(dt,0,.3)
  for(const [id,a] of active){
   if(a.down){
    a.down+=dt
    if(a.down>=1.27){remove(id,a);continue}
   }else if(a.retiring){
    a.retiring+=dt
    if(a.retiring>=retreat){remove(id,a);continue}
    const level=Math.floor(8*a.retiring/retreat)
    if(!fade[level]){
     fade[level]=material.clone()
     fade[level].transparent=true
     fade[level].opacity=1-(level+.5)/8
    }
    a.mesh.material=fade[level]
   }
   animate(a,dt,p)
  }
 }
 function reset(){
  for(const [id,a] of active)remove(id,a)
 }
 return {sync,update,reset}
}
