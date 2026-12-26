import * as T from 'three'
import {boardSeats} from './shared/boardTable.js'
import {barPoint,bartenderName} from './shared/barNuevo.js'
import {impactMs,scoldMs,canKnock} from './shared/boardKnocks.js'
import {closedHand,guardSleeve} from './firstPersonGloves.js'
import {boardPunch} from './barPunch.js'

function firstPerson(scene){
 const root=new T.Group(),fist=closedHand(),arm=guardSleeve()
 const elbow=new T.Vector3(),back=new T.Vector3(0,0,1)
 root.name='Bar Nuevo · puñetazo'
 root.add(fist,arm)
 root.scale.setScalar(.0011)
 scene.add(root)
 return (seat,pose)=>{
  root.visible=!!pose
  if(!pose)return
  const {x,y,z,yaw}=boardSeats[seat]
  root.position.set(x,y,z)
  root.rotation.y=yaw
  // La manga entra desde abajo y el codo sigue el arco del puño.
  const tuck=1-pose.show
  const narrow=globalThis.innerHeight?T.MathUtils.clamp(.72-innerWidth/innerHeight,0,.4):0
  fist.position.set(pose.x+.052*tuck-narrow*(.07+.22*pose.pull),pose.y-.103*tuck,-pose.z+.24*tuck).divideScalar(root.scale.x)
  fist.rotation.set(.48*pose.pull,.16+.15*pose.pull,.045,'YXZ')
  arm.position.copy(fist.position)
  elbow.set(290,809+62*pose.pull,-34).sub(fist.position)
  arm.scale.z=elbow.length()/440
  arm.quaternion.setFromUnitVectors(back,elbow.normalize())
 }
}

// Solo el Tabernero, con la misma pose que se ve desde el salón. Un
// segundo encuadre del fotograma ya animado evita crear otro WebGL.
function closeUp(actor){
 const camera=new T.PerspectiveCamera(31,1,.05,4),scene=new T.Scene()
 const eye=barPoint(-.80,-3.28),focus=barPoint(-1.91,-3.55)
 camera.position.set(eye.x,eye.y+1.55,eye.z)
 camera.lookAt(focus.x,focus.y+1.496,focus.z)
 const key=new T.DirectionalLight(0xffedcd,2.1)
 key.position.set(1,2,2)
 scene.add(new T.HemisphereLight(0xfff8ec,0xeccfad,1.9),key)
 scene.updateMatrixWorld()
 scene.matrixWorldAutoUpdate=false
 scene.children.push(actor)
 scene.background=new T.Color(0x813c29)
 const viewport=new T.Vector4(),scissor=new T.Vector4()
 return (renderer,frame)=>{
  const {left,bottom,width,height}=frame.getBoundingClientRect()
  if(!width||!height)return
  if(camera.aspect!==width/height){camera.aspect=width/height;camera.updateProjectionMatrix()}
  renderer.getViewport(viewport)
  renderer.getScissor(scissor)
  const clip=renderer.getScissorTest(),y=innerHeight-bottom
  try{
   renderer.setViewport(left,y,width,height)
   renderer.setScissor(left,y,width,height)
   renderer.setScissorTest(true)
   renderer.render(scene,camera)
  }finally{
   renderer.setScissorTest(clip)
   renderer.setScissor(scissor)
   renderer.setViewport(viewport)
  }
 }
}

export function createBoardReaction(p,hud,menu,scene,sound){
 const panel=document.createElement('aside'),heard=[]
 panel.className='bgScold'
 panel.setAttribute('role','status')
 panel.innerHTML='<i aria-hidden="true"></i><div><b>'+bartenderName+'</b><span></span></div>'
 const text=panel.querySelector('span')
 panel.hidden=true
 let actor,draw,fist
 function paint(enabled){
  const knocks=p.board?.knocks,now=p.boardNow
  const pose=enabled&&boardPunch(p,p.boardSeat)
  if(pose)fist??=firstPerson(scene)
  fist?.(p.boardSeat,pose)
  let beat=Infinity
  if(enabled&&knocks){
   for(const [seat,at] of knocks.hands.entries()){
    if(at==null||now<at+impactMs)continue
    beat=Math.min(beat,now-at-impactMs)
    if(at===heard[seat])continue
    heard[seat]=at
    if(now-at-impactMs<320){
     const point=boardSeats[seat]
     const together=knocks.hands.filter(t=>t!=null&&Math.abs(t-at)<70).length
     sound(Math.hypot(p.x-point.x,p.z-point.z),together)
    }
   }
   const button=menu.open&&menu.querySelector('.bgKnock')
   if(button)button.classList.toggle('bgCooling',!canKnock(p.board,p.boardSeat,now))
  }
  const reply=knocks?.reply
  if(!enabled||!reply||now<reply.at||now>=knocks.at+scoldMs){
   if(actor)actor.userData.scold=null
   if(!panel.hidden)panel.hidden=true
   return
  }
  actor??=scene.getObjectByName(bartenderName)
  if(actor)actor.userData.scold={anger:knocks.anger,age:(now-reply.at)/1000,
   beat:beat/1000,left:(knocks.at+scoldMs-now)/1000}
  const host=menu.open?menu:hud
  if(panel.parentNode!==host)host.append(panel)
  if(text.textContent!==reply.text)text.textContent=reply.text
  if(panel.dataset.tier!==String(reply.tier))panel.dataset.tier=reply.tier
  if(panel.hidden)panel.hidden=false
 }
 function portrait(renderer){
  if(!panel.hidden&&actor){
   draw??=closeUp(actor)
   draw(renderer,panel.firstElementChild)
  }
 }
 return {paint,portrait}
}
