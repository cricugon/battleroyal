// The same physical movement can arrive as several differently batched
// streams. Keep their origins separate and apply only one net turn per frame.
export function tabletMouse(turn){
 const streams=new Map()
 let selected,dirty=false,confirmed=false,travelX=0,travelY=0,sentX=0,sentY=0,lastTime=-Infinity
 let prevX=0,prevY=0,reversals=0
 function clear(last){
  streams.clear()
  selected=null
  dirty=confirmed=false
  travelX=travelY=sentX=sentY=0
  prevX=prevY=reversals=0
  lastTime=-Infinity
  if(last?.type)sample({type:last.type,clientX:last.x,clientY:last.y,timeStamp:last.time},false)
 }
 function sample(e,locked){
  if(e.timeStamp<=lastTime)return
  let source=streams.get(e.type)
  if(!source){
   source={x:0,y:0,path:0,stamp:-Infinity,netX:0,netY:0,distance:0}
   streams.set(e.type,source)
  }
  if(e.timeStamp<source.stamp)return
  const x=e.clientX,y=e.clientY,sx=e.screenX,sy=e.screenY
  let dx=e.movementX||0,dy=e.movementY||0
  if(!locked||!dx&&!dy){
   const mx=x-source.clientX,my=y-source.clientY
   const ax=sx-source.screenX,ay=sy-source.screenY
   // Screen coordinates remain usable if only the client origin jumps.
   if(Number.isFinite(ax)&&Number.isFinite(ay)&&(ax||ay)){
    dx=ax;dy=ay
   }else if(Number.isFinite(mx)&&Number.isFinite(my)&&(mx||my)&&(!dx&&!dy||source.stamp<lastTime)){
    dx=mx;dy=my
   }
  }
  source.clientX=x;source.clientY=y;source.screenX=sx;source.screenY=sy
  source.stamp=e.timeStamp
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)>650||Math.abs(dy)>600)return
  if(!dx&&!dy)return
  source.x+=dx;source.y+=dy
  source.path+=Math.hypot(dx,dy)
  dirty=true
 }
 function flush(){
  if(!dirty)return
  dirty=false
  let best,score=0,agreement
  for(const s of streams.values()){
   if(!s.path)continue
   // A stream that alternates +d/-d should not win over steady motion.
   s.netX=s.netX*.65+s.x
   s.netY=s.netY*.65+s.y
   s.distance=s.distance*.65+s.path
   const stability=Math.hypot(s.netX,s.netY)/s.distance
   const progress=(s.x*s.x+s.y*s.y)/s.path
   const rank=progress*stability*stability*(s===selected?1.15:1)
   if(rank>score){best=s;score=rank}
   lastTime=Math.max(lastTime,s.stamp)
   // Two matching reports outweigh an unrelated jump to the centre,
   // unless both just repeat the same noise (pointermove + mousemove).
   if(s.path<2||stability<.5)continue
   for(const other of streams.values()){
    if(other!==s&&other.path&&Math.hypot(other.x-s.x,other.y-s.y)<1)agreement=s
   }
  }
  if(agreement&&best&&Math.hypot(best.x-agreement.x,best.y-agreement.y)>Math.max(2,agreement.path*.2))best=agreement
  const dx=best?.x||0,dy=best?.y||0
  for(const s of streams.values()){
   // If a source missed this frame, its next coordinate difference will
   // include the turn we just applied. Advance that baseline as well.
   if(!s.path&&s.stamp<lastTime){
    s.clientX+=dx;s.clientY+=dy
    s.screenX+=dx;s.screenY+=dy
   }
   s.x=s.y=s.path=0
  }
  if(!best)return
  selected=best
  // A single reversal is a normal correction. Repeated exact inverse
  // packets with no other usable signal are a cursor bouncing in place.
  reversals=dx===-prevX&&dy===-prevY?reversals+1:0
  prevX=dx;prevY=dy
  if(reversals>=2){
   confirmed=false
   travelX=travelY=sentX=sentY=0
   return
  }
  // Tiny oscillations are not proof that free movement works.
  if(!confirmed){
   travelX+=dx;travelY+=dy
   if(Math.hypot(travelX-sentX,travelY-sentY)<2)return
   if(Math.hypot(travelX,travelY)>=8)confirmed=true
   turn(travelX-sentX,travelY-sentY,confirmed)
   sentX=travelX;sentY=travelY
  }else turn(dx,dy,true)
 }
 return {sample,flush,clear,get oscillating(){return reversals>=2}}
}
