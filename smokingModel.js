import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {lighterGlove,smokingGlove} from './firstPersonGloves.js'
import {finish} from './finish.js'

// Los dos guantes, la tapa y cada pieza rígida se agrupan por material.
// Se crean al usar el primer artículo. Los jugadores comparten geometría.
let lighter,gloves,fire,ember
const hands=[]
function solid(name,material,build){
 const parts=[]
 function add(g,tint){
  const color=new T.Color(tint),geo=g.index?g.toNonIndexed():g
  const p=geo.attributes.position,colors=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++)color.toArray(colors,3*i)
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  parts.push(geo)
 }
 build(add)
 const mesh=new T.Mesh(mergeGeometries(parts),material)
 mesh.name=name
 return mesh
}
const box=(x,y,z,w,h,d,r=0)=>(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)).translate(x,y,z)
const tube=(r,a,b,rEnd=r)=>new T.CylinderGeometry(rEnd,r,b-a,18).rotateX(-Math.PI/2).translate(0,0,-(a+b)/2)
const steel=0x9ca5ad,gold=0xe6b660,black=0x202431

function lighterModel(){
 const metal=finish('metal')
 const body=solid('lighter',metal,add=>{
  add(box(-6,-38,0,36,45,17,3),0x973b26)
  add(box(-6,-17,0,36,4,17,1),gold)
  add(box(-6,-45,8.5,31,2,.8),gold)
  add(box(-6,-33,8,13,13,2,1.3),gold)
  add(box(-6,-33,9,9,9,1,1.3),black)
  add(box(-6,-33,9.5,4,4,.9),gold)
  add(box(1,-8,0,17,16,12,2),steel)
  add(box(1,0,0,12,1,8,.5),black)
  for(let i=-1;i<=1;i++)for(let j=0;j<2;j++)
   add(new T.CylinderGeometry(1.38,1.38,13,9).rotateX(Math.PI/2).translate(1+5*i,-4-6*j,0),black)
  add(new T.CylinderGeometry(6.6,6.6,11,14).rotateX(Math.PI/2).translate(-14,-8,0),black)
  for(let i=0;i<12;i++)
   add(box(0,6.5,0,1.3,1.1,10).rotateZ(i*Math.PI/6).translate(-14,-8,0),steel)
  add(new T.CylinderGeometry(2.6,2.6,12,10).rotateX(Math.PI/2).translate(-14,-8,0),gold)
  add(new T.CylinderGeometry(2,2,14,10).rotateX(Math.PI/2).translate(12,-15,0),gold)
 })
 const lid=solid('lighter-cap',metal,add=>{
  for(const z of [-8,8])add(box(-18,10,z,36,20,1.7,.8),0xb7472e)
  add(box(-18,20,0,36,3,17,1.4),gold)
  add(box(-18,18,0,35,2,15),black)
  add(box(-35,10,0,2,20,17,1),steel)
  add(box(-18,1,8.7,36,2,1),gold)
 })
 return {body,lid}
}
function stick(cigar,len,r){
 return solid(cigar?'cigar':'cigarette',finish('polymer'),add=>{
  if(cigar){
   add(tube(r*.74,0,8,r),0x663827)
   add(tube(r,8,len),0x8c4a28)
   for(let i=0;i<10;i++){
    const vein=new T.CylinderGeometry(r+.15,r+.15,.66,18,1,true)
    vein.rotateX(-1.04).scale(1,1.15,1).translate(0,0,-15-i*12)
    add(vein,0x6d3925)
   }
   add(tube(r+.3,48,70),gold)
   add(tube(r+.45,50,68),0x8e2222)
   add(tube(r+.56,52,66),0x152436)
   for(let i=0;i<8;i++){
    const band=box(0,r+.76,0,3.8,.5,3.8).rotateY(.785).rotateZ(i*Math.PI/4)
    add(band.translate(0,0,-59),gold)
   }
  }else{
   add(tube(r,0,29),0xcd8139)
   add(tube(r,29,len),0xebe6d9)
   add(tube(r+.04,25,26),0xf3db99)
   add(tube(r+.05,28,29),0xf3db99)
   add(tube(r-.2,-.12,.1),0xf9eedc)
  }
 })
}
function flame(){
 const mesh=solid('flame',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),add=>{
  // Malla de revolución, con el núcleo ligeramente adelantado hacia la cámara.
  for(const [color,z,r,h] of [[0xff7819,0,5.6,26],[0xffec8d,2.6,3.8,19],[0xb6e5ff,5,1.5,6]]){
   const points=[[0,0],[.6,.02],[1,.27],[.78,.53],[.3,.81],[0,1]]
   add(new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x*r,h*y)),10).translate(0,0,z),color)
  }
 })
 return mesh
}
export function smokingProps(cigar){
 const i=Number(cigar),r=cigar?9.5:4.7,len=cigar?132:94
 hands[i]??={glove:smokingGlove(cigar),roll:stick(cigar,len,r)}
 lighter??=lighterModel()
 gloves??=lighterGlove()
 fire??=flame()
 ember??=solid('ember',new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),add=>{
  add(tube(1.009,0,.8),0xd24d1f)
  add(tube(1.03,.28,.59),0xffb247)
  add(tube(.996,.66,1.32,.89),0x908679)
  for(let i=0;i<12;i++){
   const h=.55+.65*Math.sin(i*37)**2
   add(box(.91,0,-.57-h*.5,.22,.47,h).rotateZ(i*Math.PI/6),i%3?0x524f49:0xaba498)
  }
 })
 const right=new T.Group(),left=new T.Group()
 const roll=hands[i].roll.clone(),coal=ember.clone(),lid=lighter.lid.clone(),blaze=fire.clone(),thumb=gloves.thumb.clone()
 const match=new T.Group()
 match.add(lighter.body.clone(),lid,blaze)
 lid.position.set(12,-15,0)
 thumb.position.set(-49,-29,16)
 right.add(hands[i].glove.clone(),roll,coal)
 left.add(gloves.hand.clone(),thumb,match)
 return {right,left,thumb,match,roll,coal,lid,blaze,r,len}
}
