import {trafficView} from '../traffic.js'
import {plazaCast,createNetwork,beginLeg,moveActor,spawnHeading} from '../shared/crowd.js'
import {repairCar} from '../shared/carDamage.js'
export {plazaCast}

const {min,max,hypot,sin,cos,PI}=Math
const dist2=(a,b)=>(a.x-b.x)**2+(a.z-b.z)**2
const blend=(a,b,f)=>a+(b-a)*f

export function createTraffic({scene,roads,ground,blocked,spawn,anchors=plazaCast,cars=[]}){
  let randomSeed
  const rand=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296)
  const {edges,vertices}=createNetwork(roads,blocked,false)
  const drive=edges.filter(e=>e.drive!==null&&e.len>3)
  const walk=edges.filter(e=>e.walk!==null&&!e.main&&e.len>2.5)
  const agents=[],players=[],view=trafficView(scene,ground)
  function create(car,seed,start){
    const actor=view.create(car,seed,agents.length)
    agents.push({...actor,start,seed,kind:car?'drive':'walk'})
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
    a.x=x;a.z=z;beginLeg(a)
    aimAtNode(a,e)
    a.yaw=spawnHeading(a,e,blocked)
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
      if(cars.some(c=>(x-c.x)**2+(z-c.z)**2<(a.car?25:7)))continue
      place(a,x,z,e)
      return true
    }
    return false
  }

  let clock=0,lastX,lastZ,time=0
  function reset(){
    time=0;clock=.45;lastX=spawn.x;lastZ=spawn.z
    randomSeed=14735
    for(const a of agents){a.x=Infinity;a.z=Infinity}
    for(const a of agents) {
      a.dead=false;a.fear=0;a.fall=0;a.reaction=0;a.run=0;a.stall=0
      a.hp=100
      if(a.car){repairCar(a);a.steer=undefined}
      a.phase=rand()*2*PI
      a.speed=a.cruise=a.car?4.1+rand()*1.8:1.12+rand()*.41
      a.side=a.car?1:.87+rand()*.13
      if(a.start){opening(a);if(a.car)a.speed=.24*a.cruise}
      else {
        const nearby=a.car?a.seed<4:a.id<17
        if(!relocate(a,spawn,29,nearby?100:194))relocate(a,spawn,28,400)
      }
      view.pose(a,spawn,0,time)
    }
  }
  function panic(x,z) {
    for(const a of agents){
      const dx=a.x-x,dz=a.z-z,d=hypot(dx,dz)
      if(a.dead||a.destroyed||d>108)continue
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

  // Redistribute distant actors behind buildings. After a jump on the map
  // populate the destination in one step, before rendering the new view.
  function update(dt,p,poseDelta=dt) {
    if(!Number.isFinite(dt)||dt<0)return
    time+=dt;players.length=0
    if(!p.vehicle)players.push(p)
    players.push(...cars)
    const jumped=(p.x-lastX)**2+(p.z-lastZ)**2>35**2
    lastX=p.x;lastZ=p.z
    clock-=dt
    if(clock<=0||jumped) {
      clock=.65
      for(const car of [false,true]) {
        const pool=agents.filter(a=>a.car===car&&!a.dead&&!a.destroyed)
        let need=(car?4:13)-pool.filter(a=>dist2(p,a)<80**2).length
        if(need<=0)continue
        for(const far of pool) {
          if(!jumped&&far.group.visible)continue
          if(dist2(p,far)<(jumped?85:car?150:115)**2)continue
          if(!relocate(far,p,jumped?10:29,79,!jumped))break
          far.run=0;far.fear=0;far.speed=far.cruise
          if(!jumped||--need<=0)break
        }
      }
    }
    const count=Math.max(1,Math.ceil(dt/.05)),slice=dt/count
    for(let i=0;i<count;i++)for(const a of agents){
      if(a.destroyed){
        a.revive-=slice
        if(a.revive<=0){
          if(relocate(a,p,42,180,true)){
            repairCar(a);a.steer=undefined;a.speed=a.cruise;a.fear=a.run=0
          }else a.revive=2
        }
      }else if(a.dead){
        if(a.fall<1){
          const prev=a.fall
          a.fall=min(1,a.fall+slice*(1.15+1.9*a.fall))
          a.yaw+=(a.fall-prev)*a.fallTurn
        }
      }else if(a.group.visible||dist2(a,p)<165**2)moveActor(a,slice,players,agents,aimAtNode,blocked,false)
    }
    if(poseDelta!==null)for(const a of agents)view.pose(a,p,poseDelta,time)
  }
  reset()
  return {agents,update,panic,kill,reset}
}
