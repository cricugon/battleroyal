import * as THREE from 'three'
import {makePerson,makeCar} from './models.js'
import {roster,readMotion,pavementHeight} from './shared/crowd.js'
export {plazaCast} from './shared/crowd.js'

const {min,max,hypot,sin,cos,atan2,PI,exp}=Math
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const blend=(a,b,f)=>a+(b-a)*f

function contactMaterial() {
  const N=48,pixels=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){
    const r=hypot((i%N+.5)*2/N-1,(Math.floor(i/N)+.5)*2/N-1)
    pixels.set([28,19,18,Math.round(192*max(0,1-r*r)**1.56)],4*i)
  }
  const map=new THREE.DataTexture(pixels,N,N)
  map.magFilter=map.minFilter=THREE.LinearFilter
  map.needsUpdate=true
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}

export function createTraffic({scene,ground}){
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-PI/2), shade=contactMaterial()
  const agents=roster.map(({car=false,seed},id)=>{
    const group=car?makeCar(seed):makePerson(seed)
    const shadow=new THREE.Mesh(plane,shade)
    shadow.raycast=()=>{}
    scene.add(group,shadow)
    return {group,shadow,id,car}
  })
  let lastFrame,interval=.1,age=0
  function reset(){
    lastFrame=null;interval=.1;age=0
    for(const a of agents){
      a.target=null
      a.group.visible=a.shadow.visible=false
      a.x=a.z=Infinity
      a.speed=a.phase=a.fall=a.run=0
      a.dead=false
    }
  }
  function sync(frame){
    if(!Array.isArray(frame)||frame.length!==agents.length*3)return
    const now=performance.now()/1000
    if(lastFrame!==null)interval=blend(interval,min(.16,max(.067,now-lastFrame)),.2)
    lastFrame=now;age=0
    for(const a of agents){
      const target=readMotion(frame,a.id)
      if(!a.target||dist2(a,target)>36||(a.dead&&!target.fall)){
        Object.assign(a,target)
        a.phase=(a.id*2.4)%(2*PI)
      }
      a.target=target
      a.dead=target.fall>0
      a.fromX=a.x;a.fromZ=a.z
      a.fromYaw=a.yaw
      a.deltaYaw=atan2(sin(target.yaw-a.yaw),cos(target.yaw-a.yaw))
      a.fromFall=a.fall
    }
  }
  function pose(a,p) {
    const {group:g,shadow:s,x,z,yaw,car}=a
    const d2=dist2(a,p)
    g.visible=d2<(car?143:103)**2
    s.visible=d2<58**2
    if(!g.visible)return
    const u=sin(yaw),v=cos(yaw),f=a.fall
    const roll=Math.atan((ground(x+v*.8,z-u*.8)-ground(x-v*.8,z+u*.8))/1.6)
    const pitch=-Math.atan((ground(x+u*1.25,z+v*1.25)-ground(x-u*1.25,z-v*1.25))/2.5)
    const h=pavementHeight(x,z,car)
    g.position.set(x,h+.007+f*.172,z)
    g.rotation.set(car?pitch:(pitch-PI/2)*f,yaw,car?roll:roll*f,'YXZ')
    if(s.visible){
      s.position.set(x-u*f*.82,h+.074+Math.sin(pitch)*f*.82,z-v*f*.82)
      s.rotation.set(pitch,yaw,roll,'YXZ')
      s.scale.set(car?3.4:1.43,1,car?6.14:1.85+f*1.36)
    }
    g.userData.pose(a.phase,a.run,f)
  }

  // Interpolate between authority samples. Never continue through a wall
  // after packet loss, and never move the camera when another client joins.
  function update(dt,p){
    if(lastFrame===null)return
    age+=dt
    const t=min(1,age/interval)
    for(const a of agents){
      const b=a.target, x=a.x,z=a.z
      a.x=blend(a.fromX,b.x,t)
      a.z=blend(a.fromZ,b.z,t)
      a.yaw=a.fromYaw+t*a.deltaYaw
      a.speed=b.speed
      a.fall=blend(a.fromFall,b.fall,t)
      a.run=blend(a.run,b.run,1-exp(-11*dt))
      const step=hypot(a.x-x,a.z-z)
      a.phase=(a.phase+step*(a.car?1/.31:2*PI/(1.4+1.4*a.run)))%(2*PI)
      pose(a,p)
    }
  }
  reset()
  return {agents,sync,update,reset}
}
