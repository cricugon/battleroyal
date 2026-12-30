import * as T from 'three'
import {ruralGrove,poplarShoot} from './foliage.js'
import {machineParts} from './machineParts.js'
import {treeHits,treeLimit,woodTrees,poplarStage,REGROW} from './shared/poplar.js'
import {vegaNormal} from './shared/vega.js'

const {PI,sin,cos,min,max}=Math
const {smoothstep:step}=T.MathUtils
const fallTime=3.45
const growth={
 sprout:{height:1.04,radius:.028,reach:.31,arms:4,cards:1,shadow:1.5},
 young:{height:3.72,radius:.075,reach:.83,arms:8,cards:2,shadow:2.8},
 growing:{height:8.45,radius:.14,reach:1.52,arms:13,cards:3,shadow:4.7}
}
const trailGrowth={
 sprout:{height:.66,radius:.022,reach:.24,arms:4,cards:1,shadow:.32},
 young:{height:1.41,radius:.052,reach:.56,arms:8,cards:2,shadow:.51},
 growing:{height:2.63,radius:.10,reach:1.12,arms:13,cards:3,shadow:.78}
}

// Guardar una copia del árbol adulto solo al recibir su primer golpe.
// En la chopera todos tienen igual número de vértices. En la senda
// usamos los intervalos registrados durante la creación del arbolado.
function bending(mesh,count,ranges){
 const geo=mesh.geometry,{position,normal}=geo.attributes
 const stride=position.count/count,rest=[]
 const point=new T.Vector3(),axis=new T.Vector3(),q=new T.Quaternion(),pivot=new T.Vector3()
 geo.boundingSphere.radius+=19
 position.setUsage(T.DynamicDrawUsage)
 normal.setUsage(T.DynamicDrawUsage)
 return (i,tree,yaw,angle,sink)=>{
  const start=ranges?ranges[i]:i*stride,end=ranges?ranges[i+1]:start+stride
  const {original,directions}=rest[i]??={
   original:position.array.slice(start*3,end*3),directions:normal.array.slice(start*3,end*3)
  }
  const scale=1-sink
  pivot.set(tree.x,tree.y+.22,tree.z)
  axis.set(-cos(yaw),0,sin(yaw))
  q.setFromAxisAngle(axis,angle)
  for(let j=start;j<end;j++){
   point.fromArray(original,(j-start)*3).sub(pivot).applyQuaternion(q).multiplyScalar(scale).add(pivot)
   position.setXYZ(j,point.x,point.y-4*sink,point.z)
   point.fromArray(directions,(j-start)*3).applyQuaternion(q)
   normal.setXYZ(j,point.x,point.y,point.z)
  }
  for(const a of [position,normal]){
   a.addUpdateRange(start*3,(end-start)*3)
   a.needsUpdate=true
  }
  if(angle===0&&sink===0)rest[i]=null
 }
}

function stump(slope){
 const {rod,join}=machineParts()
 const base=slope?-.38:-.05
 rod(0x5c4832,0,base,0,0,.2,0,.234,11)
 for(let i=0;i<11;i++){
  const a=i*2*PI/11
  rod(i%2?0x73583f:0x88715b,.236*cos(a),base+.05,.236*sin(a),.201*cos(a),.214,.201*sin(a),.052,5)
 }
 for(let i=0;i<9;i++){
  const h=.214+i*.001
  rod(i%2?0xe5ac65:0xf9cf94,0,.185,0,0,h,0,.218-i*.025,16)
 }
 for(let i=0;i<7;i++){
  const a=i*2.39
  rod(0xe9b471,.18*cos(a),.205,.18*sin(a),.17*cos(a),.24+.055*sin(i+1),.17*sin(a),.013,5)
 }
 return join()
}

// Cada tronco crece con una curvatura distinta. Proyectar el tajo sobre
// la corteza de ese ejemplar una sola vez cuando cambia su contador.
function scars(root,trunks,count,material,ranges){
 const geo=new T.BufferGeometry(),indices=[],colors=[],columns=17
 const bands=[[-1,0x552d18],[-.83,0xeda761],[-.22,0xffcf81],[0,0x371b10],
  [.25,0x92512c],[.84,0xfaddaa],[1,0x62341b]]
 const size=columns*bands.length,pos=new T.BufferAttribute(new Float32Array(count*size*3),3),norm=pos.clone()
 const tint=new T.Color(),ray=new T.Raycaster(),hits=[]
 for(let i=0;i<count*size;i++){
  const j=i%bands.length
  tint.set(bands[j][1]).multiplyScalar(.92+.08*sin(i*7)).toArray(colors,i*3)
  if(i%size>=bands.length&&j){
   const k=i-bands.length
   indices.push(k-1,i-1,k,k,i-1,i)
  }
 }
 geo.setAttribute('position',pos)
 geo.setAttribute('normal',norm)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(indices)
 const cuts=new T.Mesh(geo,material)
 cuts.name='Cortes en la corteza'
 cuts.visible=cuts.frustumCulled=false
 root.add(cuts)
 const stride=trunks.geometry.index.count/count
 let active=0
 return (i,tree,n,yaw,previous)=>{
  const limit=treeLimit(tree),cut=n>0&&n<limit
  if(previous>0&&previous<limit)active--
  if(cut)active++
  cuts.visible=active>0
  const start=size*i
  if(!cut)pos.array.fill(0,start*3,(start+size)*3)
  else {
   const progress=(n-1)/(limit-2)
   if(ranges)trunks.geometry.setDrawRange(ranges[i],ranges[i+1]-ranges[i])
   else trunks.geometry.setDrawRange(i*stride,stride)
   for(let j=0;j<columns;j++){
    const u=j*2/(columns-1)-1,a=yaw+u*(.445+progress*.465)
    const x=sin(a),z=cos(a),h=tree.y+1.28+.012*u+.004*sin(j*4)
    ray.ray.origin.set(tree.x+x,h,tree.z+z)
    ray.ray.direction.set(-x,0,-z)
    hits.length=0
    const d=1.009-(ray.intersectObject(trunks,false,hits)[0]?.distance??.825)
    for(let k=0;k<bands.length;k++){
     const y=bands[k][0]*(.041+.048*progress)*Math.sqrt(1-u*u)*(.9+.16*sin(j*9+k))
     const v=start+j*bands.length+k
     pos.setXYZ(v,tree.x+x*d,h+y,tree.z+z*d)
     norm.setXYZ(v,x,0,z)
    }
   }
   trunks.geometry.setDrawRange(0,Infinity)
  }
  for(const a of [pos,norm]){
   a.addUpdateRange(start*3,size*3)
   a.needsUpdate=true
  }
 }
}

function batch(root,name,geometry,material,count){
 const mesh=new T.InstancedMesh(geometry,material,count)
 mesh.name=name
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.frustumCulled=false
 mesh.count=0
 root.add(mesh)
 return mesh
}

export function createPoplarStand(root,rows,seed,shadow){
 return createStand(root,rows,seed,shadow,false)
}

export function createTrailStand(root,rows,seed,shadow){
 // El catálogo de la senda se reutiliza al volver de Robledo. El estado
 // de las mallas pertenece solo a la visita actual.
 return createStand(root,rows.map(row=>({...row})),seed,shadow,true)
}

function createStand(root,rows,seed,shadow,trail){
 const ranges=trail?{trunk:[0],crown:[0],index:[0]}:null
 const stages=trail?trailGrowth:growth
 const crowns=new T.Group()
 ruralGrove(crowns,rows.map(({tree:t,r,type,detail})=>trail?
  [t.x,t.y-.24,t.z,r,type,detail]:[t.x,t.y,t.z,r,4,true]),seed,ranges)
 crowns.name=trail?'Arbolado de la senda':'Chopos de la Vega'
 root.add(crowns)
 const bend=crowns.children.map((mesh,i)=>bending(mesh,rows.length,i?ranges?.crown:ranges?.trunk))
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 let cut=trail?null:scars(root,crowns.children[0],rows.length,mat)
 const stumps=batch(root,'Tocones',stump(trail),mat,rows.length)
 const shades=batch(root,trail?'Sombra de la senda':'Sombra de la chopera',...shadow,rows.length)
 const shoots={}
 const part=new T.Object3D(),up=new T.Vector3(0,1,0),normal=new T.Vector3()
 const olive=new T.Color(.94,.96,1.56),oak=new T.Color(1,1,1)
 function shade(i,stage,sink){
  const {tree,r,slope}=rows[i],adult=trail?1.38*r:6
  const size=stages[stage]?.shadow
  const width=size?size*(trail?adult:1):adult-(adult-(trail?.24*adult:1.1))*sink
  part.position.set(tree.x,tree.y+.015,tree.z)
  if(slope)part.quaternion.setFromUnitVectors(up,normal.copy(slope))
  else part.quaternion.identity()
  part.scale.set(width,1,width)
  part.updateMatrix()
  shades.setMatrixAt(i,part.matrix)
 }
 for(let i=0;i<rows.length;i++){
  const {tree}=rows[i]
  if(trail)rows[i].slope=vegaNormal(tree.x,tree.z)
  shade(i,'mature',0)
  shades.setColorAt(i,new T.Color(0x564f2c))
 }
 shades.count=rows.length
 stumps.castShadow=stumps.receiveShadow=true
 // Entre dos golpes solo hay que redibujar el tramo que está animado
 // o en el que acaba de cambiar la fase de crecimiento de algún árbol.
 let lastRevision,nextUpdate=0,lastTime
 return (trees,now,scatter,revision)=>{
  if(revision!=null&&revision===lastRevision&&now>=lastTime&&now<nextUpdate)return
  lastRevision=revision
  lastTime=now
  nextUpdate=Infinity
  let dirty=false
  for(let i=0;i<rows.length;i++){
   const row=rows[i],{tree}=row,state=trees?.[tree.id]
   if(!state&&!row.hits)continue
   const hits=treeHits(state,now),limit=treeLimit(tree),fallen=hits===limit
   const stage=poplarStage(state,now),changed=stage!==(row.stage??'mature')
   const t=hits?(now-state.at)/1000:0
   const moving=hits>0&&t<(fallen?fallTime:.84)
   if(moving)nextUpdate=now
   else if(fallen){
    const interval=REGROW/4
    nextUpdate=min(nextUpdate,state.at+(1+Math.floor((now-state.at)/interval))*interval)
   }
   if(!moving&&!row.moving&&!changed&&hits===(row.hits??0)&&(!hits||state.at===row.at))continue
   const yaw=state?.yaw??0
   if(hits&&t>=0&&t<.84)scatter(tree,t,yaw)
   const restore=row.hits===limit
   const age=max(0,t),sway=.014*sin(age*19)*Math.exp(-age*5)
   const fall=min(1,max(0,(age-.12)/1.77))
   const bounce=max(0,age-1.89)
   // Frenar la caída al tocar la ladera. La pendiente se calculó al
   // montar el tramo en el cliente y no depende del movimiento del jugador.
   const n=row.slope
   const tilt=n?Math.atan2(n.x*sin(yaw)+n.z*cos(yaw),n.y):0
   const angle=fallen?(PI*.5-tilt)*fall**2.25-.103*Math.abs(sin(11*bounce))*Math.exp(-bounce*5):moving?sway:0
   const sink=fallen?step(age,2.52,fallTime):0
   for(const update of bend)update(i,tree,yaw,angle,sink)
   if(hits!==row.hits||state?.at!==row.at){
    if(!cut&&hits&&!fallen)cut=scars(root,crowns.children[0],rows.length,mat,ranges?.index)
    cut?.(i,tree,hits,yaw,row.hits)
   }
   if(changed||fallen&&row.at!==state.at)dirty=true
   row.hits=hits
   row.stage=stage
   row.at=state?.at
   row.moving=moving
   if(fallen||restore){
    shade(i,stage,sink)
    shades.instanceMatrix.needsUpdate=true
   }
  }
  if(!dirty)return
  stumps.count=0
  for(const pair of Object.values(shoots))for(const mesh of pair)mesh.count=0
  for(const {tree,hits,stage,r,type} of rows){
   if(hits!==treeLimit(tree))continue
   const width=trail?(type===3?.79:.56+.11*r):1
   part.position.set(tree.x,tree.y,tree.z)
   part.rotation.set(0,trees[tree.id].yaw??0,0)
   part.scale.set(width,1,width)
   part.updateMatrix()
   stumps.setMatrixAt(stumps.count++,part.matrix)
   if(!stages[stage])continue
   // Dos mallas por edad y tramo, solo al aparecer el primer ejemplar.
   if(!shoots[stage]){
    shoots[stage]=poplarShoot(root,rows.length,stages[stage])
    for(const mesh of shoots[stage]){
     mesh.name='Rebrote '+stage+' · '+mesh.material.name
     mesh.frustumCulled=false
     mesh.count=0
    }
   }
   part.rotation.y=tree.id*2.39996
   if(trail){
    // La carrasca y el olivo vuelven a abrir la copa hacia los lados.
    // El pie del brote permanece en el borde del tocón al ensancharse.
    const spread=(.42+.31*r)*(type===3?1.1:1)
    part.scale.set(spread,(.56+.22*r)*(type===3?.75:1),spread)
    part.translateX(.18*width-.21*spread)
    part.position.y-=.07
    const leaf=shoots[stage][1]
    leaf.setColorAt(leaf.count,type===3?olive:oak)
    leaf.instanceColor.needsUpdate=true
   }else part.scale.setScalar(.85+.05*r)
   part.updateMatrix()
   for(const mesh of shoots[stage])mesh.setMatrixAt(mesh.count++,part.matrix)
  }
  for(const pair of Object.values(shoots))for(const mesh of pair)mesh.instanceMatrix.needsUpdate=true
  stumps.instanceMatrix.needsUpdate=true
 }
}

function receipt(){
 const canvas=document.createElement('canvas')
 canvas.width=384;canvas.height=96
 const g=canvas.getContext('2d')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false})
 const mesh=new T.Mesh(new T.PlaneGeometry(1,.25),mat)
 mesh.name='Madera recogida'
 mesh.renderOrder=16
 mesh.userData.showAmount=amount=>{
  if(mesh.userData.amount===amount)return
  mesh.userData.amount=amount
  g.clearRect(0,0,384,96)
  g.fillStyle='#252012e8'
  g.beginPath();g.roundRect(3,3,378,90,44);g.fill()
  g.lineWidth=4;g.strokeStyle='#ffce78';g.stroke()
  g.fillStyle='#fff5dd';g.font='bold 50px Arial';g.fillText('+'+amount+' madera',89,65,269)
  g.save()
  g.translate(48,48);g.rotate(-.63)
  g.fillStyle='#bc6d34';g.fillRect(-21,-17,46,34)
  g.fillStyle='#eca956';g.fillRect(-17,-12,42,6)
  for(let i=0;i<4;i++){
   g.fillStyle=i%2?'#ffdc92':'#8c4a26'
   g.beginPath();g.ellipse(20,0,13-i*3,18-i*4,0,0,2*PI);g.fill()
  }
  g.restore()
  map.needsUpdate=true
 }
 return mesh
}

export function woodEffects(root){
 const chips=batch(root,'Astillas',new T.IcosahedronGeometry(1),new T.MeshLambertMaterial(),480)
 const part=new T.Object3D(),color=new T.Color(),label=receipt()
 root.add(label)
 const scatter=(tree,t,yaw)=>{
  for(let i=0;i<24&&chips.count<480;i++){
   const age=t-(i%6)*.012
   if(age<=0)continue
   const a=yaw+sin(2.4*i)*1.37,d=age*(.34+.67*Math.abs(sin(i)))
   const h=1.28+age*(1.71*sin(3.8*i)+.58)-4.91*age*age
   if(h<0)continue
   part.position.set(tree.x+.18*sin(yaw)+d*sin(a),tree.y+h,tree.z+.18*cos(yaw)+d*cos(a))
   part.rotation.set(i+age*18,a*5+12*age,i*2.1+age*8)
   const r=(.005+.006*(i%4))*min(1,age*40)
   part.scale.set(r,r*.43,r*2.54)
   part.updateMatrix()
   chips.setMatrixAt(chips.count,part.matrix)
   chips.setColorAt(chips.count++,color.set([0xcd9557,0x76513a,0xffdb9c][i%3]))
  }
 }
 function finish(p,now){
  if(chips.count)chips.instanceMatrix.needsUpdate=chips.instanceColor.needsUpdate=true
  const tree=woodTrees[p.chop?.id]
  const t=(now-p.chop?.at)/(p.chop?.chainsaw?1650:1000)
  // El recibo personal confirma la madera, incluso si otro jugador ya ha
  // dado el siguiente golpe sobre ese mismo árbol.
  label.visible=!!tree&&t>=0&&t<1
  if(!label.visible)return
  label.userData.showAmount(p.chop.amount??1)
  const d=clampSize(Math.hypot(p.x-tree.x,p.z-tree.z))
  const yaw=Math.atan2(p.x-tree.x,p.z-tree.z)
  label.position.set(tree.x,tree.y+1.42+.41*step(t,0,1),tree.z)
  label.rotation.y=yaw
  label.translateZ(.22)
  label.scale.setScalar(d*(.35+.08*step(t,0,.17)))
  label.material.opacity=step(t,0,.07)-step(t,.68,1)
 }
 return {begin(){chips.count=0},scatter,finish}
}

const clampSize=d=>min(2,max(.3,d-.22))
