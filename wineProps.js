import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {canvas,texture,materials} from './geometry.js'

// Las botellas y las tablas son un único lote que viaja con la caja.
// El mismo rótulo acompaña el vino desde la barra hasta Cubillico.
export function makeWineCrate(){
 const parts=[]
 function add(geometry,x,y,z,color){
  const rgb=new T.Color(color),colors=new Float32Array(geometry.getAttribute('position').count*3)
  for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i)
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(geometry.translate(x,y,z))
 }
 function board(x,y,z,w,h,d,color){add(new T.BoxGeometry(w,h,d),x,y,z,color)}
 const timber=0x9d5a31,oak=0xd29859
 board(0,.01,0,.434,.02,.328,timber)
 for(const s of [-1,1]){
  for(const a of [-1,1])board(s*.196,.117,a*.143,.024,.227,.024,timber)
  for(const [y,h] of [[.055,.084],[.143,.072],[.219,.053]]){
   board(0,y,s*.161,.438,h,.016,oak)
   board(s*.212,y,0,.015,h,.308,timber)
  }
  for(const j of [-1,1])for(const y of [.05,.218])
   board(j*.196,y,s*.17,.008,.008,.003,0x443832)
 }
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
  const x=(i-1.5)*.093,z=(j-1)*.092
  const glass=0x233d27
  for(const [y,h,r,R,c] of [[.13,.22,.041,.041,glass],[.26,.04,.041,.016,glass],
   [.305,.05,.016,.016,glass],[.343,.032,.018,.018,0x7d1928],[.343,.005,.019,.019,0xcf9348],
   [.126,.1,.0415,.0415,0xe9dcc3]])
   add(new T.CylinderGeometry(R,r,h,10),x,y,z,c)
 }
 const crate=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({vertexColors:true,shininess:27}))
 for(const geo of parts)geo.dispose()
 crate.name='La arroba de Echato'
 const map=texture(canvas(640,248,(g,w,h)=>{
  g.fillStyle='#fff0c8';g.fillRect(0,0,w,h)
  g.strokeStyle='#701b28';g.lineWidth=7;g.strokeRect(10,10,w-20,h-20)
  g.strokeStyle='#b78845';g.lineWidth=3;g.strokeRect(21,21,w-42,h-42)
  g.fillStyle='#b78845';g.fillRect(90,132,w-180,3)
  g.textAlign='center';g.fillStyle='#61111f'
  g.font='bold 70px Georgia,serif'
  g.fillText('Vino Tio Boquije',w/2,104,w-76)
  g.font='bold 53px Georgia,serif'
  g.fillText('Finca Fuente Miranda',w/2,199,w-76)
 }),false)
 const label=new T.Mesh(new T.PlaneGeometry(.364,.141),new T.MeshBasicMaterial({map,toneMapped:false}))
 label.position.set(0,.125,.171)
 const back=label.clone()
 back.position.z=-.171;back.rotation.y=Math.PI
 crate.add(label,back)
 crate.userData.dispose=()=>{
  crate.geometry.dispose();crate.material.dispose()
  label.geometry.dispose();label.material.dispose();map.dispose()
 }
 return crate
}

// Las dos hojas se superponen al portal ya existente solo en el plano
// de la entrega. El umbral sigue siendo sólido durante toda la escena.
export function makeWineDoor(){
 const door=new T.Group(),hinge=new T.Group()
 const panel=new T.BoxGeometry(1,1,1)
 const paints=[0x201714,0xdec9b8,0x492618,0xffeee3,0xd4aa70].map((color,i)=>
  new T.MeshLambertMaterial({color,map:i===1||i===3?materials.wood?.map:null}))
 function box(group,x,y,z,w,h,d,idx){
  const mesh=new T.Mesh(panel,paints[idx])
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh)
 }
 box(door,0,1.176,.192,1.18,2.184,.011,0)
 hinge.position.set(.588,0,.221)
 door.add(hinge)
 for(const side of [-1,1]){
  const group=side===1?hinge:door
  const z=side===1?0:.221
  box(group,-.294,1.176,z,.586,2.173,.04,1)
  for(const y of [.353,.896,1.44,1.983]){
   box(group,-.294,y,z+.026,.495,.455,.027,2)
   box(group,-.294,y,z+.044,.437,.397,.018,3)
  }
 }
 box(hinge,-.49,1.128,.089,.073,.073,.106,4)
 door.userData.hinge=hinge
 door.userData.dispose=()=>{panel.dispose();for(const m of paints)m.dispose()}
 return door
}
