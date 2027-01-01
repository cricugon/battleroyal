import * as T from 'three'
import {remoteKart} from './kartPilot.js'
import {armIK} from './avatarArms.js'
import {gestureMs} from '../shared/vegaAim.js'
import {createVegaTool} from '../vegaHands.js'
import {woodTrees,CHOP_MS,HIT_MS,SAW_MS} from '../shared/poplar.js'
import {axeModel} from '../poplarView.js'
import {pickaxeModel} from '../quarryModel.js'
import {pickTarget} from '../shared/quarry.js'
import {chainsawModel,sawStroke,sawGrips} from '../chainsawModel.js'
import {poseHuntAvatar} from '../vegaWildlife.js'
import {remotePedaller,removePedalo} from '../fishingModels.js'
import {huntProgress} from '../shared/hunting.js'
import {equipmentVest} from './gear.js'
import {makeAvatar,makeEchato} from './avatarModel.js'
import {decodeAvatar} from '../shared/avatar.js'
import {miniWeapon} from '../sidearm.js'
import {knifeModel,meleePhase} from '../firstPersonMelee.js'
import {closedHand} from '../firstPersonGloves.js'
import {boardPunch} from '../barPunch.js'
import {poseSmokingAvatar,stopSmokingAvatar} from '../smokingView.js'
import {ground,blocked} from '../world.js'
import {underfoot} from '../shared/tunnel.js'
import {fallSeconds,fallDirection} from '../shared/fall.js'
import {poseFall} from '../fallPose.js'
import {ghost} from './ghost.js'
import {boundsFor,rings} from '../shared/perimeter.js'
import {grate,lip,local as grilleLocal} from '../shared/rejaZapateros.js'
import {posture,eyeHeight,bodyHeight} from '../shared/stance.js'
import {boardSeats} from '../shared/boardTable.js'
import {sipPose} from '../barGlasses.js'
import {seats} from '../shared/barMenu.js'
import {insideBar,barCeiling,barFloor} from '../shared/barNuevo.js'
import {chestTilt} from './lowPose.js'
import {ITEMS,reinforced} from '../shared/catalog.js'
import {hash} from './appearance.js'
import {coinDrops} from './coinDrops.js'

const {sin,cos,hypot,PI,min,max}=Math
const guns=new Set(Object.keys(ITEMS).filter(k=>ITEMS[k].type==='weapon'))
const munitions=new Set(Object.keys(ITEMS).filter(k=>ITEMS[k].type==='ammo'))
const drawDistance=max(...[...guns].map(k=>ITEMS[k].range))+32
const amber=0xffc246, mint=0x65efbd, cyan=0x6acfff
const teamColors={blue:'#50afff',red:'#ff5364'}
const steel=0x354153, ash=0x212933, bone=0xe8e8d9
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

function pickup(item){
 if(ITEMS[item]?.type==='lure')return kit(b=>{
  const label=item==='boarBait'?0xf0af32:item==='deerBait'?0xb83623:0x7967a0
  b(0,0,0,.24,.21,.15,0xc09862)
  b(0,.122,0,.255,.035,.16,0x765633)
  for(const s of [-1,1]){
   b(0,0,.078*s,.176,.144,.012,label)
   b(0,0,.087*s,.084,.08,.008,0xffeed6)
  }
 })
 if(item==='bait'||item==='liver')return kit(b=>{
  b(0,0,0,.24,.135,.18,item==='liver'?0x9a3130:0x12675f)
  b(0,.073,0,.25,.034,.195,0xe9a33e)
  for(const s of [-1,1]){
   b(0,0,.092*s,.146,.075,.009,0xffefd7)
   b(0,0,.099*s,.073,.04,.007,0x117f84)
   b(-.043,0,.099*s,.014,.056,.007,0x117f84)
  }
 })
 if(item==='fish'||item==='crayfish')return kit(b=>{
  // Nevera de pesca con tapa, asa y el tipo de captura en los costados.
  b(0,0,0,.4,.226,.255,item==='crayfish'?0x7d2829:0x157c99)
  b(0,.122,0,.416,.053,.27,0xd4e8e8)
  b(0,.182,0,.423,.026,.034,0x285374)
  for(const s of [-1,1]){
   b(.207*s,.096,0,.022,.184,.034,0x285374)
   if(item==='crayfish'){
    b(0,0,.13*s,.06,.122,.012,0xffd5a5)
    b(0,-.056,.13*s,.094,.035,.012,0xffd5a5)
    for(const side of [-1,1])b(.066*side,.034,.13*s,.046,.069,.012,0xffd5a5)
    continue
   }
   b(.024,0,.13*s,.163,.067,.012,0xf5ebc7)
   b(-.078,0,.13*s,.05,.034,.012,0xf5ebc7)
   b(-.12,0,.13*s,.044,.085,.012,0xf5ebc7)
   b(.074,.006,.138*s,.016,.016,.01,0x163f54)
  }
 })
 if(item==='game')return kit(b=>{
  b(0,0,0,.395,.246,.253,0x96663f)
  b(0,.098,0,.41,.075,.26,0xbd8b52)
  b(0,.005,0,.039,.266,.27,0xe9d09e)
  b(0,.005,0,.422,.268,.03,0xe9d09e)
  b(.091,.027,.131,.1,.071,.008,0xffe6bd)
 })
 if(item==='knife'){
  const blade=knifeModel()
  blade.scale.setScalar(.001)
  blade.rotation.x=PI/2
  const group=new T.Group()
  group.add(blade)
  return group
 }
 if(guns.has(item))return miniWeapon(item)
 if(item==='vest'||item==='plate'||item==='rig')return equipmentVest(item)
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
function plateTexture(name,team,speaking=false){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 const font='bold 34px Barlow, Arial, sans-serif'
 g.font=font
 const extra=team&&speaking?42:0
 const w=canvas.width=min(396,Math.ceil(g.measureText(name).width)+84)+extra
 canvas.height=64
 g.fillStyle='#101920e8';g.beginPath();g.roundRect(2,2,w-4,60,13);g.fill()
 if(speaking){
  // Durante un duelo se mantiene visible también la inicial del equipo.
  g.strokeStyle=g.fillStyle='#71f4bd'
  g.lineWidth=3;g.stroke()
  g.save()
  g.translate(extra,0)
  g.beginPath();g.roundRect(24,12,14,24,7);g.fill()
  g.lineWidth=4;g.lineCap='round'
  g.beginPath();g.moveTo(17,29);g.arc(31,29,14,PI,0,true);g.lineTo(45,29)
  g.moveTo(31,43);g.lineTo(31,51);g.moveTo(24,51);g.lineTo(38,51);g.stroke()
  g.restore()
 }
 if(team){
  // The initial remains legible even when the colour is hard to distinguish.
  g.fillStyle=teamColors[team];g.beginPath();g.roundRect(8,10,40,44,8);g.fill()
  g.fillStyle='#0b1722';g.font='34px Cond, sans-serif';g.textAlign='center'
  g.fillText(team==='blue'?'A':'R',28,44);g.textAlign='start'
 }else if(!speaking){
  g.beginPath();g.moveTo(20,21);g.lineTo(31,32);g.lineTo(20,43);g.lineTo(32,43);g.lineTo(43,32);g.lineTo(32,21);g.closePath();g.fillStyle='#ffcb4e';g.fill()
 }
 g.fillStyle='white';g.font=font;g.textBaseline='middle';g.fillText(name,56+extra,33,w-76-extra)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 return map
}
function plate(name,team){
 const map=plateTexture(name,team)
 const label=new T.Sprite(new T.SpriteMaterial({map,depthTest:true,depthWrite:false,toneMapped:false,transparent:true}))
 label.userData.normal=map
 return label
}

// Grid measured in metres. The top and base follow the same sampled
// topography as the streets, including the cut below the sports fields.
function perimeter(outline,south=false){
 let p=[],uv=[],idx=[],s=0
 for(const bounds of rings(outline))for(let i=0;i<bounds.length;i++){
  const [x,z]=bounds[i],[X,Z]=bounds[(i+1)%bounds.length]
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
  defines:south?{SUR:1}:{},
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
      // En la N-322 las dos paredes acompañan al coche. Conservar la
      // línea de borde y mostrar la cuadrícula al acercarse al arcén.
      float rural=1.-smoothstep(-1280.,-1242.,point.z);
      float side=smoothstep(4.,12.,d)*smoothstep(.2,1.3,h);
      alpha*=1.-rural*(.88*side+.10*smoothstep(8.,35.,d));
      #ifdef SUR
        // Dejar ver los pueblos desde la calzada. Al acercarse al límite
        // vuelve a aparecer el aviso, igual que en la salida de la Venta.
        float route=smoothstep(-803.,-729.,point.z)*(1.-smoothstep(-358.,-319.,point.x));
        alpha*=1.-route*smoothstep(4.,12.,d)*(.8+.2*smoothstep(.15,.83,h));
      #endif
      gl_FragColor=vec4(1.,.017+.1*intensity,.027+.07*intensity,alpha);
      #include <colorspace_fragment>
    }`
 })
 mat.forceSinglePass=true
 return new T.Mesh(geo,mat)
}

const tmp=new T.Vector3(),hand=new T.Vector3()
const q=new T.Quaternion(),barrel=new T.Vector3(0,0,1)

// Sujeta el travesaño con una mano mientras la otra busca el alero.
// Ambos apoyos están fijos en la fachada incluso entre paquetes de red.
function grilleHand(a,side){
 const t=a.vault,step=T.MathUtils.smoothstep
 const swap=side>0?step(t,.365,.49):step(t,.425,.545)
 const release=step(t-(side>0?0:.03),.665,.75)
 const [u,d]=grilleLocal(a.x,a.z)
 const height=blend(grate.top,lip.top+.044,swap)-a.y
 const gap=d-blend(grate.depth,lip.depth,swap)-.21*swap*(1-swap)
 reach.set(blend(side*grate.spacing*1.5+u-grate.u,side*.305,release),
  blend(height+.015,.72,release),blend(gap,-.17,release))
}
const reach=new T.Vector3(),gripUpper=new T.Quaternion(),gripLower=new T.Quaternion()
function vaultHand(a,arm,fore,side,weight){
 // Aim for the top edge in metres relative to the feet, then let the
 // palm swing behind the hip as the body crosses. Convert to chest space
 // using the sampled pose and this resident's actual scale.
 const {Pelvis,Spine,Spine1,Spine2}=a.body.userData.joints
 if(a.grille)grilleHand(a,side)
 else if(a.correos){
  // La izquierda se suelta primero, cuando el pecho rebasa el alero.
  const release=T.MathUtils.smoothstep(a.vault-(side<0?.023:0),.57,.71)
  reach.set(side*.222,blend(a.ledge+.04,.75,release),blend(a.gap,-.17,release))
 }else{
  const release=T.MathUtils.smoothstep(a.vault-(side<0?.034:0),.31,.6)
  reach.set(side*.29,blend(a.ledge+.02,.75,release),blend(a.gap,-.23,release))
 }
 reach.divideScalar(a.mesh.scale.x)
 for(const b of [Pelvis,Spine,Spine1,Spine2]){
  reach.sub(b.position).applyQuaternion(q.copy(b.quaternion).invert())
 }
 gripUpper.copy(arm.quaternion);gripLower.copy(fore.quaternion)
 armIK(arm,fore,reach,side)
 arm.quaternion.slerp(gripUpper,1-weight)
 fore.quaternion.slerp(gripLower,1-weight)
}

function avatar(player,soft,template,label=player.name){
 const group=new T.Group()
 const body=player.bot?makeEchato():makeAvatar(player.avatar??decodeAvatar(player.avatarCode),hash(player.id))
 const mesh=body.children[0]
 if(soft)mesh.castShadow=false
 const {Spine2:chest,Head:head,R_UpperArm:armR,R_Forearm:foreR,L_UpperArm:armL,L_Forearm:foreL}=body.userData.joints
 const tag=plate(label,player.team),carry=new T.Group()
 carry.position.set(-.073,.027,.275)
 const uniform=template('rig')
 const light=template('vest'),heavy=template('plate')
 chest.add(carry,light,heavy,uniform)
 const slim=armL.position.x<.11
 for(const part of [light,heavy,uniform])part.scale.set(slim?.87:1,slim?.92:1,slim?.93:1)
 if(!player.bot)for(const arm of [armR,armL]){
  const band=template('armband',player.team)
  band.position.copy(arm.children[0].position).multiplyScalar(.41)
  const width=slim?.72:.90
  band.scale.set(width,1,width)
  band.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),band.position.clone().normalize())
  arm.add(band)
 }
 const shadow=template('footprint')
 shadow.rotation.x=-PI*.5
 shadow.position.y=.069
 const shield=template('protection')
 shield.position.y=.924
 group.add(body,shield,shadow,tag)
 const a={group,body,mesh,tag,shield,shadow,light,heavy,uniform,chest,head,armR,foreR,armL,foreL,carry,
  speed:0,side:0,fall:player.dead?1:0,weapon:null,lastCheck:-1,occluded:false,target:player,avatarCode:player.avatarCode,
  vault:player.vault,ledge:player.ledge,gap:player.gap,posture:posture(player),
  x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,kick:0}
 return a
}
function fallen(a,t,distance,dt){
 a.tag.visible=a.shield.visible=a.carry.visible=a.light.visible=a.heavy.visible=false
 if(!a.impact){
  const {x,z,y,yaw,fallHit}=t
  const floor=y-(t.jump||0)
  const obstacle=(u,v,r)=>blocked(u,v,r,false,null,floor)
  const angle=fallDirection(x,z,fallHit?.angle??yaw,obstacle)
  a.impact={hit:{...fallHit,angle},x,y,z,yaw:yaw+PI,player:true,jump:t.jump||0,posture:posture(t),
   ground:(u,v)=>underfoot({...t,x:u,z:v},u,v)}
  a.uniform.visible=!t.bot&&!t.armor&&!t.avatarCode
 }
 a.fall=t.fallProgress??min(1,a.fall+dt/fallSeconds)
 if(a.fall!==a.rest){
  const centre=poseFall(a.body,a.fall,a.impact.hit,a.impact)
  const {x,y,z}=a.impact
  const shadow=a.shadow
  shadow.scale.set(.93,1.02+a.fall,1)
  shadow.position.set(centre.x-x,centre.y-y+.059,centre.z-z)
  shadow.quaternion.copy(a.body.quaternion)
  shadow.rotateY(centre.yaw-a.impact.yaw)
  shadow.rotateX(-PI/2)
  a.rest=a.fall
 }
 a.shadow.visible=distance<42
}

// The crowd skeleton has a single bone per hand. At close range, tuck
// the open palms inside a shared pair of gloves attached at the wrists.
let glove
function meleeGloves(a,show,punch){
 if(a.gloves?.saw){
  a.gloves.right.quaternion.copy(a.gloves.grip)
  a.gloves.left.quaternion.copy(a.gloves.support)
  a.gloves.saw=false
 }
 const right=show||punch?.show>.54
 if(!!a.gloves?.right.visible===right&&!!a.gloves?.left.visible===show)return
 if(!a.gloves){
  glove??=closedHand(true)
  const attach=(fore,left)=>{
   const mesh=glove.clone()
   mesh.position.copy(fore.children[0].position)
   mesh.quaternion.setFromUnitVectors(tmp.set(0,0,-1),hand.copy(mesh.position).normalize())
   mesh.rotateZ(PI)
   mesh.scale.set(left?-.00115:.00115,.00115,.00115)
   fore.add(mesh)
   return mesh
  }
  const fist=attach(a.foreR,false)
  const left=attach(a.foreL,true)
  a.gloves={right:fist,left,grip:fist.quaternion.clone(),support:left.quaternion.clone()}
 }
 if(show)a.gloves.right.quaternion.copy(a.gloves.grip)
 a.gloves.right.visible=right
 a.gloves.left.visible=show
 a.foreR.children[0].scale.setScalar(right?.26:1)
 a.foreL.children[0].scale.setScalar(show?.26:1)
}

// Work in the chest's coordinate system, just like aimWeapon. Move the
// shoulder into a jab, keep the other hand up and let the arm recoil.
// The blade follows the solved wrist, even on shorter avatar rigs.
const restArm=new T.Quaternion(),restFore=new T.Quaternion(),turn=new T.Quaternion(),axisY=new T.Vector3(0,1,0)
function meleePose(a,blade,crawl,tilt,pitch){
 const strike=a.strike,age=strike?.age??0
 const {wind,reach:extend,twist,release}=meleePhase(blade?'knife':'fists',strike)
 const active=!blade&&strike?.left?1:-1
 const ease=T.MathUtils.smoothstep
 const weight=blade?1:ease(age,0,.074)*(1-ease(age,.35,.5))
 const yaw=-active*(.39*extend-.14*wind+.16*twist)*(1-.66*crawl)
 const lean=(.18*extend-.06*wind+.11*twist)*(1-crawl)
 const chest=a.chest
 chest.rotateX(lean)
 chest.rotateY(yaw)
 a.head.rotateY(-.74*yaw)
 a.head.rotateX(-lean)
 const angle=tilt+lean
 turn.setFromAxisAngle(axisY,-yaw)
 for(const side of [-1,1]){
  const arm=side>0?a.armL:a.armR,fore=side>0?a.foreL:a.foreR
  const thrust=side===active?extend:0
  const pull=side===active?wind+release*.38:0
  const height=.126+.08*crawl+(side<0&&blade?-.144:0)+.41*sin(pitch)*thrust-.09*pull-.066*twist
  const out=.317+.059*crawl+thrust*(.13+.174*cos(pitch))-.087*pull
  const x=side*(.204+.08*pull-.155*thrust)
  reach.set(x,height*cos(angle)+out*sin(angle),out*cos(angle)-height*sin(angle))
  reach.applyQuaternion(turn)
  restArm.copy(arm.quaternion)
  restFore.copy(fore.quaternion)
  armIK(arm,fore,reach,side,crawl)
  arm.quaternion.slerp(restArm,1-weight)
  fore.quaternion.slerp(restFore,1-weight)
  if(side<0&&blade){
   const clavicle=arm.parent,wrist=fore.children[0]
   a.carry.position.copy(wrist.position).setLength(wrist.position.length()+.064)
    .applyQuaternion(fore.quaternion).add(fore.position)
    .applyQuaternion(arm.quaternion).add(arm.position)
    .applyQuaternion(clavicle.quaternion).add(clavicle.position)
   a.carry.rotation.set(.69+.72*thrust-.34*pull-angle-pitch*thrust,-yaw+.15,-.38+.38*thrust+.69*twist,'YXZ')
  }
 }
}
const axeEdge=new T.Vector3(0,.596,-.161),pickTip=new T.Vector3(0,.5435,-.292)
const shaft=new T.Vector3(),bladeTurn=new T.Quaternion(),chestTurn=new T.Quaternion()
function brace(a,d,yaw,ready){
 // Corregir el ángulo de aproximación y adelantar o retrasar el apoyo.
 // La postura de marcha se vuelve a calcular en cada fotograma.
 const body=a.body,b=body.userData.joints,offset=yaw-body.rotation.y
 body.rotateY(Math.atan2(sin(offset),cos(offset))*ready)
 const advance=T.MathUtils.clamp(d-T.MathUtils.clamp(d,.98,1.29),-.44,.41)
 body.position.x+=advance*sin(yaw)*ready
 body.position.z+=advance*cos(yaw)*ready
 // Un pie da el paso y el otro queda de apoyo. Compensar la apertura
 // desde la cadera para no deslizar las botas al empezar y terminar.
 const stance=max(.13,Math.abs(advance))*ready
 body.position.y-=.62*stance*stance+.014*ready
 for(const side of [-1,1]){
  const left=side>0,lead=left===(advance>=0)
  const knee=(lead?.22:.11)*ready+(lead?.39*sin(PI*ready):0)
  const angle=side*stance*1.17
  const thigh=left?b.L_Thigh:b.R_Thigh,calf=left?b.L_Calf:b.R_Calf,foot=left?b.L_Foot:b.R_Foot
  thigh.rotateX(-knee-angle)
  calf.rotateX(2*knee)
  foot.rotateX(angle-knee)
 }
}
function swingAxe(a,tool,tree,t,tip=axeEdge){
 const step=T.MathUtils.smoothstep,contact=HIT_MS/CHOP_MS
 const dx=tree.x-a.x,dz=tree.z-a.z,d=hypot(dx,dz),yaw=Math.atan2(dx,dz)
 const ready=step(t,0,.22)*(1-step(t,.8,1))
 const wind=step(t,.02,.28)*(1-step(t,.26,contact))
 const strike=step(t,.28,contact)*(1-step(t,.61,.87))
 const pull=step(t,.61,.75)*(1-step(t,.75,1))
 const kick=max(0,t-contact),recoil=sin(kick*92)*Math.exp(-kick*24)
 const body=a.body,b=body.userData.joints
 brace(a,d,yaw,ready)
 const bend=.08*ready+(.18+.21*step(d,1,1.26))*strike-.13*wind
 const twist=.31*wind-.17*strike
 b.Spine.rotateX(bend)
 a.chest.rotateY(twist)
 a.head.rotateY(-twist)
 a.head.rotateX(.17*ready-.73*bend)
 // Subir el hacha junto al hombro y, al golpear, hacer coincidir el
 // filo con el corte del árbol, también en las pendientes de la senda.
 const side=(1-ready)*(1-step(d,.72,1.08))
 tool.position.set(-.12-.07*wind-.093*side,-.21+.42*wind+.09*pull,.31+.06*wind-.1*side)
 tool.rotation.set(.63-.93*wind+.1*pull-.42*side,-.29+.17*wind-.3*side,.17-.23*wind,'YXZ')
 tool.rotateY(PI)
 if(strike){
  // Si el jugador se aparta antes de impactar, el golpe queda en el aire.
  const radius=.20+max(0,d-1.7)
  a.chest.worldToLocal(reach.set(tree.x-radius*sin(yaw),tree.y+1.28,tree.z-radius*cos(yaw)))
  a.chest.getWorldQuaternion(chestTurn).invert()
  shaft.set(.15,.16-.025*recoil,1).normalize().applyQuaternion(body.quaternion).applyQuaternion(chestTurn)
  tool.position.lerp(reach.addScaledVector(shaft,-tip.length()),strike)
  bladeTurn.setFromUnitVectors(reach.copy(tip).normalize().applyQuaternion(tool.quaternion),shaft)
  tool.quaternion.premultiply(chestTurn.identity().slerp(bladeTurn,strike))
 }
 armIK(a.armR,a.foreR,tool.position,-1)
 armIK(a.armL,a.foreL,reach.set(0,.195+.046*wind-.078*strike,0).applyQuaternion(tool.quaternion).add(tool.position),1)
}

function sawTree(a,tool,tree,t){
 const {ready,bite,sweep,rev}=sawStroke(tool,t)
 const dx=tree.x-a.x,dz=tree.z-a.z,d=hypot(dx,dz),yaw=Math.atan2(dx,dz)
 brace(a,d,yaw,ready)
 const bend=.09*ready+(.16+.24*T.MathUtils.smoothstep(d,1,1.3))*bite
 const twist=(.06-.22*sweep)*ready
 a.body.userData.joints.Spine.rotateX(bend)
 a.chest.rotateY(twist)
 a.head.rotateY(-twist)
 a.head.rotateX(.25*ready-.71*bend)
 // La espalda se inclina, pero el plano de corte sigue horizontal.
 a.chest.getWorldQuaternion(chestTurn).invert()
 bladeTurn.copy(chestTurn).multiply(a.body.quaternion).multiply(turn.setFromAxisAngle(axisY,PI))
 tool.quaternion.premultiply(bladeTurn)
 tool.position.set(-.1,-.23+.11*ready,.21)
 const radius=.16+max(0,d-1.7)
 a.chest.worldToLocal(reach.set(tree.x-radius*sin(yaw),tree.y+1.28+rev*.5,tree.z-radius*cos(yaw)))
 shaft.set(.064,.046-.14*sweep,-.68+.06*sweep).applyQuaternion(tool.quaternion)
 tool.position.lerp(reach.sub(shaft),bite)
 for(const side of [-1,1]){
  const {point,rotation}=sawGrips[side<0?0:1]
  const arm=side<0?a.armR:a.armL,fore=side<0?a.foreR:a.foreL
  const mitt=side<0?a.gloves?.right:a.gloves?.left
  reach.copy(point).applyQuaternion(tool.quaternion).add(tool.position)
  if(!mitt?.visible){
   armIK(arm,fore,reach,side)
   continue
  }
  // Orientar cada guante respecto a su asa, no respecto al antebrazo.
  bladeTurn.copy(tool.quaternion).multiply(rotation)
  reach.add(shaft.set(0,0,.06*1.15).applyQuaternion(bladeTurn))
  armIK(arm,fore,reach,side,0,0)
  turn.copy(arm.parent.quaternion).multiply(arm.quaternion).multiply(fore.quaternion)
  mitt.quaternion.copy(turn.invert()).multiply(bladeTurn)
  a.gloves.saw=true
 }
}

// Un gesto confirmado por el servidor, sin retransmitir la pose de
// los brazos ni la animación del apero en cada foto de la partida.
const implementsByTask=new Map()
function tendField(a,gesture,now){
 const {action,started}=gesture
 const pick=action==='pickaxe',chop=action==='chop'||pick,saw=action==='chainsaw'
 const phase=Math.max(0,(now-started)/(saw?SAW_MS:chop?CHOP_MS:gestureMs(action)))
 const tree=pick?pickTarget(a.z):(chop||saw)&&woodTrees[gesture.id]
 if(phase>=1||(chop||saw)&&!tree)return false
 if(!a.tools)a.tools=new Map()
 if(!a.tools.has(action)){
  if(!saw&&!implementsByTask.has(action))implementsByTask.set(action,pick?pickaxeModel():chop?axeModel():createVegaTool(action))
  const tool=saw?chainsawModel():implementsByTask.get(action).clone()
  a.chest.add(tool)
  a.tools.set(action,tool)
 }
 const tool=a.gardenTool=a.tools.get(action)
 tool.visible=true
 if(saw){
  sawTree(a,tool,tree,phase)
  return true
 }
 if(chop){
  swingAxe(a,tool,tree,phase,pick?pickTip:axeEdge)
  return true
 }
 const down=T.MathUtils.smoothstep(phase,.23,.55)*(1-T.MathUtils.smoothstep(phase,.62,1))
 const lift=sin(PI*Math.min(1,phase/.51)),cut=action==='harvest'
 const pour=action==='water',sow=action==='sow',dig=action==='till'||action==='dig'||action==='fill'
 a.chest.rotateX(.14+.35*down)
 a.head.rotateX(.29-.16*down)
 const x=cut?-.31+.46*down:-.19+.055*down
 if(sow){
  tool.position.set(.16,-.1,.29)
  tool.rotation.set(-.24*down,0,0)
  armIK(a.armL,a.foreL,tool.position,1)
  armIK(a.armR,a.foreR,reach.set(-.16+.26*lift,-.04-.18*down,.29+.23*down),-1)
  return true
 }
 tool.position.set(x,-.14+.27*lift-.11*down,.31+.11*down)
 tool.rotation.set(pour?-.62*down:dig?1.52+.58*down-.69*lift:cut?1.38:.44*down,cut?.72-1.42*down:0,0,'YXZ')
 // El modelo en primera persona mira a -Z y el avatar mira a +Z.
 if(pour||dig)tool.rotateY(PI)
 armIK(a.armR,a.foreR,tool.position,-1)
 if(dig)armIK(a.armL,a.foreL,reach.set(.04,.18,0).applyQuaternion(tool.quaternion).add(tool.position),1)
 return true
}
function aimWeapon(a,t,level,crawl,incline,melee){
 const release=(a.grille||a.correos) ? .78 : .67
 const support=a.vault==null?0:T.MathUtils.smoothstep(a.vault,0,.15)*(1-T.MathUtils.smoothstep(a.vault,release,.95))
 const pitch=(a.pitch+incline)*(1-support),tilt=chestTilt(level)
 const upper=pitch*(.34-.31*crawl)
 a.head.rotateX(-pitch*(.48+.31*crawl))
 a.chest.rotateX(-upper)
 if(melee){
  meleePose(a,t.weapon==='knife',crawl,tilt,pitch-upper)
 }else if(t.weapon&&t.weapon!=='knife'){
  // Lower the gun beside the hip while both hands are off the grips.
  const aim=pitch-upper
  a.carry.rotation.set(-tilt-aim-a.kick*.099+1.23*support,-.14*support,0,'XYZ')
  const h=.06+.06*crawl+.224*sin(aim)-.29*support
  const f=.285*cos(aim)-a.kick*.037-.32*support+.077*crawl
  a.carry.position.set(-.073-.246*support-.066*crawl,h*cos(tilt)+f*sin(tilt),f*cos(tilt)-h*sin(tilt))
  if(support<1){
   const grip=t.weapon==='pistol'?.072:t.weapon==='smg'?.125:.192
   const foregrip=barrel.set(.042,.039,grip).applyQuaternion(a.carry.quaternion).add(a.carry.position)
   armIK(a.armR,a.foreR,a.carry.position,-1,crawl)
   armIK(a.armL,a.foreL,foregrip,1,crawl)
  }
 }else if(crawl){
  for(const side of [-1,1]){
   const arm=side>0?a.armL:a.armR,fore=side>0?a.foreL:a.foreR
   gripUpper.copy(arm.quaternion);gripLower.copy(fore.quaternion)
   armIK(arm,fore,reach.set(side*.28,.31,.21),side,crawl)
   arm.quaternion.slerp(gripUpper,1-crawl)
   fore.quaternion.slerp(gripLower,1-crawl)
  }
 }
 if(support){
  vaultHand(a,a.armL,a.foreL,1,support)
  vaultHand(a,a.armR,a.foreR,-1,support)
 }
}
const onTable=new T.Quaternion(),palmAngle=new T.Euler()
function seatedCustomer(a,time,p,dt,punch){
 const b=a.body.userData.joints,scale=a.mesh.scale
 const seat=a.target.boardSeat,g=p.board?.state
 const phase=time+2.17*(seat??a.target.barSeat)
 if(seat!=null&&g&&a.tableSerial!==g.serial){
  a.tableSerial=g.serial
  a.tableReach=g.last?.seat===seat&&['draw','play','swap'].includes(g.last.kind)?.58:0
 }
 const play=seat==null||!a.tableReach?0:sin(PI*a.tableReach/.58)
 a.tableReach=max(0,(a.tableReach||0)-dt)
 const look=sin(phase*.82),served=!!a.target.barItem
 const drink=p.board?.seats?.[seat]?.drink
 const sip=drink&&sipPose(drink,p.boardNow)
 // Misma altura de cadera que los vecinos del fondo. La cabeza puede
 // mirar el pedido o a los compañeros sin girar las piernas en la silla.
 a.body.position.y=.54-.895*scale.y
 const yaw=(boardSeats[seat]??seats[a.target.barSeat]).yaw
 a.body.rotation.y=yaw+PI
 b.Spine.rotateX(.10+.019*sin(2*phase)+(punch?.reach??0)*.15)
 const lift=sip?.lift??0
 b.Head.rotateX(blend(-.38*a.pitch+(served?.1:0)+.052*sin(phase),-.08,lift))
 b.Head.rotateY((.83*sin(a.yaw-yaw)+.14*look)*(1-lift))
 for(const s of [-1,1]){
  const key=s>0?'L_':'R_'
  b[key+'Thigh'].rotation.set(-1.5,.1*s,0)
  b[key+'Calf'].rotation.set(1.54+.1*s,0,0)
  b[key+'Foot'].rotation.set(-.04-.1*s,0,0)
  // El borde de la mesa está a 26 cm de la silla. Apoyar las dos
  // muñecas a los lados del plato, fuera del tenedor y la servilleta.
  const slide=s<0?play:0
  reach.set((.258-.159*slide)*s,.789-a.body.position.y+.116*slide,.34+.012*s+.195*slide).divide(scale)
  if(s<0&&punch)reach.set(-punch.x,punch.y-a.body.position.y,punch.z).divide(scale)
  const fist=s<0&&punch&&a.gloves?.right.visible
  if(fist)onTable.setFromEuler(palmAngle.set(.48*punch.pull,PI+.16+.15*punch.pull,.045,'YXZ'))
  else onTable.setFromEuler(palmAngle.set(-PI/2-.085,-s*1.34,0,'XYZ'))
  if(s>0&&sip?.grip){
   const {grip,across,depth,h,tilt,y}=sip
   reach.set(
    blend(.258,.062-across,grip),
    blend(.789,.767+y+.44*h*cos(tilt)-.015,grip)-a.body.position.y,
    blend(.352,.79-depth-.44*h*sin(tilt),grip)
   ).divide(scale)
   onTable.setFromEuler(palmAngle.set(-PI/2-.085-tilt,-1.34,1.32*grip))
  }
  for(const joint of [b.Pelvis,b.Spine,b.Spine1,b.Spine2]){
   q.copy(joint.quaternion).invert()
   reach.sub(joint.position).applyQuaternion(q)
   onTable.premultiply(q)
  }
  const arm=b[key+'UpperArm'],fore=b[key+'Forearm']
  armIK(arm,fore,reach,s,0,0)
  b[key+'Hand'].quaternion.copy(arm.parent.quaternion).multiply(arm.quaternion)
   .multiply(fore.quaternion).invert().multiply(onTable)
  if(fist)a.gloves.right.quaternion.copy(b.R_Hand.quaternion)
 }
}
function animate(a,dt,p,time,replaying,focus,serverTime,inBar,sharedBoat){
 const t=a.target
 if(a.strike){
  const strike=a.strike
  strike.age+=dt
  if(t.dead||t.vehicle||t.vault!=null||strike.age>=(strike.weapon==='knife'?(strike.kill?1:.65):.5))a.strike=null
 }
 // Replay samples already share the camera's interpolated timestamp.
 const k=replaying?1:1-Math.exp(-dt*20),delta=t.yaw-a.yaw
 const x=blend(a.x,t.x,k),z=blend(a.z,t.z,k)
 const dx=x-a.x,dz=z-a.z,travel=hypot(dx,dz)
 a.x=x;a.y=blend(a.y,t.y,k);a.z=z
 // Smooth the contact point with the same delay as the world position.
 if(t.vault!=null&&!t.dead){
  const first=a.vault==null||t.vault<a.vault-.5
  a.grille=t.grille
  a.correos=t.correos
  a.vault=blend(first?0:a.vault,t.vault,k)
  a.ledge=blend(first?t.ledge:a.ledge,t.ledge,k)
  a.gap=blend(first?t.gap:a.gap,t.gap,k)
 }else if(a.vault!=null){
  a.vault=t.dead||replaying||a.vault>.99?null:blend(a.vault,1,k)
 }
 a.yaw+=Math.atan2(sin(delta),cos(delta))*k
 a.pitch=blend(a.pitch,t.pitch,k)
 a.group.position.set(x,a.y,z)
 const distance=hypot(x-p.x,z-p.z)
 a.group.visible=!t.vehicle&&distance<drawDistance
 if(!a.group.visible)return
 const sailing=t.pedal&&!t.dead
 const karting=t.karting&&!t.dead
 const seated=sailing||karting||t.barSeat!=null||t.boardSeat!=null
 if(a.kart&&!karting){
  a.kart.userData.dispose()
  a.kart=null
 }
 if(a.pedalo&&!sailing){
  removePedalo(a.pedalo)
  a.pedalo=null
 }
 if(a.gardenTool)a.gardenTool.visible=false
 const melee=!seated&&!t.dead&&!t.smoke&&a.vault==null&&(t.weapon==='knife'||!t.weapon&&a.strike?.weapon==='fists')
 if(a.smoking&&(!t.smoke||t.dead||seated))stopSmokingAvatar(a)
 const punch=t.boardSeat!=null&&boardPunch(p,t.boardSeat)
 const task=t.farmGesture?.action
 const chopping=(task==='chop'||task==='pickaxe'||task==='chainsaw')&&!t.dead&&serverTime-t.farmGesture.started<(task==='chainsaw'?SAW_MS:CHOP_MS)
 meleeGloves(a,distance<9&&(melee||chopping),punch)
 if(t.dead){
  poseHuntAvatar(a,time,null)
  return fallen(a,t,distance,dt)
 }
 a.fall=0
 a.posture=a.vault!=null?0:blend(a.posture,posture(t),k)
 if(a.posture<.001)a.posture=0
 // Turn just the legs when strafing. Reverse the stride for backpedalling.
 const forward=-dx*sin(a.yaw)-dz*cos(a.yaw),across=-dx*cos(a.yaw)+dz*sin(a.yaw)
 const direction=forward<-.12*travel?-1:1
 const angle=travel>.001?Math.atan2(across*direction,max(.001,Math.abs(forward))):0
 a.side=blend(a.side,angle,k*.65)
 a.speed=blend(a.speed,min(7,travel/max(.001,dt)),k*.58)
 a.kick=max(0,a.kick-6.1*dt)
 const level=a.posture
 const low=min(1,level),crawl=max(0,level-1),height=karting?1.19:sailing?1.64:seated?1.41:bodyHeight(a)
 // Al arrastrarse por una cuesta, inclinar el cuerpo alrededor de los
 // ojos y compensar el arma para conservar la dirección de disparo.
 a.slope=crawl?blend(a.slope??0,t.backSlope||0,k):0
 const incline=Math.atan(a.slope),offset=eyeHeight(a)*sin(incline)
 a.body.rotation.set(incline,a.yaw+PI,0,'YXZ')
 a.body.position.set(offset*sin(a.yaw),eyeHeight(a)*(1-cos(incline)),offset*cos(a.yaw))
 const jump=T.MathUtils.smoothstep(t.jump||0,.01,.46)
 a.mesh.boundingSphere.center.set(0,.92-.39*low-.3*crawl,-.18*low-.5*crawl)
 if(karting)remoteKart(a,time,dt)
 else if(sailing)remotePedaller(a,time,distance,sharedBoat)
 else a.body.userData.pose(0,0,0,{player:true,dt,time,speed:a.speed,distance,posture:level,
  meters:direction*travel,side:a.side,jump,vault:a.vault,gap:a.gap,ledge:a.ledge,grille:a.grille,correos:a.correos})
 const smoking=!seated&&t.smoke&&poseSmokingAvatar(a,serverTime,distance)
 const h=!t.dead&&!t.vehicle&&t.hunt
 const hunting=poseHuntAvatar(a,time,h?.animal,h?.mode,h?huntProgress(h,serverTime):0)
 const farming=!hunting&&!seated&&!smoking&&a.vault==null&&t.farmGesture&&tendField(a,t.farmGesture,serverTime)
 if(seated&&!sailing&&!karting)seatedCustomer(a,time,p,dt,punch)
 else if(!seated&&!smoking&&!farming&&!hunting)aimWeapon(a,t,level,crawl,incline,melee)
 a.carry.visible=!seated&&!t.smoke&&!farming&&!hunting&&(t.weapon!=='knife'||a.vault==null)
 a.uniform.visible=!t.bot&&!t.armor&&!t.avatarCode
 a.light.visible=t.armor>0&&!reinforced(t)
 a.heavy.visible=reinforced(t)
 a.shield.visible=t.shield>0||!!t.cinematic
 if(a.shield.visible){
  if(sailing)a.shield.position.set(a.body.position.x,height*.5,a.body.position.z)
  else a.shield.position.set(.56*crawl*sin(a.yaw),height*.5,.56*crawl*cos(a.yaw))
  a.shield.rotation.y=a.yaw
  a.shield.scale.set(1,.55*height,1+.81*crawl)
 }
 a.shadow.visible=!seated&&distance<42&&a.y-ground(x,z)<.36
 if(a.shadow.visible){
  const behind=.19*low+.48*crawl
  a.shadow.scale.set(.93,1.02+.28*low+1.38*crawl,1)
  a.shadow.rotation.set(-PI/2+incline,a.yaw,0,'YXZ')
  a.shadow.position.y=.069+behind*a.slope
  a.shadow.position.x=behind*sin(a.yaw)
  a.shadow.position.z=behind*cos(a.yaw)
 }
 if(replaying&&!focus){a.tag.visible=false;return}
 // El mapa de obstáculos considera maciza toda la parcela del Bar Nuevo.
 // Entre dos clientes del mismo salón basta la profundidad real del modelo.
 const guest=!replaying&&!t.team&&!t.bot&&insideBar(t)
 if(inBar!==guest||p.board?.visit&&p.board.queue.includes(p.boardSeat)){a.tag.visible=false;return}
 if(!guest&&time-a.lastCheck>.136&&(focus||distance<39)){
  a.lastCheck=time;a.occluded=false
  for(let i=.55;i<distance-.28;i+=.57){
   if(blocked(blend(p.x,x,i/distance),blend(p.z,z,i/distance),.008,true)){a.occluded=true;break}
  }
 }
 const mate=sailing&&!replaying&&p.fishing?.mate===t.id
 a.tag.visible=(focus||distance<38)&&(guest||!a.occluded)&&!p.hiddenNames?.includes(t.id)&&(!mate||p.fishing.phase==='boat')
 if(a.tag.visible){
  const data=a.tag.userData
  const speaking=!replaying&&p.barSpeakers?.has(t.id)
  // Solo generar la segunda textura la primera vez que hable este jugador.
  a.tag.material.map=speaking?(data.speaking??=plateTexture(t.name,t.team,true)):data.normal
  // Los dos pescadores están en el mismo punto lógico, a unos 4,5 m de la cámara.
  const size=(mate ? .215 : guest ? min(.64,.035+distance*.064) : focus ? .046+distance*.044 : min(.83,.066+distance*.033))/(p.zoom||1)
  a.tag.scale.set(size*a.tag.material.map.image.width/64,size,1)
  const stagger=sailing&&t.pedal.passenger&&!mate?size:0
  a.tag.position.set(sailing?a.body.position.x:0,height+.07+size*.58+stagger,sailing?a.body.position.z:0)
  if(guest)a.tag.position.y=min(a.tag.position.y,barFloor+barCeiling(t)-a.y-size*.5-.02)
  a.tag.material.opacity=focus?1:min(1,(38-distance)*.125)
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
 function template(item,team){
  const key=team?item+'-'+team:item
  if(!prototypes.has(key)){
   if(item==='armband'){
    const ring=new T.LatheGeometry([[-.041,.066],[-.036,.073],[-.026,.073],[-.023,.074],
     [.023,.075],[.026,.074],[.036,.074],[.041,.069]].map(([y,r])=>new T.Vector2(r,y)),20)
    const color=new T.Color(),position=ring.attributes.position,colors=[],stripe=teamColors[team]||amber
    for(let i=0;i<position.count;i++){
     color.set(Math.abs(position.getY(i))<.025?stripe:ash)
     colors.push(color.r,color.g,color.b)
    }
    ring.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    prototypes.set(key,new T.Mesh(ring,kitMaterial))
   }
   else if(item==='footprint'){
    const c=document.createElement('canvas')
    c.width=c.height=64
    const g=c.getContext('2d'),grad=g.createRadialGradient(32,32,1,32,32,32)
    grad.addColorStop(0,'rgba(40,26,13,.64)');grad.addColorStop(1,'rgba(40,26,13,0)')
    g.fillStyle=grad;g.fillRect(0,0,64,64)
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
    prototypes.set(key,new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})))
   }
   else if(item==='protection'){
    const protective=new T.Mesh(new T.SphereGeometry(1,16,12),
     new T.MeshBasicMaterial({color:0x55deff,transparent:true,depthWrite:false,opacity:.18,toneMapped:false}))
    protective.scale.set(.586,1.091,.592)
    prototypes.set(key,protective)
   }
   else prototypes.set(key,pickup(item))
  }
  return prototypes.get(key).clone()
 }
 function create(t){
  const group=new T.Group(),model=template(t.item),spin=new T.Group()
  const weapon=guns.has(t.item)||t.item==='knife'
  const color=weapon?amber:munitions.has(t.item)?0xff914a:t.item==='vest'||t.item==='plate'?cyan:mint
  const {solid,cone}=style(color)
  const ring=new T.Mesh(shadow,solid),wave=new T.Mesh(pulse,solid),marker=new T.Mesh(diamond,solid)
  ring.rotation.x=wave.rotation.x=-PI/2
  ring.position.y=.075;wave.position.y=.078
  if(!soft){
   const beam=new T.Mesh(alpha,cone)
   beam.position.y=.493
   group.add(beam)
  }
  if(weapon){
   model.rotation.y=-PI/2
   model.rotation.z=-.143
   model.scale.setScalar(t.item==='pistol'||t.item==='knife'?1.68:t.item==='smg'?1.18:.939)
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

export function createEntities(scene,soft=false,duel=false){
 const {template,create}=supplies(soft)
 const zone=perimeter(boundsFor(duel)),stage=new T.Group()
 const extensions=new Map()
 stage.name='Arena de Robledo'
 stage.add(zone)
 scene.add(stage)
 const actors=new Map(),active=new Set(),drops=new Map(),effects=[]
 let myId,time=0,replayVictim=null,snap=false,coins
 const streak=new T.CylinderGeometry(1,1,1,5,1,true)
 const ray=new T.MeshBasicMaterial({color:0xffe682,transparent:true,depthWrite:false,toneMapped:false,opacity:.91})
 const flash=new T.OctahedronGeometry(1),axis=new T.Vector3(0,1,0)

 function leave(id,a){
  stage.remove(a.group)
  a.kart?.userData.dispose()
  removePedalo(a.pedalo)
  // Solo las matrices de eslabones y virutas pertenecen a este jugador.
  a.tools?.get('chainsaw')?.traverse(part=>{if(part.isInstancedMesh)part.dispose()})
  ghost(a,false)
  // The mesh shares its geometry and atlas with other residents.
  a.body.userData.dispose()
  a.smoking?.dispose()
  a.tag.userData.normal.dispose()
  a.tag.userData.speaking?.dispose()
  a.tag.material.dispose()
  actors.delete(id)
 }
 function sync(players,loot,id,showSelf=false){
  myId=id
  stage.visible=true
  if(players){
   const replaying=replayVictim!==null
   active.clear()
   let passengers
   for(const t of players){
    if(t.id===myId&&!showSelf||!Number.isFinite(t.x+t.z+t.y))continue
    let a=actors.get(t.id)
    const focus=t.id===replayVictim
    // Reuse live rigs. A departed bystander needs no new avatar for a replay.
    if(replaying&&!focus&&!a)continue
    // Montar primero el casco del piloto aunque subiese antes a la sala
    // quien ocupa ahora el segundo asiento.
    if(t.pedal?.passenger)(passengers??=[]).push(t.id)
    else active.add(t.id)
    if(a&&(!replaying||focus)&&a.avatarCode!==t.avatarCode){
     leave(t.id,a)
     a=null
    }
    if(!a){
     a=avatar(t,soft,template,focus?'TÚ':t.name)
     actors.set(t.id,a)
     stage.add(a.group)
    }
    // Never blend the long displacement of a respawn through buildings.
    if(snap||a.target.vehicle!==t.vehicle||a.target.karting!==t.karting||a.target.pedal?.dock!==t.pedal?.dock||a.target.barSeat!==t.barSeat||a.target.boardSeat!==t.boardSeat||a.target.dead&&!t.dead||hypot(a.x-t.x,a.z-t.z)>7){
     Object.assign(a,{x:t.x,y:t.y,z:t.z,yaw:t.yaw,pitch:t.pitch,vault:t.vault,ledge:t.ledge,gap:t.gap,
      impact:null,rest:null,fall:t.dead?1:0,speed:0,side:0,kick:0,strike:null,lastCheck:-1,occluded:false,posture:posture(t)})
    }
    if(t.weapon!==a.weapon||t.weaponSkin!==a.weaponSkin){
     a.weapon=t.weapon
     a.weaponSkin=t.weaponSkin
     a.carry.clear()
     if(a.strike&&a.strike.weapon!==(t.weapon||'fists'))a.strike=null
     if(t.weapon==='knife'){
      const blade=knifeModel()
      blade.scale.setScalar(.001)
      a.carry.add(blade)
     }else if(guns.has(t.weapon)){
      const weapon=miniWeapon(t.weapon,t.weaponSkin)
      weapon.rotation.y=PI
      a.carry.add(weapon)
     }
    }
    if(t.cinematic)stopSmokingAvatar(a)
    ghost(a,!!t.cinematic)
    a.target=t
   }
   if(passengers)for(const id of passengers)active.add(id)
   snap=false
   for(const [key,a] of actors)if(!active.has(key)){
    // Keep the camera owner and the local player's rig hidden instead of
    // rebuilding their skinned meshes and custom outfit on every death.
    if(replaying||key===myId)a.group.visible=false
    else leave(key,a)
   }
  }
  if(loot){
   const available=new Set(),stacks=[]
   for(const t of loot){
    if(!Number.isFinite(t.x+t.y+t.z))continue
    if(t.item==='coin'){stacks.push(t);continue}
    available.add(t.id)
    let drop=drops.get(t.id)
    if(!drop||t.item!==drop.item){
     if(drop)drop.group.removeFromParent()
     drop=create(t)
     drops.set(t.id,drop)
    }else drop.group.position.set(t.x,t.y,t.z)
   }
   if(stacks.length)coins??=coinDrops(stage)
   coins?.sync(stacks)
   for(const [key,d] of drops)if(!available.has(key)){
    d.group.removeFromParent();drops.delete(key)
   }
  }
 }

 function replay(players,killerId,victimId){
  if(replayVictim===null){
   replayVictim=victimId
   snap=true
   while(effects.length)removeEffect(effects.length-1)
   for(const d of drops.values())d.group.removeFromParent()
   coins?.sync([])
  }
  sync(players,null,killerId)
 }
 function endReplay(){
  if(replayVictim===null)return
  while(effects.length)removeEffect(effects.length-1)
  myId=replayVictim
  replayVictim=null
  snap=true
 }

 function shot(event){
  const {id,x,y,z,endX,endY,endZ}=event
  const a=actors.get(id)
  if(ITEMS[event.weapon]?.type==='melee'){
   if(a)a.strike={weapon:event.weapon,left:event.left,kill:event.kill,age:0}
   return
  }
  if(!Number.isFinite(x+y+z+endX+endY+endZ))return
  const from=new T.Vector3(x,y,z),to=new T.Vector3(endX,endY,endZ)
  const dir=to.clone().sub(from)
  const len=dir.length()
  if(len<.1)return
  dir.normalize()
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
 function update(dt,p,cinematic=false,serverTime=Date.now()){
  stage.visible=!cinematic
  dt=min(.32,max(0,dt))
  time+=dt
  const extended=!duel&&p.harinaRoute
  if(extended&&!extensions.has(extended)){
   const south=perimeter(boundsFor(false,extended),true)
   extensions.set(extended,south)
   stage.add(south)
  }
  const border=extensions.get(extended)??zone
  zone.visible=border===zone
  // El agua delimita los puestos. Que la cuadrícula no tape el aparejo.
  for(const [route,grid] of extensions)grid.visible=border===grid&&(route!=='river'||p.x> -666||p.z<1730)
  border.material.uniforms.time.value=time
  const replaying=replayVictim!==null
  const inBar=!replaying&&!duel&&insideBar(p)
  for(const id of active){
   const a=actors.get(id)
   // En los planos de la mesa también se ocupa la silla del jugador local.
   // El último puñetazo todavía se ve en primera persona.
   if(id===myId&&!replaying&&!(p.boardNow>=p.board?.visit?.at&&p.boardNow<p.board.visit.until)){
    a.group.visible=false
    continue
   }
   const pedal=a.target.pedal
   let shared
   if(pedal?.mate){
    if(!replaying&&p.fishing?.mate===id)shared=p.lakeBoat
    else if(pedal.passenger&&active.has(pedal.mate)){
     const pilot=actors.get(pedal.mate)
     if(pilot.target.pedal?.mate===id&&pilot.group.visible)shared=pilot.pedalo
    }
   }
   animate(a,dt,p,time,replaying,id===replayVictim,serverTime,inBar,shared)
  }
  const far=soft?42:66
  if(!replaying)coins?.update(time,p,far)
  if(!replaying)for(const d of drops.values()){
   const pos=d.group.position
   const distance=(p.x-pos.x)**2+(p.z-pos.z)**2
   // Three.js actualiza las matrices incluso con visible=false. Conserva
   // el modelo para la vuelta, pero fuera de la escena mientras esté lejos.
   if(distance>=far*far){
    if(d.group.parent)d.group.removeFromParent()
    continue
   }
   if(!d.group.parent)stage.add(d.group)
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
  endReplay()
  active.clear()
  for(const [id,a] of actors)leave(id,a)
  for(const d of drops.values())d.group.removeFromParent()
  drops.clear()
  coins?.sync([])
  while(effects.length)removeEffect(effects.length-1)
  stage.visible=false
 }
 return {sync,update,shot,replay,endReplay,clear}
}
