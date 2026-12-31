import * as T from 'three'
import {canvas,texture} from './geometry.js'
import {grassMap,gravelMap,cracked} from './surfaces.js'
import {prng} from './world.js'
import {ruralGrove} from './foliage.js'
import {detailed} from './quality.js'
import {inNava,navaEntry,navaEnd,navaDemo,navaPlots,navaTrees,navaSigns,navaHeight,navaRoadZ} from './shared/nava.js'
import {cropStage,passMs} from './shared/navaCrops.js'
import {manualField} from './navaGuide.js'
import {barnYard} from './shared/pigBarn.js'
import {onBikePavement} from './shared/bikeParks.js'
import {addFieldPost} from './fieldPostModel.js'

const {sin,cos,min,max,hypot}=Math
const plots=[navaDemo,...navaPlots]
const west=navaEntry.x,east=navaEnd.x
const tile=new T.Color()
function mesh(parent,geo,mat){
 const obj=new T.Mesh(geo,mat)
 obj.receiveShadow=true
 parent.add(obj)
 return obj
}

// Paños indexados. Los surcos y las rodadas siguen la rasante que usa
// la simulación del vehículo en vez de quedar en un plano horizontal.
function grid(nx,nz,vertex){
 const xy=[],uv=[],rgb=[],idx=[]
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const [x,y,z,u,v,c=0xffffff,light=1]=vertex(i/nx,j/nz,i,j)
  xy.push(x,y,z);uv.push(u,v)
  tile.set(c).multiplyScalar(light)
  rgb.push(tile.r,tile.g,tile.b)
  if(i&&j){
   const b=i*(nz+1)+j,a=b-nz-1
   idx.push(a-1,a,b,b,b-1,a-1)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xy,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 return geo
}

function hill(x,z){
 const gap=max(west-35-x,x-east-35,z-navaRoadZ(x)-105,navaRoadZ(x)-352-z,0)
 const slope=min(gap/325,1)
 return navaHeight(x,z)+slope*slope*(3-2*slope)*(64+14*sin(.014*x+.007*z)+25*cos(z*.018)+6*cos(x*.033-z*.031))
}
function landscape(parent){
 const R=prng(87612)
 const land=new T.MeshLambertMaterial({map:grassMap,vertexColors:true})
 // Más detalle en la zona jugable. La línea del horizonte es una
 // prolongación del terreno que rodea la carretera por los cuatro lados.
 const columns=[],rows=[]
 for(let x=west-990;x<=east+990;x+=x<west-60||x>east+60?30:8)columns.push(x)
 for(let z=-1290;z<=1020;z+=z< -360||z>120?30:8)rows.push(z)
 const surface=grid(columns.length-1,rows.length-1,(u,v,i,j)=>{
  const x=columns[i],z=rows[j]+navaRoadZ(x)
  const colour=sin(x*.018+sin(z/18))+sin(z*.036-x*.007)
  const tone=colour>1?0xbbb668:colour>-.3?0xd4bf88:colour>-.84?0xd4ae71:0xc2a460
  return [x,hill(x,z)-.038,z,x/8,z/8,tone,.83+.27*R()]
 })
 mesh(parent,surface,land)
 const dirt=new T.MeshLambertMaterial({map:gravelMap,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const marks=[-3.1,-2.61,-2.08,-1.24,-.78,-.46,0,.47,.77,1.22,2.1,2.7,3.16]
 const palette=[0xac9469,0xc0ad7b,0xd7b98a,0xe9cc9d,0xc9a67c,0xeacf9d,0xd6c087,0xe6ca96,0xc8a67c,0xecd6aa,0xe2c697,0xcdb37c,0xae9867]
 const road=grid(Math.ceil((east-west+160)/3),marks.length-1,(u,v,i,j)=>{
  const x=west-80+u*(east-west+160),centre=navaRoadZ(x)
  const width=hypot(1,navaRoadZ(x+.5)-navaRoadZ(x-.5))
  const z=centre+width*(marks[j]+.105*sin(x*.13)+R()*(j===0||j===marks.length-1?.53:.07))
  return [x,hill(x,z)+.011,z,x/6,v,palette[j],.93+.12*R()]
 })
 mesh(parent,road,dirt)
 // Cada acceso desemboca en el centro de la cabecera de la finca.
 for(const t of plots){
  const {x,z}=t.gate,end=navaRoadZ(x)
  const drive=grid(6,max(2,Math.ceil((end-z)/3)),(u,v,i)=>{
   const a=x+(u-.5)*(4.2+1.6*v),b=z-2+v*(end-z+2)
   return [a,navaHeight(a,b)+.006,b,u,b/5,i===1||i===5?0xcaa174:0xddc395,.91+.11*R()]
  })
  mesh(parent,drive,dirt)
 }
}

// La tierra y las espigas se generan una sola vez. Las cuatro pasadas
// comparten las mismas coordenadas para que las líneas no salten de sitio.
function fieldMap(stage){
 const R=prng(719)
 return texture(canvas(512,512,(g,w,h)=>{
  if(cracked.image)g.drawImage(cracked.image,0,0,w,h)
  else {g.fillStyle='#97704b';g.fillRect(0,0,w,h)}
  const base={fallow:'#c69b67',plowed:'#664331',sown:'#966139',fed:'#82723a',harvestable:'#daac4d',harvested:'#b48950'}[stage]
  g.globalAlpha=stage==='fallow'?.53:.68
  g.fillStyle=base;g.fillRect(0,0,w,h)
  g.globalAlpha=1
  const gap=stage==='fallow'?32:16
  for(let i=0;i<h;i+=gap){
   const y=i+R()*2
   g.fillStyle=stage==='fallow'?'#ffdfa225':'#44280d55'
   g.fillRect(0,y,w,6)
   g.fillStyle=stage==='fallow'?'#4c321827':'#ffd7973b'
   g.fillRect(0,y+7,w,4)
  }
  for(let i=0;i<9500;i++){
   const x=R()*w,y=R()*h
   const sprout=stage==='fed'&&y%gap<12
   g.fillStyle=sprout?(i%2?'#728333':'#566522'):i%3?'#3b1a0c37':'#ffeba45a'
   g.fillRect(x,y,1+6*R(),1+R()*2)
  }
 }))
}

function grassCard(ripe,weed=false){
 const R=prng(ripe?891:82)
 const map=texture(canvas(256,128,(g,w,h)=>{
  for(let i=0;i<225;i++){
   const x=R()*w,y=.09*h+.4*h*R()+(weed?.51*h*(x/(w*.5)-1)**2:0)
   const u=weed?x:.99*x+R()*37-16
   const base=weed?x*.6+w*.2:x
   g.lineWidth=1+R()
   g.strokeStyle=i%3?'#ecdfba':'#a47c4f'
   g.beginPath();g.moveTo(base,h);g.quadraticCurveTo((base+x)/2,y+21,u,y);g.stroke()
   if(ripe){
    g.strokeStyle=i%2?'#fde5a4':'#d0a864';g.lineWidth=3
    g.beginPath();g.moveTo(u,y);g.lineTo(u+3,y-10);g.stroke()
   }
  }
 }),false)
 return new T.MeshLambertMaterial({map,alphaTest:.47,side:T.DoubleSide})
}
const transform=new T.Object3D()
function instance(obj,i,x,y,z,w,h,d,yaw,color){
 transform.position.set(x,y,z)
 transform.rotation.set(0,yaw,0)
 transform.scale.set(w,h,d)
 transform.updateMatrix()
 obj.setMatrixAt(i,transform.matrix)
 obj.setColorAt(i,tile.set(color))
}
const grain={wheat:[.82,0xedc476],barley:[.68,0xdda851],oats:[.98,0xffdd97]}
function cereal(parent,t,stage,crop,card){
 const R=prng(t.x),[height,colour]=grain[crop]??grain.wheat
 const ripe=stage==='harvestable',step=detailed?1.1:1.55
 const cols=Math.floor(t.width/2.1),rows=Math.floor(t.depth/step)
 const stubble=new T.PlaneGeometry(1,1).translate(0,.5,0)
 const obj=new T.InstancedMesh(stubble,card,cols*rows*2)
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const x=t.x+(i+.5)*t.width/cols+.2*(R()-.5),z=t.z+(j+.5)*t.depth/rows+.24*(R()-.5)
  const h=(ripe?height:.29)*(.87+.25*R()),c=ripe?colour:0x99c549
  const column=ripe?cols-1-i:i
  for(let a=0;a<2;a++)instance(obj,(column*rows+j)*2+a,x,navaHeight(x,z)-.04,z,
   a?step*1.34:2.32,h,1,a*Math.PI/2+1.25*(R()-.5),c)
 }
 obj.receiveShadow=true
 obj.computeBoundingSphere()
 parent.add(obj)
 return obj
}

function fields(parent){
 const R=prng(668),soil={},cards={}
 const before={plow:'fallow',sow:'plowed',feed:'sown',harvest:'harvestable'}
 function material(stage,manual=false){
  if(manual){
   const key=stage+'-long'
   if(!soil[key]){
    const m=soil[key]=material(stage).clone()
    m.map=m.map.clone()
    m.map.rotation=Math.PI/2
   }
   return soil[key]
  }
  return soil[stage]??=new T.MeshLambertMaterial({map:fieldMap(stage),vertexColors:true,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 }
 const guide=manualField(parent,material)
 const beds=plots.map((t,i)=>{
  const tint=[0xe9c999,0xe0ba8e,0xffddac,0xecca9e,0xbfa07f][i%5]
  const cols=Math.ceil(t.width/2)
  const geo=grid(cols,Math.ceil(t.depth/4),(u,v)=>{
   const x=t.x+t.width*u,z=t.z+t.depth*v
   const weather=.88+.16*R()+.05*sin(x*.13+z*.09)
   return [x,navaHeight(x,z)+.003,z,(x-t.x)/9,(z-t.z)/9,tint,weather]
  })
  const field=mesh(parent,geo,material('fallow'))
  return {field,t,cols}
 })
 return (player,camera)=>{
  const now=player.navaNow??Date.now()
  for(const bed of beds){
   const {field,t,cols}=bed
   const state=player.navaFields?.[t.id]
   const stage=state?cropStage(state,now):'fallow'
   const longitudinal=!!state?.model&&state.passMs===0
   field.visible=Math.abs(camera.x-t.center[0])<710
   // El tractor atraviesa la finca hacia +X. Una sola malla, dividida
   // en dos grupos, va dejando la tierra trabajada tras el apero.
   const duration=passMs(state)
   const progress=state?.tool&&duration?max(0,min(1,(now-state.since)/duration)):1
   const old=progress<1&&before[state.tool]
   if(old){
    const geo=field.geometry,count=geo.index.count
    const split=Math.round(cols*progress)*(count/cols)
    if(bed.split!==split||bed.stage!==stage){
     geo.clearGroups()
     geo.addGroup(0,split,0);geo.addGroup(split,count-split,1)
     field.material=[material(stage),material(old)]
     bed.split=split
    }
   }else if(stage!==bed.stage||bed.split!=null||bed.longitudinal!==longitudinal){
    field.geometry.clearGroups()
    field.material=material(stage,longitudinal)
    bed.split=null
   }
   bed.longitudinal=longitudinal
   bed.stage=stage
   const visibleStage=old==='harvestable'?old:stage
   const crop=state?.cereal??(old==='harvestable'?bed.crop:null)
   const gap=max(Math.abs(camera.x-t.center[0])-t.width/2,Math.abs(camera.z-t.center[1])-t.depth/2)
   if((visibleStage!==bed.visibleStage||crop!==bed.crop||gap>165)&&bed.stalks){
    parent.remove(bed.stalks)
    bed.stalks.geometry.dispose();bed.stalks.dispose()
    bed.stalks=null
   }
   bed.visibleStage=visibleStage;bed.crop=crop
   if(visibleStage==='fed'||visibleStage==='harvestable'||visibleStage==='sown'&&state.readyAt&&now-state.since>60000){
    const ripe=visibleStage==='harvestable'
    if(gap<96&&!bed.stalks)bed.stalks=cereal(parent,t,visibleStage,crop,cards[visibleStage]??=grassCard(ripe))
    if(bed.stalks){
     bed.stalks.visible=gap<96
     const fraction=ripe&&old?1-progress:progress
     bed.stalks.count=Math.round(bed.stalks.instanceMatrix.count*fraction)
    }
   }
   guide(bed,player.farmWork?.plot===t.id?player.farmWork:null,stage)
  }
 }
}

// Hitos de piedra, tomillos, rastrojo y algún montón de caliza en las
// orillas. Los tres lotes de instancias no crecen con cada visita.
function margins(parent){
 const R=prng(76192)
 const stones=[],tufts=[],markers=[]
 function edge(x,z,density){
  if(R()<density){
   const y=navaHeight(x,z)
   const w=.08+.27*R()
   stones.push([x,y-.025,z,1.3*w,.51*w,w,R()*6.28,R()<.5?0xb1a082:0x917456])
  }
  if(R()<.51){
   const w=.24+.69*R(),h=.18+.4*R(),angle=R()*3.14
   for(const a of [angle,angle+1.57])tufts.push([x,navaHeight(x,z)-.07,z,w,h,1,a,R()<.55?0x918245:0xc2a264])
  }
 }
 for(let x=west-16;x<east+16;x+=.96){
  const width=hypot(1,navaRoadZ(x+.5)-navaRoadZ(x-.5))
  for(const s of [-1,1]){
   const z=navaRoadZ(x)+s*(3.25+R()*3)*width
   if(s<0&&plots.some(t=>Math.abs(t.gate.x-x)<3.2||z<t.z+t.depth&&x>=t.x&&x<=t.x+t.width))continue
   edge(x,z,.15)
  }
  if(R()<.37){
   const z=navaRoadZ(x)+9+R()*83
   for(let j=0;j<12;j++)edge(x+R()*3,z+R()*3,.63)
  }
 }
 for(const t of plots){
  for(const [x,z] of t.pts){
   const y=navaHeight(x,z)
   markers.push([x,y+.26,z,.24,.63,.24,0,0xe4d8c0],[x,y+.62,z,.248,.096,.248,0,0xb63823])
  }
  for(let i=0;i<t.depth;i+=1.2)edge(t.x-.7-R()*1.8,t.z+i,.32)
  for(let i=0;i<t.width;i+=1.15)edge(t.x+i,t.z-.7-R()*1.8,.22)
 }
 const solid=new T.MeshLambertMaterial(),rock=new T.IcosahedronGeometry(1)
 const blade=new T.PlaneGeometry(1,1).translate(0,.5,0),dry=grassCard(false,true)
 const copses=navaTrees.map(t=>[t.x,t.y,t.z,t.r,0,true])
 for(let i=0;i<120;i++){
  const x=west-140+R()*(east-west+280),z=navaRoadZ(x)+(i%2?108:-365)+(2*(i%2)-1)*R()*134
  copses.push([x,hill(x,z),z,2+R()*2,0,false])
 }
 // Dividir los 2,25 km en tramos para no enviar al móvil las piedras ni
 // la vegetación del otro extremo de la carretera.
 const runs=[]
 for(let x=west-150;x<east+150;x+=230){
  const here=([px])=>px>=x&&px<x+230
  const detail=new T.Group(),trees=new T.Group()
  for(const [list,geo,mat] of [[stones,rock,solid],[markers,new T.BoxGeometry(),solid],[tufts,blade,dry]]){
   const visible=list.filter(a=>here(a)&&!barnYard(a[0],a[2])&&!onBikePavement(a[0],a[2],.5))
   if(!visible.length)continue
   const obj=new T.InstancedMesh(geo,mat,visible.length)
   for(const [i,args] of visible.entries())instance(obj,i,...args)
   obj.receiveShadow=true
   obj.castShadow=list===markers
   detail.add(obj)
  }
  ruralGrove(trees,copses.filter(here),x)
  parent.add(trees,detail)
  runs.push({x:x+115,detail,trees})
 }
 return camera=>{
  for(const run of runs){
   const distance=Math.abs(camera.x-run.x)
   run.detail.visible=distance<270
   run.trees.visible=distance<572
  }
 }
}

function signs(parent){
 const wood=new T.MeshLambertMaterial({color:0x65472f})
 const post=new T.BoxGeometry(.114,1.26,.114)
 const boards=[]
 for(const sign of navaSigns){
  const {x,z,heading,plot}=sign
  if(sign.guide){
   boards.push({group:addFieldPost(parent,sign,navaHeight(x,z)),sign})
   continue
  }
  const group=new T.Group()
  group.position.set(x,navaHeight(x,z),z)
  group.rotation.y=heading;parent.add(group)
  const width=plot?2.16:3.24,h=plot?1.06:1.26
  const block=mesh(group,post,wood)
  block.position.y=.53;block.castShadow=true
  const frame=mesh(group,new T.BoxGeometry(width+.09,h+.08,.126),wood)
  frame.position.y=1.62;frame.castShadow=true
  const face=texture(canvas(512,256,()=>{}),false)
  const mat=new T.MeshLambertMaterial({map:face})
  const plane=new T.PlaneGeometry(width,h)
  for(const side of [-1,1]){
   const card=mesh(group,plane,mat)
   card.position.set(0,1.62,side*.068)
   card.rotation.y=side===1?0:Math.PI
  }
  boards.push({group,face,plot,sign})
 }
 return (player,camera)=>{
  for(const b of boards){
   const {face,plot,sign,group}=b
   group.visible=Math.abs(sign.x-camera.x)<138&&Math.abs(sign.z-camera.z)<138
   if(!group.visible||sign.guide)continue
   const owner=plot&&player.navaFields?.[plot.id]?.owner
   const mine=plot&&player.navaOwned?.includes(plot.id)
   const leased=plot&&player.navaLeased?.includes(plot.id),rented=plot&&player.navaRented?.includes(plot.id)
   const text=sign.text|| (plot===navaDemo?'Jules':plot.id)
   const info=plot?(plot===navaDemo?'TIERRA DE LABOR':rented?'TU RENTO':leased?'TU PARCELA · A RENTO':mine?'TU PARCELA':owner||'SE VENDE'):'CAMINO DEL CEMENTERIO'
   if(b.info===info)continue
   b.info=info
   const g=face.image.getContext('2d')
   const main=rented?'#195951':mine?'#264d39':!plot?'#225248':plot===navaDemo?'#633c1f':'#483b2d'
   g.fillStyle=main;g.fillRect(0,0,512,256)
   g.strokeStyle='#e7d6ae';g.lineWidth=4
   g.strokeRect(10,10,492,236)
   g.fillStyle='#ffedbe';g.textAlign='center'
   g.font='bold 43px Cond, sans-serif';g.fillText(info,256,62,455)
   g.font='bold 118px Cond, sans-serif';g.fillText(text,256,176,452)
   const footer=plot?(plot===navaDemo?'LA NAVA':
    (plot.area/10000).toLocaleString('es-ES',{maximumFractionDigits:3})+' ha'+(mine||owner?'':'    ·    '+plot.price+' monedas')):'ROBLEDO'
   g.font='bold 38px Cond, sans-serif';g.fillText(footer,256,225,465)
   face.needsUpdate=true
  }
 }
}

export function createNavaView(scene){
 // No crear texturas, follaje ni mallas hasta el primer viaje.
 let terrain,updateFields,updateSigns,updateMargins
 return (player,camera)=>{
  const visible=inNava(player.x,player.z)||inNava(camera.x,camera.z)
  if(terrain)terrain.visible=visible
  if(!visible)return
  if(!terrain){
   terrain=new T.Group()
   terrain.name='La Nava'
   landscape(terrain)
   updateFields=fields(terrain)
   updateMargins=margins(terrain)
   updateSigns=signs(terrain)
   scene.add(terrain)
  }
  updateFields(player,camera)
  updateMargins(camera)
  updateSigns(player,camera)
 }
}
