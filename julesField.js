import * as T from 'three'
import {attach,piece,shadow} from './corderoModel.js'
import {narrow,shot,setAt} from './fiestaMotion.js'
import {navaHeight} from './shared/nava.js'
import {passMs} from './shared/navaCrops.js'
import {tractorModel} from './julesMachinery.js'
import {createJules} from './julesActors.js'

const {sin,cos,min,max,PI}=Math
const {smoothstep:step}=T.MathUtils
const grain=new T.IcosahedronGeometry(1,0)
const earth=new T.MeshLambertMaterial()

// Proyectar terrones, grano o líquido desde la posición de cada reja o
// boquilla. La fase absoluta mantiene la misma toma tras una reconexión.
export function spread(tool){
 const feed=tool==='feed',seed=tool==='sow',bike=tool==='bike',chaff=tool==='harvest',dry=tool==='spreader'
 const count=bike?46:feed?154:78
 const obj=new T.InstancedMesh(grain,earth,count)
 const temp=new T.Object3D(),tone=new T.Color()
 obj.name='Labor · '+tool
 obj.frustumCulled=false
 for(let i=0;i<count;i++){
  const color=seed||chaff?0xf7c75a:feed?0x55452a:dry?0x966437:i%3===0?0xc68a4d:0x754626
  obj.setColorAt(i,tone.setHex(color).multiplyScalar(.62+.16*(i%5)))
 }
 obj.userData.pose=t=>{
  for(let i=0;i<count;i++){
   const k=(i*.618+t*(bike?1.31:feed?3.5:seed?2.45:1.75))%1
   const x=feed?((i%11)-5)*.285:seed?((i%13)-6)*.212:bike?0:((i%6)-2.5)*.476
   const y=feed?.464-.41*k*k:seed?.718-.66*k*k:.12+(bike?3.23:chaff?3.71:1.66)*k*(1-k)
   const z=feed?-5.75-.69*k:bike?-.45-2.27*k:chaff?3.62-.9*k:-2.89-(seed?.338:1.12)*k
   const r=(seed?.019:feed?.026:chaff?.027:.039+.009*(i%4))*(1-.59*k)
   if(dry){
    // Los dos rotores lanzan el abono sólido en abanico desde la caja.
    const side=i%2?-1:1
    temp.position.set(side*(.424+k*(.67+sin(i))),.08+(1.16+.32*sin(i)+2*k)*(1-k),-5.62-1.57*k)
   }else temp.position.set(x+sin(i)*k*(bike?.549:.17),y,z)
   temp.rotation.set(feed?-.89*k:14*k,feed?0:i,0)
   temp.scale.set(r,r,feed?.068:r*1.63)
   temp.updateMatrix()
   obj.setMatrixAt(i,temp.matrix)
  }
  obj.instanceMatrix.needsUpdate=true
 }
 obj.userData.dispose=()=>obj.dispose()
 return obj
}

// Surco de un metro de largo en el eje X, ampliado sólo hasta el apero.
export function furrow(stage){
 const wet=stage==='feed',seed=stage==='sow'
 return piece('Surcos · '+stage,({box,part})=>{
  const c=wet?0x513922:seed?0x94613a:0x62402f
  box(c,0,.026,0,1,.04,3.15)
  for(let j=0;j<12;j++){
   const z=(j-5.5)*.262
   box(wet?0x493122:seed?0xa57444:0x835032,0,.056,z,1,.061,.137,0,.28)
   box(c,0,.063,z+.071,1,.058,.094,0,-.31)
   for(let i=0;i<16;i++){
    const a=sin(j*3.1+i*3.31)
    part(new T.OctahedronGeometry(1).scale(.003,.051+a*.022,.069),i%4?c:0x795335,
     (i-7.5+.32*a)/16,.074,z+.075*a)
   }
  }
 })
}
export function line(mesh,x,z,finish,h=0){
 const d=finish-x
 mesh.visible=Math.abs(d)>.01
 mesh.position.set(x+d*.5,h,z)
 mesh.scale.x=Math.max(.001,Math.abs(d))
}
export function fieldRig(parent,tool,model){
 const tractor=tractorModel(undefined,undefined,model)
 // Al conducir, trafficView coloca la máquina y proyecta su propia sombra.
 if(parent){
  attach(parent,tractor)
  shadow(tractor,1.98,2.899)
 }
 const spray=attach(tractor,spread(tool))
 const cleanup=tractor.userData.dispose
 tractor.userData.dispose=()=>{spray.userData.dispose();cleanup()}
 tractor.userData.spray=spray
 return tractor
}

// Dos pasadas contiguas y giro de cabecera. La primera mano marca el
// borde que sirve de referencia a la vuelta. Los aperos se alzan al girar.
export function lesson(cast,base,tool,t,duration){
 const f=t/duration,p=narrow()
 const tractor=cast.get('tractor',()=>fieldRig(cast.root,tool))
 const a=step(f,.026,.441),b=step(f,.56,.982)
 const turn=step(f,.44,.56),angle=turn*PI
 const x=-28+56*(a-b)+1.58*sin(angle),z=-1.58+1.58*cos(angle)
 const yaw=PI/2+angle
 const length=56*(a+b)+angle*1.58
 setAt(tractor,x,.027,z,yaw)
 const lead=tool==='feed'?6.31:3.039
 const end=21.6
 const active=Math.abs(x-lead*sin(yaw))<end&&(f<.441||f>.56)
 const spray=tractor.userData.spray
 spray.visible=active
 if(active)spray.userData.pose(t)
 tractor.userData.pose(length/.76,0,0,{time:t,steer:.57*sin(angle),driver:'Jules',
  driverModel:createJules,tool,working:active})
 const last=tool==='feed'?'sow':tool==='sow'?'plow':null
 for(let i=0;i<2;i++){
  const sign=i?-1:1,depth=-3.16*i
  const trail=cast.get('line'+i,()=>furrow(tool))
  const left=-sign*end
  const progress=i?b:a
  const right=sign*max(-end,min(end,-28+56*progress-lead))
  line(trail,left,depth,right,.031)
  if(last){
   const soil=cast.get('soil'+i,()=>furrow(last))
   line(soil,left,depth,-left)
  }
 }
 const follow=(side,height,dist,h,aim=0)=>{
  const u=sin(yaw),v=cos(yaw)
  const room=1+.64*p
  return shot(base,x+(v*side+u*dist)*room,height,z+(v*dist-u*side)*room,x+u*aim,h,z+v*aim)
 }
 if(f<.162)return follow(-6.12+9*f,2.69-f*6,7.46,1.22,-.632)
 if(f<.237)return follow(-3.04,2.021,1.88,1.961,-.65)
 if(f<.417)return follow(-2.611-1.11*p,.739+1.18*step(f,.24,.41),-lead-2.16,.41,-lead+.449)
 if(f<.577)return shot(base,31+3*p,13.74+4*p,7.88+1.5*p,26.8,1,-1.546)
 if(f<.803)return follow(6.983,3.684-1.172*step(f,.58,.8),-lead-2.76,.931,-lead*.63)
 return follow(-6.69,3.631+3.696*step(f,.8,1),2.72,1.098,-2.691)
}

// En la pasada automática conduce el propietario o Jules si se le contrata.
// Las cuatro ruedas siguen la rasante de la parcela real.
export function createFieldTractor(scene,driverModel){
 let tractor,last
 function hide(){
  tractor?.userData.dispose()
  tractor?.removeFromParent()
  tractor=last=null
 }
 function update(plot,tool,t,f={}){
  if(tool==='feed'&&f.fertilizer==='poultry')tool='spreader'
  const key=tool+':'+f.model
  if(key!==last){
   hide();last=key
   tractor=fieldRig(scene,tool,f.model)
  }
  const p=narrow(),a=max(0,min(1,t*1000/passMs(f)))
  const width=plot.width-16,travel=width*a
  const x=plot.x+8+travel,z=f.rowZ??plot.z+plot.depth-12
  const y=navaHeight(x,z)+.039
  const pitch=-Math.atan((navaHeight(x+1.15,z)-navaHeight(x-1.15,z))/2.3)
  const roll=Math.atan((navaHeight(x,z-1)-navaHeight(x,z+1))*.5)
  tractor.position.set(x,y,z)
  tractor.rotation.set(pitch,PI*.5,roll,'YXZ')
  tractor.userData.pose(travel/.76,0,0,{time:t,driver:f.hired?'Jules':'jugador',
   driverModel:f.hired?createJules:()=>driverModel?.(),tool,working:true})
  tractor.userData.spray.userData.pose(t)
  const side=tool==='harvest'?1:-1
  const far=1+p*.61
  return shot({x,y,z},side*(3.74+1.73*cos(a*PI))*far,3.08+sin(a*PI),7.88*far,side*1.309,1.017,0)
 }
 return {update,hide}
}
