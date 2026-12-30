import * as THREE from 'three'
import {makePerson,makeCar} from './models.js'
import {poseFall} from './fallPose.js'
import {ITEMS} from './shared/catalog.js'
import {roster,readMotion,pavementHeight} from './shared/crowd.js'
import {football} from './sportsGround.js'
import {bikeParkAt,pavementHeight as bikeHeight} from './shared/bikeParks.js'
export {plazaCast} from './shared/crowd.js'

const {min,max,hypot,sin,cos,atan2,PI,exp}=Math
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const blend=(a,b,f)=>a+(b-a)*f

export function contactMaterial(car=false,axle=1.218) {
  const N=car?128:48,pixels=new Uint8Array(N*N*4)
  for(let i=0;i<N*N;i++){
    const u=Math.abs((i%N+.5)*2/N-1),v=Math.abs((Math.floor(i/N)+.5)*2/N-1)
    let opacity=.68*max(0,1-u*u-v*v)**1.56
    if(car){
      // Occlusion beneath the chassis, with a tighter contact at each tyre.
      const x=u*1.7,z=v*3.07
      const body=hypot(max(0,x-.53),max(0,z-1.42))
      const wheel=((x-.756)/.176)**2+((z-axle)/.19)**2
      opacity=.81*exp(-3.75*body*body)+.38*exp(-wheel)
    }
    pixels.set([10,8,7,Math.round(255*min(.94,opacity))],4*i)
  }
  const map=new THREE.DataTexture(pixels,N,N)
  map.magFilter=map.minFilter=THREE.LinearFilter
  map.needsUpdate=true
  return new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
}

// Shared by the authoritative snapshots and the solo simulation. These
// filters are visual only: they never change a hit box or a waypoint.
export function trafficView(scene,ground){
  const plane=new THREE.PlaneGeometry(1,1).rotateX(-PI/2), shade=contactMaterial(),underbody=contactMaterial(true)
  function create(car,seed,id,group=car?makeCar(seed):makePerson(seed)){
    const shadow=new THREE.Mesh(plane,car?underbody:shade)
    shadow.raycast=()=>{}
    group.visible=shadow.visible=false
    scene.add(group,shadow)
    const joints=group.userData.joints
    const contacts=!car&&joints?[joints.L_Foot,joints.R_Foot].map(foot=>{
      const patch=new THREE.Mesh(plane,shade)
      patch.raycast=()=>{}
      patch.visible=false
      shadow.add(patch)
      return {foot,patch}
    }):[]
    return {group,shadow,id,car,motion:{},contacts}
  }
  function pose(a,p,dt,time){
    const {group:g,shadow:s,x,z,yaw,car,motion,mower,mini,vespino}=a
    const d2=dist2(a,p),fresh=!g.visible||a.placed
    g.visible=d2<(car?143:103)**2
    // Keep distant traffic in the sight picture without animating the
    // whole town. The existing crowd snapshot already has these positions.
    if(!g.visible&&d2<=(ITEMS[p.weapon]?.range+3)**2){
      const front=(p.x-x)*sin(p.yaw)+(p.z-z)*cos(p.yaw)
      g.visible=front>Math.sqrt(d2)*(p.zoom>2.5?.7:.3)
    }
    s.visible=d2<58**2
    if(!g.visible)return
    a.placed=false
    const f=a.fall
    if(f===1&&a.resting&&!fresh)return
    a.resting=f===1
    const speed=f?0:a.speed
    const previous=fresh?speed:motion.speed
    motion.dt=dt
    motion.time=time
    motion.distance=Math.sqrt(d2)
    motion.speed=blend(previous,speed,1-exp(-11*dt))
    let h,pitch,roll,sx=x,sz=z,sy,heading=yaw
    if(car){
      const u=sin(yaw),v=cos(yaw)
      if(!vespino&&typeof a.id==='number')motion.driver=a.destroyed?null:a.id
      // Four tyre contact patches. Fit the chassis to both axles and
      // damp the transition over a crest without delaying its position.
      const tyre=(side,axle)=>ground(x+v*side+u*axle,z-u*side+v*axle)
      const side=vespino?.04:mower?.445:mini?.577:.756,axle=vespino?.55:mower?.575:mini?.79:1.218
      const fl=tyre(-side,axle),fr=tyre(side,axle)
      const bl=tyre(-side,-axle),br=tyre(side,-axle)
      const t=fresh?1:1-exp(-22*dt)
      pitch=blend(g.rotation.x,-Math.atan((fl+fr-bl-br)/(4*axle)),t)
      roll=blend(g.rotation.z,Math.atan((fr+br-fl-bl)/(4*side)),t)
      h=(fl+fr+bl+br)*.25
      const rate=fresh||dt<=0?0:angle(yaw-g.rotation.y)/dt
      // Driven cars report the front axle angle, including while parking
      // or reversing. Ambient traffic still derives it from the yaw rate.
      const steer=a.steer??Math.atan(2.436*rate/max(1.7,motion.speed))
      const accel=dt>0?(motion.speed-previous)/dt:0
      if(fresh)motion.steer=motion.accel=motion.roll=motion.brake=0
      const k=1-exp(-10*dt)
      motion.steer=blend(motion.steer,limit(steer,.59),k)
      motion.accel=blend(motion.accel,limit(accel,7),k)
      motion.roll=blend(motion.roll,limit(rate*motion.speed*.008,.046),k)
      const brake=Math.abs(speed)<.09?1:min(1,max(0,-Math.sign(speed)*motion.accel*.36))
      motion.brake=motion.driver===null?0:blend(motion.brake,brake,k)
    }else{
      h=pavementHeight(x,z,false)
      if(f){
        const centre=poseFall(g,f,a.fallHit,{x,y:h-.017,z,yaw,ground:pavementHeight})
        sx=centre.x;sy=centre.y;sz=centre.z;heading=centre.yaw
      }
      const u=sin(heading),v=cos(heading),floor=f?pavementHeight:ground
      pitch=-Math.atan((floor(sx+u*.44,sz+v*.44)-floor(sx-u*.44,sz-v*.44))/.88)
      roll=Math.atan((floor(sx+v*.38,sz-u*.38)-floor(sx-v*.38,sz+u*.38))/.76)
    }
    // The pitch surface sits above the terrain; the road sits slightly below it.
    const turf=mower&&h===football.y?.046:0
    // Ajusta la altura de las ruedas al asfalto de las plazas.
    const park=vespino&&bikeParkAt(a)
    if(park)h+=(bikeHeight+.023)*min(1,max(0,4-hypot(x-park.x,z-park.z)))
    if(!f){
      g.position.set(x,turf?h+turf:h-(car?.023:.017),z)
      g.rotation.set(car?pitch:0,yaw,car?roll:0,'YXZ')
      g.userData.pose(a.phase,a.run,0,motion)
    }
    // Keep the contact shadow under the hip, including when a settled
    // body only comes into shadow range after the fall has finished.
    if(s.visible||a.resting){
      s.position.set(sx,(sy??h)+.028+turf,sz)
      s.rotation.set(pitch,heading,roll,'YXZ')
      s.scale.set(vespino?.78:mower?2.16:mini?2.72:car?3.4:1.43,1,vespino?2.46:mower?3.2:mini?4.24:car?6.14:1.85+f*1.36)
    }
    for(const {foot,patch} of a.contacts){
      patch.visible=d2<18**2&&!f
      if(!patch.visible)continue
      foot.getWorldPosition(patch.position)
      const height=patch.position.y-h
      s.worldToLocal(patch.position)
      patch.position.y=.001
      patch.position.z+=.023
      const weight=max(0,min(1,1.52-6.8*height))
      patch.scale.set(.29*weight,1,.32*weight)
    }
  }
  return {create,pose}
}

const angle=d=>atan2(sin(d),cos(d))
const limit=(v,bound)=>max(-bound,min(bound,v))

// A monotone Hermite curve in travelled distance decelerates into a stop
// and starts smoothly. The position stays on the server's chord.
function progress(t,start,end){
  return t*(start+t*(3-2*start-end+t*(start+end-2)))
}

export function createTraffic({scene,ground}){
  const {create,pose}=trafficView(scene,ground)
  const agents=roster.map(({car=false,seed},id)=>create(car,seed,id))
  let lastFrame,interval=.1,age=0,time=0
  function hide(a){
    a.target=null
    a.group.visible=a.shadow.visible=false
    a.x=a.z=Infinity
    a.speed=a.phase=a.fall=a.run=0
    a.fallHit=null
    a.dead=a.destroyed=false
    a.integrity=100
  }
  function reset(){
    lastFrame=null;interval=.1;time=age=0
    for(const a of agents)hide(a)
  }
  function sync(frame){
    // Cada paquete es autónomo, incluida la lista vacía. La bienvenida
    // y las escenas con mucho tráfico conservan el formato completo.
    const full=Array.isArray(frame),ids=full?null:frame?.ids
    if(!full){
      if(!Array.isArray(ids)||ids.length>agents.length)return
      for(let i=0;i<ids.length;i++){
        if(!Number.isInteger(ids[i])||ids[i]<0||ids[i]>=agents.length||i&&ids[i]<=ids[i-1])return
      }
      frame=frame.near
    }
    if(!Array.isArray(frame)||frame.length!==(ids||agents).length*3||!frame.every(Number.isFinite))return
    const now=performance.now()/1000
    if(lastFrame!==null)interval=blend(interval,min(.16,max(.067,now-lastFrame)),.2)
    lastFrame=now;age=0
    let index=0
    for(const a of agents){
      if(ids&&ids[index]!==a.id){
        if(a.target)hide(a)
        continue
      }
      const target=readMotion(frame,index++)
      if(!a.target||dist2(a,target)>36||(a.dead&&!target.fall)||a.destroyed!==target.destroyed){
        Object.assign(a,target)
        a.phase=(a.id*2.4)%(2*PI)
        a.placed=true
      }
      a.target=target
      a.integrity=target.integrity;a.destroyed=target.destroyed
      a.dead=target.fall>0
      a.fallHit=target.fallHit
      a.fromX=a.x;a.fromZ=a.z
      a.fromYaw=a.yaw
      a.deltaYaw=angle(target.yaw-a.yaw)
      a.fromFall=a.fall
      a.fromSpeed=a.speed
      const mean=max(.01,hypot(target.x-a.x,target.z-a.z)/interval)
      a.startRate=min(1.5,a.speed/mean)
      a.endRate=min(1.5,target.speed/mean)
    }
  }
  function update(dt,p){
    if(lastFrame===null||!Number.isFinite(dt)||dt<0)return
    age+=dt;time+=dt
    const t=min(1,age/interval)
    for(const a of agents){
      if(!a.target)continue
      const b=a.target, x=a.x,z=a.z
      const u=progress(t,a.startRate,a.endRate)
      a.x=blend(a.fromX,b.x,u)
      a.z=blend(a.fromZ,b.z,u)
      a.yaw=a.fromYaw+t*a.deltaYaw
      // Keep the last known position on packet loss. Fade to an idle
      // pose while waiting for the next authoritative displacement.
      a.speed=blend(a.fromSpeed,b.speed,t)*exp(-12*max(0,age-interval-.035))
      a.fall=blend(a.fromFall,b.fall,t)
      a.run=blend(a.run,b.run,1-exp(-11*dt))
      const step=hypot(a.x-x,a.z-z)
      const reverse=a.car&&((a.x-x)*sin(a.yaw)+(a.z-z)*cos(a.yaw))<0
      a.phase=(a.phase+step*(a.car?(reverse?-1:1)/.31:2*PI/(1.4+1.4*a.run)))%(2*PI)
      pose(a,p,dt,time)
    }
  }
  reset()
  return {agents,sync,update,reset}
}
