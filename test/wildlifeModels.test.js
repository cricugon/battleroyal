import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Color,PerspectiveCamera,Vector3} from 'three'
import {makeWildlife,createHuntHands} from '../vegaWildlife.js'

const birds=['vulture','partridge','pigeon']
const animal=species=>({id:3,species,size:1,speed:0,head:0})
function bounds(model){
 return new Box3().setFromObject(model.children[0],true)
}
function part(model,suffix){
 let found
 model.traverse(o=>{if(o.name.endsWith(' · '+suffix))found=o})
 assert.ok(found,suffix)
 return found
}

test('La cabeza sigue el gesto de comer y las patas apoyan en el suelo de la Vega',()=>{
 for(const [species,rest,low] of [
  ['lynx',.588,.146],['rabbit',.238,.093],['vulture',.672,.212],
  ['pigeon',.232,.072],['partridge',.232,.072]
 ]){
  const a=animal(species),model=makeWildlife(a),head=part(model,'Cabeza')
  const start=head.getWorldPosition(new Vector3())
  assert.ok(Math.abs(start.y-rest)<.03,species)
  assert.ok(Math.abs(bounds(model).min.y)<.012,species)
  model.userData.pose(1,{...a,head:1})
  const end=head.getWorldPosition(new Vector3())
  assert.ok(Math.abs(end.y-low)<.05&&end.z>start.z,species)
 }
})

test('Trofeos de cebo · doce puntas en cada asta y navajas grandes y curvadas que no se clavan al comer',()=>{
 const ivory=new Color(0xffecd0)
 function trophy(head){
  const {color,position}=head.geometry.attributes,points=[]
  const c=new Color()
  for(let i=0;i<position.count;i++){
   c.fromBufferAttribute(color,i)
   if(Math.abs(c.r-ivory.r)+Math.abs(c.g-ivory.g)+Math.abs(c.b-ivory.b)<.001){
    points.push(new Vector3().fromBufferAttribute(position,i))
   }
  }
  return points
 }
 for(const [species,common,points] of [['deer',6,12],['boar',4,8]]){
  const a={...animal(species),points,size:1.52},model=makeWildlife(a)
  const normal=makeWildlife({...a,points:common,size:1.24})
  const head=part(model,'Cabeza '+points),large=trophy(head)
  const small=trophy(part(normal,'Cabeza '+common))
  const width=pts=>new Box3().setFromPoints(pts).getSize(new Vector3()).x
  assert.ok(width(large)>width(small)*1.4)
  for(const sign of [-1,1]){
   const side=large.filter(p=>sign*p.x>0)
   if(species==='deer'){
    // Los vértices del remate de una misma punta quedan a pocos milímetros.
    const tips=[]
    for(const p of side)if(!tips.some(q=>q.distanceTo(p)<.01))tips.push(p)
    assert.equal(tips.length,12)
   }else{
    const top=side.reduce((a,b)=>a.y>b.y?a:b)
    assert.ok(top.y>.2&&side.some(p=>sign*(p.x-top.x)>.08))
   }
  }
  const v=new Vector3()
  for(let i=0;i<30;i++){
   model.userData.pose(i*.23,{...a,head:1})
   head.updateWorldMatrix(true,false)
   for(const p of large)assert.ok(v.copy(p).applyMatrix4(head.matrixWorld).y>0,species)
  }
 }
})

test('El ciervo de 24 puntas apoya la cornamenta al caer de costado',()=>{
 const a={...animal('deer'),size:1.52,points:12},model=makeWildlife(a)
 model.userData.pose(2,{...a,dead:true})
 const head=part(model,'Cabeza 12')
 head.updateWorldMatrix(true,true)
 const box=new Box3().setFromObject(head,true)
 assert.ok(Math.abs(box.min.y)<.015)
})

test('La sombra del buitre sigue la ladera sin inclinar el vuelo ni duplicar el giro al posarse',()=>{
 const a=animal('vulture'),bird=makeWildlife(a)
 const up=new Vector3(0,1,0),normal=new Vector3(.28,1,.22).normalize()
 const shadow=bird.children.find(obj=>obj.geometry?.type==='CircleGeometry')
 bird.rotation.y=1.93
 bird.userData.pose(1,{...a,state:'fly',altitude:.9,groundNormal:normal})
 const direction=()=>up.clone().applyQuaternion(shadow.quaternion).applyQuaternion(bird.quaternion)
 assert.ok(direction().distanceTo(normal)<1e-6)
 assert.ok(up.clone().applyQuaternion(bird.quaternion).equals(up))
 bird.quaternion.setFromUnitVectors(up,normal)
 bird.userData.pose(2,{...a,state:'feed',altitude:0})
 assert.ok(direction().distanceTo(normal)<1e-6)
})

test('Despliegue de las alas, planeo, picoteo y nuevo batido al huir',()=>{
 for(const species of birds){
  const a=animal(species),model=makeWildlife(a),pose=model.userData.pose
  const width=()=>bounds(model).getSize(new Vector3()).x
  const closed=width(),wing=part(model,'Primarias')
  const flight={...a,state:'fly',altitude:4}
  pose(1,flight)
  assert.ok(width()>2*closed,species)
  const position=wing.getWorldPosition(new Vector3())
  pose(1.095,flight)
  assert.ok(wing.getWorldPosition(new Vector3()).distanceTo(position)>.005,species)
  pose(3,{...a,state:'feed',altitude:0,head:1})
  assert.ok(width()<1.25*closed,species)
  pose(5,{...flight,state:species==='vulture'?'flee':'fly'})
  assert.ok(width()>1.5*closed,species)
  pose(6,{...a,state:'dead',dead:true})
  assert.ok(width()<1.8*closed&&Math.abs(bounds(model).min.y)<.026,species)
 }
})

test('El conejo salta y el lince se agacha sin hundir las zarpas',()=>{
 const a=animal('rabbit'),rabbit=makeWildlife(a)
 let highest=0
 for(let i=0;i<30;i++){
  rabbit.userData.pose(i/60,{...a,speed:6,state:'run'})
  highest=Math.max(highest,bounds(rabbit).min.y)
 }
 assert.ok(highest>.08)
 const cat=animal('lynx'),lynx=makeWildlife(cat),height=bounds(lynx).max.y
 lynx.userData.pose(1,{...cat,crouch:1})
 assert.ok(bounds(lynx).max.y<height-.10&&bounds(lynx).min.y>-.012)
})

test('Los restos pierden volumen y color sin cambiar otros animales de la misma especie',()=>{
 for(const species of ['deer','boar','lynx','rabbit','partridge','pigeon']){
  const a={...animal(species),points:3,dead:true}
  const model=makeWildlife(a),other=makeWildlife(a)
  const before=bounds(model).max.y
  const body=part(model,'Tronco'),second=part(other,'Tronco')
  assert.equal(body.geometry,second.geometry)
  assert.equal(body.material,second.material)
  model.userData.pose(1,{...a,value:{eaten:true}})
  assert.ok(bounds(model).max.y<before*.5)
  assert.notEqual(body.material,second.material)
  assert.equal(bounds(other).max.y,before)
 }
})

test('Las piezas compactas se apoyan en el Vespino y quedan por debajo de la mira al recogerlas',()=>{
 for(const aspect of [.52,1.8]){
  const camera=new PerspectiveCamera(72,aspect,.01,50)
  const hands=createHuntHands(camera)
  for(const species of ['vulture','lynx']){
   const a={...animal(species),dead:true}
   hands(1,a)
   const held=camera.children[0].children.find(o=>o.userData.compact)
   assert.equal(held.name,makeWildlife(a).name)
   held.updateWorldMatrix(true,true)
   assert.ok(bounds(held).max.y<0)
   const bike=makeWildlife(a)
   bike.userData.pose(2,a,'bike')
   // Mirar solo el cuerpo. Los nudos pasan por debajo de la parrilla.
   bike.updateMatrixWorld(true)
   const cargo=new Box3().setFromObject(bike.children[0].children[0],true)
   assert.ok(Math.abs(cargo.min.y-.81)<.024&&cargo.min.z<-.77&&cargo.max.z>-.77,species)
  }
  hands(2,null)
  assert.equal(camera.children[0].visible,false)
 }
})
