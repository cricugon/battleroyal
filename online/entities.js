import * as T from 'three'
import {makePerson} from '../models.js'
import {miniWeapon} from '../sidearm.js'
import {ground,blocked} from '../world.js'
import {BOUNDS} from '../shared/perimeter.js'
import {ITEMS} from '../shared/catalog.js'

const {sin,cos,hypot,PI,min,max}=Math
const guns=new Set(Object.keys(ITEMS).filter(k=>ITEMS[k].type==='weapon'))
const munitions=new Set(Object.keys(ITEMS).filter(k=>ITEMS[k].type==='ammo'))
const drawDistance=max(...[...guns].map(k=>ITEMS[k].range))+32
const amber=0xffc246, mint=0x65efbd, cyan=0x6acfff
const steel=0x354153, ash=0x212933, bone=0xe8e8d9
function hash(value){
 let n=1
 for(const char of String(value))n=(Math.imul(n,31)+char.charCodeAt(0))>>>0
 return n
}
const blend=(a,b,t)=>a+(b-a)*t
const unitCube=new T.BoxGeometry()
const kitMaterial=new T.MeshLambertMaterial({vertexColors:true})

// Small rigid accessories share a single draw call per model.
function kit(draw){
 const pos=[],col=[],nor=[],idx=[]
 const attrs=unitCube.attributes
 function part(x,y,z,w,h,d,c){
  const color=new T.Color(c),offset=pos.length/3
  for(let i=0;i<attrs.position.count;i++){
   pos.push(x+w*attrs.position.getX(i),y+h*attrs.position.getY(i),z+d*attrs.position.getZ(i))
   col.push(color.r,color.g,color.b)
   nor.push(attrs.normal.getX(i),attrs.normal.getY(i),attrs.normal.getZ(i))
  }
  for(const k of unitCube.index.array)idx.push(k+offset)
 }
 draw(part)
 const geo=new T.BufferGeometry()
 for(const [name,data] of [['position',pos],['color',col],['normal',nor]])geo.setAttribute(name,new T.Float32BufferAttribute(data,3))
 geo.setIndex(idx)
 return new T.Mesh(geo,kitMaterial)
}

function armor(type){
 const plates=type==='plate',cloth=plates?0x344454:0x626448
 return kit(b=>{
  b(0,.229,0,.416,.297,.309,cloth)
  b(0,.383,0,.332,.103,.293,cloth)
  for(const s of [-1,1]){
   b(.114*s,.422,0,.067,.102,.25,ash)
   b(0,.257,s*.155,.32,.22,.025,plates?steel:0x53553d)
   b(0,.306,s*.169,.144,.034,.013,plates?cyan:bone)
   for(let i=-1;i<=1;i++)b(.101*i,.182,s*.18,.093,.132,.052,ash)
   b(0,.119,s*.171,.398,.059,.026,cloth)
  }
 })
}
function pickup(item){
 if(guns.has(item))return miniWeapon(item)
 if(item==='vest'||item==='plate')return armor(item)
 if(munitions.has(item))return kit(b=>{
  const color=({heavy:0x668552,precision:0x57628b,light:0xc39147,shells:0xb45639})[item]
  b(0,.027,0,.353,.194,.22,ash)
  b(0,.105,0,.367,.061,.23,color)
  for(let s of [-1,1]){
   b(.135*s,.024,0,.023,.212,.232,steel)
   b(0,.022,.111*s,.16,.069,.009,bone)
   for(let i=-1;i<=1;i++)b(.042*i,.022,.117*s,.018,.041,.005,ash)
  }
  for(let i=-2;i<=2;i++){
   b(.043*i,.15,.014,.032,.069,.032,0xd18d37)
   b(.043*i,.199,.014,.021,.033,.021,0xd2a260)
  }
 })
 return kit(b=>{
  const full=item==='medkit',color=full?0xd34538:bone,cross=full?bone:0xcb443b
  b(0,.044,0,.398,.255,.203,color)
  for(let s of [-1,1]){
   b(.166*s,.044,0,.038,.269,.211,full?ash:0xbac8bb)
   b(0,.047,.104*s,.139,.043,.009,cross)
   b(0,.047,.104*s,.044,.138,.009,cross)
   b(.067*s,.19,0,.022,.055,.034,ash)
  }
  b(0,.22,0,.152,.025,.034,ash)
 })
}
function plate(name){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const font='bold 34px Barlow, Arial, sans-serif'
 g.font=font
 const w=canvas.width=min(396,Math.ceil(g.measureText(name).width)+84)
 canvas.height=64
 g.fillStyle='#101920e8';g.beginPath();g.roundRect(2,2,w-4,60,13);g.fill()
 g.strokeStyle='#ffcb4e';g.lineWidth=3
 g.beginPath();g.moveTo(20,21);g.lineTo(31,32);g.lineTo(20,43);g.lineTo(32,43);g.lineTo(43,32);g.lineTo(32,21);g.closePath();g.fillStyle='#ffcb4e';g.fill()
 g.fillStyle='white';g.font=font;g.textBaseline='middle';g.fillText(name,56,33,w-76)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const label=new T.Sprite(new T.SpriteMaterial({map,depthTest:true,depthWrite:false,toneMapped:false,transparent:true}))
 label.userData.ratio=w/64
 return label
}

// Grid measured in metres. The top and base follow the same sampled
// topography as the streets, including the cut below the sports fields.
function perimeter(){
 let p=[],uv=[],idx=[],s=0
 for(let i=0;i<BOUNDS.length;i++){
  const [x,z]=BOUNDS[i],[X,Z]=BOUNDS[(i+1)%BOUNDS.length]
  const len=hypot(X-x,Z-z),n=Math.ceil(len/1.6)
  for(let k=0;k<=n;k++){
   let t=k/n,u=blend(x,X,t),v=blend(z,Z,t),j=p.length/3
   const h=ground(u,v)
   p.push(u,h-1.6,v,u,h+15,v)
   uv.push(s+len*t,-1.6,s+len*t,15)
   if(k)idx.push(j-2,j-1,j,j-1,j+1,j)
  }
  s+=len
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 const mat=new T.ShaderMaterial({
  uniforms:{time:{value:0}},transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,
  vertexShader:`
    varying vec2 coord;
    varying vec3 point;
    void main() {
      coord=uv;
      point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
  fragmentShader:`
    uniform float time;
    varying vec2 coord;
    varying vec3 point;
    float grid(float u,float width) {
      float d=abs(fract(u+.5)-.5);
      float aa=max(.0004,fwidth(u));
      return (1.-smoothstep(width-aa,width+aa,d))*(1.-smoothstep(.15,.55,aa));
    }
    void main() {
      float d=distance(point,cameraPosition);
      float h=coord.y;
      float lattice=max(grid(coord.x*.67,.006),grid(h*.67,.006));
      float rib=grid(coord.x/9.,.003);
      float stripe=abs(fract((coord.x-h)*1.12)-.5);
      float band=step(.24,stripe)*(1.-smoothstep(.07,.1,abs(h-.98)));
      float border=max(exp(-abs(h-.12)*4.5),exp(-abs(h-14.9)*5.));
      float scan=exp(-abs(h-16.*fract(.14*time))*4.);
      float intensity=.22*lattice+.4*rib+.36*band+border*.9+.09*scan;
      float near=1.-smoothstep(25.,210.,d);
      float alpha=min(.87,.13+.13*near+intensity)*mix(.2,1.,near);
      gl_FragColor=vec4(1.,.017+.1*intensity,.027+.07*intensity,alpha);
      #include <colorspace_fragment>
    }`
 })
 mat.forceSinglePass=true
 return new T.Mesh(geo,mat)
}

const tmp=new T.Vector3(),hand=new T.Vector3(),elbow=new T.Vector3()
const q=new T.Quaternion(),barrel=new T.Vector3(0,0,1)
function armIK(upper,lower,target,side){
 // Two-bone IK in chest space keeps both hands on the weapon as pitch changes.
 const shoulder=upper.position
 tmp.subVectors(target,shoulder)
 const dist=min(.58,max(.12,tmp.length()))
 tmp.normalize()
 const along=(.285**2-.302**2+dist*dist)/(2*dist)
 const out=Math.sqrt(max(0,.285**2-along**2))
 elbow.set(side*.68,-1,-.38)
 elbow.addScaledVector(tmp,-elbow.dot(tmp)).normalize().multiplyScalar(out).addScaledVector(tmp,along)
 upper.quaternion.setFromUnitVectors(hand.copy(lower.position).normalize(),elbow.normalize())
 q.copy(upper.quaternion).invert()
 tmp.copy(target).sub(shoulder).applyQuaternion(q).sub(lower.position).normalize()
 lower.quaternion.setFromUnitVectors(hand.set(0,-.303,.035).normalize(),tmp)
}

function avatar(player,soft,template){
 const group=new T.Group(),seed=hash(player.id),body=makePerson([0,2,4,5,7,10][seed%6])
 const mesh=body.children[0]
 if(soft)mesh.castShadow=false
 const [hips,chest,head,armR,foreR,,,,armL,foreL]=mesh.skeleton.bones
 const tag=plate(player.name),carry=new T.Group()
 carry.position.set(-.073,.343,.285)
 const uniform=template('rig')
 const light=template('vest'),heavy=template('plate')
 chest.add(carry,light,heavy,uniform)
 for(const [arm,d] of [[armR,-1],[armL,1]]){
  const band=template('armband')
  band.position.set(.022*d,-.113,.007)
  arm.add(band)
 }
 const shadow=template('footprint')
 shadow.rotation.x=-PI*.5
 shadow.position.y=.069
 const shield=template('protection')
 shield.position.y=.924
 group.add(body,tag,shield,shadow)
 const a={group,body,mesh,tag,shield,shadow,light,heavy,hips,chest,head,armR,foreR,armL,foreL,carry,
  phase:0,walk:0,fall:player.dead?1:0,weapon:null,lastCheck:-1,occluded:false,target:player,
  x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,kick:0}
 return a
}
function animate(a,dt,p,time){
 const t=a.target
 const k=1-Math.exp(-dt*20),delta=t.yaw-a.yaw
 const x=blend(a.x,t.x,k),z=blend(a.z,t.z,k)
 const travel=hypot(x-a.x,z-a.z)
 a.x=x;a.y=blend(a.y,t.y,k);a.z=z
 a.yaw+=Math.atan2(sin(delta),cos(delta))*k
 a.pitch=blend(a.pitch,t.pitch,k)
 a.group.position.set(x,a.y,z)
 const distance=hypot(x-p.x,z-p.z)
 a.group.visible=distance<drawDistance
 if(!a.group.visible)return
 a.fall=t.dead?min(1,a.fall+dt*2.7):0
 a.walk=blend(a.walk,min(1,travel/max(.001,dt*2.61)),k*.74)
 a.phase+=min(travel,.71)*3.81
 a.kick=max(0,a.kick-6.1*dt)
 const fall=a.fall*a.fall*(3-2*a.fall)
 const run=max(0,min(1,travel/max(.001,dt)/3.3-1))
 a.body.userData.pose(a.phase,run,fall)
 a.body.rotation.set(-PI*.5*fall,a.yaw+PI,0,'YXZ')
 a.body.position.y=.176*fall
 if(!t.dead){
  a.hips.position.y=blend(.875,a.hips.position.y,a.walk)
  a.hips.position.x*=a.walk
  for(const i of [5,6,7,10,11,12])a.mesh.skeleton.bones[i].rotation.x*=a.walk
  a.chest.rotation.set(.02+.107*run*a.walk,.044*sin(a.phase)*a.walk,0)
  a.head.rotation.set(-a.pitch*.76-.03,-.05*sin(a.phase)*a.walk,0)
  if(t.weapon){
   a.carry.rotation.x=-a.pitch+a.kick*-.099-a.chest.rotation.x
   a.carry.position.z=.288-a.kick*.037
   armIK(a.armR,a.foreR,a.carry.position,-1)
   const grip=t.weapon==='pistol'?.072:t.weapon==='smg'?.125:.192
   const support=barrel.set(.042,.039,grip).applyQuaternion(a.carry.quaternion).add(a.carry.position)
   armIK(a.armL,a.foreL,support,1)
  }else{
   a.armR.rotation.x*=a.walk
   a.armL.rotation.x*=a.walk
  }
 }
 a.carry.visible=!t.dead
 a.light.visible=t.armor>0&&t.armor<=55
 a.heavy.visible=t.armor>55
 a.shield.visible=t.shield>0&&!t.dead
 a.shadow.visible=distance<42&&a.y-ground(x,z)<.36
 if(a.shadow.visible){
  a.shadow.scale.set(.93,1.02+fall,1)
  a.shadow.rotation.z=a.yaw
  a.shadow.position.x=.59*fall*sin(a.yaw)
  a.shadow.position.z=.59*fall*cos(a.yaw)
 }
 if(time-a.lastCheck>.136&&distance<39){
  a.lastCheck=time;a.occluded=false
  for(let i=.55;i<distance-.28;i+=.57){
   if(blocked(blend(p.x,x,i/distance),blend(p.z,z,i/distance),.008,true)){a.occluded=true;break}
  }
 }
 a.tag.visible=!t.dead&&distance<38&&!a.occluded
 if(a.tag.visible){
  const size=min(.83,.066+distance*.033)/(p.zoom||1)
  a.tag.scale.set(size*a.tag.userData.ratio,size,1)
  a.tag.position.y=1.899+size*.58
  a.tag.material.opacity=min(1,(38-distance)*.125)
 }
}

function supplies(soft){
 const prototypes=new Map()
 const shadow=new T.RingGeometry(.305,.356,48)
 const pulse=new T.RingGeometry(.339,.349,48)
 const diamond=new T.OctahedronGeometry(.081)
 const alpha=new T.CylinderGeometry(.144,.28,.84,14,1,true)
 const pos=alpha.getAttribute('position'),colors=[]
 for(let i=0;i<pos.count;i++)colors.push(1,1,1,.42-pos.getY(i))
 alpha.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 const colorset=new Map()
 function style(color){
  if(!colorset.has(color)){
   const solid=new T.MeshBasicMaterial({color,toneMapped:false})
   const cone=new T.MeshBasicMaterial({color,transparent:true,opacity:.27,vertexColors:true,depthWrite:false,side:T.DoubleSide,toneMapped:false})
   cone.forceSinglePass=true
   colorset.set(color,{solid,cone})
  }
  return colorset.get(color)
 }
 function template(item){
  if(!prototypes.has(item)){
   if(item==='rig')prototypes.set(item,kit(b=>{
    // Distinctive radio harness is visible even before picking up armour.
    b(0,.229,-.153,.304,.349,.089,ash)
    b(0,.263,-.203,.251,.175,.038,steel)
    b(0,.278,-.227,.133,.032,.011,amber)
    for(const s of [-1,1]){
     b(s*.121,.384,0,.053,.141,.231,ash)
     b(s*.129,.241,.124,.05,.255,.057,steel)
     b(s*.129,.308,.158,.041,.039,.012,amber)
     b(s*.151,.119,0,.067,.109,.275,ash)
    }
    b(.116,.385,-.17,.063,.149,.061,steel)
    b(.116,.517,-.17,.011,.158,.011,ash)
   }))
   else if(item==='armband'){
    prototypes.set(item,kit(b=>{
     b(0,0,0,.151,.079,.153,ash)
     b(0,.01,0,.158,.031,.161,amber)
    }))
   }
   else if(item==='footprint'){
    const c=document.createElement('canvas')
    c.width=c.height=64
    const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,1,32,32,32)
    grad.addColorStop(0,'rgba(40,26,13,.64)');grad.addColorStop(1,'rgba(40,26,13,0)')
    g.fillStyle=grad;g.fillRect(0,0,64,64)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    prototypes.set(item,new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})))
   }
   else if(item==='protection'){
    const protective=new T.Mesh(new T.SphereGeometry(1,16,12),
     new T.MeshBasicMaterial({color:0x55deff,transparent:true,depthWrite:false,opacity:.18,toneMapped:false}))
    protective.scale.set(.586,1.091,.592)
    prototypes.set(item,protective)
   }
   else prototypes.set(item,pickup(item))
  }
  return prototypes.get(item).clone()
 }
 function create(t){
  const group=new T.Group(),model=template(t.item),spin=new T.Group()
  const color=guns.has(t.item)?amber:munitions.has(t.item)?0xff914a:t.item==='vest'||t.item==='plate'?cyan:mint
  const {solid,cone}=style(color)
  const ring=new T.Mesh(shadow,solid),wave=new T.Mesh(pulse,solid),marker=new T.Mesh(diamond,solid)
  ring.rotation.x=wave.rotation.x=-PI/2
  ring.position.y=.075;wave.position.y=.078
  if(!soft){
   const beam=new T.Mesh(alpha,cone)
   beam.position.y=.493
   group.add(beam)
  }
  if(guns.has(t.item)){
   model.rotation.y=-PI/2
   model.rotation.z=-.143
   model.scale.setScalar(t.item==='pistol'?1.68:t.item==='smg'?1.18:.939)
   const center=new T.Box3().setFromObject(model).getCenter(new T.Vector3())
   model.position.sub(center)
  }else if(t.item==='vest'||t.item==='plate')model.position.y=-.241
  else if(t.item==='bandage')model.scale.setScalar(.78)
  spin.add(model)
  group.add(ring,wave,spin,marker)
  group.position.set(t.x,t.y,t.z)
  return {group,spin,marker,wave,offset:hash(t.id)%23,item:t.item}
 }
 return {template,create}
}

export function createEntities(scene,soft=false){
 const {template,create}=supplies(soft)
 const zone=perimeter(),stage=new T.Group()
 stage.name='Arena de Robledo'
 stage.add(zone)
 scene.add(stage)
 const actors=new Map(),drops=new Map(),effects=[]
 let myId,time=0
 const streak=new T.CylinderGeometry(1,1,1,5,1,true)
 const ray=new T.MeshBasicMaterial({color:0xffe682,transparent:true,depthWrite:false,toneMapped:false,opacity:.91})
 const flash=new T.OctahedronGeometry(1),axis=new T.Vector3(0,1,0)

 function leave(id,a){
  stage.remove(a.group)
  a.mesh.geometry.dispose()
  a.mesh.skeleton.dispose()
  a.tag.material.map.dispose()
  a.tag.material.dispose()
  actors.delete(id)
 }
 function sync(players,loot,id){
  myId=id
  stage.visible=true
  if(players){
   const active=new Set()
   for(const t of players){
    if(t.id===myId||!Number.isFinite(t.x+t.z+t.y))continue
    active.add(t.id)
    let a=actors.get(t.id)
    if(!a){
     a=avatar(t,soft,template)
     actors.set(t.id,a)
     stage.add(a.group)
    }
    // Never blend the long displacement of a respawn through buildings.
    if(a.target.dead&&!t.dead||hypot(a.x-t.x,a.z-t.z)>7){
     Object.assign(a,{x:t.x,y:t.y,z:t.z,yaw:t.yaw,pitch:t.pitch,fall:0,walk:0,kick:0,lastCheck:-1})
    }
    if(t.weapon!==a.weapon){
     a.weapon=t.weapon
     a.carry.clear()
     if(guns.has(t.weapon)){
      const weapon=template(t.weapon)
      weapon.rotation.y=PI
      a.carry.add(weapon)
     }
    }
    a.target=t
   }
   for(const [key,a] of actors)if(!active.has(key))leave(key,a)
  }
  if(loot){
   const available=new Set()
   for(const t of loot){
    if(!Number.isFinite(t.x+t.y+t.z))continue
    available.add(t.id)
    let drop=drops.get(t.id)
    if(!drop||t.item!==drop.item){
     if(drop)stage.remove(drop.group)
     drop=create(t)
     drops.set(t.id,drop)
     stage.add(drop.group)
    }else drop.group.position.set(t.x,t.y,t.z)
   }
   for(const [key,d] of drops)if(!available.has(key)){
    stage.remove(d.group);drops.delete(key)
   }
  }
 }

 function shot(event){
  const {id,x,y,z,endX,endY,endZ}=event
  if(!Number.isFinite(x+y+z+endX+endY+endZ))return
  const from=new T.Vector3(x,y,z),to=new T.Vector3(endX,endY,endZ)
  const dir=to.clone().sub(from)
  const len=dir.length()
  if(len<.1)return
  dir.normalize()
  const a=actors.get(id)
  if(a)a.kick=1
  const start=min(len*.6,id===myId?1.246:.61)
  from.addScaledVector(dir,start)
  if(id===myId)from.y-=.162
  const blast=new T.Mesh(flash,ray)
  blast.position.copy(id===myId?to:from)
  const trace=new T.Mesh(streak,ray)
  trace.position.lerpVectors(from,to,.5)
  trace.quaternion.setFromUnitVectors(axis,dir.subVectors(to,from).normalize())
  trace.scale.set(.009,from.distanceTo(to),.009)
  stage.add(trace,blast)
  effects.push({trace,blast,t:0})
  if(effects.length>64)removeEffect(0)
 }
 function removeEffect(i){
  const {trace,blast}=effects[i]
  stage.remove(trace,blast)
  effects.splice(i,1)
 }
 function update(dt,p){
  dt=min(.32,max(0,dt))
  time+=dt
  zone.material.uniforms.time.value=time
  for(const a of actors.values())animate(a,dt,p,time)
  const far=soft?42:66
  for(const d of drops.values()){
   const pos=d.group.position
   const distance=(p.x-pos.x)**2+(p.z-pos.z)**2
   d.group.visible=distance<far*far
   if(!d.group.visible)continue
   const u=time+d.offset
   d.spin.rotation.y=.72*u
   d.spin.position.y=.427+.056*sin(2.4*u)
   d.marker.position.y=.943+.034*cos(u*3)
   d.marker.rotation.y=2.2*u
   d.marker.scale.setScalar(min(2.1,1+.002*distance))
   d.marker.visible=distance>5.5
   d.wave.scale.setScalar(1.11+.177*sin(2.8*u))
  }
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i]
   // Give a shot at least one frame on devices with uneven frame times.
   if(e.t>.105){removeEffect(i);continue}
   const strength=1-e.t/.115
   e.trace.scale.x=e.trace.scale.z=.012*strength
   e.blast.scale.setScalar(.093*strength)
   e.t+=dt
  }
 }
 function clear(){
  for(const [id,a] of actors)leave(id,a)
  for(const d of drops.values())stage.remove(d.group)
  drops.clear()
  while(effects.length)removeEffect(effects.length-1)
  stage.visible=false
 }
 return {sync,update,shot,clear}
}
