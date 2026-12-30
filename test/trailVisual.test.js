import test from 'node:test'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {buildSync} from 'esbuild'

// Las mallas son las de la Vega. El lienzo solo sustituye al atlas de
// texturas para poder probar pendientes y animaciones sin abrir WebGL.
const bundle={exports:{}}
const {outputFiles}=buildSync({
 stdin:{resolveDir:fileURLToPath(new URL('../',import.meta.url)),contents:`
  export * as T from 'three'
  export {trailTrees,REGROW} from './shared/poplar.js'
  export {createTrailStand,woodEffects} from './poplarGrove.js'
 `},bundle:true,format:'cjs',platform:'node',write:false
})
const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
const gradient=()=>({addColorStop(){}})
const canvas=new Proxy({createImageData:pixels,getImageData:(x,y,w,h)=>pixels(w,h),
 createLinearGradient:gradient,createRadialGradient:gradient},{get:(target,key)=>target[key]??(()=>{})})
new Function('module','globalThis','innerWidth','innerHeight','document',outputFiles[0].text)(
 bundle,{location:{search:'?graficos=economico'}},390,844,{createElement:()=>({getContext:()=>canvas})})
const {T,trailTrees,REGROW,createTrailStand,woodEffects}=bundle.exports
const at=30000
const pose=(mesh,i=0)=>{
 const matrix=new T.Matrix4()
 mesh.getMatrixAt(i,matrix)
 return matrix
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,`${a} ≠ ${b}`)
const pos=mesh=>mesh.geometry.attributes.position

function setup(){
 const tree=trailTrees.find(t=>t.type===3&&t.limit===5&&!t.detail&&t.y>2)
 const large=trailTrees.filter(t=>t.type===0&&t.limit===10&&t.detail)
 const first=large.findLast(t=>t.z<tree.z-20),last=large.find(t=>t.z>tree.z+20)
 const rows=[first,tree,last].map(t=>Object.freeze({tree:t,r:t.r,type:t.type,detail:t.detail}))
 const scene=new T.Scene(),effects=woodEffects(scene)
 const shadow=[new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial()]
 const draw=createTrailStand(scene,rows,15,shadow)
 const group=scene.getObjectByName('Arbolado de la senda')
 const before=group.children.map(m=>pos(m).array.slice())
 const state={[tree.id]:{at,hits:1,limit:5,yaw:.7}}
 const show=elapsed=>{
  effects.begin()
  draw(state,at+elapsed,effects.scatter)
  effects.finish({...tree,z:tree.z+1,chop:{id:tree.id,at,amount:5,chainsaw:true}},at+elapsed)
 }
 return {scene,first,tree,group,before,state,show,draw}
}

test('Sendas · un tramo en reposo no lee árboles hasta el siguiente golpe o cambio de edad',()=>{
 const {scene,tree,state,draw}=setup()
 let reads=0
 const data=new Proxy(state,{get(target,key){reads++;return target[key]}})
 const paint=(ms,revision=1)=>draw(data,at+ms,()=>{},revision)
 paint(1200)
 assert.ok(reads>0)
 reads=0
 for(let i=1;i<=100;i++)paint(1200+16*i)
 assert.equal(reads,0)
 state[tree.id]={hits:5,limit:5,at:at+3000}
 paint(3010,2)
 const changed=reads
 paint(3500,2)
 assert.ok(changed>0&&reads>changed)
 paint(7000,2)
 reads=0
 paint(3000+REGROW/4-1,2)
 assert.equal(reads,0)
 paint(3000+REGROW/4,2)
 assert.ok(scene.children.some(m=>m.name.startsWith('Rebrote sprout')&&m.count))
 paint(3000+REGROW,2)
 assert.equal(scene.getObjectByName('Tocones').count,0)
})

test('Sendas · un ejemplar de cinco leñas en pendiente cae sin arrastrar a los de más detalle',()=>{
 const {scene,tree,group,before,state,show}=setup()
 assert.equal(group.children.length,2)
 show(160)
 const scars=scene.getObjectByName('Cortes en la corteza')
 assert.ok(scars.visible)
 assert.ok(pos(scars).array.some((y,i)=>i%3===1&&Math.abs(y-tree.y-1.28)<.07))
 const chips=scene.getObjectByName('Astillas')
 assert.ok(chips.count&&pose(chips).elements[13]>tree.y)
 const label=scene.getObjectByName('Madera recogida')
 assert.ok(label.visible&&label.position.y>tree.y+1.4)
 assert.equal(label.userData.amount,5)
 state[tree.id].hits=5
 show(1530)
 assert.ok(!scars.visible)
 for(const [k,mesh] of group.children.entries()){
  const original=before[k],current=pos(mesh).array
  let changed=0
  for(let i=0;i<original.length;i+=3){
   if(Math.abs(original[i+2]-tree.z)<9){
    if(current[i+1]!==original[i+1])changed++
   }else assert.deepEqual(current.subarray(i,i+3),original.subarray(i,i+3))
  }
  assert.ok(changed>0)
 }
 show(5000)
 const stumps=scene.getObjectByName('Tocones')
 assert.equal(stumps.count,1)
 near(pose(stumps).elements[13],tree.y)
 show(REGROW)
 assert.equal(stumps.count,0)
 for(const [k,mesh] of group.children.entries())assert.deepEqual(pos(mesh).array,before[k])
})

test('Sendas · el tocón, las tres edades y el árbol adulto respetan la altura de la ladera y el tamaño original',()=>{
 const {scene,first,tree,group,before,state,show}=setup()
 state[tree.id].hits=5
 state[first.id]={at,hits:10,limit:10,yaw:.4}
 show(REGROW/4-1)
 const stumps=scene.getObjectByName('Tocones')
 assert.equal(stumps.count,2)
 const shoots=()=>scene.children.filter(m=>m.isInstancedMesh&&m.count&&m.geometry.hasAttribute('branchFlex'))
 assert.equal(shoots().length,0)
 let height=0,wood=0,leaves=0
 for(let stage=1;stage<=3;stage++){
  show(stage*REGROW/4)
  const [stem,leaf]=shoots()
  assert.equal(shoots().length,2)
  assert.equal(leaf.count,2)
  assert.ok(leaf.geometry.hasAttribute('leafFlex')&&leaf.customDepthMaterial)
  leaf.geometry.computeBoundingBox()
  const top=i=>leaf.geometry.boundingBox.clone().applyMatrix4(pose(leaf,i)).max.y-pose(stumps,i).elements[13]
  assert.ok(top(0)>top(1)&&top(1)>height)
  assert.ok(stem.geometry.index.count>wood&&leaf.geometry.index.count>leaves)
  height=top(1)
  wood=stem.geometry.index.count
  leaves=leaf.geometry.index.count
  const version=leaf.instanceMatrix.version,adult=pos(group.children[0]).version
  show((stage+1)*REGROW/4-1)
  assert.equal(leaf.instanceMatrix.version,version)
  assert.equal(pos(group.children[0]).version,adult)
 }
 show(REGROW)
 assert.equal(stumps.count,0)
 assert.equal(shoots().length,0)
 for(const [k,mesh] of group.children.entries())assert.deepEqual(pos(mesh).array,before[k])
})
