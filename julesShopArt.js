import * as T from 'three'
import {shopMachine} from './julesMachinery.js'

// El catálogo comparte los modelos de las labores. Una foto por máquina y
// un único contexto temporal para toda la tanda, también en móvil.
const pictures=new Map()
let booth,disposeAt
function studio(){
 clearTimeout(disposeAt)
 disposeAt=setTimeout(()=>{
  booth?.renderer.dispose()
  booth?.renderer.forceContextLoss()
  booth=null
 },3000)
 if(booth)return booth
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setSize(520,312,false)
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,65)
 scene.add(new T.HemisphereLight(0xfffcf4,0xb6becb,1.9))
 for(const [color,power,x,y,z] of [[0xfff0ce,2.4,-5,6,3],[0xd8f2ff,3.8,4,4,-3],[0xd5e9ff,.95,0,1,5]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z)
  scene.add(light)
 }
 return booth={renderer,scene,camera}
}

function photo(id,tractor){
 const {scene,camera,renderer}=studio()
 const model=shopMachine(id)
 scene.add(model)
 try{
  camera.position.set(-11,tractor?4.6:7,tractor?7:id==='harvest'?10:-10)
  camera.lookAt(0,0,0)
  camera.updateMatrixWorld()
  model.updateMatrixWorld(true)
  // Ajustar el encuadre tras proyectar el modelo evita recortar las ruedas
  // y permite ver el ancho de los aperos a una escala útil.
  const box=new T.Box3(),point=new T.Vector3(),mat=new T.Matrix4()
  model.traverseVisible(mesh=>{
   if(!mesh.isMesh)return
   const positions=mesh.geometry.attributes.position
   mat.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
   for(let i=0;i<positions.count;i++)box.expandByPoint(point.fromBufferAttribute(positions,i).applyMatrix4(mat))
  })
  const {x,y}=box.getCenter(point),size=box.getSize(point)
  const r=Math.max(size.x,size.y*5/3)*.527
  Object.assign(camera,{left:x-r,right:x+r,top:y+r*.6,bottom:y-r*.6})
  camera.updateProjectionMatrix()
  renderer.render(scene,camera)
  return renderer.domElement.toDataURL('image/webp',.94)
 }finally{
  scene.remove(model)
  model.userData.dispose?.()
 }
}

export function previewMachines(root,tractor){
 for(const el of root.querySelectorAll('[data-machine]')){
  const id=el.dataset.machine
  function show(){
   if(!el.isConnected||!el.closest('dialog[open]'))return
   if(!pictures.has(id)){
    // Si el móvil no concede un segundo WebGL se conserva el pictograma.
    try{pictures.set(id,photo(id,tractor))}catch{return}
   }
   const img=new Image()
   img.alt=''
   img.src=pictures.get(id)
   el.replaceChildren(img)
  }
  if(pictures.has(id))show()
  else requestAnimationFrame(show)
 }
}

// La estampa y el color del saco distinguen semillas y abonos.
export function sack(id){
 const ink={barley:'#b8582c',oats:'#567245',wheat:'#89602d',pig:'#326c84',poultry:'#a63e2d'}[id]
 const sprig=[0,1,2,3].map(i=>'<path transform="translate(0 '+(-6*i)+')" d="M0 0Q-8-2-7-8Q0-6 0 0M0 0Q8-2 7-8Q0-6 0 0"/>').join('')
 const mark=id==='pig'?'<path d="M0-15C-1-8-11 0-11 6a11 11 0 0 0 22 0C11 0 1-8 0-15"/>':
  id==='poultry'?'<path d="M-11 15Q-10-12 14-15Q13-5 7-4L13-5Q9 3 2 4H7Q3 10-7 12L4-5Z"/>':
  '<g transform="translate(0 11)"><path d="M-1 6V-24Q-6-28 0-33Q6-28 1-24V6Z"/>'+sprig+'</g>'
 return `<svg viewBox="0 0 180 120" aria-hidden="true">
 <g stroke="none">
 <path fill="#bc8140" d="M58 31 52 9Q54 3 70 8L86 4 100 8 118 6 115 33Q133 64 131 103Q110 120 48 108Z"/>
 <path fill="#f3d097" d="M62 25 53 9 74 13 84 7 110 11 105 27Q122 40 122 73L126 105Q101 114 54 109Q44 108 48 98L50 71Q48 47 62 25"/>
 <path fill="#e1af68" d="M54 108 61 98 57 86 65 93 71 82 66 103 85 107ZM117 108 99 100 108 100 104 89ZM60 31 70 23 64 15 79 25 63 47ZM97 28 102 11 91 23 91 39Z"/>
 <path fill="${ink}" d="M56 22H111L114 31H55ZM50 49Q84 54 118 49L122 86Q80 91 49 85Z"/>
 <circle cx="85" cy="68" r="23" fill="${ink}"/>
 <g fill="#fff1d2" transform="translate(85 68)">${mark}</g>
 <path fill="#543619" opacity=".27" d="M118 33 126 86 131 102 121 106 108 46Z"/>
 </g></svg>`
}
