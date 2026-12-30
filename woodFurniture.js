import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cellSize} from './shared/vega.js'
import {furniture,footprintSize} from './shared/furniture.js'
import {cabinGeometry,cabinMaterial} from './cabinModel.js'
import {coopShell} from './coopModel.js'
import {aviaryShell} from './aviaryModel.js'

// Una geometría compartida por tipo. Las instancias de una misma huerta se
// retiran con los cultivos. Las aves visibles se animan por separado.
const shapes={},mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.87})
const beam=0x87512c,oak=0xc9894c,shade=0x553321,iron=0x37423f,zinc=0x54726e
function model(kind){
 if(shapes[kind])return shapes[kind]
 if(kind==='cabin')return shapes[kind]=cabinGeometry()
 if(kind==='coop')return shapes[kind]=coopShell().geometry
 if(kind==='aviary')return shapes[kind]=aviaryShell().geometry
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
 }else if(kind==='armory'){
  const brass=0xe7b454,walnut=0xa66436,steel=0x94ada6
  board(0,1.08,0,1.34,1.8,.59,shade)
  board(0,.15,0,1.46,.1,.76,beam)
  board(0,.21,0,1.42,.04,.72,oak)
  board(0,1.99,0,1.41,.08,.72,oak)
  board(0,2.065,0,1.52,.07,.8,iron)
  board(0,2.108,0,1.53,.022,.81,zinc)
  for(const s of [-1,1]){
   for(const z of [-.26,.26])board(.59*s,.05,z,.14,.1,.14,iron)
   board(.677*s,1.09,0,.03,1.72,.56,walnut)
   for(const z of [-.27,.27])board(.694*s,1.09,z,.04,1.72,.08,beam)
   for(const y of [.5,1.88])board(.698*s,y,0,.04,.075,.59,oak)
   // Cajón inferior y portezuelas con bisagras de hierro.
   const x=.329*s
   board(x,.36,.33,.63,.235,.075,walnut)
   board(x,.36,.375,.235,.075,.025,iron)
   board(x,.36,.398,.157,.028,.027,brass)
   board(x,1.224,.325,.63,1.45,.07,walnut)
   board(x,1.224,.364,.497,1.3,.018,0x203837)
   for(const y of [.535,1.913])board(x,y,.37,.63,.07,.024,oak)
   for(const y of [.726,1.73]){
    board(.62*s,y,.376,.174,.075,.036,iron)
    round(.577*s,y,.399,.015,.015,brass)
   }
   // Emblemas fijos en las puertas, independientes del inventario.
   board(x+.046*s,.807,.387,.135,.304,.024,oak,0,0,.15*s)
   board(x,.929,.389,.072,.235,.026,oak,0,0,.37*s)
   board(x-.023*s,1.133,.39,.093,.233,.03,steel)
   board(x+.047*s,1.086,.389,.067,.077,.023,brass)
   board(x-.022*s,1.524,.39,.044,.573,.034,steel)
   board(x+.017*s,1.374,.397,.065,.253,.03,oak)
   board(x-.022*s,1.792,.394,.071,.044,.04,brass)
   board(.087*s,1.213,.399,.078,.297,.041,iron)
  }
  board(0,1.181,.436,.297,.195,.055,brass)
  round(0,1.208,.47,.036,.018,shade)
  board(0,1.157,.47,.031,.067,.015,shade)
  for(let i=-3;i<=3;i++)board(i*.184,1.09,-.308,.178,1.72,.031,i%2?beam:walnut)
  for(const y of [.38,1.8])board(0,y,-.34,1.32,.11,.041,oak)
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
 const mesh=new T.Mesh(model(kind),kind==='cabin'?cabinMaterial():mat)
 mesh.castShadow=mesh.receiveShadow=true
 root.add(mesh)
 return root
}

export function addWoodFurniture(parent,plot,farm){
 if(!farm?.furniture?.length)return
 const matrix=new T.Matrix4()
 for(const [kind,{indoor}] of Object.entries(furniture)){
  if(indoor)continue
  const items=farm.furniture.filter(o=>o.kind===kind)
  if(!items.length)continue
  const batch=new T.InstancedMesh(model(kind),kind==='cabin'?cabinMaterial():mat,items.length)
  items.forEach(({cell,rot=0},index)=>{
   const {cols,rows}=footprintSize(kind,rot)
   const x=plot.x+(cell%plot.cols+cols/2)*cellSize
   const z=plot.z+(Math.floor(cell/plot.cols)+rows/2)*cellSize
   batch.setMatrixAt(index,matrix.makeRotationY(rot*Math.PI/2).setPosition(x,.02,z))
  })
  batch.receiveShadow=true
  batch.castShadow=kind==='cabin'||kind==='coop'||kind==='aviary'
  parent.add(batch)
 }
}
