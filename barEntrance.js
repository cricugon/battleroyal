import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {doorHalf as half,doorHeight as height} from './shared/barNuevo.js'

const {smoothstep,clamp}=T.MathUtils

// Dos hojas correderas en el hueco entre la piedra de la fachada y la
// pared del salón. Ambos lados llevan junquillos, juntas y tiradores.
function slidingLeaf(parent,kit,side,glass){
 const group=new T.Group()
 parent.add(group)
 group.position.set(side*.392,0,-.076)
 const parts=kit(group),{box,rod,panel}=parts.frame()
 const aluminium=0x9a9d99,rubber=0x242a2d
 for(const sign of [-1,1]){
  box(sign*.363,1.165,0,.058,2.29,.052,aluminium)
  box(sign*.391,1.165,0,.005,2.28,.042,rubber)
  box(sign*.353,1.165,0,.008,2.28,.054,0xc7c8c0)
 }
 for(const [y,h] of [[.102,.165],[.89,.084],[2.277,.066]]){
  box(0,y,0,.675,h,.05,aluminium)
  box(0,y+h/2-.006,0,.675,.01,.054,0xdee0d8)
  box(0,y-h/2+.006,0,.675,.01,.054,0x525b5c)
 }
 for(const [low,high] of [[.18,.85],[.93,2.25]]){
  const y=(high+low)/2,h=high-low
  for(const s of [-1,1]){
   box(s*.329,y,0,.014,h,.036,rubber)
   box(0,y+s*(h/2-.006),0,.65,.012,.036,rubber)
  }
  panel(0,y,0,.653,h-.014,glass)
 }
 const x=-side*.357
 for(const s of [-1,1]){
  for(const y of [.965,1.244])rod(x,y,s*.022,x,y,s*.053,.012,0x777e81)
  rod(x,.952,s*.052,x,1.257,s*.052,.016,0xd7d8d1)
 }
 box(x,.89,0,.024,.044,.058,0x444646)
 parts.finish()
 return group
}

function windowGlass(g,w,h){
 const blue=g.createLinearGradient(0,0,w*.5,h)
 for(const [at,color] of [[0,'#1b2c38'],[.46,'#586b71'],[.6,'#35484e'],[1,'#213136']])blue.addColorStop(at,color)
 g.fillStyle=blue;g.fillRect(0,0,w,h)
 const shine=g.createLinearGradient(0,0,w,h*.26)
 for(const [at,a] of [[0,0],[.22,.04],[.23,.17],[.37,.045],[.39,.16],[.41,.03],[.64,0],[1,.09]])shine.addColorStop(at,'rgba(226,243,255,'+a+')')
 g.fillStyle=shine;g.fillRect(0,0,w,h)
 g.shadowColor='#080c11';g.shadowBlur=22;g.strokeStyle='#1a2429';g.lineWidth=7;g.strokeRect(0,0,w,h)
}

// Se agrupan las tiras en una sola malla. Al apartarse siguen sujetas al
// carril superior, con un poco más de vuelo junto al suelo.
function stripCurtain(parent,kit){
 const {rand,print}=kit
 const sheet=print(128,512,(g,w,h)=>{
  const gloss=g.createLinearGradient(0,0,w,0)
  for(const [at,c] of [[0,'#777572'],[.03,'#e1dbcd'],[.15,'#a8a6a1'],[.69,'#d7d4cb'],[.93,'#b3b0a7'],[.98,'#ede5d9'],[1,'#76726e']])gloss.addColorStop(at,c)
  g.fillStyle=gloss;g.fillRect(0,0,w,h)
  const shade=g.createLinearGradient(0,0,0,h)
  for(const [at,c] of [[0,'#1e1713ad'],[.19,'#201e200c'],[.76,'#3b353208'],[1,'#37271746']])shade.addColorStop(at,c)
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  for(let i=0;i<80;i++){
   g.fillStyle=i%2?'#ffffff0d':'#2a231b0b'
   g.fillRect(rand()*w,rand()*h,rand()*2,rand()*h)
  }
 },true)
 sheet.opacity=.78
 const strips=[],curves=[],count=12,width=half/count
 for(const s of [-1,1])for(let i=0;i<count;i++){
  const strip=new T.PlaneGeometry(width,1,2,12)
  const pos=strip.attributes.position
  const length=height-.046-rand()*.031,shift=(rand()-.5)*.045,twist=(rand()-.5)*.024
  for(let j=0;j<pos.count;j++){
   const u=pos.getX(j)/width,t=.5-pos.getY(j)
   const x=s*(i+.5)*width+u*(width-.001)+shift*t*t
   const y=height-.031-length*t
   const z=.045+.008*(i%2)+.004*(1-4*u*u)+twist*t+.012*Math.sin(6*t+i)
   pos.setXYZ(j,x,y,z)
   const gather=s*(half-.014-i*.005)+u*.019
   const bend=smoothstep(t,0,.31)
   curves.push(x+(gather-x)*bend,y+.085*bend*t*(1-i/count),z+bend*(.028+.044*Math.sin(i)))
  }
  strips.push(strip)
 }
 const geo=mergeGeometries(strips)
 geo.morphAttributes.position=[new T.Float32BufferAttribute(curves,3)]
 const curtain=new T.Mesh(geo,sheet)
 curtain.renderOrder=3
 parent.add(curtain)
 for(const g of strips)g.dispose()
 return curtain
}

export const atBarDoor=local=>local&&Math.abs(local.x)<1.55&&Math.abs(local.z)<3.15

export function barEntrance(scene,door,kit){
 const portal=new T.Group()
 portal.name='Bar Nuevo · cortina y puerta acristalada'
 portal.position.set(door.x,door.y,door.z)
 portal.rotation.y=door.yaw
 scene.add(portal)
 const parts=kit(portal),{box}=parts.frame()
 box(0,height-.032,.045,1.58,.064,.08,0xb9b2a1)
 box(0,height-.063,.047,1.56,.009,.05,0x524a42)
 for(const s of [-1,1])box(s*.779,1.17,-.061,.026,height,.183,0x787874)
 box(0,2.32,-.071,1.58,.062,.15,0x79796e)
 box(0,.006,-.047,1.58,.012,.227,0xa19c8f)
 for(const z of [-.11,-.041])box(0,.015,z,1.56,.007,.012,0x42413e)
 const glass=parts.print(256,512,windowGlass,true)
 glass.opacity=1
 const leaves=[-1,1].map(s=>slidingLeaf(portal,kit,s,glass))
 const curtain=stripCurtain(portal,parts)
 parts.finish()
 let progress=0
 return (local,allowed,dt)=>{
  if(!local&&!progress)return false
  const front=atBarDoor(local)
  const open=front&&allowed
  // Desde cerca se entreabren las tiras aunque la cerradura siga echada.
  const part=front&&Math.abs(local.x)<1.08&&Math.abs(local.z)<2.16
  const goal=open?1:(part ? .31 : 0)
  const speed=dt/(progress<goal ? .39 : .49)
  progress=clamp(goal,progress-speed,progress+speed)
  if(open&&Math.abs(local.z)<.88)progress=1
  const gap=smoothstep(progress,.31,1)
  leaves[0].position.x=-.392-.78*gap
  leaves[1].position.x=.392+.78*gap
  curtain.morphTargetInfluences[0]=smoothstep(progress,0,.83)
  const inside=local&&local.z<0
  curtain.renderOrder=inside?-1:3
  glass.opacity=inside ? .46 : 1-.27*gap
  // Apartar las tiras de una puerta cerrada no requiere dibujar el salón.
  return gap>0
 }
}
