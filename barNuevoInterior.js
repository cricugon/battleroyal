import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas,texture} from './geometry.js'
import {detailed} from './quality.js'
import {prng} from './world.js'
import {barPoint,barLocal,barUnlocked,insideBar,barTables as tables,barRight,boardX,barFrontPanels} from './shared/barNuevo.js'
import {buildBarCounter} from './barNuevoCounter.js'
import {createBarPeople} from './barNuevoPeople.js'
import {dressBarRoom} from './barNuevoDecor.js'
import {barEntrance,atBarDoor} from './barEntrance.js'
import {createServings} from './barServings.js'
import {createBarBoard} from './barBoard.js'

const {PI,sin,cos}=Math

// Las cuatro luces del salón también cambian el programa de los objetos de la
// calle. Pedir esas variantes antes de abrir, con el mismo destino de dibujo
// (pantalla o búfer de oclusión) que usará la partida. No mover mallas de sitio.
const batches=5
function warmStreet(scene,room,renderer,camera,part){
 const objects=new T.Group(),seen=new Set()
 objects.children.push(room)
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.material.id%batches!==part||seen.has(o.material))return
  const m=o.material
  if(!m.isMeshLambertMaterial&&!m.isMeshPhongMaterial&&!m.isMeshStandardMaterial&&!m.lights)return
  seen.add(o.material)
  objects.children.push(o)
 })
 renderer.compile(objects,camera,scene)
}

function loadingSign(){
 const sign=document.createElement('div')
 sign.id='barLoading'
 sign.setAttribute('role','status')
 sign.innerHTML=`<svg aria-hidden="true" viewBox="0 0 42 42">
  <path d="M5 18h25v6a11 11 0 0 1-11 11h-3A11 11 0 0 1 5 24zM30 20h3a5 5 0 0 1 0 10h-5M3 38h32"/>
  <path d="M11 13c4-5-4-5 0-10m7 10c4-5-4-5 0-10m7 10c4-5-4-5 0-10"/></svg>
  <div><strong>Bar Nuevo</strong><span>Preparando el salón…</span></div>`
 document.getElementById('hud').append(sign)
 return sign
}

export function barInterior(scene,renderer,camera,sales=false){
 const door=barPoint(0,0),entrance=barEntrance(scene,door,interiorKit)
 let room,tick,serve,board,tabletop,time=0,steps,sign,seen=false,compiling=false,part=0
 function* build(){
  const kit=interiorKit(room)
  yield* shell(kit)
  yield* dressBarRoom(kit,tables,sales)
  kit.finish()
  yield
  buildBarCounter(room)
  yield
  tick=yield* createBarPeople(room)
  tabletop=new T.Group()
  room.add(tabletop)
  serve=createServings(tabletop,interiorKit)
  board=createBarBoard(tabletop)
  // Subir los lienzos por tandas antes de dibujar el primer plano.
  const maps=new Set()
  room.traverse(o=>{
   const map=o.material?.map
   if(map?.isCanvasTexture)maps.add(map)
  })
  for(const map of maps){
   renderer.initTexture(map)
   yield
  }
 }
 function compileRoom(){
  compiling=true
  // Si el controlador no admite compilación paralela, el dibujo normal
  // sigue funcionando y el aviso cubre la primera subida de texturas.
  renderer.compileAsync(room,camera,scene).catch(error=>console.warn('Bar Nuevo',error)).finally(()=>{compiling=false})
 }
 function begin(){
  room=new T.Group()
  room.name='Bar Nuevo · salón principal'
  room.position.set(door.x,door.y,door.z)
  room.rotation.y=door.yaw
  for(const [x,z,power,color] of [[-.94,-3.42,5.7,0xffe6c6],[1.77,-4.9,4.2,0xffe5bf],[5.98,-6.96,2.1,0xffbf7c],[boardX,-3.01,5.2,0xffecd4]]){
   const bulb=new T.PointLight(color,power,5.2,2)
   bulb.position.set(x,2.68,z)
   room.add(bulb)
  }
  steps=build()
 }
 return function update(view,dt,p,corderoParty=false){
  const near=Math.abs(view.x-door.x)<19&&Math.abs(view.z-door.z)<19&&Math.abs(view.y-door.y)<3
  const local=near&&barLocal(view)
  const inside=near&&insideBar(view)
  const allowed=near&&barUnlocked(p)&&!p.vehicle&&!p.dead&&p.deck==null
  // Evitar preparar el salón al pasar de largo por la nacional.
  const approach=allowed&&local.z>=0&&local.z<14&&Math.abs(local.x)<7&&
   (atBarDoor(local)||cos(p.yaw-door.yaw-Math.atan2(local.x,local.z))>.72)
  const front=approach&&atBarDoor(local)
  // Dejar que el navegador pinte el aviso antes de la primera carga gráfica.
  const waiting=!seen&&(front||inside)&&(!room||!!steps||compiling)
  const first=waiting&&(!sign||sign.hidden)
  if(first){sign??=loadingSign();sign.hidden=false}
  else if(!waiting&&sign&&!sign.hidden)sign.hidden=true
  // La cámara puede entrar directamente por un barrido o una reconexión.
  // Tapar el hueco solo si el salón aún se está preparando desde dentro.
  if(waiting)sign.style.boxShadow=inside?'0 0 0 200vmax #112c28':''
  let prepare
  // Empezar mientras se llega con el encargo de Echato o con la sartén.
  // Este adelanto no abre la puerta ni cambia los permisos del jugador.
  const coming=!seen&&(room||p?.corderoMarker?.route==='bar'||p?.barAccess&&p.wineMarker?.kind==='load')&&
   Math.hypot(view.x-door.x,view.z-door.z)<65
  if(!seen&&!first&&(inside||approach||coming)){
   if(!room)begin()
   // Incluso en el umbral, devolver el control al navegador entre tandas.
   if(steps&&part<batches)prepare=()=>warmStreet(scene,room,renderer,camera,part++)
   else if(steps){
    const limit=performance.now()+(front||inside?12:4)
    do{
     if(steps.next().done){
      steps=null
      tick(time,p?.barGuards)
      board.update(p?.board,0,p?.boardNow,p?.boardSeat)
      prepare=compileRoom
      break
     }
    }while(performance.now()<limit)
   }
  }
  const ready=!!room&&!steps&&!prepare&&!compiling
  const open=entrance(local,allowed&&ready,dt)
  if(!ready)return prepare
  if(!open&&!inside){
   if(seen)room.visible=false
   return prepare
  }
  if(!seen){
   scene.add(room)
   seen=true
  }
  room.visible=true
  // La charanga despeja las dos mesas para los bailarines solo en este plano.
  tabletop.visible=!corderoParty
  serve(p?.barOrders)
  board.update(p?.board,dt,p?.boardNow,p?.boardSeat)
  tick(time+=dt,p?.barGuards,p?.barPanorama,corderoParty?null:p)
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
  // Con materiales ligeros, conservar el dibujo a media resolución en
  // los paños grandes. Los precios, los naipes y los detalles siguen igual.
  const scale=!detailed&&Math.max(w,h)>=768?.5:1
  const image=canvas(w*scale,h*scale,g=>{
   g.scale(scale,scale)
   paint(g,w,h)
  })
  return new T.MeshBasicMaterial({map:texture(image,false),toneMapped:false,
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
  function panel(u,y,v,w,h,m,tilt=0,uv){
   const plane=new T.PlaneGeometry(w,h)
   if(uv)plane.attributes.uv.array.set(uv)
   put(plane.rotateX(tilt),u,y,v,m)
  }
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
 return {frame,print,rand,glass,finish,grain:mottled}
}

function halo(g,x,y,r,color){
 const grad=g.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,'#00000000')
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}

// Una muestra repetida evita leer y modificar ocho millones de píxeles
// del lienzo de suelo, paredes, techo y tapetes al entrar por primera vez.
let flecks
function mottled(g,w,h,amount){
 if(!flecks)flecks=canvas(192,192,(ctx,width,height)=>{
  const rand=prng(3865),img=ctx.createImageData(width,height),d=img.data
  for(let i=0;i<d.length;i+=4){
   const t=rand()-rand()
   d[i]=d[i+1]=d[i+2]=t>0?255:0
   d[i+3]=Math.abs(t)*255
  }
  ctx.putImageData(img,0,0)
 })
 g.save()
 g.fillStyle=g.createPattern(flecks,'repeat')
 g.globalAlpha=amount/128
 g.fillRect(0,0,w,h)
 g.restore()
}

function* shell({frame,print,rand}){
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
  }
  const specks=canvas(320,320,(ctx,x,y)=>{
   for(let k=0;k<335*16;k++){
    ctx.fillStyle=k%2?'#ffffed41':'#6f3b2b24'
    const a=rand()**3*3
    ctx.fillRect(rand()*x,rand()*y,a,1+rand()*a)
   }
  })
  g.fillStyle=g.createPattern(specks,'repeat');g.fillRect(0,0,w,h)
  mottled(g,w,h,38)
  g.fillStyle='#50251c34';g.fillRect(0,0,w,h)
  for(const x of [254,1150,1720])halo(g,x,h+22,462,'#fff7dd96')
  const border=g.createRadialGradient(w/2,h/2,120,w/2,h/2,1190)
  border.addColorStop(0,'#290d0500');border.addColorStop(.64,'#3e201536');border.addColorStop(1,'#29140da1')
  g.fillStyle=border;g.fillRect(0,0,w,h)
  g.scale(w/width,h/7.35);g.translate(3.64,7.5)
  function shadow(x,z,width,depth,blur,opacity){
   // Suavizar con capas concéntricas evita decenas de filtros de desenfoque
   // sobre el lienzo completo cuando se sube el suelo a la tarjeta gráfica.
   g.fillStyle='rgba(30,12,5,'+(1-(1-opacity)**.1)+')'
   for(let i=0;i<10;i++){
    const d=(i-4.5)*.4*blur*7.35/h
    if(width+2*d>0&&depth+2*d>0)g.fillRect(x-width/2-d,z-depth/2-d,width+2*d,depth+2*d)
   }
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

 yield
 const lights=[-2.32,.14,2.48,5.13]
 const ceiling=print(1360,960,(g,w,h)=>{
  g.fillStyle='#a89d8e';g.fillRect(0,0,w,h)
  for(let i=0;i<17;i++)for(let j=0;j<12;j++){
   g.fillStyle=['#e1dbd1','#e6ded2','#e4dfd8'][Math.floor(rand()*3)]
   g.fillRect(i*w/17,j*h/12,w/17-1.5,h/12-1.4)
  }
  mottled(g,w,h,9)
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
  yield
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
   mottled(g,w,h,19)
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
  const trim=[[1.25,.04],[1.1,.022],[.044,.088]]
  if(f===front){
   // Mirando desde dentro se invierte X. Mantener el dibujo de la cenefa
   // continuo y cortar también los listones que cruzaban los cristales.
   for(const [a,b,low,high] of barFrontPanels(-3.65,barRight+.01,-.001,2.961)){
    const x=-(a+b)/2,w=b-a,l=(barRight-b)/width,r=(barRight-a)/width
    const t=high/2.96,d=low/2.96
    f.panel(x,(low+high)/2,0,w,high-low,paint,0,[l,t,r,t,l,d,r,d])
    for(const [y,h] of trim)if(y>low&&y<high)f.box(x,y,.014,w,h,.034,0x643a28)
   }
  }else{
   const x=f===back?middle:0,w=f===back?width+.02:7.36
   f.panel(x,1.48,0,w,2.962,paint)
   if(!brick)for(const [y,h] of trim)f.box(x,y,.014,w,h,.034,0x643a28)
  }
 }
}
