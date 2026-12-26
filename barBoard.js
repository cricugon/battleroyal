import * as T from 'three'
import {boardX,barTables} from './shared/barNuevo.js'
import {tileId} from './shared/boardGames.js'
import {pieceTexture} from './barPieces.js'
import {impactMs} from './shared/boardKnocks.js'
import {createBoardGlasses} from './barGlasses.js'

const {PI,sin,cos,min}=Math
const center=.767,yaws=[-PI/2,PI/2,0,PI]
const flat=new T.PlaneGeometry(1,1),block=new T.BoxGeometry(1,1,1)
const edge=new T.MeshLambertMaterial({color:0xe9dabc})
const stripe=new T.MeshBasicMaterial({color:0xf9cb64})
const faces=new Map()
function face(game,id){
 const key=game+id
 if(!faces.has(key))faces.set(key,new T.MeshBasicMaterial({map:pieceTexture(game,id),side:T.DoubleSide}))
 return faces.get(key)
}
function at(seat,across,depth,y=0,tilt=0,twist=0){
 const yaw=yaws[seat]
 return {x:cos(yaw)*across+sin(yaw)*depth,z:cos(yaw)*depth-sin(yaw)*across,y,tilt,yaw:yaw+twist}
}

// Cinco fichas por línea y una vuelta vertical. Las puntas de la cadena
// quedan dentro del tapete incluso en una partida con las 28 fichas.
function chainPose(i,count,a,b){
 const row=Math.floor(i/6),col=i%6,dir=row%2?-1:1,step=.10
 const rows=Math.floor((count-1)/6)
 const x=dir*(col===5?2.75:col-Math.min(count-1,4)/2)*step
 const z=(row+(col===5?.5:0)-rows/2)*step
 return {x,z,y:0,yaw:(col===5?0:dir*PI/2)+(a>b?PI:0),tilt:0}
}
const deck={x:-.241,z:-.186,yaw:.15,y:0,tilt:0}
const pile={...deck,x:-.405,z:-.455}
function mix(a,b,k){
 return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,y:a.y+(b.y-a.y)*k,
  tilt:a.tilt+(b.tilt-a.tilt)*k,yaw:a.yaw+Math.atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))*k}
}

export function createBarBoard(room){
 const table=new T.Group()
 table.name='Bar Nuevo · partida en directo'
 table.position.set(boardX,center,barTables[0])
 room.add(table)
 const pieces=[],moving=[]
 const glasses=createBoardGlasses(table,at)
 let count=0,stamp='',round
 const mark=new T.Mesh(flat,stripe)
 mark.rotation.x=-PI/2
 mark.scale.set(.18,.009,1)
 table.add(mark)
 function put(game,id,to,from=to,delay=0,collect=null,thickness=0){
  let item=pieces[count++]
  if(!item){
   const group=new T.Group(),top=new T.Mesh(flat,edge),body=new T.Mesh(block,edge)
   top.rotation.x=-PI/2
   group.add(top,body)
   table.add(group)
   pieces.push(item={group,top,body})
  }
  const {group,top,body}=item
  const domino=game==='domino',w=domino?.048:.086,h=domino?.098:.129
  const depth=thickness||(domino?.014:.001)
  top.material=face(game,id)
  top.scale.set(w,h,1)
  top.position.y=depth+.0004
  body.visible=depth>.002
  body.scale.set(w,depth,h)
  body.position.y=depth/2
  function pose(p,lift=0){
   group.position.set(p.x,p.y+lift,p.z)
   group.rotation.set(p.tilt,p.yaw,0,'YXZ')
   group.visible=true
  }
  pose(from)
  if(from===to&&!collect)return
  let t=-delay
  moving.push(dt=>{
   t+=dt
   const take=t>=1.05&&collect
   const u=min(1,Math.max(0,(take?t-1.05:t)/.39))
   const k=u*u*(3-2*u)
   pose(take?mix(to,collect,k):mix(from,to,k),sin(u*PI)*.104)
   if(take&&u===1)group.visible=false
   return collect?t<1.46:u<1
  })
 }

 function layout(b,g){
  const game=g.game,domino=game==='domino',last=g.last
  const deal=round!==b.round&&!g.serial
  round=b.round
  if(g.turn!=null){
   const pos=at(g.turn,0,.495)
   mark.visible=true
   mark.position.set(pos.x,.001,pos.z)
   mark.rotation.set(-PI/2,pos.yaw,0,'YXZ')
  }
  if(g.stock){
   if(!domino){
    const shown={...deck,z:-.107,yaw:PI/2}
    put(game,g.trump,shown,last?.kind==='swap'?at(last.seat,0,.4,.06):shown)
   }
   if(domino||g.stock>1){
    const stack=domino?pile:{...deck,y:.003}
    put(game,-1,stack,stack,0,null,domino?.035:.002+.001*g.stock)
   }
  }
  for(const [j,s] of g.order.entries()){
   const hand=g.hands[s]
   for(let i=0;i<hand.length;i++){
    const length=domino?Math.min(10,hand.length-10*Math.floor(i/10)):hand.length
    const ix=(i%10)-(length-1)/2
    const tilt=hand[i]<0?.19:domino?.44:.56
    const pos=at(s,ix*(domino?.051:.094),.414+(i>=10?.079:0),.002+sin(tilt)*(domino?.05:.065)+(i>=10?.04:0),tilt,-ix*(domino?0:.1))
    const draw=last?.kind==='draw'&&last.seat===s&&i===hand.length-1
    const swap=last?.kind==='swap'&&last.seat===s&&last.taken===hand[i]
    const from=draw||deal||swap?domino?pile:deck:pos
    put(game,hand[i],pos,from,deal?.034*(i*g.order.length+j):0)
   }
  }
  if(domino){
   g.chain.forEach(([a,b],i)=>{
    const id=tileId(a,b),pos=chainPose(i,g.chain.length,a,b)
    put(game,id,pos,last?.kind==='play'&&id===last.piece?at(last.seat,0,.4,.06):pos)
   })
  }else{
   const trick=last?.trick||g.trick
   for(const [i,t] of trick.entries()){
    const pos=at(t.seat,.012,.104,.003*i,0,.08*i)
    const from=last?.kind==='play'&&last.piece===t.piece?at(t.seat,0,.412,.064,.54):pos
    put(game,t.piece,pos,from,0,last?.trick?at(last.to,.162,.42,.055):null)
   }
  }
 }
 return {update(b,dt,now,local){
  glasses(b?.seats,now,local)
  // El impacto hace saltar unos milímetros las fichas y los vasos.
  let hop=0
  if(b?.knocks)for(const at of b.knocks.hands){
   const age=now-at-impactMs
   if(at!=null&&age>0&&age<155)hop=Math.max(hop,.006*sin(PI*age/155))
  }
  table.position.y=center+hop
  const g=b?.state
  const next=g?b.round+'-'+g.serial+'-'+b.phase:'empty'
  if(next!==stamp){
   stamp=next
   moving.length=count=0
   mark.visible=false
   if(g)layout(b,g)
   else{
    // Baraja y fichas de muestra mientras se forma una mesa.
    put('brisca',-1,{...deck,x:-.08,z:0},undefined,0,null,.022)
    put('brisca',0,{...deck,x:-.009,z:.025,y:.024,yaw:.52})
    put('domino',48,at(2,.12,-.029,0,0,.46))
    put('domino',12,at(2,.176,.015,0,0,.26))
   }
   for(let i=count;i<pieces.length;i++)pieces[i].group.visible=false
  }
  for(let i=moving.length-1;i>=0;i--)if(!moving[i](dt))moving.splice(i,1)
 }}
}
