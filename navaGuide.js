import * as T from 'three'
import {navaHeight,navaPlots,workPlotAt,canFarmNava} from './shared/nava.js'
import {farmLabels,furrows} from './shared/navaRows.js'
import {canvas,texture} from './geometry.js'

const stages={plow:'plowed',sow:'sown',feed:'fed',harvest:'harvested'}
function arrows(parent){
 const map=texture(canvas(128,128,g=>{
  g.beginPath()
  g.moveTo(64,9);g.lineTo(120,74);g.lineTo(120,114)
  g.lineTo(64,57);g.lineTo(8,114);g.lineTo(8,74);g.closePath()
  g.strokeStyle='#4b3515';g.lineJoin='round';g.lineWidth=12;g.stroke()
  g.fillStyle='#ffde57';g.fill()
 }),false)
 const plane=new T.PlaneGeometry(3.2,3.8).rotateX(-Math.PI/2)
 const mat=new T.MeshBasicMaterial({map,alphaTest:.4,toneMapped:false})
 const capacity=Math.max(...navaPlots.map(t=>furrows(t).total))
 const obj=new T.InstancedMesh(plane,mat,capacity)
 obj.frustumCulled=false
 parent.add(obj)
 return obj
}

// Reordenar únicamente los índices de la parcela activa. Dos materiales
// pintan los tramos visitados y la tierra pendiente, también en marcha atrás.
export function manualField(parent,material){
 let signs,last,original,key,standing
 return (bed,work,stage)=>{
  if(!work&&last!==bed)return
  const {field,t,stalks}=bed,geo=field.geometry,index=geo.index
  if(!work){
   index.array.set(original)
   index.needsUpdate=true
   geo.clearGroups()
   field.material=material(stage,bed.longitudinal)
   if(standing&&stalks){
    stalks.instanceMatrix.array.set(standing)
    stalks.instanceMatrix.needsUpdate=true
   }
   signs.visible=false
   last=standing=key=null
   return
  }
  if(key===work.done&&bed===last)return
  if(last!==bed){
   signs??=arrows(parent)
   last=bed
   original=index.array.slice()
  }
  key=work.done
  const r=furrows(t),marks=work.marks
  const hit=(x,z)=>{
   const i=Math.round((x-r.x)/r.dx),j=Math.max(0,Math.min(r.rows-1,Math.round((z-r.z)/r.dz)))
   return marks[i]&(1<<j)
  }
  const pos=geo.attributes.position
  let left=0,right=index.count
  for(let k=0;k<index.count;k+=6){
   const a=original[k],b=original[k+2]
   const done=hit((pos.getX(a)+pos.getX(b))/2,(pos.getZ(a)+pos.getZ(b))/2)
   const start=done?left:right-=6
   for(let j=0;j<6;j++)index.array[start+j]=original[k+j]
   if(done)left+=6
  }
  index.needsUpdate=true
  geo.clearGroups()
  geo.addGroup(0,left,0);geo.addGroup(left,index.count-left,1)
  field.material=[material(stages[work.action],true),material(stage,bed.longitudinal)]
  if(stalks&&work.action==='harvest'){
   const data=stalks.instanceMatrix.array
   standing??=data.slice()
   for(let k=0;k<data.length;k+=16)if(hit(data[k+12],data[k+14]))data[k+5]=0
   stalks.instanceMatrix.needsUpdate=true
  }
  const matrix=new T.Matrix4()
  signs.visible=true
  signs.count=0
  for(let i=0;i<r.cols;i++)for(let j=0;j<r.rows;j++){
   if(marks[i]&(1<<j))continue
   const x=r.x+r.dx*i,z=r.z+r.dz*j
   const y=navaHeight(x,z)+(work.action==='harvest'?1.16:work.action==='feed'?.48:.23)
   matrix.makeRotationY(i%2*Math.PI).setPosition(x,y,z)
   signs.setMatrixAt(signs.count++,matrix)
  }
  signs.instanceMatrix.needsUpdate=true
 }
}

let panel,title,chart,bar,hint
export function paintFarmWork(player,car,now){
 const work=player.farmWork
 const plot=(player.navaOwned?.length||player.navaRented?.length)&&workPlotAt(player.x,player.z)
 const f=plot&&canFarmNava(player,plot.id)&&player.navaFields?.[plot.id]
 const automatic=f?.model&&f.since+f.passMs>now
 if(!automatic&&(!work||!car)){
  if(panel&&!panel.hidden)panel.hidden=true
  return
 }
 if(!panel){
  panel=document.createElement('div')
  panel.id='farmWork'
  panel.innerHTML='<canvas width="108" height="132"></canvas><div><strong></strong><div><i></i></div><span>Sigue las flechas · Baja para pausar</span></div>'
  title=panel.querySelector('strong')
  bar=panel.querySelector('i')
  hint=panel.querySelector('span')
  chart=panel.firstChild.getContext('2d')
  document.getElementById('hud').append(panel)
 }
 if(panel.hidden)panel.hidden=false
 const pct=automatic?Math.max(0,Math.floor((now-f.since)/f.passMs*100)):Math.floor(work.done/work.total*100)
 const caption=automatic?(f.hired?'Jules':'Nava 145')+' · '+farmLabels[f.tool]+' · '+Math.ceil((f.since+f.passMs-now)/1000)+' s':
  work.saving?'Guardando…':work.plot+' · '+farmLabels[work.action]+' · '+pct+' %'
 if(title.textContent!==caption){
  title.textContent=caption
  chart.canvas.hidden=!!automatic
  hint.hidden=!!automatic
 }
 if(bar.style.width!==pct+'%')bar.style.width=pct+'%'
 if(automatic)return
 const t=navaPlots.find(t=>t.id===work.plot),r=furrows(t)
 const g=chart,dx=96/r.cols,dz=116*r.dz/t.depth
 g.clearRect(0,0,108,132)
 g.fillStyle='#0c1918';g.fillRect(6,8,96,116)
 for(let i=0;i<r.cols;i++)for(let j=0;j<r.rows;j++){
  g.fillStyle=work.marks[i]&(1<<j)?'#4c997c':'#ffce57'
  g.fillRect(7+i*dx,8+116*16/t.depth+(j-.5)*dz,dx-2,dz-.65)
 }
 g.save()
 g.translate(6+(car.x-t.x)*96/t.width,8+(car.z-t.z)*116/t.depth)
 g.rotate(-car.yaw)
 g.beginPath();g.moveTo(0,12);g.lineTo(-8,-9);g.lineTo(0,-6);g.lineTo(8,-9);g.closePath()
 g.lineWidth=4;g.strokeStyle='#142524';g.stroke();g.fillStyle='white';g.fill()
 g.restore()
}
