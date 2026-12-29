import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cellSize} from './shared/vega.js'
import {furniture} from './shared/woodStore.js'

// Una geometría compartida por tipo. Las instancias de una misma huerta se
// retiran con los cultivos. Su aspecto nunca revela qué guarda el dueño.
const shapes={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87})
const beam=0x87512c,oak=0xc9894c,shade=0x553321,iron=0x37423f,zinc=0x54726e
function model(kind){
 if(shapes[kind])return shapes[kind]
 const parts=[]
 function add(g,x,y,z,tint,rx=0,ry=0,rz=0){
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z)
  const c=new T.Color(tint),attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,c.r,c.g,c.b)
  g.setAttribute('color',attr)
  parts.push(g)
 }
 const board=(x,y,z,w,h,d,...rest)=>add(new T.BoxGeometry(w,h,d),x,y,z,...rest)
 const round=(x,y,z,r,h,color)=>add(new T.CylinderGeometry(r,r,h,10),x,y,z,color,Math.PI/2)
 if(kind==='rack'){
  for(const s of [-1,1]){
   for(const z of [-.31,.31]){
    board(.73*s,.055,z,.13,.11,.13,iron)
    board(.73*s,.76+z*.06,z,.09,1.4+z*.13,.09,beam)
   }
   board(.73*s,.13,0,.1,.09,.75,shade)
   board(.73*s,1.43,0,.12,.08,.8,beam,-.14)
   for(const y of [.23,.86,1.27]){
    board(.785*s,y,0,.045,.099,.72,oak)
    round(.73*s,y,.364,.02,.018,iron)
   }
   board(.36*s,.795,-.383,.074,1.4,.046,beam,0,0,.49*s)
  }
  for(let z=-.3;z<=.31;z+=.15)board(0,.204,z,1.45,.071,.137,oak)
  board(0,1.407,.308,1.52,.087,.085,shade)
  board(0,1.493,0,1.74,.043,.9,zinc,-.14)
  for(let x=-.8;x<.81;x+=.16)board(x,1.519,0,.024,.026,.9,0x829e8c,-.14)
  board(0,1.539,.443,1.74,.065,.037,iron)
  // Leña de muestra, con corteza, albura y nudo en la testa.
  for(let row=0;row<3;row++)for(let i=0;i<5-row;i++){
   const x=(i-2+row*.5)*.255,y=.369+.218*row,z=.312+.023*((row+i)%3)
   const knot=i*3.7+row,dx=.012*Math.sin(knot),dy=.013*Math.cos(knot)
   round(x,y,z-.315,.126,.63,[shade,0x704627,0x694029][(row+i)%3])
   for(const side of [-1,1]){
    const disc=(r,depth,tint)=>add(new T.CircleGeometry(r,10),x+dx,y+dy,z-.315+side*(.315+depth),tint,0,side<0?Math.PI:0)
    disc(.104,.002,(i+row)%2?0xf0c582:0xdeb071)
    disc(.063,.004,oak)
    disc(.053,.006,0xe9b870)
    disc(.022,.008,0xb3733d)
   }
   board(x+.079*Math.cos(knot),y+.079*Math.sin(knot),z+.009,.071,.006,.003,beam,0,0,knot)
  }
 }else{
  // Cobertizo abierto en los cuatro lados. Los pasos entre pilares se
  // conservan transitables y dejan ver el huerto desde el interior.
  const pitch=.345
  for(const s of [-1,1]){
   board(3.21*s,2.88,0,.23,.26,14.2,beam)
   board(1.775*s,3.669,0,3.79,.097,14.5,zinc,0,0,-pitch*s)
   board(3.56*s,3.011,0,.12,.2,14.54,iron)
   for(let j=0;j<=32;j++)board(1.8*s,3.735,j*.45-7.2,3.75,.058,.053,0x77938a,0,0,-pitch*s)
   for(const z of [-6.91,-3.47,0,3.47,6.91]){
    board(3.21*s,.14,z,.42,.28,.42,0x958877)
    board(3.21*s,1.535,z,.21,2.59,.21,beam)
    board(3.21*s,.38,z,.25,.23,.25,iron)
    board(2.79*s,2.4,z,.15,1.2,.15,oak,0,0,s*.785)
    board(1.74*s,3.51,z,3.75,.19,.19,oak,0,0,-pitch*s)
   }
   for(const z of [-6.91,6.91]){
    board(1.74*s,3.13,z,.128,2.16,.13,beam,0,0,1.14*s)
    board(3.21*s,2.4,z*.94,.13,1.19,.13,oak,-Math.sign(z)*.785)
    round(s*3.2,2.895,z+Math.sign(z)*.124,.043,.04,iron)
   }
  }
  board(0,4.329,0,.22,.077,14.56,iron)
  for(const z of [-6.91,-3.47,0,3.47,6.91]){
   board(0,2.91,z,6.73,.19,.236,beam)
   board(0,3.56,z,.182,1.12,.18,oak)
   board(0,2.957,z,.217,.34,.248,iron)
  }
  // Dos bancadas con baldas, tablas de cierre y cajones reforzados.
  for(const s of [-1,1]){
   const z=s*5.19
   for(let i=0;i<8;i++)board(-3.23*s,.945+i*.148,z,.06,.134,3.33,i%2?beam:0xa56535)
   for(const y of [.23,1.03,1.91])board(-2.87*s,y,z,.66,.077,3.26,shade)
   for(const end of [-1,1])board(-2.59*s,1.011,z+end*1.59,.09,2.022,.09,oak)
   for(let i=-1;i<=1;i++){
    const front=-2.537*s,d=z+i*.99
    board(-2.853*s,.558,d,.56,.58,.91,0xad6d37)
    board(front,.56,d,.02,.077,.32,iron)
    for(const dy of [-.248,.248])board(front,.56+dy,d,.09,.08,.96,oak)
    for(const dz of [-.36,.36])board(front,.56,d+dz,.052,.59,.056,shade)
   }
  }
 }
 return shapes[kind]=mergeGeometries(parts)
}

export function createWoodFurniture(kind){
 const root=new T.Group()
 const mesh=new T.Mesh(model(kind),mat)
 mesh.castShadow=mesh.receiveShadow=true
 root.add(mesh)
 return root
}

export function addWoodFurniture(parent,plot,farm){
 if(!farm?.furniture?.length)return
 const matrix=new T.Matrix4()
 for(const [kind,{rows,cols}] of Object.entries(furniture)){
  const items=farm.furniture.filter(o=>o.kind===kind)
  if(!items.length)continue
  const batch=new T.InstancedMesh(model(kind),mat,items.length)
  items.forEach(({cell,rot},index)=>{
   const x=plot.x+(cell%plot.cols+(rot?rows:cols)/2)*cellSize
   const z=plot.z+(Math.floor(cell/plot.cols)+(rot?cols:rows)/2)*cellSize
   batch.setMatrixAt(index,matrix.makeRotationY(rot?Math.PI/2:0).setPosition(x,.02,z))
  })
  batch.receiveShadow=true
  parent.add(batch)
 }
}
