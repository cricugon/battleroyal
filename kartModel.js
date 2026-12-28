import * as T from 'three'
import {machineParts} from './machineParts.js'
import {installed} from './shared/kartParts.js'

// Frente en -Z. Las medidas corresponden al kart de la simulación.
export const kartEye={x:0,y:.98,z:.39}
const {PI,sin,cos}=Math
const black=0x141923,rubber=0x1e222b,silver=0xabb7c4,dark=0x30374a,white=0xf5f4ed,bolt=0x748098
const clamp=T.MathUtils.clamp
const hex=c=>'#'+c.toString(16).padStart(6,'0')
function solid(group,batch){
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.55})
 const obj=new T.Mesh(batch.join(),material)
 obj.castShadow=obj.receiveShadow=true
 group.add(obj)
 return obj
}
function groupAt(parent,x,y,z){
 const g=new T.Group()
 g.position.set(x,y,z)
 parent.add(g)
 return g
}
function oval(batch,c,x,y,z,sx,sy,sz){
 batch.part(new T.SphereGeometry(1,12,8).scale(sx,sy,sz),c,x,y,z)
}
function arc(batch,color,x,y,z,r,w,start=0,length=PI*2){
 batch.part(new T.TorusGeometry(r,w,8,Math.max(8,Math.ceil(length*5)),length).rotateZ(start),color,x,y,z)
}

// Matrices y filetes se pintan una vez. No hay texturas externas ni
// rasterizado continuo al conducir. Las pruebas sin DOM usan sólo la malla.
function sticker(parent,text,w,h,x,y,z,yaw,tilt,fg,bg){
 if(typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 canvas.width=384
 canvas.height=Math.round(384*h/w)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=hex(bg)
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.font='italic 1000 '+Math.round(canvas.height*.86)+'px Arial, sans-serif'
 ctx.textAlign='center'
 ctx.fillStyle=hex(fg)
 ctx.fillText(text,188,canvas.height*.8,354)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.45}))
 mesh.position.set(x,y,z)
 mesh.rotation.set(tilt,yaw,0,'YXZ')
 parent.add(mesh)
}
function wheels(parent,part){
 const tire=part('tire').variant,rim=part('rim'),accent=part('accent').color
 const assemblies=[]
 for(const side of [-1,1])for(const front of [true,false]){
  const batch=machineParts(),{part:shape,rod}=batch
  const r=front?.14:.155,w=front?.168:tire===4?.266:.225
  const center=groupAt(parent,side*(front?.55:.70-w/2),r,front?-.52:.585)
  // Superficie de rodadura con hombros redondeados y garganta interior.
  const contour=[[.083,-w*.46],[r-.025,-w*.5],[r-.007,-w*.45],[r,-w*.34],[r,w*.34],
   [r-.007,w*.45],[r-.025,w*.5],[.083,w*.46],[.083,-w*.46]].map(p=>new T.Vector2(...p))
  shape(new T.LatheGeometry(contour,32).rotateZ(PI/2),rubber,0,0,0)
  for(const s of [-1,1]){
   const line=tire===1?0xe9594d:tire===2?white:tire===3?0x50c2ff:tire===4?0x89d25d:accent
   shape(new T.TorusGeometry(r-.036,.003,5,32).rotateY(PI/2),line,s*w*.49,0,0)
   if(tire!==1)shape(new T.TorusGeometry(r,.0025,4,32).rotateY(PI/2),0x11151c,s*w*.17,0,0)
  }
  rod(black,-w*.45,0,0,w*.45,0,0,.087,24)
  const face=side*w*.48
  shape(new T.TorusGeometry(.081,.008,8,28).rotateY(PI/2),rim.color,face,0,0)
  for(let i=0;i<rim.spokes;i++){
   const a=i*PI*2/rim.spokes
   rod(rim.color,face,0,0,face,.08*sin(a),.08*cos(a),.012,5)
  }
  rod(bolt,face,0,0,face+side*.012,0,0,.029,12)
  rod(black,face+side*.012,0,0,face+side*.019,0,0,.016,6)
  assemblies.push({center,mesh:solid(center,batch),r,front})
 }
 return assemblies
}
function powerUnit(b,part){
 const {rod,box,part:shape}=b
 const engine=part('engine').variant,brakes=part('brakes').variant
 rod(silver,-.56,.155,.585,.56,.155,.585,.022)
 // Disco, pinza y corona de transmisión.
 const disk=.115+.004*brakes
 rod(bolt,-.21,.155,.585,-.195,.155,.585,disk,24)
 if(brakes>=2)for(let i=0;i<16;i++){
  const y=.155+(disk-.017)*sin(i*PI/8),z=.585+(disk-.017)*cos(i*PI/8)
  rod(black,-.211,y,z,-.194,y,z,.004,6)
 }
 box(brakes?0xf2452e:black,-.2,.23,.616,.065,.059,.11,.015)
 const teeth=[80,88,74,71][part('ratio').variant]
 rod(0xe59d37,.219,.155,.585,.231,.155,.585,.087*teeth/80,24)
 box(black,.228,.245,.453,.062,.032,.36,.009)
 box(silver,.36,.239,.39,.2,.16,.223,.026)
 for(let i=0;i<6;i++)box(i%2?dark:bolt,.351,.338+.022*i,.397,engine===1?.193:.169,.018,engine===1?.197:.165,.005)
 box(engine===4?0xff3f29:black,.352,.467,.4,.169,.047,.165,.01)
 rod(silver,.351,.468,.4,.351,.51,.4,.013)
 rod(0xa6b2be,.44,.255,.38,.483,.255,.38,.095,22)
 if(engine===3)rod(0xe59d37,.483,.255,.38,.495,.255,.38,.034,20)
 shape(new T.TorusGeometry(.076,.009,7,24).rotateY(PI/2),black,.483,.255,.38)
 for(let i=0;i<10;i++){
  const a=i*PI/5
  rod(dark,.487,.255+.03*sin(a),.38+.03*cos(a),.487,.255+.067*sin(a+.3),.38+.067*cos(a+.3),.006)
 }
 rod(dark,.311,.38,.485,.278,.405,.702,.031)
 rod(bolt,.28,.405,.7,.13,.402,.728,.032)
 rod(engine===2?0xa9d2fa:dark,-.322,.402,.728,.158,.402,.728,engine===2?.067:.053,16)
 rod(black,-.366,.402,.728,-.318,.402,.728,.036,12)
 for(const x of [-.25,.1])rod(silver,x,.402,.728,x+.016,.402,.728,.056,16)
 box(0xeae3bf,-.35,.299,.482,.149,.22,.21,.03)
 rod(black,-.35,.404,.485,-.35,.443,.485,.033,14)
}
function body(parent,part){
 const batch=machineParts(),{box,rod}=batch
 const paint=part('paint').color,accent=part('accent').color,pattern=part('livery').variant
 const bars=part('side').variant,wing=part('wing').variant,nose=part('nose').variant
 const number=part('plate').number
 const ink=new T.Color(accent).getHSL({}).l<.39?white:black
 box(black,0,.091,0,.835,.051,1.42,.022)
 for(const s of [-1,1]){
  rod(paint,.326*s,.125,.67,.255*s,.125,-.643,.023)
  rod(bolt,.29*s,.148,-.32,.56*s,.144,-.52,.012)
  rod(black,.23*s,.13,-.588,.56*s,.145,-.52,.026)
  rod(silver,.056*s,.126,-.47,.155*s,.466,-.16,.009)
  box(black,.31*s,.15,.046,.73*.5,.087,.57,.035)
  rod(black,.383*s,.102,.755,.381*s,.327,.43,.017)
  // Pontones y barras laterales.
  if(bars===1){
   for(const y of [.139,.264]){
    rod(silver,.343*s,y,-.273,.6*s,y,-.185,.015)
    rod(silver,.6*s,y,-.185,.6*s,y,.294,.015)
    rod(silver,.6*s,y,.294,.337*s,y,.352,.015)
   }
   for(const z of [-.185,.294])rod(paint,.6*s,.139,z,.6*s,.264,z,.015)
   box(paint,.584*s,.198,.056,.025,.113,.239,.009)
   sticker(parent,number,.129,.091,.598*s,.199,.056,s*PI/2,0,ink,accent)
  }else{
   const h=bars===2?.247:bars===3?.154:.208
   const c=bars===3?dark:paint
   box(black,.48*s,.116,.031,.353,.069,.657,.024)
   box(c,.493*s,.13+h/2,.029,.308,h,.65,.052)
   box(accent,.493*s,.129+h,.03,.245,.008,.503,.004)
   box(black,.493*s,.131+h,.03,.19,.012,.489,.005)
   for(let i=0;i<4;i++)box(bolt,.493*s,.14+h,.04+i*.041,.12,.012,.009,.003)
   sticker(parent,number,.156,.095,.649*s,.13+h/2,.171,s*PI/2,0,ink,accent)
   if(pattern===2){
    for(let i=0;i<6;i++)for(let j=0;j<2;j++)box((j+i)%2?white:black,.648*s,.107+h/2+.052*j,-.199+i*.052,.004,.052,.052)
   }else if(pattern!==4){
    for(let i=0;i<(pattern===0?1:pattern===1?2:4);i++){
     box(accent,.648*s,.13+h/2,-.18+i*.06,.005,.126,pattern===0?.146:.033,0,pattern===1?0:.45)
    }
   }
   if(bars===2)rod(silver,.666*s,.125,-.235,.666*s,.125,.285,.017)
  }
 }
 powerUnit(batch,part)
 // Baquet acolchado, apoyos y costuras.
 box(rubber,0,.176,.283,.43,.131,.399,.062)
 box(black,0,.395,.499,.409,.463,.112,.055,.274)
 box(dark,0,.401,.463,.357,.414,.086,.04,.274)
 for(const s of [-1,1]){
  box(black,.192*s,.338,.417,.071,.396,.193,.025,.287)
  rod(accent,.184*s,.182,.276,.19*s,.503,.366,.007)
 }
 rod(black,-.44,.14,.822,.44,.14,.822,.042)
 box(paint,0,.239,.815,.93,.136,.099,.037)
 sticker(parent,'GARCÍA  GONZÁLEZ',.509,.074,0,.24,.867,0,0,white,black)
 if(wing){
  const y=[0,.525,.649,.718][wing]
  for(const s of [-1,1]){
   rod(bolt,.28*s,.223,.794,.28*s,y,.763,.019)
   box(paint,.522*s,y,.757,.021,wing===3?.201:.109,.212,.009)
   if(wing===3)box(accent,.522*s,y+.093,.757,.024,.016,.208)
  }
  box(black,0,y,.76,1.04,.034,.177,.015,-.15)
  box(accent,0,y+.016,.844,1.037,.031,.017,.007)
  if(wing===3)box(accent,0,y+.07,.762,1.04,.029,.135,.009,-.15)
 }
 // El morro se apoya en el puente del eje delantero.
 box(black,0,.099,-.786,1.16,.089,.186,.042)
 box(paint,0,.185,-.783,1.168,.171,.218,.069)
 for(const s of [-1,1]){
  box(black,.462*s,.185,-.89,.144,.069,.013,.006)
  if(pattern!==4){
   box(accent,.326*s,.185,-.894,.073,.135,.008)
   box(accent,.326*s,.273,-.776,.073,.008,.131)
  }
  if(nose===1)rod(silver,.032*s,.123,-.905,.566*s,.123,-.905,.019)
  if(nose===3)for(const y of [.136,.208])box(dark,s*.507,y,-.877,.187,.021,.106,.009,.15)
 }
 for(let i=-3;i<=3;i++)box(black,i*.054,.155,-.893,.032,.074,.009,.003)
 if(nose===2)box(accent,0,.11,-.878,1.15,.027,.093,.011)
 const tilt=-.695
 box(paint,0,.347,-.506,.342,.102,.59,.049,tilt)
 box(accent,0,.391,-.541,.263,.022,.392,.009,tilt)
 sticker(parent,number,.237,.263,0,.403,-.552,PI,-PI/2-tilt,ink,accent)
 rod(dark,0,.155,-.436,0,.562,-.188,.021)
 solid(parent,batch)
}

function controls(parent,part,cockpit){
 const mount=groupAt(parent,0,.557,-.174)
 mount.rotation.x=-.5
 const wheel=groupAt(mount,0,0,0),b=machineParts(),{box,rod}=b
 const accent=part('accent').color,paint=part('paint').color
 const style=part('wheel').variant,r=style===3?.129:style===1?.161:.146
 arc(b,style===1?dark:black,0,0,0,r,.017,style===2?PI*.81:0,style===2?PI*1.38:PI*2)
 if(style!==2)arc(b,accent,0,0,0,r,.018,PI*.47,.06*PI)
 for(const s of [-1,1]){
  rod(bolt,0,-.013,0,(r-.004)*s,.007,0,.023,6)
  arc(b,accent,0,0,0,r,.018,(s===1?0:PI)-.18,.36)
  rod(black,.07*s,0,.018,.07*s,0,.033,.014,14)
  rod(s===1?0x49db93:0xff4352,.07*s,0,.033,.07*s,0,.038,.0095,12)
 }
 rod(bolt,0,0,0,0,-r,0,.02,6)
 rod(black,0,0,-.056,0,0,.029,.045,24)
 rod(accent,0,0,.03,0,0,.033,.036,24)
 rod(black,0,0,.033,0,0,.034,.029,24)
 sticker(wheel,'GG',.046,.029,0,0,.035,0,0,white,black)
 for(let i=0;i<6;i++)rod(silver,.04*sin(i*PI/3),.04*cos(i*PI/3),.029,.04*sin(i*PI/3),.04*cos(i*PI/3),.032,.0035,6)
 box(black,0,.066,.002,.131,.052,.045,.009)
 box(dark,0,.064,.025,.113,.029,.005)
 solid(wheel,b)
 // Todas las luces forman una sola malla. El corte en la geometría mueve
 // la barra sin volver a crear material ni texturas en cada fotograma.
 let leds
 if(cockpit){
  for(let i=0;i<11;i++)box(i<6?0x74f4c4:i<9?0xffc539:0xff5055,(i-5)*.009,.063,.029,.006,.015,.004)
  const strip=solid(wheel,b).geometry,step=strip.attributes.position.count/11
  leds=level=>strip.setDrawRange(0,step*(1+Math.round(clamp(level,0,1)*10)))
 }
 const arms=[]
 if(cockpit)for(const s of [-1,1]){
  const glove=machineParts(),g=glove.box
  // Dedos plegados por detrás del aro. El pulgar abraza cada radio.
  oval(glove,black,r*s,.014,.025,.039,.061,.041)
  g(paint,(r+.005)*s,.017,.05,.058,.081,.027,.012)
  for(let i=0;i<4;i++){
   const h=.053-i*.02
   g(dark,(r+.017)*s,h,.002,.039,.019,.053,.009)
   g(black,(r-.001)*s,h,-.024,.043,.018,.023,.009)
   g(white,(r+.022)*s,h,.032,.022,.013,.012,.005)
  }
  glove.rod(black,(r-.011)*s,.012,.039,(r-.043)*s,.041,.017,.018)
  g(white,r*s,.027,.066,.048,.009,.004,0,.1)
  g(accent,r*s,-.021,.061,.06,.008,.004)
  glove.rod(black,r*s,-.019,.051,(r+.02)*s,-.041,.103,.039,16)
  oval(glove,black,(r+.019)*s,-.04,.102,.039,.039,.039)
  glove.rod(accent,(r+.017)*s,-.036,.09,(r+.023)*s,-.04,.104,.043,16)
  solid(wheel,glove)
  const arm=machineParts()
  arm.part(new T.CylinderGeometry(.036,.054,1,14),dark,0,.5,0)
  for(const [color,y,len,rad] of [[black,.82,.16,.0415],[paint,.735,.046,.043],[white,.689,.022,.044]]){
   arm.rod(color,0,y,0,0,y+len,0,rad,12)
  }
  const sleeve=solid(parent,arm)
  arms.push({s,sleeve,wrist:new T.Vector3((r+.019)*s,-.04,.1)})
  const legs=machineParts()
  legs.rod(black,s*.108,.227,.28,s*.169,.31,-.099,.082,12)
  legs.rod(dark,s*.168,.309,-.099,s*.187,.134,-.43,.063,12)
  oval(legs,black,s*.169,.302,-.091,.084,.085,.081)
  solid(parent,legs)
 }
 const v=new T.Vector3(),up=new T.Vector3(0,1,0)
 mount.updateMatrix()
 return (steer,level)=>{
  leds?.(level)
  wheel.rotation.z=-steer*1.11
  wheel.updateMatrix()
  for(const {s,sleeve,wrist} of arms){
   // La muñeca pertenece al volante. Calculamos después la manga desde
   // el codo al puño en coordenadas del kart, también al mirar al costado.
   v.copy(wrist).applyMatrix4(wheel.matrix).applyMatrix4(mount.matrix)
   sleeve.position.set(.273*s,.38+(v.y-.55)*.34,.234-(v.y-.55)*.12)
   v.sub(sleeve.position)
   sleeve.scale.y=v.length()
   sleeve.quaternion.setFromUnitVectors(up,v.normalize())
  }
 }
}

export function kartModel(equipped={},cockpit=false){
 const root=new T.Group(),part=slot=>installed(equipped,slot)
 root.name='Kart GG'
 body(root,part)
 const assemblies=wheels(root,part),turn=controls(root,part,cockpit)
 root.userData.update=(steer=0,deltaMeters=0,speedFraction=0)=>{
  steer=clamp(steer,-1,1)
  turn(steer,speedFraction)
  for(const {front,mesh,center,r} of assemblies){
   if(front)center.rotation.y=-steer*.47
   mesh.rotation.x=(mesh.rotation.x-deltaMeters/r)%(2*PI)
  }
 }
 root.userData.dispose=()=>{
  root.removeFromParent()
  root.traverse(o=>{
   if(!o.isMesh)return
   o.material.map?.dispose()
   o.material.dispose()
   o.geometry.dispose()
  })
 }
 root.userData.update()
 return root
}
