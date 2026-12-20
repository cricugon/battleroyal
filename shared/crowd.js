// The street graph and all decisions about traffic live on the server.
// A client only needs the fixed roster, elevations and frame decoder.
import {roads,blocked,ground} from '../world.js'
import {walkingY} from '../walking.js'
import {inBounds} from './perimeter.js'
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

export const roster = [
  ...plazaCast,
  ...Array.from({length:22},(_,i)=>({seed:(i+4)%12})),
  ...Array.from({length:7},(_,i)=>({seed:i+1,car:true}))
]

export const pavementHeight=(x,z,car)=>car?ground(x,z):walkingY(x,z)
const turn=2*PI
// Triples of east and south in 2 cm steps, then 23 bits containing
// heading (10), speed (7), fall progress (5, zero when alive) and panic.
function encode(a){
  const yaw=Math.round(a.yaw*1024/turn)&1023
  const speed=min(127,Math.round(a.speed*6))
  const fall=a.dead?max(1,Math.round(31*a.fall)):0
  return yaw|(speed<<10)|(fall<<17)|((a.run>.4?1:0)<<22)
}
export function readMotion(frame,id){
  const j=id*3,code=frame[j+2]
  return {x:frame[j]/50,z:frame[j+1]/50,yaw:(code&1023)*turn/1024,
    speed:((code>>10)&127)/6,fall:((code>>17)&31)/31,run:(code>>22)&1}
}

function createNetwork(roads,blocked) {
  const vertices=new Map(),edges=[]
  function vertex(x,z) {
    const key=x.toFixed(2)+','+z.toFixed(2)
    if(!vertices.has(key))vertices.set(key,{x,z,out:[]})
    return vertices.get(key)
  }
  function link(a,b,type) {
    const len=hypot(b.x-a.x,b.z-a.z)
    if(len<.1 || !inBounds(a.x,a.z,5) || !inBounds(b.x,b.z,5)) return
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

export function createCrowd(){
  let randomSeed=14735
  const rand=()=>((randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0)/4294967296)
  const {edges,vertices}=createNetwork(roads,blocked)
  const drive=edges.filter(e=>e.drive!==null&&e.len>3)
  const walk=edges.filter(e=>e.walk!==null&&!e.main&&e.len>2.5)
  const actors=roster.map((start,id)=>{
    const car=!!start.car
    return {id,x:Infinity,z:Infinity,seed:start.seed,start,car,kind:car?'drive':'walk',dead:false,
      fall:0,fear:0,reaction:0,run:0,side:car?1:.87+rand()*.13,
      cruise:car?4.1+rand()*1.8:1.12+rand()*.41}
  })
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
      if(a.car){
        for(const b of actors){
          if(!b.car||a===b||dist2(node,b)>18**2)continue
          // Prefer the less congested branch at a fork.
          const u=b.x-node.x,v=b.z-node.z
          if(u*e.fx+v*e.fz>0&&Math.abs(v*e.fx-u*e.fz)<2.78)score-=2.2
        }
      }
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
    a.x=x;a.z=z;a.stall=0;a.wait=0;a.pause=0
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

  function revive(a){
    a.dead=false
    a.fall=a.run=a.fear=a.reaction=0
    a.speed=a.cruise
  }
  // Existing living characters are never moved while visible. New ones
  // enter on a street hidden behind a building or outside drawing range.
  function concealed(x,z,car,players){
    for(const p of players){
      const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz
      if(d2>(car?146:106)**2)continue
      if(d2<28**2)return false
      let inside=0
      for(let j=1;j<24;j++){
        if(blocked(p.x+dx*j/24,p.z+dz*j/24,0,true)){
          if(++inside>=2)break
        }else inside=0
      }
      if(inside<2)return false
    }
    return true
  }
  function relocate(a,players,center=null,inner=0,outer=Infinity){
    const choices=a.car?drive:walk
    const spacing=a.car?16:6
    for(let i=0;i<220;i++){
      const e=choices[Math.floor(rand()*choices.length)]
      if(!e)return false
      const t=.1+.75*rand(),side=e[a.kind]*a.side
      const x=blend(e.from.x,e.to.x,t)-e.fz*side,z=blend(e.from.z,e.to.z,t)+e.fx*side
      if(center){
        const d2=(x-center.x)**2+(z-center.z)**2
        if(d2<inner*inner||d2>outer*outer) continue
      }
      if(blocked(x,z,a.car?1.04:.4))continue
      if(a.car&&[-1.28,1.28].some(d=>blocked(x+d*e.fx,z+d*e.fz,.9)))continue
      if(actors.some(b=>a!==b&&((x-b.x)**2+(z-b.z)**2)<max(spacing,b.car?9:4)**2))continue
      if(!concealed(x,z,a.car,players))continue
      revive(a)
      place(a,x,z,e)
      a.y=pavementHeight(x,z,a.car)
      return true
    }
    return false
  }

  const plaza={x:-41.39,z:-875.52}
  for(const a of actors) {
    if(a.start.x!=null&&!blocked(a.start.x,a.start.z,a.car?.99:.34)){
      opening(a)
      revive(a)
      a.y=pavementHeight(a.x,a.z,a.car)
    }else if(!relocate(a,[],plaza,30,a.id<14?120:310)&&!relocate(a,[])){
      throw new Error('No hay un tramo de calle libre para el tráfico.')
    }
  }
  function panic(x,z) {
    for(const a of actors){
      const dx=a.x-x,dz=a.z-z,d=hypot(dx,dz)
      if(a.dead||d>108)continue
      if(a.fear<=0)a.reaction=.055+d/340+rand()*.22
      a.fear=8.5+rand()*5.5
      a.threatX=x;a.threatZ=z
      if(!a.car&&(a.goalX-a.x)*dx+(a.goalZ-a.z)*dz<0)aimAtNode(a,a.edge.reverse)
      else a.next=choose(a,a.edge)
    }
  }
  function kill(id) {
    if(!Number.isInteger(id))return false
    const a=actors[id]
    if(!a||a.dead||a.car)return false
    a.dead=true
    a.revive=22+rand()*5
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

  function advance(a,dt,players) {
    const {x,z,car}=a
    if(car&&a.pause>18){
      // A long queue can only clear by respawning off-screen. Never do
      // this for a live actor visible from any participant in the room.
      a.pause=0
      if(concealed(x,z,true,players)&&relocate(a,players))return
    }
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
    for(let n=-players.length;n<actors.length;n++) {
      const b=n<0?players[-1-n]:actors[n]
      if(a===b||b.dead)continue
      const rx=b.x-x,rz=b.z-z
      if(rx*rx+rz*rz>144)continue
      const forward=rx*fx+rz*fz,across=rz*fx-rx*fz
      if(car){
        const w=b.car?2.08:n<0?1.46:1.29,stop=b.car?4.7:2.95
        if(n>=0&&!b.car&&forward>0&&forward<8&&Math.abs(across)<1.55){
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
    // Give way on narrow streets. A vehicle facing oncoming traffic for
    // several seconds turns back, instead of trapping an entire queue.
    if(car){
      a.wait=brake<.08?a.wait+dt:0
      if(a.wait>3.7+(a.id%7)*.53){
        a.wait=0
        aimAtNode(a,a.edge.reverse)
        return
      }
    }
    const mx=fx-fz*steer,mz=fz+fx*steer,m=hypot(mx,mz)
    if(m<.01)return
    fx=mx/m;fz=mz/m
    const yaw=atan2(fx,fz)
    const diff=Math.atan2(sin(yaw-a.yaw),cos(yaw-a.yaw))
    a.yaw+=diff*(1-exp(-(car?6:11)*dt))
    if(Math.abs(a.yaw)>PI)a.yaw-=Math.sign(a.yaw)*2*PI
    a.speed=blend(a.speed,speed*brake,1-exp(-(car?(brake<1?10:2.1):7)*dt))
    const step=min(d,a.speed*dt)
    if(car){
      a.pause=step<dt*.18?a.pause+dt:max(0,a.pause-dt*2)
      // Use the two vehicles' projected lengths. A pair driving past on
      // parallel lanes needs much less clearance than a head-on meeting.
      for(const b of actors){
        if(!b.car||b===a)continue
        const dx=b.x-x,dz=b.z-z,ds=dx*dx+dz*dz
        if(ds>25)continue
        const forward=dx*fx+dz*fz
        if(forward<=0)continue
        const gap=hypot(dx,dz)||.01
        const u=Math.abs(dx*sin(a.yaw)+dz*cos(a.yaw))/gap
        const v=Math.abs(dx*sin(b.yaw)+dz*cos(b.yaw))/gap
        const clearance=2.025+1.145*(u+v)
        if(ds+step*step-2*forward*step<clearance*clearance){
          a.speed=0
          a.stall+=dt
          if(a.stall>1.6+(a.id%7)*.23){
            aimAtNode(a,a.edge.reverse)
            a.stall=0
          }
          return
        }
      }
    }
    let nx=x+fx*step,nz=z+fz*step
    function clear() {
      if(!inBounds(nx,nz,car?2.45:.4)||blocked(nx,nz,car?.93:.33))return false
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
  }

  let clock=0,cursor=0
  function balance(players){
    if(!players.length)return
    const center=players[cursor++%players.length]
    for(const car of [false,true]){
      const group=actors.filter(a=>a.car===car&&!a.dead)
      const wanted=car?1:5
      if(group.filter(a=>dist2(a,center)<90**2).length>=wanted)continue
      const far=group.find(a=>!a.fear&&players.every(p=>dist2(p,a)>(car?155:118)**2))
      if(far)relocate(far,players,center,40,89)
    }
  }
  function step(dt,players=[]){
    if(!Number.isFinite(dt)||dt<=0)return
    clock-=dt
    if(clock<=0){clock=1.5;balance(players)}
    const count=Math.ceil(dt/.05),slice=dt/count
    for(let i=0;i<count;i++){
      for(const a of actors){
        if(!a.dead){advance(a,slice,players);continue}
        if(a.fall<1) {
          const prev=a.fall
          a.fall=min(1,a.fall+slice*(1.15+1.9*a.fall))
          a.yaw+=(a.fall-prev)*a.fallTurn
        }
        a.revive-=slice
        if(a.revive<=0&&!relocate(a,players))a.revive=2
      }
    }
    for(const a of actors)a.y=pavementHeight(a.x,a.z,a.car)
  }
  function snapshot(){
    const frame=[]
    for(const a of actors)frame.push(Math.round(a.x*50),Math.round(a.z*50),encode(a))
    return frame
  }
  return {step,panic,kill,snapshot,actors}
}
