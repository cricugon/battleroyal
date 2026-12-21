import * as T from 'three'
import {coinStamp} from './coinIcon.js'
import {hash} from './appearance.js'

// Both faces and the milled edge share one atlas, including at the lowest
// graphics setting. Leave the top strip for the grooves around the edge.
function coinMaterial(){
 const canvas=document.createElement('canvas')
 canvas.width=256;canvas.height=288
 const g=canvas.getContext('2d')
 g.fillStyle='#ffcb37';g.fillRect(0,0,256,288)
 g.fillStyle='#ac5314'
 for(let x=0;x<256;x+=4)g.fillRect(x,0,2,28)
 g.translate(0,32);g.scale(256/24,256/24)
 function disc(r,colors){
  const gradient=g.createLinearGradient(3,3,21,21)
  colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c))
  g.fillStyle=gradient
  g.beginPath();g.arc(12,12,r,0,2*Math.PI);g.fill()
 }
 disc(12,['#fffabe','#ffb626','#fff9bd','#e8790e'])
 disc(10.3,['#bf690a','#ac5306','#fff89e'])
 disc(9.5,['#ffbd12','#ffdd55','#fff183','#ffa611','#e7840d'])
 const stamp=new Path2D(coinStamp)
 g.translate(0,.35);g.fillStyle='#fff4a8';g.fill(stamp,'evenodd')
 g.translate(0,-.7);g.fillStyle='#9b4b09';g.fill(stamp,'evenodd')
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,toneMapped:false})
}

// One draw call for all visible stacks. Only allocate on the first drop.
export function coinDrops(stage){
 const radius=.24
 const geometry=new T.CylinderGeometry(radius,radius,.066,32).rotateX(Math.PI/2)
 const {position,normal,uv}=geometry.attributes
 for(let i=0;i<uv.count;i++){
  const side=normal.getZ(i)
  if(Math.abs(side)<.5){
   uv.setY(i,(264+16*uv.getY(i))/288)
  }else{
   // Mirror the back so that the R stays readable as the coin turns.
   uv.setXY(i,.5+side*position.getX(i)/(2*radius),(128+128*position.getY(i)/radius)/288)
  }
 }
 const material=coinMaterial(),pose=new T.Object3D()
 let mesh,stacks=[]
 function sync(coins){
  stacks=coins.map(t=>({...t,phase:hash(t.id)%23,size:Math.min(t.count,3)}))
  const capacity=stacks.length*3
  if(capacity&&(!mesh||mesh.instanceMatrix.count<capacity)){
   if(mesh){stage.remove(mesh);mesh.dispose()}
   mesh=new T.InstancedMesh(geometry,material,Math.max(32,T.MathUtils.ceilPowerOfTwo(capacity)))
   mesh.name='Monedas de duelo'
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.frustumCulled=false
   stage.add(mesh)
  }
  if(mesh){mesh.visible=false;mesh.count=0}
 }
 function update(time,p,far){
  if(!mesh||!stacks.length)return
  let count=0
  for(const t of stacks){
   if((p.x-t.x)**2+(p.z-t.z)**2>far*far)continue
   const u=time+t.phase,angle=u*2.35,c=Math.cos(angle),s=Math.sin(angle)
   const y=t.y+.52+.062*Math.sin(3*u)
   for(let i=0;i<t.size;i++){
    const n=i-(t.size-1)*.5
    pose.rotation.set(-.19,angle,n*-.15,'YXZ')
    pose.position.set(t.x+n*(.225*c+.11*s),y+n*.105,t.z+n*(.11*c-.225*s))
    pose.updateMatrix()
    mesh.setMatrixAt(count++,pose.matrix)
   }
  }
  mesh.visible=count>0
  mesh.count=count
  if(count)mesh.instanceMatrix.needsUpdate=true
 }
 return {sync,update}
}
