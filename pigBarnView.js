import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {machineParts} from './machineParts.js'
import {navaHeight} from './shared/nava.js'
import {pigBarn,barnPoint,barnLocal,pigPens,demoPen,siloXs} from './shared/pigBarn.js'

const {PI}=Math
const pens=[demoPen,...pigPens].map(p=>({...barnLocal(p.x,p.z),yaw:p.yaw-pigBarn.yaw,id:p.id}))
const steel=0x41545c,tin=0xb3bdb9,cream=0xebe0cb,ochre=0xc75633,teal=0x216259
const mat=new T.MeshLambertMaterial({vertexColors:true,emissive:0x151410})
function add(parent,name,geo,material=mat){
 const o=new T.Mesh(geo,material)
 o.castShadow=o.receiveShadow=true
 o.name=name
 parent.add(o)
 return o
}
function surface(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 draw?.(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4
 return map
}
// Hormigón rayado en paños de tres metros. Un carril de grava une el
// camino de la Vega al umbral y sigue la altura del terreno nivelado.
function pavement(root){
 const map=surface(256,256,(g,w,h)=>{
  g.fillStyle='#eeeae2'
  g.fillRect(0,0,w,h)
  let seed=873
  const r=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<4200;i++){
   g.fillStyle=i%2?'#73604616':'#29251913'
   g.fillRect(r()*w,r()*h,1+r()*4,1+r())
  }
  g.fillStyle='#3d41402f'
  g.fillRect(0,0,w,1);g.fillRect(0,0,1,h)
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 const pad=new T.PlaneGeometry(126,35).rotateX(-PI/2)
 const uv=pad.getAttribute('uv')
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*42,uv.getY(i)*12)
 const slab=add(root,'Solera de la granja',pad,new T.MeshLambertMaterial({map,color:0xbbad97}))
 slab.position.y=.006
 slab.castShadow=false
 const xyz=[],coords=[],idx=[]
 for(let i=0;i<=26;i++){
  const z=-17.5-i
  for(const side of [-1,1]){
   const x=side*(i<9?23:i===9?8:4.7+Math.max(0,i-20)*.4)
   const point=barnPoint(x,z)
   xyz.push(x,navaHeight(point.x,point.z)-pigBarn.y+.022,z)
   coords.push(x/2,z/2)
  }
  const j=i*2
  if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 const path=new T.BufferGeometry()
 path.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 path.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 path.setIndex(idx);path.computeVertexNormals()
 const drive=add(root,'Acceso de los silos',path,new T.MeshLambertMaterial({map,color:0xd9bf99}))
 drive.castShadow=false
}

function halls(root){
 const {part,rod,box,join}=machineParts()
 // Dos cubiertas con cumbrera ventilada, bajantes, pórticos y canalón
 // central. Los tragaluces iluminan cada una de las veinte cuadras.
 for(const side of [-1,1]){
  const z=side*15
  const sections=side>0?[[0,121]]:[[-31.65,57.7],[31.65,57.7]]
  for(const [x,w] of sections){
   box(cream,x,2.1,z,w,4.35,.24)
   box(0xb5997b,x,.47,z,w,.96,.275)
   box(ochre,x,.99,z,w,.09,.28)
   box(0x9c654e,x,.19,z,w,.4,.29)
  }
  for(let i=-5;i<=5;i++){
   const x=i*11
   if(side<0&&!i)continue
   for(const a of [-1,1]){
    const u=z+.147*a
    box(steel,x,2.79,u,9.65,1.53,.042)
    box(a*side<0?0xc0dde2:0x5c8189,x,2.81,u+.028*a,9.45,1.37,.028)
    for(let j=-3;j<=3;j++)box(tin,x+j*1.19,2.79,u+.055*a,.055,1.48,.06)
    box(tin,x,2.78,u+.06*a,9.6,.062,.07)
    box(0x786955,x,2.01,u+.038*a,9.85,.09,.18)
   }
  }
  for(let i=-5.5;i<6;i++)box(0xbba68b,11*i,2.09,z,.28,4.24,.39)
  // Testeros enlucidos y hastiales.
  box(cream,60.5*side,2.1,0,.26,4.35,30)
  box(ochre,60.5*side,.5,0,.32,1,30)
  for(const sign of [-1,1]){
   const g=new T.CylinderGeometry(1,1,.26,3).scale(8.66,1,1.42).rotateZ(PI/2).rotateX(-PI/2)
   part(g,cream,side*60.5,5,7.5*sign)
   for(const a of [-1,1]){
    const x=side*(60.5+.16*a)
    box(steel,x,2.52,sign*7.5,.08,2.45,5)
    for(let j=0;j<12;j++)box(tin,x+side*a*.033,1.48+j*.19,sign*7.5,.065,.09,4.8)
   }
  }
  for(const slope of [-1,1]){
   const col=slope>0?0xa64634:0xb9593e
   const mid=7.5*side+3.75*slope,a=slope*Math.atan(.28)
   box(col,0,5.4,mid,122,.14,8.17,0,a)
   box(0xc8bc9c,0,5.3,mid,121,.05,8.14,0,a)
   for(let i=-60.5;i<61;i+=2.75)box(0x8c412b,i,5.48,mid,.058,.068,8.14,0,a)
  }
  box(0x864531,0,6.48,7.5*side,122,.3,.49)
  box(0x663428,0,4.26,15.38*side,122,.26,.23)
  for(let x=-55;x<=55;x+=22){
   box(steel,x,6.68,7.5*side,2.2,.37,1.22)
   box(tin,x,6.94,7.5*side,2.53,.18,1.54)
   rod(tin,x,4.28,15.34*side,x,.04,15.34*side,.091)
  }
 }
 // Puerta corredera de doble hoja y marcas peatonales.
 box(steel,0,3.98,-15.08,11.1,.85,.35)
 for(const s of [-1,1]){
  box(teal,s*4.2,1.78,-15.37,2.78,3.55,.18)
  for(let i=0;i<13;i++)box(0x41786d,s*(2.92+i*.21),1.78,-15.48,.052,3.52,.045)
  box(tin,s*2.83,1.9,-15.24,.15,3.8,.63)
  box(0xf4c55b,s*2.82,.53,-15.29,.17,1.06,.61)
  box(0xf6d867,s*2.34,.018,-11,.1,.015,11.86)
  for(let j=0;j<2;j++)box(0xf6d867,0,.028,s*(2.3+j*.17),120,.016,.083)
 }
 for(let i=0;i<12;i++){
  const x=(i-5.5)*11
  for(const s of [-1,1]){
   box(steel,x,2.09,s*14.77,.16,4.21,.16)
   rod(steel,x,4.09,0,x,4.09,s*14.8,.11)
   rod(steel,x,4.12,0,x,6.17,s*7.5,.096)
   rod(steel,x,4.12,s*14.8,x,6.17,s*7.5,.096)
   for(let j=0;j<4;j++)rod(steel,x,4.12,s*(j*3.7),x,4.16+[1,2,1,0][j],s*((j+1)*3.7),.048)
  }
 }
 // Los letreros y las luminarias cuelgan de los perfiles del techo.
 for(const x of [-2,2]){
  rod(steel,x,4.91,2.7,x,3.98,2.7,.023)
  rod(steel,x,3.91,-15.58,x,3.91,-15.11,.044)
 }
 box(steel,0,3.46,2.76,5.2,1.35,.094)
 box(steel,0,4.27,-15.58,7.32,1.89,.12)
 box(teal,0,3.28,-14.83,3.34,.54,.11)
 for(let j=-5;j<=5;j++){
  for(const z of [-8,8])for(const x of [j*11-.92,j*11+.92])rod(tin,x,4.05,z,x,6.23,z,.024)
 }
 box(steel,0,4.18,0,121,.15,.25)
 add(root,'Naves de Josua · dos cubiertas',join())
 for(let j=-5;j<=5;j++){
  const x=j*11
  for(const z of [-8,0,8]){
   box(steel,x,4.04,z,2.35,.12,.43)
   box(0xffffe8,x,3.95,z,2.23,.08,.32)
  }
 }
 const lamps=add(root,'Luminarias',join(),new T.MeshBasicMaterial({vertexColors:true}))
 lamps.castShadow=false
}

function silos(root){
 const {part,rod,box,join}=machineParts()
 const cylinder=(col,y,r,R,h)=>part(new T.CylinderGeometry(r,R,h,24),col,0,y,0)
 cylinder(0xbcbdaf,6.52,1.98,1.98,6.56)
 cylinder(0xb09b7e,2.18,1.98,.31,2.12)
 cylinder(0xab4430,10.45,.32,2.13,1.32)
 cylinder(steel,11.18,.49,.49,.2)
 for(let i=0;i<12;i++)cylinder(i===9||i===10?ochre:0x86887d,3.3+i*.58,2,2,i===9||i===10?.57:.046)
 for(const s of [-1,1])for(const a of [-1,1]){
  const x=s*1.28,z=a*1.28
  box(steel,x,1.77,z,.2,3.56,.2)
  box(0x878273,x,.19,z,.55,.38,.55)
  rod(steel,x,.46,z,-x,3,z,.048)
 }
 for(const s of [-1,1])rod(steel,s*.31,.28,-2.14,s*.31,10.48,-2.14,.043)
 for(let i=1;i<=27;i++)box(tin,0,.374*i,-2.14,.66,.05,.075)
 rod(tin,0,1.39,0,0,3.66,6.91,.127)
 const geo=join()
 for(const x of siloXs)add(root,'Silo de pienso',geo).position.set(x,0,-22)
}

function fittings(root){
 const {box,rod,part,join}=machineParts()
 // Las cancelas bajan lo suficiente para ver los demás animales desde
 // el pasillo. El hueco central deja pasar al jugador a su corral.
 for(const s of [-1,1]){
  const x=s*3.45
  box(0xb4a089,x,.177,6,4.1,.35,.15)
  for(const y of [.42,.75,1.11])box(teal,x,y,6,4.1,.071,.074)
  for(const u of [1.4,3.46,5.43])box(steel,s*u,.59,6,.1,1.18,.11)
  for(const u of [1.4,5.43])box(0xe39c3c,s*u,1.14,6,.12,.15,.13)
  for(let i=0;i<8;i++)box(tin,s*(1.59+i*.48),.74,6,.038,.72,.036)
  // Ración y bebedero a ambos lados de la entrada.
  const b=s*4.85,h=s<0?.44:.48,color=s<0?0x927453:0x347988
  box(0x53463d,b,.105,3.3,.68,.21,2.4)
  for(const a of [-1,1]){
   box(color,b+a*.31,h/2,3.3,.065,h,2.4)
   box(color,b,h/2,3.3+a*1.17,.66,h,.066)
   box(tin,b+a*.31,h,3.3,.076,.039,2.4)
  }
 }
 // Chapa de identificación y grifo con llave de paso.
 box(steel,3.38,.95,6,.088,1.87,.09)
 box(steel,3.38,1.62,6,3.22,.84,.098)
 rod(tin,5.13,.07,3.2,5.13,1.04,3.2,.044)
 rod(tin,5.13,1.04,3.2,4.86,1.04,3.2,.044)
 rod(tin,4.86,1.05,3.2,4.86,.89,3.2,.043)
 box(ochre,5.04,1.14,3.2,.09,.065,.3)
 // Manguera enrollada y tubo azul, sobre la pared del fondo.
 box(0x23505d,0,.81,-5.75,10.45,.062,.074)
 box(steel,3.73,1.27,-5.66,.08,.91,.08)
 for(let i=0;i<5;i++)
  part(new T.TorusGeometry(.23+i*.032,.022,5,16),0x35736a,3.73,1.34,-5.57)
 rod(0x35736a,4.08,1.39,-5.57,4.11,.64,-5.55,.028)
 rod(0xe4aa51,4.11,.64,-5.55,4.13,.53,-5.54,.034)
 // Respiraderos entre las paredes y el techo de la nave.
 for(const x of [-3.6,3.6]){
  box(steel,x,1.78,-5.79,1.6,.19,.15)
  for(let i=0;i<8;i++)box(tin,x-.67+i*.19,1.78,-5.7,.042,.17,.027)
 }
 for(const x of [-4.7,4.7]){
  box(0x56514a,x,.015,-5.24,.67,.023,.55)
  for(let j=0;j<6;j++)box(0x958779,x,.031,-5.45+j*.084,.65,.025,.042)
 }
 const gates=new T.InstancedMesh(join(),mat,pens.length)
 gates.name='Corrales · cancelas, pesebres y bebederos'
 gates.castShadow=gates.receiveShadow=true
 for(const p of pens)gates.setMatrixAt(p.id,new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,0,p.z))
 root.add(gates)
 for(let i=-4.5;i<5;i++){
  const x=11*i
  for(const s of [-1,1]){
   box(0xb09b83,x,.28,9*s,.14,.56,12)
   for(const y of [.61,.87,1.13])box(tin,x,y,9*s,.076,.067,12)
   for(const z of [3,6,9,12,14.7])box(steel,x,.58,z*s,.11,1.16,.11)
  }
 }
 add(root,'Divisiones de los corrales',join())
}

// Cada visitante ve abierta su propia cancela. Las barras dejan ver la
// piara vecina a la altura de los ojos, incluso desde el pasillo.
function penGates(root){
 const {box,rod,join}=machineParts()
 for(const y of [.14,.58,1.08])box(steel,0,y,0,2.77,.074,.069)
 for(let i=-5;i<=5;i++)box(tin,i*.264,.61,0,.041,.88,.042)
 for(const s of [-1,1])box(teal,s*1.333,.61,0,.07,1,.08)
 rod(tin,-1.27,.19,.04,1.27,1.03,.04,.031)
 box(ochre,1.27,.89,.075,.27,.15,.082)
 const fence=new T.InstancedMesh(join(),mat,pigPens.length)
 fence.name='Cancelas de los corrales privados'
 fence.castShadow=fence.receiveShadow=true
 root.add(fence)
 let owner
 return id=>{
  if(id===owner)return
  owner=id
  fence.count=0
  for(const p of pens){
   if(!p.id||p.id===id)continue
   const z=p.z<0?-3:3
   fence.setMatrixAt(fence.count++,new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,0,z))
  }
  fence.instanceMatrix.needsUpdate=true
  fence.computeBoundingSphere()
 }
}

// Un único atlas permite cambiar de dueño, número de gorrinos o corral
// sin crear materiales por parcela. Solo se repintan los rótulos que cambian.
function boards(root){
 const map=surface(2048,768),g=map.image.getContext('2d')
 const parts=[],keys=[]
 function plate(id,x,y,z,yaw,w){
  const geo=new T.PlaneGeometry(w,w/4).rotateY(yaw).translate(x,y,z),uv=geo.getAttribute('uv')
  for(let i=0;i<uv.count;i++)uv.setXY(i,
   (id%4+.004+.992*uv.getX(i))/4,(5-Math.floor(id/4)+.014+.972*uv.getY(i))/6)
  parts.push(geo)
 }
 function paint(id,title,info,colour,number){
  const key=title+'|'+info+'|'+colour
  if(keys[id]===key)return
  keys[id]=key
  g.save()
  g.translate(512*(id%4),128*Math.floor(id/4))
  g.fillStyle=colour;g.fillRect(0,0,512,128)
  g.strokeStyle='#ffe5bc';g.lineWidth=3
  g.strokeRect(8,8,496,112)
  g.textAlign='center'
  g.fillStyle='#ffda8b'
  if(number){
   g.font='800 79px Cond,sans-serif'
   g.fillText(number,72,93,105)
   g.fillRect(131,19,2,90)
  }
  const x=number?318:256,w=number?338:465
  g.font='bold 34px Cond,sans-serif';g.fillText(info,x,47,w)
  g.fillStyle='#fff9e8'
  g.font='800 60px Cond,sans-serif';g.fillText(title,x,102,w)
  g.restore()
  map.needsUpdate=true
 }
 for(const p of pens){
  const f=p.z<0?1:-1
  plate(p.id,p.x+3.38*f,1.62,p.z+6.06*f,p.yaw,3.15)
  plate(p.id,p.x+3.38*f,1.62,p.z+5.94*f,p.yaw+PI,3.15)
 }
 plate(21,0,4.27,-15.65,PI,7.23)
 paint(21,'GRANJA DE JOSUA','LA NAVA    ·    PORCINO','#205751')
 plate(22,0,3.46,2.7,PI,5.1)
 plate(23,0,3.24,-14.75,0,3.28)
 paint(23,'SALIDA','CAMINO DE LA VEGA','#285e52')
 const signs=add(root,'Granja · cartel de entrada y propietarios',mergeGeometries(parts),new T.MeshBasicMaterial({map,toneMapped:false}))
 signs.castShadow=signs.receiveShadow=false
 const pad=n=>String(n).padStart(2,'0')
 return (mine,rows)=>{
  const q=pens[mine]
  // Desde la entrada se mira en el sentido +Z. Los corrales con X
  // positiva quedan a la izquierda del visitante.
  const where=mine&&q?(q.x>0?'←   ':'')+'TU CORRAL   '+pad(mine)+(q.x<0?'   →':''):'CORRALES'
  paint(22,where,'←   06–10    16–20      |      01–05    11–15   →','#22554d')
  paint(0,'Josua','CORRAL DE PRÁCTICAS','#7d4227')
  for(let i=1;i<=20;i++){
   const row=rows[i],own=mine===i
   const title=row?.owner||(own?'Tu corral':'Libre')
   const n=row?.count||0
   const info=(own?'TU CORRAL   ·   ':'')+(row?n+' / 20 GORRINOS':'CORRAL')
   paint(i,title,info,own?'#0c8061':row?'#364451':'#765033',pad(i))
  }
 }
}

// Los cuatro cambios visibles usan instancias compartidas, también
// en la cuadra de prácticas. Un día nuevo vuelve a vaciar los depósitos.
function chores(root){
 const {part,box,join}=machineParts()
 function heap(col,x,y,z,w,h,d){
  part(new T.SphereGeometry(1,9,5).scale(w,h,d),col,x,y,z)
 }
 function batch(name){
  const mesh=new T.InstancedMesh(join(),mat,pens.length)
  mesh.name=name
  mesh.count=0
  mesh.receiveShadow=true
  root.add(mesh)
  return mesh
 }
 box(0xe6b45e,-4.85,.313,3.3,.56,.201,2.3)
 for(let i=0;i<7;i++)heap(0xecc56a,-4.85,.39,2.4+i*.3,.26,.074,.29)
 const feed=batch('Pienso')
 for(let j=0;j<7;j++){
  const w=j*.16
  heap(j%2?0x503824:0x624126,-4.87+.28*Math.sin(j),.08,-3.96+w,.22,.125+.021*(j%3),.19)
 }
 const waste=batch('Estiércol')
 for(let j=0;j<9;j++)heap(j%3?0x80563c:0x946749,4.73+.24*Math.cos(j),.012,-3.99+.18*j,.44,.037,.48)
 const mud=batch('Barro')
 box(0x62b8cb,4.85,.331,3.3,.56,.219,2.3)
 for(const z of [2.4,2.48,3.7,4.1])box(0xc3eeec,4.88,.444,z,.31,.006,.02)
 const drink=batch('Agua')
 const all=[feed,waste,mud,drink]
 const m=new T.Matrix4(),states=[]
 return (rows,demoMask)=>{
  let dirty=false
  for(const p of pens){
   const key=p.id?(rows[p.id]?.count?rows[p.id].mask:6):demoMask
   if(key!==states[p.id])dirty=true
   states[p.id]=key
  }
  if(!dirty)return
  for(const obj of all)obj.count=0
  for(const p of pens){
   const visible=states[p.id]^6
   m.makeRotationY(p.yaw).setPosition(p.x,0,p.z)
   for(let i=0;i<4;i++)if(visible&(1<<i)){
    const obj=all[i]
    obj.setMatrixAt(obj.count++,m)
   }
  }
  for(const obj of all){
   obj.visible=obj.count>0
   obj.instanceMatrix.needsUpdate=true
   obj.computeBoundingSphere()
  }
 }
}

export function createPigBarn(scene){
 let root,inside,updateBoards,updateChores,updateGates,stamp=-Infinity
 const rows=[]
 function update(p,list,now=0){
  const d=(p.x-pigBarn.x)**2+(p.z-pigBarn.z)**2
  if(root)root.visible=d<480**2
  if(!(d<480**2))return
  if(!root){
   root=new T.Group()
   root.name='Granja de Josua'
   root.position.copy(pigBarn)
   root.rotation.y=pigBarn.yaw
   scene.add(root)
   pavement(root)
   halls(root)
   silos(root)
   inside=new T.Group()
   root.add(inside)
   fittings(inside)
   updateGates=penGates(inside)
   updateChores=chores(inside)
   updateBoards=boards(root)
  }
  inside.visible=d<135**2
  updateGates(p.pigPen??0)
  if(!inside.visible||now>=stamp&&now-stamp<240)return
  stamp=now
  rows.length=0
  for(const t of list??[])rows[t.id]=t
  updateBoards(p.pigPen,rows)
  updateChores(rows,p.pigDemoMask??0)
 }
 return {update}
}
