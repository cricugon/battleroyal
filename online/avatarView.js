import * as T from 'three'
import {actorsReady} from '../models.js'
import {makeAvatar} from './avatarModel.js'

const photos=new Map()
let renderer,cleanup,preview
let queue=Promise.resolve()
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(26,1,.05,12)
const eye=new T.Vector3()
scene.add(new T.HemisphereLight(0xfffbf4,0xb7cadd,1.56))
for(const [color,strength,x,y,z] of [[0xffedd7,2.38,4,5,4],[0xa8d7ff,3.8,-3,3,-4],[0xffe6c6,1.2,3,2,-3]]){
 const light=new T.DirectionalLight(color,strength)
 light.position.set(x,y,z)
 scene.add(light)
}

// One small WebGL context serves all the portraits and the wardrobe. Detach
// it when idle, especially when starting the main game on a phone.
function studio(){
 clearTimeout(cleanup)
 if(!renderer){
  renderer=new T.WebGLRenderer({antialias:true,alpha:true})
  renderer.domElement.setAttribute('aria-hidden','true')
 }
 return renderer
}
function idle(){
 if(preview)return
 clearTimeout(cleanup)
 cleanup=setTimeout(()=>{
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer=null
 },4000)
}
function draw(model,w,h,framing,angle){
 const view=studio()
 if(view.domElement.width!==w||view.domElement.height!==h)view.setSize(w,h,false)
 model.rotation.y=angle
 const ratio=w/h
 const height=framing==='portrait' ? .435 : framing==='face' ? Math.max(.61,.46/ratio) : Math.max(2.08,.88/ratio)
 camera.aspect=ratio
 camera.updateProjectionMatrix()
 let center=.92
 if(framing!=='body'){
  model.userData.joints.LEye.getWorldPosition(eye)
  center=eye.y-(framing==='portrait' ? .022 : .078)
 }
 camera.position.set(0,center,height/(2*Math.tan(camera.fov*Math.PI/360)))
 scene.add(model)
 try{view.render(scene,camera)}finally{scene.remove(model)}
}

export function thumbnail(avatar,code){
 if(!photos.has(code)){
  // Limit a full scoreboard to one new snapshot per frame. Subsequent
  // redraws (scores, joins and departures) reuse the resulting image.
  const snapshot=queue.then(()=>actorsReady(false)).then(()=>new Promise(resolve=>requestAnimationFrame(resolve))).then(()=>{
   const person=makeAvatar(avatar)
   try{
    draw(person,192,192,'portrait',-.14)
    return renderer.domElement.toDataURL('image/webp',.9)
   }finally{
    person.userData.dispose()
    preview?.paint()
    idle()
   }
  })
  queue=snapshot.catch(()=>photos.delete(code))
  if(photos.size>=64)photos.delete(photos.keys().next().value)
  photos.set(code,snapshot)
 }
 return photos.get(code)
}

export async function showAvatar(stage,avatar,close){
 await actorsReady(false)
 if(!stage.closest('dialog[open]'))return
 const view=studio()
 let model=makeAvatar(avatar),angle=-.18,w,h,raf,last=0,age=0
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 function paint(){
  if(w&&h)draw(model,w,h,close?'face':'body',angle)
 }
 function resize(){
  const scale=Math.min(2,window.devicePixelRatio||1,900/Math.max(1,stage.clientHeight,stage.clientWidth))
  w=Math.round(stage.clientWidth*scale)
  h=Math.round(stage.clientHeight*scale)
  paint()
 }
 function animate(now){
  if(now-last>40){
   const dt=Math.min(.1,(now-last)/1000)
   age+=dt
   model.userData.pose(0,0,0,{dt,time:age,speed:0,player:true})
   paint()
   last=now
  }
  raf=requestAnimationFrame(animate)
 }
 stage.append(view.domElement)
 const observer=new ResizeObserver(resize)
 observer.observe(stage)
 resize()
 if(!still)raf=requestAnimationFrame(animate)
 preview={paint,
  change(next){
   // Keep the compiled shader live until the replacement has been drawn.
   const previous=model
   model=makeAvatar(next)
   try{paint()}finally{previous.userData.dispose()}
  },
  rotate(delta){angle+=delta;paint()},
  zoom(near){close=near;paint()},
  dispose(){
   cancelAnimationFrame(raf)
   observer.disconnect()
   model.userData.dispose()
   view.domElement.remove()
   preview=null
   idle()
  }
 }
 return preview
}
