import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {piece} from './corderoModel.js'
import {neckBone,wildlifeParts} from './vegaAnimalModel.js'
import {createBird} from './vegaBirds.js'
import {createLynx} from './vegaLynx.js'
import {createRabbit} from './vegaRabbit.js'
import {trophyLabel} from './shared/taxidermy.js'

const {PI,min,max}=Math
const walnut=0x61311c,honey=0xb57036,edge=0x341e17,brass=0xe6b44f,bronze=0x9d672f
const sculptures=new Map()
const bounds=o=>new T.Box3().setFromObject(o,true)
const vector=()=>new T.Vector3()

// Agrupar la postura de exposición por pelaje. Se reutilizan las mismas
// mallas en el portal y en todas las cabañas, incluso entre tallas distintas.
function freeze(model){
 const sets=new Map(),fixed=new T.Group()
 model.updateMatrixWorld(true)
 model.traverseVisible(node=>{
  if(!node.isMesh)return
  const g=node.geometry.clone().applyMatrix4(node.matrixWorld)
  // Los dos costados del ave comparten ala, reflejada al otro lado.
  if(node.matrixWorld.determinant()<0){
   const index=g.index.array
   for(let i=0;i<index.length;i+=3){
    const first=index[i];index[i]=index[i+1];index[i+1]=first
   }
  }
  if(!sets.has(node.material))sets.set(node.material,[])
  sets.get(node.material).push(g)
 })
 for(const [material,batch] of sets){
  const mesh=new T.Mesh(mergeGeometries(batch),material)
  mesh.castShadow=mesh.receiveShadow=true
  fixed.add(mesh)
 }
 return fixed
}

function crest({part,box,rod}){
 const s=new T.Shape()
 s.moveTo(0,-.469)
 s.bezierCurveTo(.091,-.36,.355,-.33,.355,-.055)
 s.lineTo(.355,.268).quadraticCurveTo(.22,.269,.18,.36).lineTo(0,.412)
 s.lineTo(-.18,.36).quadraticCurveTo(-.22,.269,-.355,.268).lineTo(-.355,-.055)
 s.bezierCurveTo(-.355,-.33,-.091,-.36,0,-.469)
 for(const [k,z,depth,color] of [[1,.006,.038,edge],[.96,.053,.009,honey],[.91,.068,.011,walnut]]){
  const g=new T.ExtrudeGeometry(s,{curveSegments:8,depth,bevelSegments:1,bevelSize:.006,bevelThickness:.006})
  part(g.scale(k,k,1),color,0,0,z)
 }
 for(const x of [-.271,.271])for(const y of [.189,-.163]){
  rod(bronze,x,y,.08,x,y,.1,.024,12)
  rod(brass,x,y,.099,x,y,.104,.015,8)
 }
 box(brass,0,-.295,.091,.251,.071,.016,.005)
 for(const y of [-.286,-.307])box(bronze,0,y,.10,y===-.286?.155:.103,.006,.004)
}

function shoulder(animal){
 const root=new T.Group(),lynx=animal.species==='lynx',deer=animal.species==='deer'
 const parts=lynx?createLynx(animal):wildlifeParts(animal)
 if(lynx)parts.pose(.5,animal,0,false,0)
 else parts.ears.forEach((ear,i)=>ear.rotation.set(-.16,i?.18:-.18,i?-.72:.72))
 const {head,neck}=parts
 root.add(head,neck)
 head.position.set(0,deer?.16:.042,lynx?.255:deer?.494:.383)
 head.rotation.set(deer?.27:.08,-.09,0)
 // Al separar la testuz no hay que cortar las puntas largas con la pared.
 head.position.z+=max(0,.014-bounds(head).min.z)
 const base=new T.Vector3(0,-.012,lynx?.145:.124)
 const tip=new T.Vector3(0,0,lynx?-.033:-.052).applyQuaternion(head.quaternion).add(head.position)
 neckBone(neck,lynx?.209:.6,base,tip)
 return freeze(root)
}

const creatures={rabbit:createRabbit,lynx:createLynx,vulture:createBird,pigeon:createBird,partridge:createBird}
function specimen(animal){
 const {body,pose}=creatures[animal.species](animal)
 pose(1.69,animal,0,false,0)
 const group=new T.Group()
 group.add(body)
 group.rotation.y=animal.species==='lynx'?1.28:animal.species==='vulture'?1.15:animal.species==='rabbit'?-.97:.85
 const sculpture=freeze(group)
 const box=bounds(sculpture),center=box.getCenter(vector())
 // Nivelar con la huella o las garras apoyadas sobre el musgo.
 for(const mesh of sculpture.children)mesh.geometry.translate(-center.x,-box.min.y,-center.z)
 return sculpture
}

function pedestal({part,rod,box,oval},width,depth){
 const w=width/2,d=depth/2
 for(const [r,y,h,c] of [[1,.022,.044,edge],[.98,.049,.012,brass],[.955,.076,.044,walnut],
  [.93,.106,.017,honey],[.898,.117,.013,0x64623c]]){
  const g=new T.CylinderGeometry(r,r,h,40).scale(w,1,d)
  part(g,c,0,y,0)
 }
 box(brass,0,.063,d*.967,.194,.058,.017,.004)
 box(bronze,0,.067,d*.967+.009,.107,.008,.003)
 for(const x of [-.079,.079])rod(edge,x,.064,d*.967+.008,x,.064,d*.967+.012,.005)
 for(const s of [-1,1]){
  const x=s*w*.63,z=-s*d*.33
  oval(0x95836a,x,.125,z,.052,.025,.048,.3,.2,0)
  oval(0xc3ac85,x+.041,.125,z+.018,.025,.015,.022,.4,.8,0)
  for(let i=-2;i<=2;i++){
   oval(i%2?0xa38a3f:0x627035,x+.01*i,.157,z-.024,.01,.065,.008,.23*i,.46*i)
  }
 }
}

function template({species,mount,points}){
 const animal={species,points,id:0,size:1}
 const wall=mount==='head',model=wall?shoulder(animal):specimen(animal)
 const box=bounds(model),span=box.getSize(vector())
 const width=max(.52,span.x+.26),depth=max(.429,span.z+.136)
 const base=wall?piece('Trofeo · Escudo de nogal',crest):
  piece('Trofeo · Peana de '+species,kit=>pedestal(kit,width,depth))
 if(!wall)model.position.y=.124
 const root=new T.Group()
 root.add(base,model)
 return {root,box:bounds(root)}
}

// Origen en el centro del escudo contra la pared, o bajo la peana.
// La talla de la captura gradúa la escala. La cornamenta y las navajas
// reproducen el modelo del ejemplar abatido, incluidos los de cebo.
export function trophyModel(t){
 const key=t.species+'-'+t.mount+'-'+t.points
 if(!sculptures.has(key))sculptures.set(key,template(t))
 const {root,box}=sculptures.get(key)
 const group=root.clone(),span=box.getSize(vector())
 const wall=t.mount==='head',size=t.size||1
 const scale=wall?min(.42+.51*size,1.36/span.x,1.91/span.y,.92/box.max.z):
  min(1.24,1.73/span.x,.85/span.z,1.02/span.y)*(.38+.5*size)
 if(wall){
  const shift=min(0,1.185/scale-box.max.y)
  for(const node of group.children)node.position.y+=shift
 }
 group.name=trophyLabel(t)
 group.scale.setScalar(scale)
 group.userData.dispose=()=>group.removeFromParent()
 return group
}
