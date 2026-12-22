// The street graph and all decisions about traffic live on the server.
// A client only needs the fixed roster, elevations and frame decoder.
import {roads,blocked,ground} from '../world.js'
import {walkingY} from '../walking.js'
import {inBounds} from './perimeter.js'
import {carBlocks} from './driving.js'
import {carCondition,enginePower,repairCar} from './carDamage.js'
import {ITEMS,weapon} from './catalog.js'
import {fallDirection,fallSeconds} from './fall.js'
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
const zones=['torso','head','legs','feet']
// Triples of east and south in 2 cm steps, then heading (10), speed (7),
// fall progress (5), panic (1) and bodywork damage (7, zero when intact).
// A fallen pedestrian has no speed, panic or vehicle health. Reuse those
// bits for world impulse (7), hit zone (2), lateral offset (3) and force (3).
function encode(a){
  const yaw=Math.round(a.yaw*1024/turn)&1023
  if(a.dead){
    const {angle,zone,side,power}=a.fallHit
    const fall=max(1,Math.round(31*a.fall))
    const direction=Math.round(angle*128/turn)&127
    const offset=3+Math.round(3*side)
    return yaw|(direction<<10)|(fall<<17)|(zones.indexOf(zone)<<22)|(offset<<24)|(Math.round(7*power)<<27)
  }
  const speed=min(127,Math.round(a.speed*6))
  const damage=a.car?100-carCondition(a).integrity:0
  return yaw|(speed<<10)|((a.run>.4?1:0)<<22)|(damage<<23)
}
export function readMotion(frame,id){
  const j=id*3,code=frame[j+2],fall=((code>>17)&31)/31
  const damage=fall?0:code>>>23
  return {x:frame[j]/50,z:frame[j+1]/50,yaw:(code&1023)*turn/1024,
    speed:fall?0:((code>>10)&127)/6,fall,run:fall?0:(code>>22)&1,
    integrity:100-damage,destroyed:damage===100,
    fallHit:fall?{angle:((code>>10)&127)*turn/128,zone:zones[(code>>22)&3],
      side:(((code>>24)&7)-3)/3,power:((code>>27)&7)/7}:null}
}

// Keep the victim facing the original direction. Only the impulse turns
// when a wall prevents a full fall. Both simulations use the same path.
export function killPedestrian(a,hit,obstacle=blocked){
  if(!a||a.dead||a.car)return false
  const {zone,angle,side,power}=hit??{zone:'torso',angle:a.yaw+PI,side:0,power:.5}
  a.fallHit={zone,angle:fallDirection(a.x,a.z,angle,obstacle),side,power}
  a.dead=true
  a.speed=0;a.fear=0;a.run=0;a.fall=.001
  return true
}

export function createNetwork(roads,blocked,restrict=true) {
  const vertices=new Map(),edges=[]
  function vertex(x,z) {
    const key=x.toFixed(2)+','+z.toFixed(2)
    if(!vertices.has(key))vertices.set(key,{x,z,out:[]})
    return vertices.get(key)
  }
  function link(a,b,type) {
    const len=hypot(b.x-a.x,b.z-a.z)
    if(len<.1||restrict&&(!inBounds(a.x,a.z,5)||!inBounds(b.x,b.z,5)))return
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

const angle=d=>atan2(sin(d),cos(d))
const limit=(v,bound)=>max(-bound,min(bound,v))

// Un destino inmediato en una curva puede girar el coche contra una
// fachada al aparecer. En ese caso mantenemos el eje del carril despejado.
export function spawnHeading(a,e,blocked){
  const yaw=atan2(a.goalX-a.x,a.goalZ-a.z)
  if(a.car){
    for(const d of [-1.28,1.28]){
      if(blocked(a.x+d*sin(yaw),a.z+d*cos(yaw),.9))return atan2(e.fx,e.fz)
    }
  }
  return yaw
}

export function beginLeg(a){
  a.stall=a.wait=a.pause=a.accel=a.turnRate=a.rest=a.reverseTime=0
  a.jamX=a.jamZ=Infinity
  a.restIn=8+(a.id*7)%17
  a.placed=true
}

// One controller for the two simulations. Multiplayer additionally confines
// the routes to the match perimeter. Only the server chooses its waypoints.
export function moveActor(a,dt,players,actors,aimAtNode,blocked,restrict=true){
  if(!(dt>0)||a.destroyed)return
  const {x,z,car}=a
  a.fear=max(0,a.fear-dt)
  a.reaction=max(0,a.reaction-dt)
  a.run=blend(a.run,a.fear>0&&a.reaction===0?1:0,1-exp(-8*dt))
  let speed=car?(a.edge.main?1.6:1)*a.cruise*(1+a.run*.92)*enginePower(a):a.cruise*(1+a.run*2.35)
  let dx=a.goalX-x,dz=a.goalZ-z,d=hypot(dx,dz)
  if(d<(car?.72:.28)){
    aimAtNode(a,a.next)
    dx=a.goalX-x;dz=a.goalZ-z;d=hypot(dx,dz)
  }
  if(d<.01)return
  let fx=dx/d,fz=dz/d
  // Anticipate the turn and shed speed before entering it. Keep the
  // forward vector well-defined when the route doubles back at a dead end.
  const alignment=fx*a.next.fx+fz*a.next.fz
  const look=car?min(5.2,2.1+a.speed*.37):1.15
  if(car&&alignment<.9){
    const bend=2.1+2.35*max(0,alignment)
    speed=min(speed,Math.sqrt(bend*bend+6*max(0,d-1.6)))
  }
  if(d<look&&alignment>-.85){
    const k=1-d/look
    const x1=fx*(1-.46*k)+a.next.fx*.82*k,z1=fz*(1-.46*k)+a.next.fz*.82*k,m=hypot(x1,z1)
    fx=x1/m;fz=z1/m
  }
  let gap=Infinity,steer=0,traffic
  for(let n=-players.length;n<actors.length;n++){
    const b=n<0?players[-1-n]:actors[n]
    if(a===b||b.dead||b.tunnel||b.deck!=null)continue
    const rx=b.x-x,rz=b.z-z,ds=rx*rx+rz*rz
    if(ds>144)continue
    const forward=rx*fx+rz*fz,across=rz*fx-rx*fz
    if(car){
      const w=b.car?2.08:n<0?1.46:1.29,stop=b.car?4.7:2.95
      if(n>=0&&!b.car&&forward>0&&forward<8&&Math.abs(across)<1.55){
        const sign=across>0?-1:1
        if(!blocked(x+fx*2-fz*sign,z+fz*2+fx*sign,1.05))steer=sign*.33
      }
      if(forward>0&&Math.abs(across)<w){
        gap=min(gap,max(0,forward-stop))
        if(b.car&&sin(b.yaw)*fx+cos(b.yaw)*fz<-.5)steer=.48
      }
    }else if(b.car){
      const cx=sin(b.yaw),cz=cos(b.yaw)
      const bx=-rx*cx-rz*cz,bz=rx*cz-rz*cx
      if(ds<49)(traffic??=[]).push(b)
      if(bx> -4&&bx<max(4.6,b.speed*1.15)&&Math.abs(bz)<1.55){
        const s=bz>0?1:-1
        fx-=cz*s*.96;fz+=cx*s*.96
      }
    }else if(forward>-.1&&forward<1.6&&Math.abs(across)<.76){
      steer+=(across>.18?-.89:.89)*(1-forward/1.6)
    }
  }
  const reversing=car&&a.reverseTime>0
  if(reversing){
    a.reverseTime=max(0,a.reverseTime-dt)
    gap=Infinity
    speed=min(1.16,a.reverseTime*3.1)
  }else if(car){
    // Include the driver's response and brake pressure ramp-up in the
    // stopping distance: gap = v² / (2 * 3.3) + .8 * v.
    speed=min(speed,gap<.065?0:Math.sqrt(6.6*gap+2.64**2)-2.64)
    a.wait=gap<.16?a.wait+dt:0
    if(a.wait>3.7+(a.id%7)*.53){
      a.wait=0
      aimAtNode(a,a.edge.reverse)
      return
    }
  }else{
    // A car may be parked exactly on the next footpath waypoint. Walk
    // around it towards the following node instead of oscillating in place.
    if(traffic&&d<2.7&&carBlocks(traffic,a.goalX,a.goalZ,.37)){
      aimAtNode(a,a.next)
      return
    }
    // Stagger brief stops at walking paths and pavements. A passing car
    // or a nearby shot always cancels a stop, including the reaction delay.
    a.restIn-=dt
    a.rest=max(0,a.rest-dt)
    if(traffic||a.fear>0){
      a.rest=0;a.restIn=max(a.restIn,4)
    }else if(a.restIn<=0&&d<1.3&&!a.edge.main&&(a.edge.drive===null||a.edge.walk>1.3)){
      a.rest=1.1+(a.id%5)*.24
      a.restIn=14+(a.id*11)%16
    }
    if(a.rest>0)speed=0
  }
  let yaw=atan2(fx-fz*steer,fz+fx*steer)
  if(car&&!reversing){
    // Test the front of the car half a second ahead. Prefer the
    // smallest correction that gives both axles room at a bend.
    const reach=1.23+min(d+.42,.67+a.speed*.49)
    if(blocked(x+sin(yaw)*reach,z+cos(yaw)*reach,1.02)){
      speed=min(speed,1.94)
      for(const offset of [.24,-.24,.47,-.47,.74,-.74]){
        const u=sin(yaw+offset),v=cos(yaw+offset)
        if(!blocked(x+u*reach,z+v*reach,.98)&&!blocked(x+u*1.6,z+v*1.6,.9)){
          yaw+=offset
          break
        }
      }
    }
  }
  const diff=angle(yaw-a.yaw)
  const maxRate=car?min(1.42,5.3/max(1,a.speed)):6.4
  a.turnRate=blend(a.turnRate,limit(diff*(car?5.8:12),maxRate),1-exp(-(car?11:20)*dt))
  // Steering only changes the chassis heading while the tyres roll.
  const slew=limit(a.turnRate*dt,Math.abs(diff))*(car?min(1,a.speed/1.35):1)
  let heading=angle(a.yaw+slew)
  if(car){
    // The front axle leads the heading through a corner. Do not slide
    // broadside toward a new waypoint when a road ends.
    speed=min(speed,max(.65,5.4/max(.1,Math.abs(diff)*3.1)))
    const request=limit((speed-a.speed)*2.65,speed<a.speed?4.8:a.run>.5?3.9:2.4)
    a.accel=blend(a.accel,request,1-exp(-9*dt))
    a.speed=max(0,a.speed+a.accel*dt)
    if(speed===0&&a.speed<.085)a.speed=a.accel=0
    const travel=reversing?heading+PI:heading+limit(angle(yaw-heading),.21)
    fx=sin(travel);fz=cos(travel)
  }else{
    a.speed=blend(a.speed,speed,1-exp(-7*dt))
    if(speed===0&&a.speed<.06)a.speed=0
    fx=sin(yaw);fz=cos(yaw)
  }
  let step=min(d,a.speed*dt,gap)
  if(car){
    a.pause=step<dt*.18?a.pause+dt:max(0,a.pause-dt*2)
    if(step<dt*a.speed)a.speed=step/dt
    if(step===0)heading=a.yaw
  }
  let nx=x+fx*step,nz=z+fz*step
  function clear(){
    if(restrict&&!inBounds(nx,nz,car?2.45:.4)||blocked(nx,nz,car?.93:.33))return false
    if(!car){
      if(!traffic||!carBlocks(traffic,nx,nz,.33))return true
      // If moving traffic has already brushed a pedestrian, let them
      // step away. Never take the fallback path through a parked car.
      for(const b of traffic){
        if(!carBlocks([b],nx,nz,.33))continue
        if((nx-b.x)**2+(nz-b.z)**2<=dist2(a,b)||!carBlocks([b],x,z,.33))return false
      }
      return true
    }
    const u=sin(heading)*1.23,v=cos(heading)*1.23
    if(blocked(nx+u,nz+v,.86)||blocked(nx-u,nz-v,.86))return false
    // Check the swept ends when turning beside a vehicle or a player.
    for(let i=-players.length;i<actors.length;i++){
      const b=i<0?players[-1-i]:actors[i]
      if(a===b||b.dead||b.tunnel||b.deck!=null)continue
      const dx=b.x-nx,dz=b.z-nz,ds=dx*dx+dz*dz
      if(ds>25||ds>=dist2(a,b))continue
      const along=Math.abs(dx*sin(heading)+dz*cos(heading))
      if(b.car){
        const side=.97*(1+Math.abs(cos(heading-b.yaw)))+2.1*Math.abs(sin(heading-b.yaw))
        if(Math.abs(dx*cos(heading)-dz*sin(heading))>side||
           Math.abs(dx*cos(b.yaw)-dz*sin(b.yaw))>side)continue
        const other=Math.abs(dx*sin(b.yaw)+dz*cos(b.yaw))
        const clearance=2.025+1.145*(along+other)/max(.01,Math.sqrt(ds))
        if(ds<clearance*clearance)return false
      }else if(along<2.48&&Math.abs(dx*cos(heading)-dz*sin(heading))<1.22)return false
    }
    return true
  }
  if(!clear()){
    if(car){
      // Unwind the wheel while reversing out of a constricted turn.
      for(const k of (reversing?[-1,0]:[0,.38])){
        heading=angle(a.yaw+slew*k)
        const shift=reversing?-step:step
        nx=x+sin(heading)*shift;nz=z+cos(heading)*shift
        if(clear())break
      }
      if(!clear()&&step>0){
        // A tight kerb may force the driver to countersteer at walking
        // speed. Test both sides without pivoting the car in place.
        for(const side of [-1,1]){
          heading=angle(a.yaw+side*min(.42*step,dt))
          const path=heading+side*(reversing?-.38:.38)
          const shift=reversing?-step:step
          nx=x+sin(path)*shift;nz=z+cos(path)*shift
          if(clear())break
        }
      }
    }else{
      nx=x+dx/d*step;nz=z+dz/d*step
      // Try a sidestep along the kerb if steering around a bumper would
      // push the pedestrian into the adjacent building.
      if(traffic&&!clear()){
        const toward=atan2(dx,dz)
        for(const offset of [.45,-.45,.9,-.9,1.35,-1.35]){
          nx=x+sin(toward+offset)*step;nz=z+cos(toward+offset)*step
          if(clear())break
        }
      }
    }
    if(!clear()){
      a.speed=a.accel=0
      a.stall+=dt
      if(car){
        // Back out a short distance when the nose cannot clear a wall.
        // The same footprint checks apply to both directions.
        if(!reversing&&a.stall>.39+(a.id%4)*.08){
          // A second attempt at the same pinch point means the lane
          // is too narrow. Back out farther and take the opposite exit.
          const trapped=(x-a.jamX)**2+(z-a.jamZ)**2<2.5**2
          if(trapped)aimAtNode(a,a.edge.reverse)
          a.jamX=x;a.jamZ=z
          a.reverseTime=trapped?2.16:1.36
          a.stall=0
        }
      }
      if(a.stall>(car?.61:.4)){
        aimAtNode(a,a.edge.reverse)
        a.stall=a.reverseTime=0
      }
      return
    }
  }
  a.stall=0
  a.yaw=heading
  a.x=nx;a.z=nz
  if(a.phase!==undefined)a.phase=(a.phase+step*(car?(reversing?-1:1)/.31:turn/(1.4+1.4*a.run)))%turn
}

export function createCrowd(cars=[]){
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

  function revive(a){
    a.dead=false
    a.fallHit=null
    if(a.car){repairCar(a);a.steer=undefined}
    a.hp=100
    a.fall=a.run=a.fear=a.reaction=0
    a.speed=a.cruise
  }
  // Keep the entire firing lane clear of automatic despawns, even beyond
  // the normal traffic draw distance. Players here are server snapshots.
  function inSight(p,dx,dz,d2){
    if(!p.weapons||p.holstered||p.vehicle)return false
    const range=ITEMS[weapon(p)]?.range
    return !!range&&d2<=(range+3)**2&&-dx*sin(p.yaw)-dz*cos(p.yaw)>.3*Math.sqrt(d2)
  }
  // Existing living characters are never moved while visible. New ones
  // enter on a street hidden behind a building or outside drawing range.
  function concealed(x,z,car,players){
    for(const p of players){
      const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz
      if(d2>(car?146:106)**2&&!inSight(p,dx,dz,d2))continue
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
      if(cars.some(c=>(x-c.x)**2+(z-c.z)**2<(a.car?25:7)))continue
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
      if(a.car)a.speed=.24*a.cruise
      a.y=pavementHeight(a.x,a.z,a.car)
    }else if(!relocate(a,[],plaza,30,a.id<14?120:310)&&!relocate(a,[])){
      throw new Error('No hay un tramo de calle libre para el tráfico.')
    }
  }
  function panic(x,z) {
    for(const a of actors){
      const dx=a.x-x,dz=a.z-z,d=hypot(dx,dz)
      if(a.dead||a.destroyed||d>108)continue
      if(a.fear<=0)a.reaction=.055+d/340+rand()*.22
      a.fear=8.5+rand()*5.5
      a.threatX=x;a.threatZ=z
      if(!a.car&&(a.goalX-a.x)*dx+(a.goalZ-a.z)*dz<0)aimAtNode(a,a.edge.reverse)
      else a.next=choose(a,a.edge)
    }
  }
  function kill(id,hit) {
    if(!Number.isInteger(id))return false
    const a=actors[id]
    if(!killPedestrian(a,hit))return false
    a.revive=22+rand()*5
    return true
  }

  function advance(a,dt,players,obstacles) {
    const {x,z,car}=a
    if(car&&a.pause>18){
      // A long queue can only clear by respawning off-screen. Never do
      // this for a live actor visible from any participant in the room.
      a.pause=0
      if(concealed(x,z,true,players)&&relocate(a,players))return
    }
    moveActor(a,dt,obstacles,actors,aimAtNode,blocked)
  }

  let clock=0,cursor=0
  function balance(players){
    if(!players.length)return
    const center=players[cursor++%players.length]
    for(const car of [false,true]){
      const group=actors.filter(a=>a.car===car&&!a.dead&&!a.destroyed)
      const wanted=car?1:5
      if(group.filter(a=>dist2(a,center)<90**2).length>=wanted)continue
      const far=group.find(a=>!a.fear&&players.every(p=>{
        const d2=dist2(p,a)
        return d2>(car?155:118)**2&&!inSight(p,a.x-p.x,a.z-p.z,d2)
      }))
      if(far)relocate(far,players,center,40,89)
    }
  }
  function step(dt,players=[]){
    if(!Number.isFinite(dt)||dt<=0)return
    clock-=dt
    if(clock<=0){clock=1.5;balance(players)}
    const obstacles=cars.length?players.filter(p=>!p.vehicle).concat(cars):players
    const count=Math.ceil(dt/.05),slice=dt/count
    for(let i=0;i<count;i++){
      for(const a of actors){
        if(a.destroyed){
          a.revive-=slice
          if(a.revive<=0&&!relocate(a,players))a.revive=2
          continue
        }
        if(!a.dead){advance(a,slice,players,obstacles);continue}
        if(a.fall<1)a.fall=min(1,a.fall+slice/fallSeconds)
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
  return {step,panic,kill,snapshot,actors,vertices}
}
