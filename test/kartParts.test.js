import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {parts,slots,defaults,attributes,kartPart,installed,kartStats} from '../shared/kartParts.js'
import {kartEye,kartModel} from '../kartModel.js'
import {kartRequest,formatTime} from '../kartTimes.js'

test('El taller regala una pieza por posición. Cada repuesto físico combina ventajas y desventajas',()=>{
 assert.equal(new Set(parts.map(p=>p.id)).size,parts.length)
 const stock=kartStats()
 for(const slot of Object.keys(slots)){
  const options=parts.filter(p=>p.slot===slot)
  assert.ok(options.length>=4)
  assert.deepEqual(options.filter(p=>!p.price).map(p=>p.id),[defaults[slot]])
  assert.equal(kartPart(defaults[slot]),installed({},slot))
  for(const p of options){
   assert.ok(p.name)
   assert.ok(Number.isInteger(p.price))
   if(!p.price)continue
   assert.ok(p.price>=100&&p.price<=1000)
   const result=kartStats({[slot]:p.id})
   if(['paint','accent','plate','livery'].includes(slot)){
    assert.deepEqual(result,stock)
   }else{
    assert.ok(Object.values(result).some(n=>n>1))
    assert.ok(Object.values(result).some(n=>n<1))
   }
  }
 }
 for(const key of Object.keys(attributes)){
  assert.equal(stock[key],1)
  const extremes=Object.keys(slots).map(s=>parts.filter(p=>p.slot===s).map(p=>p.delta[key]??0))
  assert.ok(extremes.reduce((sum,ds)=>sum+Math.min(...ds),100)>=60)
  assert.ok(extremes.reduce((sum,ds)=>sum+Math.max(...ds),100)<=160)
 }
})

test('Un montaje antiguo o inválido usa los valores de serie. Las piezas suman puntos porcentuales una sola vez',()=>{
 assert.deepEqual(kartStats({engine:'tire-1',tire:'no-existe',rim:null,extra:'wing-1'}),kartStats())
 assert.equal(kartPart('toString'),undefined)
 const s=kartStats({engine:'engine-1',ratio:'ratio-1'})
 assert.equal(s.speed,.88)
 assert.equal(s.accel,1.19)
})

test('El volante, los brazos y el eje delantero giran a la vez. La cabina queda dentro del gálibo de carrera',()=>{
 const scene=new Group(),kart=kartModel({wheel:'wheel-2',wing:'wing-3',tire:'tire-4'},true)
 scene.add(kart)
 const bounds=new Box3().setFromObject(kart)
 const size=bounds.getSize(new Vector3())
 assert.ok(size.x>=1.35&&size.x<1.5)
 assert.ok(size.z>=1.7&&size.z<1.9)
 assert.ok(bounds.min.y>=-.01&&bounds.max.y<kartEye.y)
 const wheels=kart.children.filter(obj=>obj.isGroup&&obj.position.y<.2)
 assert.equal(wheels.length,4)
 const [wheel]=kart.children.filter(obj=>obj.isGroup&&obj.position.y>.2)
 const arms=kart.children.filter(obj=>obj.isMesh&&obj.scale.y!==1)
 assert.equal(arms.length,2)
 const rest=arms.map(arm=>arm.quaternion.clone())
 for(const steer of [-1,1]){
  kart.userData.update(steer,.03)
  kart.updateMatrixWorld()
  assert.equal(Math.sign(wheel.children[0].rotation.z),-steer)
  for(const axle of wheels){
   assert.equal(Math.sign(axle.rotation.y),axle.position.z<0?-steer:0)
   assert.ok(axle.children[0].rotation.x<0)
  }
  arms.forEach((arm,i)=>assert.ok(arm.quaternion.angleTo(rest[i])>.1))
  kart.traverse(node=>assert.ok(node.matrixWorld.elements.every(Number.isFinite)))
 }
 let live=0
 kart.traverse(node=>{
  if(!node.isMesh)return
  live+=2
  node.geometry.addEventListener('dispose',()=>live--)
  node.material.addEventListener('dispose',()=>live--)
 })
 kart.userData.dispose()
 assert.equal(live,0)
 assert.equal(scene.children.length,0)
})

test('La clasificación conserva los milisegundos, incluido el cambio de minuto',()=>{
 assert.equal(formatTime(), '--:--.---')
 assert.equal(formatTime(0), '00:00.000')
 assert.equal(formatTime(59999), '00:59.999')
 assert.equal(formatTime(60010), '01:00.010')
})

test('La API permite reconciliar un montaje rechazado, pero avisa si caducó la sesión',async t=>{
 const reply={coins:20,error:'Saldo modificado'}
 const fetch=t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>reply}))
 const order={op:'part',id:'wing-2',version:7}
 assert.deepEqual(await kartRequest(order),reply)
 const [url,opt]=fetch.mock.calls[0].arguments
 assert.equal(url,'/api/kart')
 assert.equal(opt.method,'POST')
 assert.deepEqual(JSON.parse(opt.body),order)
 fetch.mock.mockImplementation(async()=>({ok:false,json:async()=>({error:'Sesión caducada'})}))
 await assert.rejects(kartRequest({op:'times'}),/Sesión caducada/)
})
