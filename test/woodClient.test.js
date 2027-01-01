import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {plots,cellSize,validCell} from '../shared/vega.js'
import {furniture,footprint,placementError,ARMORY_KG,SHED_KG} from '../shared/woodStore.js'
import {CAPACITY,EXPANDED_CAPACITY,ITEMS} from '../shared/catalog.js'
import {nearbyPieces,placementPlan,planImage,footprintImage} from '../online/woodPlan.js'
import {transferLimit,recipeCard} from '../online/wood.js'
import {createWoodFurniture,addWoodFurniture} from '../woodFurniture.js'

const center=(plot,x,z)=>({x:plot.x+cellSize*(x+.5),z:plot.z+cellSize*(z+.5)})
const empty=()=>({cells:{},furniture:[]})

test('Mesa · la huella y la rotación concuerdan con la huerta, incluso en lindes recortadas',()=>{
 for(const plot of plots){
  const farm=empty()
  farm.cells[0]={type:'crop'}
  farm.cells[3]={type:'ditch'}
  farm.furniture.push({cell:plot.cols,kind:'rack',rot:0})
  const image=planImage(plot,farm)
  assert.doesNotMatch(image,/undefined|NaN/)
  assert.ok(image.includes('viewBox="0 0 '+plot.cols+' '+plot.rows+'"'))
  assert.match(image,/#wdPlant/)
  assert.match(image,/#wdWater/)
  assert.match(image,/data-piece=/)
  for(const kind of Object.keys(furniture)){
   if(furniture[kind].indoor){
    assert.deepEqual(footprint(plot,kind,0),[])
    continue
   }
   const plan=placementPlan(plot,farm,kind)
   for(let z=0;z<plot.rows;z++)for(let x=0;x<plot.cols;x++){
    const cell=z*plot.cols+x,allowed=validCell(plot,cell)
    assert.equal(plan.choose(x,z),allowed)
    if(!allowed)continue
    for(const rot of [0,1,2,3]){
     if(plan.rot!==rot)plan.turn()
     assert.equal(plan.rot,rot)
     assert.equal(plan.cell,cell)
     assert.equal(plan.error,placementError(plot,farm,kind,cell,rot))
     assert.equal(plan.w*plan.h,furniture[kind].cols*furniture[kind].rows)
     if(x===0||x===plot.widths[z]-1)assert.doesNotMatch(footprintImage(plan),/undefined|NaN/)
    }
   }
  }
 }
})

test('Mesa · las flechas recorren la fila entera sin saltar de una linde a otra',()=>{
 const plot=plots[0],plan=placementPlan(plot,empty(),'rack',null,2*plot.cols)
 assert.equal(plan.cell,2*plot.cols)
 assert.equal(plan.move(-1,0),false)
 assert.equal(plan.turn(),true)
 for(let i=1;i<plot.cols;i++)assert.equal(plan.move(1,0),true)
 assert.equal(plan.move(1,0),false)
 assert.equal(plan.cell,3*plot.cols-1)
})

test('Armero · ocupa una casilla, se reconoce en el plano y puede moverse junto al leñero',()=>{
 const plot=plots[0],armory={kind:'armory',cell:1,rot:0}
 const farm={cells:{},furniture:[armory,{kind:'rack',cell:3,rot:0}]}
 assert.match(planImage(plot,farm),/<title>Armero<\/title>/)
 const plan=placementPlan(plot,farm,'armory',armory)
 assert.equal(plan.turn(),true)
 assert.equal(plan.error,null)
 assert.equal(plan.move(1,0),true)
 assert.equal(plan.error,null)
 assert.equal(plan.move(1,0),true)
 assert.ok(plan.error)
 assert.equal(nearbyPieces(center(plot,1,0),plot,farm)[0].kind,'armory')
})

test('Expositor · receta, icono de una casilla y acceso junto a otros muebles',()=>{
 const plot=plots[0],piece={kind:'aviary',cell:1,rot:0,birds:[{species:'perdiz',color:'roja',size:'grande'}]}
 const farm={...empty(),furniture:[piece,{kind:'rack',cell:0,rot:0}]}
 const card=recipeCard('aviary',{aviary:1,logs:35},18,{plot})
 assert.match(card,/Expositor de pájaros.*Nivel 18/)
 assert.match(card,/1 × 1 casilla · 35 de leña/)
 assert.match(card,/3 jaulas/)
 const image=planImage(plot,farm)
 assert.match(image,/<title>Expositor de pájaros<\/title>/)
 assert.doesNotMatch(image,/undefined|NaN|perdiz/)
 const plan=placementPlan(plot,farm,'aviary',piece)
 assert.equal(plan.w*plan.h,1)
 assert.match(footprintImage(plan),/Jaulas al sur/)
 assert.equal(plan.turn(),true)
 assert.equal(plan.rot,1)
 assert.match(footprintImage(plan),/Jaulas al este/)
 assert.equal(plan.cell,piece.cell)
 assert.equal(plan.error,null)
 assert.ok(plan.move(-1,0)&&plan.error)
 assert.ok(plan.move(2,0)&&!plan.error)
 assert.deepEqual(nearbyPieces(center(plot,1,0),plot,farm).map(o=>o.kind),['aviary','rack'])
})

test('Expositor · se traslada un ave sin peso, respetando los palos y las jaulas disponibles',()=>{
 const item={id:'ave',count:1}
 const r={kind:'aviary',inside:[item],outside:[item],capacity:3,cages:2,reserved:0,bagKg:CAPACITY}
 assert.equal(transferLimit(r,'deposit',item),1)
 assert.equal(transferLimit(r,'withdraw',item),1)
 assert.equal(transferLimit({...r,cages:1},'withdraw',item),0)
 assert.equal(transferLimit({...r,reserved:1},'withdraw',item),0)
 assert.equal(transferLimit({...r,inside:[item,item,item]},'deposit',item),0)
 assert.equal(transferLimit(r,'deposit',{...item,blocked:'Ocupado'}),0)
})

test('Mesa · los niveles limitan la fabricación sin impedir colocar muebles ni terminar la lección de Axel',()=>{
 for(const [kind,{level,cost,name}] of Object.entries(furniture)){
  const card=(n,logs=cost,lesson=false)=>recipeCard(kind,{[kind]:1,logs},n,{plot:plots[0],lesson})
  const unlocked=card(level)
  const purchased=recipeCard(kind,{[kind]:1,logs:0},1,{plot:plots[0],placing:true})
  assert.doesNotMatch(purchased,/data-make|disabled|undefined|NaN/)
  assert.match(purchased,/data-place=/)
  if(furniture[kind].indoor)assert.match(unlocked,/Cabaña o casa de la Bolea/)
  assert.ok(unlocked.includes(name))
  assert.doesNotMatch(unlocked,/undefined|NaN|disabled/)
  assert.match(card(level,cost-1),/Falta 1</)
  assert.match(card(level,0),new RegExp('Faltan '+cost+'<'))
  if(level>1){
   const locked=card(level-1)
   assert.match(locked,/data-make="\w+" disabled/)
   assert.ok(locked.includes('Nivel '+level))
   assert.doesNotMatch(locked,/data-place="\w+" disabled/)
  }
 }
 assert.doesNotMatch(recipeCard('rack',{rack:0,logs:20},1,{mission:{kind:'wood',phase:'craft'},lesson:true}),/disabled|data-place/)
})

test('Cabaña · el plano señala el acceso al girar y la puerta no abre el almacén',()=>{
 const plot=plots[0],piece={kind:'cabin',cell:0,rot:0}
 const farm={...empty(),furniture:[piece]}
 const plan=placementPlan(plot,farm,piece.kind,piece)
 assert.equal(plan.w*plan.h,25)
 assert.equal(plan.error,null)
 for(const side of ['sur','este','norte','oeste']){
  assert.match(footprintImage(plan),new RegExp('Entrada '+side))
  assert.match(planImage(plot,{...farm,furniture:[{...piece,rot:plan.rot}]}),new RegExp('Cabaña.*Entrada '+side))
  assert.equal(plan.turn(),true)
 }
 assert.equal(plan.rot,0)
 assert.deepEqual(nearbyPieces(center(plot,2,4),plot,farm),[])
 assert.equal(plan.move(1,0),true)
 assert.equal(plan.error,null)
 plan.choose(plot.cols-4,0)
 assert.ok(plan.error)
})

test('Plano · el cobertizo puede girar sobre su huella, sin cubrir leñeros, regueras ni cultivos',()=>{
 const plot=plots[1],farm=empty(),shed={kind:'shed',cell:plot.cols*2+1,rot:1}
 farm.furniture.push(shed,{kind:'rack',cell:0,rot:0})
 farm.cells[8]={type:'crop'}
 farm.cells[14]={type:'ditch'}
 const plan=placementPlan(plot,farm,'shed',shed)
 assert.equal(plan.cell,shed.cell)
 assert.equal(plan.rot,1)
 assert.equal(plan.error,null)
 plan.turn()
 plan.move(1,0)
 assert.equal(plan.error,null)
 assert.equal(plan.w,3)
 assert.equal(plan.h,6)
 for(const x of [0,8,14]){
  plan.choose(x,0)
  assert.ok(plan.error)
 }
 assert.equal(plan.choose(13,11),true)
 assert.equal(plan.error,null)
 assert.equal(plan.cell,11*plot.cols+13)
 assert.deepEqual(farm.furniture[0],shed)
 assert.equal(farm.furniture.length,2)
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
 const large={...r,bigBag:true}
 assert.equal(transferLimit(large,'deposit',item),3)
 assert.equal(transferLimit(large,'withdraw',item),281)
 assert.equal(transferLimit({...large,bagKg:30},'withdraw',item),0)
 const wood={...item,id:'logs',weight:1}
 assert.equal(transferLimit(r,'withdraw',wood),0)
 assert.equal(transferLimit(large,'withdraw',wood),EXPANDED_CAPACITY-CAPACITY)
 assert.equal(transferLimit(r,'deposit',wood),0)
 for(const id of ['seed-tomato','produce-melon']){
  assert.equal(transferLimit(r,'withdraw',{...item,id}),item.count)
  assert.equal(transferLimit(r,'deposit',{...item,id,weight:1}),0)
 }
 for(const id of ['fish-1','hunt-1']){
  assert.equal(transferLimit(r,'withdraw',{...item,id,weight:1,count:1}),0)
 }
 assert.equal(transferLimit({capacity:null},'deposit',wood),item.count)
})

test('Armero · el límite de traslado respeta el peso de la munición y las restricciones del arma',()=>{
 const ammo={id:'bag-light',weight:ITEMS.light.weight,count:45}
 const gun={id:'weapon-1',weight:ITEMS.pistol.weight,count:1}
 const storage={kg:ARMORY_KG-3*ammo.weight,capacity:ARMORY_KG,bagKg:CAPACITY-2*ammo.weight}
 assert.equal(transferLimit(storage,'deposit',ammo),3)
 assert.equal(transferLimit(storage,'withdraw',ammo),2)
 assert.equal(transferLimit(storage,'withdraw',gun),0)
 assert.equal(transferLimit({...storage,bigBag:true},'withdraw',gun),1)
 storage.bagKg=0
 assert.equal(transferLimit(storage,'withdraw',gun),1)
 assert.equal(transferLimit(storage,'withdraw',{...gun,blocked:'Sin ranuras'}),0)
})

test('Huerta · las orientaciones disponibles de los modelos caben en sus casillas sin revelar el contenido',()=>{
 const plot=plots[1]
 for(const kind of Object.keys(furniture)){
  if(furniture[kind].indoor)continue // Estas piezas se prueban en cabinInterior.test.js.
  const group=createWoodFurniture(kind)
  const box=new T.Box3().setFromObject(group)
  assert.ok(Math.abs(box.min.y)<.001&&box.max.y>1.4)
  const parent=new T.Group(),pieces=[0,1,2,3].map(rot=>({kind,cell:rot*6,rot}))
  addWoodFurniture(parent,plot,{furniture:pieces})
  assert.equal(parent.children.length,1)
  const batch=parent.children[0]
  assert.equal(batch.count,4)
  assert.equal(batch.geometry,group.children[0].geometry)
  pieces.forEach(({cell,rot},i)=>{
   const matrix=new T.Matrix4()
   batch.getMatrixAt(i,matrix)
   const front=new T.Vector3(0,0,1).transformDirection(matrix)
   assert.ok(front.distanceTo(new T.Vector3(...[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]][rot]))<1e-6)
   const bounds=box.clone().applyMatrix4(matrix)
   const cells=footprint(plot,kind,cell,rot)
   const first=center(plot,cell%plot.cols,Math.floor(cell/plot.cols)),last=center(plot,cells.at(-1)%plot.cols,Math.floor(cells.at(-1)/plot.cols))
   assert.ok(bounds.min.x>=first.x-cellSize/2&&bounds.max.x<=last.x+cellSize/2)
   assert.ok(bounds.min.z>=first.z-cellSize/2&&bounds.max.z<=last.z+cellSize/2)
  })
  batch.dispose()
 }
})
