import {roads} from '../world.js'
import {createNetwork} from '../shared/crowd.js'
import {canMove} from '../shared/physics.js'
import {distance} from '../shared/catalog.js'

// Las calles transitables ya forman un grafo en el servidor. No cambiar
// los enlaces compartidos con los peatones al buscar el camino de Echato.
let fallback
function nearest(vertices,p){
 let best,score=Infinity
 for(const v of vertices){
  if(!v.out.length)continue
  const d=(p.x-v.x)**2+(p.z-v.z)**2
  if(d<score){score=d;best=v}
 }
 return best
}

function route(start,end){
 const queue=[start],parent=new Map([[start,null]])
 for(const node of queue){
  if(node===end)break
  for(const {to} of node.out){
   if(parent.has(to))continue
   parent.set(to,node)
   queue.push(to)
  }
 }
 if(!parent.has(end))return []
 const path=[]
 for(let v=end;v;v=parent.get(v))path.push(v)
 return path.reverse()
}

// Fuera del callejero (pistas, piscina, parques) y ante vehículos parados,
// buscar un rodeo corto sobre el suelo transitable. Limitar el trabajo aun
// si la pista apunta al interior de un edificio o a una azotea.
function detour(match,p,goal){
 let best={x:p.x,z:p.z,i:0,j:0,cost:0,d:distance(p,goal)}
 const open=[best],seen=new Set([0])
 for(let n=0;open.length&&n<360;n++){
  let k=0
  for(let j=1;j<open.length;j++)if(open[j].score<open[k].score)k=j
  const q=open[k]
  open[k]=open[open.length-1]
  open.pop()
  if(q.d<best.d)best=q
  if(q.d<1.6)break
  for(const [di,dj] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const i=q.i+di,j=q.j+dj,id=i+1024*j
   if(seen.has(id))continue
   const x=p.x+1.2*i,z=p.z+1.2*j
   if(!canMove(p,x,z)||match.carAt(x,z)){seen.add(id);continue}
   if(!canMove(p,(q.x+x)/2,(q.z+z)/2))continue
   seen.add(id)
   const cost=q.cost+1.2,d=distance({x,z},goal)
   open.push({x,z,i,j,cost,d,score:cost+1.6*d,parent:q})
  }
 }
 const path=[]
 for(let q=best;q.parent;q=q.parent)path.push(q)
 return path.reverse()
}

export function leg(match,p,yaw,length){
 const dx=-Math.sin(yaw),dz=-Math.cos(yaw),n=Math.ceil(length/.39)
 let x=p.x,z=p.z
 for(let i=1;i<=n;i++){
  x=p.x+length*dx*i/n
  z=p.z+length*dz*i/n
  if(!canMove(p,x,z)||match.carAt(x,z))return null
 }
 return {x,z,tunnel:p.tunnel}
}

export const heading=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
export class Patrol{
 constructor(match,body,random){
  this.match=match
  this.p=body
  this.random=random
  this.path=[]
  this.replan=0
  this.check=0
  this.detour=0
  this.side=1
 }
 // Elegir una zona del pueblo con actividad, nunca las coordenadas
 // exactas de un rival oculto. Se investiga a pie el último ruido o contacto.
 destination(clue){
  if(clue)return clue
  let area,score=Infinity
  for(const a of this.match.players.values()){
   if(!a.connected||a.dead)continue
   const q={x:Math.round(a.x/20)*20,z:Math.round(a.z/20)*20}
   const d=distance(this.p,q)
   if(d<score){score=d;area=q}
  }
  if(area&&score>14)return area
  const yaw=this.random()*Math.PI*2
  return {x:this.p.x+30*Math.cos(yaw),z:this.p.z+30*Math.sin(yaw)}
 }
 follow(clue){
  const {p,match}=this,now=match.now
  if(this.until>now)return this.waypoint
  this.until=now+145
  // Si un coche tapa el centro de la calle, mantener el lado elegido
  // hasta superar el parachoques. Sin teletransporte ni pasos por muros.
  if(now>=this.check){
   if(this.previous&&distance(p,this.previous)<.48){
    this.replan=0
    this.detour=now+1200
    this.side*=-1
   }
   this.previous={x:p.x,z:p.z}
   this.check=now+980
  }
  const clear=q=>leg(match,p,heading(p,q),distance(p,q))
  if(clue&&distance(p,clue)<10&&distance(p,clue)>.7&&clear(clue))return this.waypoint=clue
  while(this.path.length&&distance(p,this.path[0])<1.15)this.path.shift()
  if(this.replan<=now||this.clue!==clue){
   const vertices=match.traffic?.vertices??(fallback??=createNetwork(roads,()=>false).vertices)
   this.clue=clue
   const dest=this.destination(clue)
   const start=nearest(vertices,p),end=nearest(vertices,dest)
   const offRoad=distance(start,p)>8||distance(end,dest)>15||this.detour>now
   this.path=offRoad?[]:route(start,end)
   if(!this.path.length||start===end)this.path=detour(match,p,dest)
   this.replan=now+4700
  }
  if(!this.path.length){
   this.replan=0
   return this.waypoint=leg(match,p,p.yaw+this.side*1.6,2)||p
  }
  // Recortar curvas sólo si se puede pisar el tramo entero.
  for(let i=Math.min(3,this.path.length-1);i>0;i--){
   const q=this.path[i]
   if(distance(p,q)<12&&clear(q)){this.path.splice(0,i);break}
  }
  const goal=this.path[0]
  if(this.detour<=now&&clear(goal))return this.waypoint=goal
  const yaw=heading(p,goal)
  for(const a of [.62,1.08,1.54,2.1,2.73,Math.PI]){
   for(const side of [this.side,-this.side]){
    const q=leg(match,p,yaw+a*side,2)
    if(q){this.side=side;return this.waypoint=q}
   }
  }
  return this.waypoint=goal
 }
}
