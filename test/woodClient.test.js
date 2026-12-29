import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {plots,cellSize} from '../shared/vega.js'
import {furniture,footprint,nearPlacement,placementError,SHED_KG} from '../shared/woodStore.js'
import {CAPACITY} from '../shared/catalog.js'
import {nearbyPieces,placementPlan,planImage,footprintImage} from '../online/woodPlan.js'
import {transferLimit} from '../online/wood.js'
import {createWoodFurniture,addWoodFurniture} from '../woodFurniture.js'

const center=(plot,x,z)=>({x:plot.x+cellSize*(x+.5),z:plot.z+cellSize*(z+.5)})
const empty=()=>({cells:{},furniture:[]})

test('Mesa · la huella y la rotación concuerdan con la huerta, incluso en lindes recortadas',()=>{
 for(const plot of plots){
  const farm=empty()
  farm.cells[0]={type:'crop'}
  farm.cells[3]={type:'ditch'}
  farm.furniture.push({cell:plot.cols,kind:'rack',rot:0})
  for(const kind of Object.keys(furniture)){
   for(const [x,z] of [[0,0],[plot.widths[0]-1,0],[5,4],[2,plot.rows-1]]){
    const p=center(plot,x,z),plan=placementPlan(p,plot,farm,kind)
    assert.ok(nearPlacement(p,plot,plan.cell))
    assert.equal(plan.valid,!plan.error)
    assert.doesNotMatch(planImage(plan),/undefined|NaN/)
    for(let i=0;i<11;i++)for(let j=0;j<11;j++){
     const cell=(plan.z0+j)*plot.cols+plan.x0+i,allowed=plan.x0+i>=0&&plan.x0+i<plot.cols&&nearPlacement(p,plot,cell)
     assert.equal(plan.choose(i,j),allowed)
     if(!allowed)continue
     for(const rot of kind==='rack'?[0]:[0,1]){
      if(plan.rot!==rot)plan.turn()
      assert.equal(plan.cell,cell)
      assert.equal(plan.error,placementError(plot,farm,kind,cell,rot))
      assert.equal(plan.w*plan.h,kind==='rack'?1:18)
      assert.ok(i+plan.w<=11&&j+plan.h<=11)
      assert.doesNotMatch(footprintImage(plan),/undefined|NaN/)
     }
    }
   }
  }
 }
})

test('Mesa · las flechas respetan el alcance y nunca saltan a la fila contigua',()=>{
 const plot=plots[0],p=center(plot,0,2)
 const plan=placementPlan(p,plot,empty(),'rack')
 assert.equal(plan.cell,2*plot.cols)
 assert.equal(plan.move(-1,0),false)
 assert.equal(plan.turn(),false)
 assert.equal(plan.move(1,0),true)
 assert.equal(plan.move(1,0),true)
 assert.equal(plan.move(1,0),false)
 assert.equal(plan.cell,2*plot.cols+2)
})

test('Mesa · el dueño puede elegir entre muebles juntos, incluso desde el fondo del cobertizo',()=>{
 const plot=plots[0],p=center(plot,5,2)
 const farm={furniture:[{kind:'rack',cell:plot.cols*2+6,rot:0},{kind:'shed',cell:0,rot:1}]}
 assert.deepEqual(nearbyPieces(p,plot,farm).map(o=>o.kind),['shed','rack'])
 assert.deepEqual(nearbyPieces(center(plot,12,4),plot,farm),[])
})

test('Almacén · las cantidades máximas respetan el espacio disponible en ambos sentidos',()=>{
 const item={id:'bag-bait',weight:.05,count:8000}
 const r={kg:SHED_KG-.15,capacity:SHED_KG,bagKg:CAPACITY-.05}
 assert.equal(transferLimit(r,'deposit',item),3)
 assert.equal(transferLimit(r,'withdraw',item),1)
 for(const id of ['logs','seed-tomato','produce-melon']){
  assert.equal(transferLimit(r,'withdraw',{...item,id}),item.count)
  assert.equal(transferLimit(r,'deposit',{...item,id,weight:1}),0)
 }
 for(const id of ['fish-1','hunt-1']){
  assert.equal(transferLimit(r,'withdraw',{...item,id,weight:1,count:1}),0)
 }
 assert.equal(transferLimit({capacity:null},'deposit',{...item,id:'logs',weight:1}),item.count)
})

test('Huerta · las dos orientaciones de los modelos caben en sus casillas sin revelar el contenido',()=>{
 const plot=plots[1]
 for(const kind of ['rack','shed']){
  const group=createWoodFurniture(kind)
  const box=new T.Box3().setFromObject(group)
  assert.ok(Math.abs(box.min.y)<.001&&box.max.y>1.4)
  const parent=new T.Group(),pieces=[{kind,cell:0,rot:0},{kind,cell:plot.cols*6,rot:1}]
  addWoodFurniture(parent,plot,{furniture:pieces})
  assert.equal(parent.children.length,1)
  const batch=parent.children[0]
  assert.equal(batch.count,2)
  assert.equal(batch.geometry,group.children[0].geometry)
  pieces.forEach(({cell,rot},i)=>{
   const matrix=new T.Matrix4()
   batch.getMatrixAt(i,matrix)
   const bounds=box.clone().applyMatrix4(matrix)
   const cells=footprint(plot,kind,cell,rot)
   const first=center(plot,cell%plot.cols,Math.floor(cell/plot.cols)),last=center(plot,cells.at(-1)%plot.cols,Math.floor(cells.at(-1)/plot.cols))
   assert.ok(bounds.min.x>=first.x-cellSize/2&&bounds.max.x<=last.x+cellSize/2)
   assert.ok(bounds.min.z>=first.z-cellSize/2&&bounds.max.z<=last.z+cellSize/2)
  })
  batch.dispose()
 }
})
