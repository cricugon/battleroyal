import {walkingY} from '../walking.js'
import * as THREE from 'three'
import {makePerson, makeCar} from '../models.js'

const {min,max,hypot,sin,cos,atan2,PI,exp}=Math
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const blend=(a,b,f)=>a+(b-a)*f

// Opening positions are in world metres. toX/toZ indicate a first destination
// in the plaza. From there each character uses the same street graph.
export const plazaCast=[
  {seed:2,x:-45.31,z:-882.6,toX:-52,toZ:-891},
  {seed:3,x:-40.96,z:-889,toX:-44,toZ:-881},
  {seed:7,x:-33.88,z:-883.44,toX:-26,toZ:-887},
  {seed:0,x:-51,z:-896,toX:-44,toZ:-890},
  {seed:6,x:-32,z:-898,toX:-23.5,toZ:-905.33},
  {seed:0,x:-29.04,z:-890.48,toX:-33.09,toZ:-897.98,car:true}
]

function createNetwork(roads,blocked) {
  const vertices=new Map(),edges=[]
  function vertex(x,z) {
    const key=x.toFixed(2)+','+z.toFixed(2)
    if(!vertices.has(key))vertices.set(key,{x,z,out:[]})
    return vertices.get(key)
  }
  function link(a,b,type) {
    const len=hypot(b.x-a.x,b.z-a.z)
    if(len<.1) return
    const ux=(b.x-a.x)/len,uz=(b.z-a.z)/len
    const main=type==='trunk',lane=type!=='pedestrian'
    // Find a clear strip on each side of the road. Narrow streets use a
    // shared centre lane. Offset towards the right in east/south coordinates.
    function direction(from,to,fx,fz) {
      function offset(width,radius) {
        for(let shift=width;shift>=-1.1;shift-=.25) {
          let clear=true
          for(let t=.05;t<1;t+=.3) {
            if(blocked(blend(from.x,to.x,t)-fz*shift,blend(from.z,to.z,t)+fx*shift,radius)){
              clear=false
              break
            }
          }
          if(clear)return shift
        }
        return null
      }
      const drive=lane?offset(main?1.5:type==='track'?.25:1,1.02):null
      const walk=type==='track'?null:offset(main?3.5:lane?2.25:.25,.43)
      const e={from,to,fx,fz,len,main,drive,walk}
      from.out.push(e)
      edges.push(e)
      return e
    }
    const e=direction(a,b,ux,uz),r=direction(b,a,-ux,-uz)
    e.reverse=r;r.reverse=e
  }
  function add(pts,type) {
    let a=vertex(...pts[0])
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i],from=a,n=Math.ceil(hypot(x-a.x,z-a.z)/(type==='trunk'?9:5))
      for(let j=1;j<=n;j++){
        const b=vertex(blend(from.x,x,j/n),blend(from.z,z,j/n))
        link(a,b,type)
        a=b
      }
    }
  }
  for(const r of roads){
    if(r.tunnel||r===roads[75])continue
    // The paths east of town join Calle Cubillico to both exits of Calle Mayor.
    if(r.type==='track') {
      const nearby=r.pts.filter(([x,z])=>x>110&&x<460&&z>-1260&&z<-600)
      if(nearby.length>1)add(nearby,r.type)
    }else if(['residential','living_street','trunk','pedestrian'].includes(r.type))add(r===roads[45]?r.pts.slice(0,5):r.pts,r.type)
  }
  // The mapped square is an area, so it needs footpaths through its interior.
  const west=[-52,-891],south=[-44,-881],center=[-44,-890],arch=[-39,-892],
    east=[-26,-887],a=[-40.11,-870.64],b=[-21.27,-881.03],c=[-33.09,-897.98]
  add([a,south,west,[-57,-898],[-56,-904],[-52,-898],west,center,arch,c],'pedestrian')
  add([south,center],'pedestrian')
  add([south,[-38.8,-883],[-33,-881],east,b],'pedestrian')
  add([arch,[-32,-891],east],'pedestrian')
  // Remove vehicle dead ends, preserving the national highway exits.
  let dirty=true
  while(dirty){
    dirty=false
    for(const e of edges) {
      if(e.drive!==null&&!e.main&&!e.to.out.some(v=>v!==e.reverse&&v.drive!==null)){
        e.drive=null;dirty=true
      }
    }
  }
  return {edges,vertices:Array.from(vertices.values())}
}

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

export function createTraffic({scene,roads,ground,blocked,spawn,anchors=plazaCast}){
  let randomSeed
  const rand=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296)
  const {edges,vertices}=createNetwork(roads,blocked)
  const drive=edges.filter(e=>e.drive!==null&&e.len>3)
  const walk=edges.filter(e=>e.walk!==null&&!e.main&&e.len>2.5)
  const agents=[],plane=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),shade=contactMaterial()
  function create(car,seed,start) {
    const group=car?makeCar(seed):makePerson(seed)
    const shadow=new THREE.Mesh(plane,shade)
    shadow.raycast=()=>{}
    scene.add(group,shadow)
    agents.push({group,shadow,car,start,seed,id:agents.length,kind:car?'drive':'walk'})
  }
  for(const start of anchors)create(!!start.car,start.seed,start)
  for(let n=0;n<22;n++)create(false,(n+4)%12)
  for(let n=0;n<7;n++)create(true,n+1)

  // At intersections, prefer continuing ahead. A frightened pedestrian
  // or driver takes the exit that increases distance from the last shot.
  function choose(a,incoming) {
    const node=incoming.to
    let best=null,high=-Infinity
    for(const e of node.out){
      if(e[a.kind]===null)continue
      const d=e.fx*incoming.fx+e.fz*incoming.fz
      let score=rand()+(a.car?1.2:.49)*d
      if(e===incoming.reverse)score-=8
      if(!a.car&&e.main)score-=3
      if(a.fear>0) {
        const dx=node.x-a.threatX,dz=node.z-a.threatZ
        score+=(dx*e.fx+dz*e.fz)/max(1,hypot(dx,dz))*4
      }
      if(score>high){high=score;best=e}
    }
    return best||incoming.reverse
  }

  // Blend the road normals at bends to avoid abrupt lane changes.
  function aimAtNode(a,incoming) {
    const next=choose(a,incoming),node=incoming.to
    const u=incoming[a.kind]||0,v=next[a.kind]||0
    const dx=(-incoming.fz*u-next.fz*v)*.5*a.side
    const dz=( incoming.fx*u+next.fx*v)*.5*a.side
    let s=1
    while(s>0&&blocked(node.x+dx*s,node.z+dz*s,a.car?1.04:.4))s-=.25
    a.edge=incoming
    a.next=next
    a.goalX=node.x+dx*s
    a.goalZ=node.z+dz*s
  }

  function place(a,x,z,e) {
    a.x=x;a.z=z;a.stall=0
    aimAtNode(a,e)
    a.yaw=atan2(a.goalX-x,a.goalZ-z)
  }
  function nearNode(x,z,kind) {
    let best,score=Infinity
    for(const v of vertices) {
      const d=(v.x-x)**2+(v.z-z)**2
      if(d<score&&v.out.some(e=>e[kind]!==null)){best=v;score=d}
    }
    return best
  }
  function opening(a) {
    const {x,z,toX,toZ}=a.start
    const from=nearNode(x,z,a.kind),to=nearNode(toX,toZ,a.kind)
    const len=hypot(to.x-x,to.z-z)||1,fx=(to.x-x)/len,fz=(to.z-z)/len
    const e={from,to,fx,fz,drive:0,walk:0,main:false}
    e.reverse={from:to,to:from,fx:-fx,fz:-fz,drive:0,walk:0,main:false,reverse:e}
    place(a,x,z,e)
  }
  function relocate(a,p,inner,outer,hide=false){
    const choices=a.car?drive:walk
    const spacing=a.car?17:7
    for(let i=0;i<180;i++){
      const e=choices[Math.floor(rand()*choices.length)]
      if(!e)return false
      const dx=e.from.x-p.x,dz=e.from.z-p.z,d2=dx*dx+dz*dz
      if(d2<inner*inner||d2>outer*outer) continue
      const t=.1+.45*rand(),side=e[a.kind]*a.side
      const x=blend(e.from.x,e.to.x,t)-e.fz*side,z=blend(e.from.z,e.to.z,t)+e.fx*side
      if(blocked(x,z,a.car?1.04:.4))continue
      if(a.car&&[-1.28,1.28].some(d=>blocked(x+d*e.fx,z+d*e.fz,.9)))continue
      if(hide&&d2<72*72) {
        const facing=-(x-p.x)*sin(p.yaw||0)-(z-p.z)*cos(p.yaw||0)
        if(facing>0) {
          let hidden=false
          for(let f=.04;f<1;f+=.04) {
            if(blocked(blend(p.x,x,f),blend(p.z,z,f),.05,true)){
              hidden=true
              break
            }
          }
          if(!hidden)continue
        }
      }
      if(agents.some(b=>a!==b&&((x-b.x)**2+(z-b.z)**2)<max(spacing,b.car?9:4)**2))continue
      place(a,x,z,e)
      return true
    }
    return false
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
    const h=car?ground(x,z):walkingY(x,z)
    g.position.set(x,h+.007+f*.172,z)
    g.rotation.set(car?pitch:(pitch-PI/2)*f,yaw,car?roll:roll*f,'YXZ')
    if(s.visible){
      s.position.set(x-u*f*.82,h+.074+Math.sin(pitch)*f*.82,z-v*f*.82)
      s.rotation.set(pitch,yaw,roll,'YXZ')
      s.scale.set(car?3.4:1.43,1,car?6.14:1.85+f*1.36)
    }
    g.userData.pose(a.phase,a.run,f)
  }

  let clock=0,lastX,lastZ
  function reset(){
    clock=.45;lastX=spawn.x;lastZ=spawn.z
    randomSeed=14735
    for(const a of agents){a.x=Infinity;a.z=Infinity}
    for(const a of agents) {
      a.dead=false;a.fear=0;a.fall=0;a.reaction=0;a.run=0;a.stall=0
      a.phase=rand()*2*PI
      a.speed=a.cruise=a.car?4.1+rand()*1.8:1.12+rand()*.41
      a.side=a.car?1:.87+rand()*.13
      if(a.start)opening(a)
      else {
        const nearby=a.car?a.seed<4:a.id<17
        if(!relocate(a,spawn,29,nearby?100:194))relocate(a,spawn,28,400)
      }
      pose(a,spawn)
    }
  }
  function panic(x,z) {
    for(const a of agents){
      const dx=a.x-x,dz=a.z-z,d=hypot(dx,dz)
      if(a.dead||d>108)continue
      if(a.fear<=0)a.reaction=.055+d/340+rand()*.22
      a.fear=8.5+rand()*5.5
      a.threatX=x;a.threatZ=z
      if(!a.car&&(a.goalX-a.x)*dx+(a.goalZ-a.z)*dz<0)aimAtNode(a,a.edge.reverse)
      else a.next=choose(a,a.edge)
    }
  }
  function kill(a) {
    if(!a||a.dead||a.car)return false
    a.dead=true
    a.fallTurn=0
    for(let i=0;i<12;i++){
      const offset=PI/6*Math.round(i/2)*(i%2?1:-1)
      const u=sin(a.yaw+offset),v=cos(a.yaw+offset)
      if(!blocked(a.x-u*1.52,a.z-v*1.52,.24)&&!blocked(a.x-u*.99,a.z-v*.99,.47)){
        a.fallTurn=offset
        break
      }
    }
    a.speed=0;a.fear=0;a.run=0;a.fall=.001
    return true
  }

  function advance(a,dt,p) {
    const {x,z,car}=a
    a.fear=max(0,a.fear-dt)
    a.reaction=max(0,a.reaction-dt)
    a.run=blend(a.run,a.fear>0&&a.reaction===0?1:0,1-exp(-8*dt))
    const speed=car?(a.edge.main?1.6:1)*a.cruise*(1+a.run*.92):a.cruise*(1+a.run*2.35)
    let dx=a.goalX-x,dz=a.goalZ-z,d=hypot(dx,dz)
    if(d<(car?.65:.28)){
      aimAtNode(a,a.next)
      dx=a.goalX-x;dz=a.goalZ-z;d=hypot(dx,dz)
    }
    if(d<.01)return
    let fx=dx/d,fz=dz/d
    const look=car?3.4:1.15
    if(d<look){
      const x1=fx+a.next.fx*(1-d/look),z1=fz+a.next.fz*(1-d/look)
      const m=hypot(x1,z1)
      if(m>.15){fx=x1/m;fz=z1/m}
    }
    let brake=1,steer=0
    for(let n=-1;n<agents.length;n++) {
      const b=n===-1?p:agents[n]
      if(a===b||b.dead)continue
      const rx=b.x-x,rz=b.z-z
      if(rx*rx+rz*rz>144)continue
      const forward=rx*fx+rz*fz,across=rz*fx-rx*fz
      if(car){
        const w=b.car?2.08:b===p?1.46:1.29,stop=b.car?4.7:2.95
        if(b!==p&&!b.car&&forward>0&&forward<8&&Math.abs(across)<1.55){
          const sign=across>0?-1:1
          if(!blocked(x+fx*2-fz*sign,z+fz*2+fx*sign,1.05))steer=sign*.33
        }
        if(forward>0&&forward<stop+max(2,a.speed*.84)&&Math.abs(across)<w){
          // A stopped car yields to the player. Opposing vehicles pull right.
          brake=min(brake,max(0,(forward-stop)/max(2,a.speed*.84)))
          if(b.car&&sin(b.yaw)*fx+cos(b.yaw)*fz<-.5)steer=.48
        }
      } else {
        if(b.car) {
          const cx=sin(b.yaw),cz=cos(b.yaw)
          const bx=-rx*cx-rz*cz,bz=rx*cz-rz*cx
          if(bx>-2.25&&bx<max(4.6,b.speed*1.15)&&Math.abs(bz)<1.55) {
            const s=bz>0?1:-1
            fx-=cz*s*.96;fz+=cx*s*.96
          }
        } else if(forward>-.1&&forward<1.6&&Math.abs(across)<.76) {
          steer+=(across>.18?-.89:.89)*(1-forward/1.6)
        }
      }
    }
    const mx=fx-fz*steer,mz=fz+fx*steer,m=hypot(mx,mz)
    if(m<.01)return
    fx=mx/m;fz=mz/m
    const yaw=atan2(fx,fz)
    const diff=Math.atan2(sin(yaw-a.yaw),cos(yaw-a.yaw))
    a.yaw+=diff*(1-exp(-(car?6:11)*dt))
    a.speed=blend(a.speed,speed*brake,1-exp(-(car?(brake<1?10:2.1):7)*dt))
    const step=min(d,a.speed*dt)
    let nx=x+fx*step,nz=z+fz*step
    function clear() {
      if(blocked(nx,nz,car?.93:.3))return false
      if(car&&blocked(nx+sin(a.yaw)*1.23,nz+cos(a.yaw)*1.23,.86))return false
      return true
    }
    if(!clear()){
      // On very tight corners, follow the chord without cutting the bend.
      nx=x+dx/d*step;nz=z+dz/d*step
      if(!clear()){
        // A vehicle can take a wider line around a tight corner.
        if(car&&step>.001) {
          for(const k of [.6,-.6,1.2,-1.2]){
            nx=x+sin(yaw+k)*step;nz=z+cos(yaw+k)*step
            if(clear())break
          }
        }
      }
      if(!clear()){
        a.stall+=dt
        if(a.stall>.4){aimAtNode(a,a.edge.reverse);a.stall=0}
        return
      }
    }
    a.stall=0
    a.x=nx;a.z=nz
    a.phase=(a.phase+step*(car?1/.31:2*PI/(1.4+1.4*a.run)))%(2*PI)
  }

  // Redistribute distant actors behind buildings. After a jump on the map
  // populate the destination in one step, before rendering the new view.
  function update(dt,p) {
    const jumped=(p.x-lastX)**2+(p.z-lastZ)**2>35**2
    lastX=p.x;lastZ=p.z
    clock-=dt
    if(clock<=0||jumped) {
      clock=.65
      for(const car of [false,true]) {
        const pool=agents.filter(a=>a.car===car&&!a.dead)
        let need=(car?4:13)-pool.filter(a=>dist2(p,a)<80**2).length
        if(need<=0)continue
        for(const far of pool) {
          if(dist2(p,far)<(jumped?85:car?150:115)**2)continue
          if(!relocate(far,p,jumped?10:29,79,!jumped))break
          far.run=0;far.fear=0;far.speed=far.cruise
          if(!jumped||--need<=0)break
        }
      }
    }
    for(const a of agents) {
      if(a.dead) {
        if(a.fall<1) {
          const prev=a.fall
          a.fall=min(1,a.fall+dt*(1.15+1.9*a.fall))
          a.yaw+=(a.fall-prev)*a.fallTurn
        }
      }else if(dist2(a,p)<165**2) advance(a,dt,p)
      pose(a,p)
    }
  }
  reset()
  return {agents,update,panic,kill,reset}
}
