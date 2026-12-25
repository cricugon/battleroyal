import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas,texture} from './geometry.js'
import {prng} from './world.js'
import {barPoint,barLocal,barUnlocked,insideBar,barTables as tables,barRight,boardX} from './shared/barNuevo.js'
import {buildBarCounter} from './barNuevoCounter.js'
import {createBarPeople} from './barNuevoPeople.js'
import {dressBarRoom} from './barNuevoDecor.js'
import {barEntrance} from './barEntrance.js'
import {createServings} from './barServings.js'
import {createBarBoard} from './barBoard.js'

const {PI,sin,cos}=Math

export function barInterior(scene){
 const door=barPoint(0,0),entrance=barEntrance(scene,door,interiorKit)
 let room,tick,serve,board,time=0
 return function update(view,dt,p){
  const near=Math.abs(view.x-door.x)<10&&Math.abs(view.z-door.z)<9&&Math.abs(view.y-door.y)<3
  const local=near&&barLocal(view)
  const open=entrance(local,near&&barUnlocked(p)&&!p.vehicle,dt)
  if(!open&&!insideBar(view)){
   if(room)room.visible=false
   return
  }
  if(!room){
   room=new T.Group()
   room.name='Bar Nuevo · salón principal'
   room.position.set(door.x,door.y,door.z)
   room.rotation.y=door.yaw
   const kit=interiorKit(room)
   shell(kit)
   dressBarRoom(kit,tables)
   kit.finish()
   buildBarCounter(room)
   tick=createBarPeople(room)
   serve=createServings(room,interiorKit)
   board=createBarBoard(room)
   for(const [x,z,power,color] of [[-.94,-3.42,5.7,0xffe6c6],[1.77,-4.9,4.2,0xffe5bf],[5.98,-6.96,2.1,0xffbf7c],[boardX,-3.01,5.2,0xffecd4]]){
    const bulb=new T.PointLight(color,power,5.2,2)
    bulb.position.set(x,2.68,z)
    room.add(bulb)
   }
   scene.add(room)
  }
  room.visible=true
  serve(p?.barOrders)
  board.update(p?.board,dt)
  tick(time+=dt,p?.barGuards,p?.barPanorama)
 }
}

// Dibujar los elementos fijos en lotes por acabado. Los marcos usan la
// horizontal de cada pared y profundidad positiva hacia el cliente.
function interiorKit(group){
 const batches=new Map(),rand=prng(3525)
 const solid=new T.MeshPhongMaterial({vertexColors:true,shininess:24,specular:0x171310})
 const glass=new T.MeshPhongMaterial({vertexColors:true,shininess:82,specular:0xffffff,
  transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
 function print(w,h,paint,translucent=false){
  return new T.MeshBasicMaterial({map:texture(canvas(w,h,paint),false),toneMapped:false,
   transparent:translucent,depthWrite:!translucent,side:T.DoubleSide,forceSinglePass:true})
 }
 function add(geo,paint,mat){
  if(!mat){
   mat=paint?.isMaterial?paint:solid
  }
  if(mat.vertexColors){
   const color=new T.Color(paint),rgb=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i)
   geo.setAttribute('color',new T.BufferAttribute(rgb,3))
  }
  if(!batches.has(mat))batches.set(mat,[])
  batches.get(mat).push(geo)
 }
 function frame(x=0,z=0,a=0){
  const c=cos(a),s=sin(a)
  function put(g,u,y,v,col,mat){
   add(g.translate(u,y,v).rotateY(a).translate(x,0,z),col,mat)
  }
  const box=(u,y,v,w,h,d,col,turn=0,mat)=>put(new T.BoxGeometry(w,h,d).rotateY(turn),u,y,v,col,mat)
  const panel=(u,y,v,w,h,m,tilt=0)=>put(new T.PlaneGeometry(w,h).rotateX(tilt),u,y,v,m)
  const cyl=(u,y,v,r,h,col,top=r,mat,n=16)=>put(new T.CylinderGeometry(top,r,h,n),u,y,v,col,mat)
  const ball=(u,y,v,w,h,d,col,mat)=>put(new T.SphereGeometry(1,w<.05?8:14,w<.05?5:10).scale(w,h,d),u,y,v,col,mat)
  function rod(u,y,v,U,Y,V,r,col){
   const direction=new T.Vector3(U-u,Y-y,V-v)
   const g=new T.CylinderGeometry(r,r,direction.length(),8)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()))
   put(g,(u+U)/2,(y+Y)/2,(v+V)/2,col)
  }
  return {box,panel,cyl,ball,rod}
 }
 function finish(){
  for(const [mat,parts] of batches){
   const geo=mergeGeometries(parts)
   group.add(new T.Mesh(geo,mat))
   for(const g of parts)g.dispose()
  }
  batches.clear()
 }
 return {frame,print,rand,glass,finish}
}

function halo(g,x,y,r,color){
 const grad=g.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,'#00000000')
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}

function mottled(g,w,h,rand,amount){
 const pixels=g.getImageData(0,0,w,h),data=pixels.data
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4
  const n=(rand()+rand()-1)*amount+2.6*sin(.061*x+.098*y)*cos(.023*y-.046*x)+2*sin(.19*y+.07*x)
  for(let j=0;j<3;j++)data[i+j]+=n
 }
 g.putImageData(pixels,0,0)
}

function shell({frame,print,rand}){
 const {panel,box,cyl}=frame()
 const width=barRight+3.64,middle=(barRight-3.64)*.5
 const tile=print(2000,1440,(g,w,h)=>{
  const size=w/25
  g.fillStyle='#594134';g.fillRect(0,0,w,h)
  for(let i=0;i<25;i++)for(let j=0;j<18;j++){
   const x=i*size,y=j*size
   g.fillStyle=(i+j)%2?'#b87e66':'#e5cdac'
   g.fillRect(x+1,y+1,size-1,size-1)
   g.fillStyle='#fff9dc6e';g.fillRect(x+1,y+1,size-2,1.3);g.fillRect(x+1,y+1,1.1,size-2)
   for(let k=0;k<335;k++){
    g.fillStyle=k%2?'#ffffed41':'#6f3b2b24'
    const a=rand()**3*3
    g.fillRect(x+rand()*size,y+rand()*size,a,1+rand()*a)
   }
  }
  mottled(g,w,h,rand,38)
  g.fillStyle='#50251c34';g.fillRect(0,0,w,h)
  for(const x of [254,1150,1720])halo(g,x,h+22,462,'#fff7dd96')
  const border=g.createRadialGradient(w/2,h/2,120,w/2,h/2,1190)
  border.addColorStop(0,'#290d0500');border.addColorStop(.64,'#3e201536');border.addColorStop(1,'#29140da1')
  g.fillStyle=border;g.fillRect(0,0,w,h)
  g.scale(w/width,h/7.35);g.translate(3.64,7.5)
  function shadow(x,z,width,depth,blur,opacity){
   g.save();g.filter='blur('+blur+'px)';g.fillStyle='rgba(30,12,5,'+opacity+')'
   g.fillRect(x-width/2,z-depth/2,width,depth);g.restore()
  }
  shadow(1.86,tables[0]+.79,.49,.5,20,.38)
  for(const z of tables)for(const x of [1.86,boardX]){
   shadow(x,z,2.08,1.18,49,.46)
   for(const s of [-1,1]){
    shadow(x+.79*s,z,.49,.5,20,.38)
    if(x===boardX)shadow(x,z+.79*s,.49,.5,20,.38)
    for(const d of [-.43,.43])shadow(x+.43*s,z+d,.17,.17,12,.65)
   }
  }
  for(const [x,z,w,d] of [[-1.29,-3.85,.78,6],[-3.34,-3.8,.74,7.4],[6.32,-5,.86,1],[6.32,-7,.83,1],[6.3,-.67,1,1]]){
   shadow(x,z,w,d,42,.53);shadow(x,z,w,d,12,.53)
  }
  g.fillStyle='#3e2921';g.fillRect(-.72,-1.03,1.44,.84)
  g.fillStyle='#8c6952';for(let i=0;i<38;i++)g.fillRect(-.676+.036*i,-.98,.024,.72)
 })
 panel(middle,0,-3.825,width+.02,7.37,tile,-PI/2)

 const lights=[-2.32,.14,2.48,5.13]
 const ceiling=print(1360,960,(g,w,h)=>{
  g.fillStyle='#a89d8e';g.fillRect(0,0,w,h)
  for(let i=0;i<17;i++)for(let j=0;j<12;j++){
   g.fillStyle=['#e1dbd1','#e6ded2','#e4dfd8'][Math.floor(rand()*3)]
   g.fillRect(i*w/17,j*h/12,w/17-1.5,h/12-1.4)
  }
  mottled(g,w,h,rand,9)
  g.strokeStyle='#48301a30';g.lineWidth=44;g.strokeRect(0,0,w,h)
  for(const x of lights)for(const v of [.18,.49,.82])halo(g,(x+3.64)*w/width,v*h,147,'#fffce7c9')
 })
 panel(middle,2.96,-3.825,width+.02,7.37,ceiling,PI/2)
 const lit=new T.MeshBasicMaterial({color:0xfffce5,toneMapped:false})
 for(const x of lights)for(const z of [-1.46,-3.93,-6.15]){
  cyl(x,2.945,z,.141,.032,0x948677)
  cyl(x,2.925,z,.11,.015,lit)
 }
 for(const z of [-2.7,-6.85]){
  box(-.48,2.949,z,.47,.03,.25,0x786f65)
  for(let i=0;i<13;i++)box(-.693+.035*i,2.927,z,.02,.025,.236,0xd3cbb9)
 }
 box(middle,2.816,-3.23,width+.02,.285,.23,0x543122)
 for(const dz of [-.12,.12])box(middle,2.694,-3.23+dz,width+.02,.035,.014,0xae9065)

 const left=frame(-3.64,-3.825,PI/2),right=frame(barRight,-3.825,-PI/2)
 const back=frame(0,-7.50),front=frame(0,-.15,PI)
 for(const f of [left,right,back,front]){
  const brick=f===left
  const paint=print(1536,640,(g,w,h)=>{
   g.fillStyle=brick?'#dac9ad':'#e0c29a';g.fillRect(0,0,w,h)
   if(brick){
    for(let i=0;i<36;i++)for(let j=-1;j<29;j++){
     const x=(j+i%2*.5)*54,y=i*18
     g.fillStyle=['#bc815c','#ce9569','#dea97a','#bf8e67','#d49c70'][Math.floor(rand()*5)]
     g.fillRect(x,y,52.3,16)
    }
   }else{
    for(let k=0;k<4500;k++){
     g.fillStyle=k%2?'#ffebc310':'#8546150b'
     const x=rand()*w,y=rand()*h
     g.beginPath();g.ellipse(x,y,rand()*36,rand()*14,rand()*PI,0,2*PI);g.fill()
    }
    for(let i=0;i<24;i++){
     const x=i*w/24
     g.fillStyle=i%3?'#834529':'#784128';g.fillRect(x,396,64,244)
     for(let j=0;j<160;j++){
      g.fillStyle=j%2?'#4520072a':'#d684421c';g.fillRect(x+rand()*64,398+rand()*228,.7,rand()*126)
     }
     g.fillStyle='#522d20';g.fillRect(x,393,2,248)
    }
    // Cenefa cerámica con las rosetas claras sobre fondo tostado.
    g.fillStyle='#685243';g.fillRect(0,371,w,29)
    for(let x=0;x<w;x+=24){
     g.save();g.translate(x,385);g.rotate(PI/4)
     g.fillStyle='#e7d6b7';g.fillRect(-7,-7,14,14)
     g.fillStyle='#715643';g.fillRect(-3,-3,6,6)
     for(const a of [-9,9])for(const b of [-9,9]){
      g.fillStyle='#baa890';g.fillRect(a-2,b-2,4,4)
     }
     g.restore()
    }
   }
   mottled(g,w,h,rand,19)
   for(const x of [0,w]){
    const fade=g.createLinearGradient(x,0,x===0?122:w-122,0)
    fade.addColorStop(0,'#27140b73');fade.addColorStop(1,'#44271400')
    g.fillStyle=fade;g.fillRect(0,0,w,h)
   }
   const shade=g.createLinearGradient(0,0,0,h)
   for(const [y,color] of [[0,'#2b100954'],[.15,'#3c160100'],[.58,'#6e39121a'],[1,'#250d088c']])shade.addColorStop(y,color)
   g.fillStyle=shade;g.fillRect(0,0,w,h)
   if(f===right||f===back)halo(g,f===right?80:w-86,74,330,'#ffb747bf')
  })
  // El salón crece a la derecha, el vano de la calle se mantiene en x=0.
  const spans=f===front?[[2.235,2.90],[-3.735,5.90]]:f===back?[[middle,width+.02]]:[[0,7.36]]
  if(f===front)f.box(0,2.65,0,1.58,.62,.034,0xe0c29a)
  for(const [x,w] of spans){
   f.panel(x,1.48,0,w,2.962,paint)
   if(!brick)for(const [y,h] of [[1.25,.04],[1.1,.022],[.044,.088]])f.box(x,y,.014,w,h,.034,0x643a28)
  }
 }
}
