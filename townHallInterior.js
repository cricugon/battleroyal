import * as T from 'three'
import {canvas,texture,materials} from './geometry.js'
import {prng} from './world.js'
import {shopFixtures} from './superDecor.js'
import {makeAvatar} from './online/avatarModel.js'
import {hallPoint,hallLocal,hallDoorHalf,hallDoorHeight,hallDoor,hallHeight} from './shared/townHall.js'
import {plots,vegaEnd,vegaEntry,cellSize} from './shared/vega.js'

const {PI,sin,cos,abs}=Math
const oak=0xb97742,walnut=0x774229,ink=0x25383c,brass=0xc5934b,paper=0xfffaeb
const plaster=0xfff8ea,stone=0xc8beae,teal=0x467671,white=0xffffff
const entrance=hallPoint(0,0),wood=69
// El ala de Secretaría continúa detrás de la caja de la escalera.
const lobbyBack=-4.95,officeBack=-9.15,officeCenter=4.02
const rearDesk={x:3.18,z:-6.48}

// Láminas de corcho, impresos, rótulos de las puertas y vetas para los muebles.
// La lámina central se dibuja a partir del mismo plano que usa la compraventa.
function finishes(showPlots){
 const rng=prng(1387),uv=[]
 const map=texture(canvas(1024,1024,g=>{
  function tile(id,x,y,w,h,paint,draw){
   uv[id]=[(x+2)/1024,(y+2)/1024,(x+w-2)/1024,(y+h-2)/1024]
   g.save();g.translate(x,y)
   g.beginPath();g.rect(0,0,w,h);g.clip()
   g.fillStyle=paint;g.fillRect(0,0,w,h)
   draw?.(w,h)
   g.restore()
  }
  function text(words,x,y,size,fill='#224947',font='Arial'){
   g.fillStyle=fill;g.textAlign='center';g.textBaseline='middle'
   g.font='bold '+size+'px '+font;g.fillText(words,x,y)
  }
  tile(71,960,960,64,64,'white')
  tile(wood,0,640,384,384,'#fcf3dd',()=>{
   for(let i=0;i<800;i++){
    g.fillStyle=i%2?'#59210017':'#a45b1014'
    g.fillRect(rng()*444-60,rng()*384,rng()*210,rng()*3)
   }
  })
  tile(1,0,0,1024,640,'#b17f4b',(w,h)=>{
   for(let i=0;i<65000;i++){
    g.fillStyle=i%2?'#3e12002e':'#ffeba538'
    g.fillRect(w*rng(),h*rng(),1+rng()*3,1+rng()*3)
   }
   function sheet(x,y,w,h,angle,background,draw){
    g.save();g.translate(x,y);g.rotate(angle)
    g.shadowColor='#50231196';g.shadowBlur=6;g.shadowOffsetY=5
    g.fillStyle=background;g.fillRect(0,0,w,h);g.shadowColor='transparent'
    draw()
    g.fillStyle='#be4134';g.beginPath();g.arc(w/2,10,6,0,PI*2);g.fill()
    g.restore()
   }
   sheet(27,23,970,92,0,'#1d4d47',()=>{
    text('AYUNTAMIENTO DE ROBLEDO',485,27,19,'#ecce8e')
    text(showPlots?'Huertas de la Vega':'Tablón municipal',485,62,47,'#ffffed','Georgia')
   })
   sheet(195,142,636,293,-.014,'#fffae5',()=>{
    if(!showPlots){
     text('ATENCIÓN AL PÚBLICO',318,68,34)
     g.fillStyle='#b69262';g.fillRect(85,106,466,3)
     text('Registro de documentos',318,158,29,'#87512b','Georgia')
     text('Solicitudes y certificados',318,213,29,'#87512b','Georgia')
     return
    }
    text('CAMINO DE LA VEGA',316,36,19)
    g.fillStyle='#b69262';g.fillRect(20,54,596,10)
    const scale=592/(vegaEntry.z-vegaEnd)
    for(const plot of plots){
     g.beginPath()
     for(const [x,z] of plot.outline)g.lineTo(20+(vegaEntry.z-plot.z-z*cellSize)*scale,78+(plot.cols-x)*3.4)
     g.closePath()
    g.fillStyle=['#a0b66c','#e4bf70','#d69263','#83b798'][Number(plot.id.slice(1))%4]
     g.fill();g.strokeStyle='#7e683f';g.stroke()
    }
    g.strokeStyle='#5eabbd';g.lineWidth=15;g.beginPath()
    for(let i=0;i<=60;i++)g.lineTo(16+10*i,218+8*sin(i*.28))
    g.stroke();text('Río El Cubillo',316,258,23)
   })
   sheet(218,468,594,138,.016,'#fef9dd',()=>{
    text(showPlots?'PARCELAS EN VENTA':'SECRETARÍA',297,54,39)
    text(showPlots?'Consulta aquí el plano y los precios':'Información municipal',297,99,26,'#87512b')
   })
   for(let i=0;i<4;i++)sheet(i<2?32:856,i%2?389:150,138,206,rng()*.08-.04,i===2?'#f7dca8':'#fffbea',()=>{
    text(['BANDO','REGISTRO',showPlots?'RIEGOS':'ACTAS','EDICTO'][i],69,34,19)
    for(let j=0;j<14;j++){
     g.fillStyle='#66513c84'
     g.fillRect(16,54+j*8,105-rng()*26,3)
    }
    g.lineWidth=2;g.strokeStyle='#425184ae';g.beginPath();g.arc(92,161,22,0,2*PI);g.stroke()
   })
  })
  for(const [i,title] of ['SECRETARÍA',showPlots?'HUERTAS  →':'REGISTRO  →','SOLO PERSONAL','ADMINISTRACIÓN','SALIDA','ALCALDÍA'].entries()){
   tile(i+2,384,640+i*64,352,64,i===4?'#238361':'#215551',(w,h)=>{
    g.strokeStyle='#e2c481';g.lineWidth=2;g.strokeRect(7,7,w-14,h-14)
    text(title,w/2,h/2+2,30,'#fff6dd')
   })
  }
  tile(8,736,640,288,256,'#f8f2e6',()=>{
   g.fillStyle='#2e5656';g.fillRect(0,0,288,37)
   text('REGISTRO',144,20,19,'#fff9dd')
   for(let j=0;j<8;j++){
    g.fillStyle=j%2?'#cee2df':'#f8ead2';g.fillRect(9,43+j*25,270,24)
    g.fillStyle='#295f6a90';g.fillRect(17,53+j*25,130+rng()*50,5)
   }
  })
  tile(67,736,896,128,128,'#0000',()=>{
   const shadow=g.createRadialGradient(64,64,12,64,64,62)
   shadow.addColorStop(0,'#30160bc3');shadow.addColorStop(1,'#30160b00')
   g.fillStyle=shadow;g.fillRect(0,0,128,128)
  })
  // Lámina del pueblo en la pared lateral del despacho.
  tile(9,864,896,160,64,'#b3d2d3',()=>{
   g.fillStyle='#ffedb9';g.beginPath();g.arc(120,18,10,0,2*PI);g.fill()
   for(const [i,tone] of ['#789791','#476957','#bc9a52'].entries()){
    g.fillStyle=tone
    for(let x=0;x<160;x++)g.fillRect(x,25+i*9+6*cos(x*.065+i*3),1,50)
   }
   for(let i=0;i<20;i++){
    const x=17+rng()*112,y=30+rng()*11,h=i===19?23:7
    g.fillStyle='#fff1cc';g.fillRect(x,y+7-h,9,h)
    g.fillStyle='#a04b32';g.fillRect(x-1,y+5-h,11,3)
    g.fillStyle='#533932';g.fillRect(x+3,y+10-h,2,3)
   }
   text('R O B L E D O',80,55,8,'#fff8df','Georgia')
  })
 }),false)
 map.flipY=false
 return {map,uv}
}

function rooms(frame){
 const {box,shadow}=frame(0,0)
 // Pavimento de terrazo con cenefa verde, zócalos de madera y luz cálida.
 box(2.35,-.054,-2.535,7.78,.10,4.83,0x948778)
 const depth=lobbyBack-officeBack,mid=(lobbyBack+officeBack)/2
 box(officeCenter,-.054,mid,4.40,.10,depth,0x948778)
 for(let row=0;row<15;row++)for(let col=row<8?0:5;col<13;col++){
  const border=row===6||col===0||col===12||row===13
  box(-1.20+col*.6,-.012,-.48-row*.6,.595,.024,.595,border?0x90a7a1:(row+col)%2?0xeee3d2:0xf9eedf)
 }
 box(0,-.013,-.092,1.56,.026,.23,stone)
 box(2.35,hallHeight+.05,-2.465,7.9,.1,4.97,white)
 box(officeCenter,hallHeight+.05,mid,4.46,.1,depth,white)
 for(const x of [0,2.95,5.37])for(const z of [-1.60,-3.94,-6.27,-8.22]){
  if(x===0&&z<lobbyBack)continue
  box(x,2.925,z,.98,.066,.36,0xb7af9f)
  box(x,2.89,z,.92,.035,.311,white)
 }
 function wall(x,z,dir,length){
  const w=frame(x,z,dir)
  w.box(0,1.47,-.061,length,3.01,.12,plaster)
  w.box(0,.40,.009,length,.8,.02,0xc0d1c5)
  for(const y of [.06,.81])w.box(0,y,.024,length,y===.06?.12:.05,.048,walnut,wood)
  w.box(0,2.89,.025,length,.11,.08,0xebd8bf)
  return w
 }
 const left=wall(-1.50,-2.56,PI/2,4.8)
 wall(6.20,(officeBack-.16)/2,-PI/2,-officeBack-.16)
 const right=frame(6.20,-2.56,-PI/2)
 wall(.15,lobbyBack,0,3.4)
 wall(1.84,mid,PI/2,depth)
 wall(officeCenter,officeBack,0,4.40)
 const print=frame(6.20,-6.29,-PI/2)
 print.box(0,1.78,.036,1.78,.87,.07,walnut,wood)
 print.box(0,1.78,.073,1.71,.80,.012,paper)
 print.card(0,1.78,.081,1.56,.60,white,9)
 wall(-1.145,-.18,PI,.74)
 wall(3.50,-.18,PI,5.45)
 box(0,2.62,-.13,1.59,.70,.1,plaster)
 frame(0,-.20,PI).card(0,2.59,.025,.78,.157,white,6)
 for(const [z,len] of [[-.485,.61],[-3.785,2.33]])wall(1.48,z,-PI/2,len)
 wall(1.67,-3.785,PI/2,2.33)
 box(1.57,2.62,-1.7,.18,.7,1.86,plaster)
 const door=frame(1.48,-1.705,-PI/2)
 for(const s of [-1,1])door.box(.915*s,1.145,-.08,.085,2.29,.24,walnut,wood)
 door.box(0,2.29,-.08,1.91,.083,.24,walnut,wood)
 door.card(0,2.575,.04,1.50,.27,white,5)
 function panel(f,x,width){
  f.box(x,1.12,.06,width,2.24,.078,oak,wood)
  for(const [y,h] of [[.54,.8],[1.60,.92]]){
   f.box(x,y,.108,width-.17,h,.025,walnut,wood)
   f.box(x,y,.128,width-.23,h-.05,.024,y>1?0xb6c4bd:oak,wood)
  }
  f.box(x+width*.33,1.03,.168,.17,.029,.048,brass)
 }
 panel(left,-.83,1.13)
 left.card(-.83,1.62,.15,.78,.16,white,7)
 panel(frame(2.49,-.74,PI),0,1.67)
 right.box(.86,1.56,.06,2.22,1.46,.11,walnut,wood)
 right.box(.86,1.56,.12,2.15,1.39,.025,brass)
 right.card(.86,1.56,.136,2.10,1.34,white,1)
 shadow(5.96,-1.67,.65,2.8)
 // Tramo ascendente real tras una barrera de latón y cordón rojo.
 for(let i=0;i<8;i++){
  const z=-3.27-i*.23,y=(i+1)*.178
  box(.01,y/2,z,2.96,y,.23,stone)
  box(.01,y,z+.016,2.98,.042,.256,paper)
  box(.01,y-.027,z+.14,2.98,.012,.014,0x715548)
 }
 for(const x of [-1.29,1.28]){
  frame(x,0,PI/2).bar(3.07,1.02,4.93,2.44,0,.075,walnut)
  for(const i of [0,2,4,6])box(x,.68+i*.178,-3.27-i*.23,.044,.99,.044,ink)
 }
 for(const x of [-1.11,1.1]){
  box(x,.49,-3.11,.053,.98,.053,brass)
  box(x,.05,-3.11,.24,.085,.24,ink)
 }
 const rail=frame(0,-3.11)
 for(const s of [-1,1])rail.bar(s*1.11,.95,0,.77,.007,.055,0xa22c32)
 rail.card(0,.77,.018,.80,.15,white,4)
 const end=frame(0,lobbyBack)
 end.card(0,2.26,.012,1.67,.32,white,3)
}

function office(frame,group){
 const {box,shadow}=frame(0,0)
 const shelf=frame(officeCenter,officeBack+.01)
 for(const x of [-1.72,1.72]){
  shelf.box(x,1.1,.18,.73,2.20,.36,walnut,wood)
  for(let i=0;i<5;i++){
   const y=.32+.38*i
   shelf.box(x,y,.36,.72,.035,.081,oak,wood)
   for(let j=0;j<7;j++){
    const u=x-.269+j*.091
    shelf.box(u,y+.17,.38,.081,.31,.05,[0x2d7771,0x355276,0xae533d,0xc8923d][(i+j)%4])
    shelf.box(u,y+.22,.409,.06,.11,.015,paper)
   }
  }
 }
 shelf.card(0,2.28,.018,1.33,.24,white,2)
 const crest=new T.Mesh(new T.PlaneGeometry(.384,.51),new T.MeshBasicMaterial({map:materials.shield.map,alphaTest:.5,toneMapped:false}))
 crest.position.set(officeCenter,1.78,officeBack+.04)
 group.add(crest)
 // Ficheros de cajonera bajo el escudo, impresos y sello en la barra.
 shelf.box(0,.61,.20,1.62,1.22,.39,0x446063)
 for(let row=0;row<4;row++)for(const x of [-.39,.39]){
  shelf.box(x,.18+row*.28,.409,.75,.262,.026,0x8fa6a1)
  shelf.box(x,.18+row*.28,.432,.17,.078,.018,ink)
  shelf.box(x,.18+row*.28,.445,.13,.048,.012,paper)
 }
 box(3.93,.493,-3.43,4.54,.972,.52,walnut,wood)
 for(let n=0;n<7;n++)box(2.016+n*.638,.514,-3.154,.58,.76,.045,oak,wood)
 box(3.93,.970,-3.42,4.57,.097,.68,oak,wood)
 box(3.93,.904,-3.129,4.54,.02,.036,brass)
 box(3.885,1.04,-3.35,.17,.045,.112,ink)
 box(3.885,1.075,-3.35,.126,.025,.089,walnut)
 box(3.885,1.117,-3.35,.042,.08,.043,walnut)
 box(3.885,1.161,-3.35,.087,.024,.079,walnut)
 shadow(3.93,-3.02,4.65,.48)
 // Impresos para los vecinos en el extremo libre del mostrador.
 box(2.74,1.028,-3.38,.35,.018,.29,teal)
 box(2.74,1.047,-3.38,.32,.022,.26,paper)
 box(2.74,1.059,-3.45,.24,.003,.022,teal)
 box(2.96,1.028,-3.38,.014,.014,.16,ink)
 // Mesa de trabajo de la administrativa, con dos cajoneras y faldón.
 const desk=frame(rearDesk.x,rearDesk.z)
 desk.shadow(0,0,2.46,1.31)
 desk.box(0,.98,0,2.12,.077,.79,oak,wood)
 desk.box(0,.66,.274,1.32,.56,.061,walnut,wood)
 for(const x of [-.79,.79]){
  desk.box(x,.48,0,.43,.93,.69,walnut,wood)
  for(let i=0;i<3;i++){
   desk.box(x,.205+i*.28,.35,.40,.26,.02,oak,wood)
   desk.box(x,.255+i*.28,.37,.12,.021,.027,brass)
  }
 }
 function workstation(x,z){
  const pc=frame(x-.554,z,PI)
  pc.box(0,1.047,0,.27,.046,.2,ink)
  pc.box(0,1.154,0,.052,.23,.053,ink)
  pc.box(0,1.389,0,.52,.33,.06,0x303036)
  pc.card(0,1.389,.031,.48,.29,white,8)
  pc.box(0,1.395,-.033,.062,.032,.006,0x9ca7a9)
  box(x,1.028,z-.059,.254,.014,.249,paper)
  for(let n=0;n<6;n++)box(x+.01,1.036,z-.12+n*.022,n===0?.104:.181,.002,.006,n===0?teal:0xcacbc8)
  box(x+.16,1.028,z-.02,.013,.012,.156,ink)
  for(let j=0;j<3;j++)box(x+.45,1.044+.051*j,z+.04,.29,.047,.36,[teal,paper,0xcf9456][j])
 }
 workstation(4.96,-3.43)
 workstation(rearDesk.x,rearDesk.z)
}

// Ajustes sólo en la copia del empleado. La geometría del jugador es compartida.
function staff(group,woman){
 const actor=makeAvatar({body:woman?1:0,skin:woman?0:1,hair:woman?7:4,hairColor:woman?4:0,outfit:woman?0:'municipal',glasses:3})
 const mesh=actor.children[0]
 mesh.castShadow=false
 actor.name=woman?'Administrativa municipal':'Antonio · Administrativo municipal'
 if(woman)actor.position.set(rearDesk.x,0,rearDesk.z-.61)
 else actor.position.set(4.97,0,-3.979)
 actor.scale.set(woman?.99:1.13,woman?.975:1.057,woman?.99:1.12)
 group.add(actor)
 if(woman){
  const {material}=mesh,before=material.onBeforeCompile
  material.customProgramCacheKey=()=>'administrativa'
  material.onBeforeCompile=(shader,renderer)=>{
   before(shader,renderer)
   shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    if(vCut.w<-.5 && vMapUv.x>.66667 && vMapUv.y<.28){
     float x=abs(vCut.x),y=vCut.y;
     float brow=y+.003*x*x+.48*sin(x*.37);
     float wrinkle=abs(mod(brow,8.)-4.);
     float fold=(1.-smoothstep(.1,1.+fwidth(brow),wrinkle))*smoothstep(105.,114.,brow)*(1.-smoothstep(129.,136.,brow));
     float bag=length(vec2((x-32.)*.5,y-78.));
     float eye=(1.-smoothstep(1.,4.,abs(bag-11.)))*(1.-smoothstep(67.,74.,y));
     float smile=(1.-smoothstep(.1,3.+fwidth(y),abs(x+.44*y-34.)))*smoothstep(3.,11.,y)*(1.-smoothstep(34.,42.,y));
     diffuseColor.rgb*=1.-(.19*fold+.21*eye+.23*smile)*smoothstep(65.,98.,vCut.z);
    }
   `)
  }
 }
 if(!woman){
  mesh.geometry=mesh.geometry.clone()
  const {position:p,cut}=mesh.geometry.attributes,k=mesh.skeleton.boneInverses[0].elements
  const step=T.MathUtils.smoothstep
  for(let i=0;i<p.count;i++){
   const x=(p.getX(i)*k[0]+k[12])*1000
   const y=(p.getY(i)*k[5]+k[13])*1000+895
   const z=(p.getZ(i)*k[10]+k[14])*1000
   const belly=cut.getX(i)>800?0:(1-step(abs(y-1094),44,390))*(1-step(abs(x),166,207))
   const nose=(1-step(abs(x),8,26))*(1-step(abs(y-1640),6,29))*step(z,114,136)
   p.setX(i,p.getX(i)+x*(.144*belly+.2*nose)/(k[0]*1000))
   p.setZ(i,p.getZ(i)+(belly*(84*step(z,-64,126)-10)+14*nose)/(k[10]*1000))
  }
 }
 const {pose,joints:b}=actor.userData
 return (t,x,z)=>{
  const turn=T.MathUtils.clamp(Math.atan2(x-actor.position.x,z-actor.position.z),-1.08,.94)
  const read=.5+.5*sin(t*.71)
  pose(0,0,0,{player:true,time:t,speed:0})
  actor.rotation.y=.17*turn
  b.Spine.rotateX(.059+.052*read)
  b.Spine2.rotateY(.123*turn)
  b.Head.rotateY(.51*turn*(1-read)-.26*read)
  b.Head.rotateX(.22*read+.027*cos(t*2))
  for(const s of ['L','R']){
   b[s+'_UpperArm'].rotateZ(s==='L'?-.11:.11)
   b[s+'_UpperArm'].rotateX(-.32-.09*read)
   b[s+'_Forearm'].rotateX(s==='R'?-.89-.097*cos(t*3):-.94)
   b[s+'_Hand'].rotateX(.072*sin(t*4))
  }
 }
}

let hall
export function installTownHall(scene){
 const group=new T.Group()
 group.position.set(entrance.x,entrance.y,entrance.z)
 group.rotation.y=entrance.yaw
 scene.add(group)
 const map=texture(canvas(256,640,g=>{
  g.fillStyle='#764327';g.fillRect(0,0,256,640)
  for(let x=0;x<256;x+=5){
   g.fillStyle=x%2?'#582f1e88':'#b7784444';g.fillRect(x,0,3,640)
  }
  for(let i=0;i<4;i++){
   const y=24+150*i
   g.fillStyle='#a06946';g.fillRect(21,y,214,140)
   g.fillStyle='#46251a';g.fillRect(27,y+4,202,130)
   g.fillStyle=i<2?'#9caeae':'#915230';g.fillRect(33,y+10,190,118)
  }
  g.fillStyle='#331c12';g.fillRect(4,279,12,131)
  g.fillStyle='#dfb168';g.fillRect(4,285,8,121)
 }),false)
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 const leaves=[-1,1].map(s=>{
  const leaf=new T.Mesh(new T.PlaneGeometry(hallDoorHalf+.006,hallDoorHeight+.004),material)
  leaf.position.set(s*hallDoorHalf/2,hallDoorHeight*.5,-.043)
  leaf.scale.x=s
  group.add(leaf)
  return leaf
 })
 hall={group,leaves,open:0,wait:0,clock:0}
}

export function updateTownHall(dt,player,others,duel=false,showPlots=true){
 const s=hall
 if(!s||!player)return
 const near=!duel&&(player.x-entrance.x)**2+(player.z-entrance.z)**2<18*18
 if(s.room)s.room.visible=near
 if(!near&&!s.open)return
 if(near&&!s.room){
  s.room=new T.Group()
  s.group.add(s.room)
  const {frame,finish}=shopFixtures(s.room,finishes(showPlots),'Ayuntamiento',(_,y,z)=>.99-.047*(y-1.56)**2-.009*Math.min(z*z,16))
  rooms(frame)
  office(frame,s.room)
  finish()
  s.woman=staff(s.room,true)
  s.man=staff(s.room,false)
 }
 const slide=hallDoor(s,dt,player,others,!near)
 for(const leaf of s.leaves)leaf.position.x=leaf.scale.x*(hallDoorHalf/2+.83*slide)
 if(near){
  const {x,z}=hallLocal(player)
  if(!slide&&z>=0)return
  s.clock+=dt
  s.woman(s.clock,x,z)
  s.man(s.clock+4,x,z)
 }
}
