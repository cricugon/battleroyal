import {touchDevice} from './touchDevice.js'

// Only this browser's graphics preferences are persisted. Nothing is sent
// to the match or tied to a MongoDB account.
const storageKey='robledo.graphics.v1'
export const minimapSizes=[
 {label:'Pequeño',scale:.75},{label:'Normal',scale:1},
 {label:'Grande',scale:1.25},{label:'Muy grande',scale:1.5}
]
export const profiles={
 economico:{resolution:65,shadows:0,materials:0,distance:60,reflections:0,contact:0,dynamic:true,limit:2},
 equilibrado:{resolution:85,shadows:1,materials:0,distance:85,reflections:1,contact:0,dynamic:true,limit:1},
 alta:{resolution:100,shadows:2,materials:1,distance:100,reflections:1,contact:1,dynamic:true,limit:0},
 ultra:{resolution:125,shadows:3,materials:1,distance:125,reflections:2,contact:2,dynamic:false,limit:0}
}
const isProfile=name=>Object.hasOwn(profiles,name)
export function startupMessage(error){
 return error?.message?.startsWith('Error creating WebGL context')?
  'No se pudo iniciar el juego. Comprueba que WebGL 2 esté activo y vuelve a cargar la página.':
  'No se pudo cargar el juego. Recarga la página para volver a intentarlo.'
}
export function softwareRendering(){
 if(!globalThis.document?.createElement)return false
 if(typeof globalThis.robledoSoftware==='boolean')return globalThis.robledoSoftware
 let probe
 try{
  probe=document.createElement('canvas').getContext('webgl2')
  const ext=probe?.getExtension?.('WEBGL_debug_renderer_info')
  const soft=!!(ext&&/swiftshader|llvmpipe|software renderer/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
  globalThis.robledoSoftware=soft
  return soft
 }catch{return false}
 finally{probe?.getExtension?.('WEBGL_lose_context')?.loseContext()}
}
export function recommended(device=globalThis.navigator){
 const cores=device?.hardwareConcurrency||8,ram=device?.deviceMemory||8
 if(touchDevice(globalThis,device)||cores<=2||ram<=2||softwareRendering())return 'economico'
 return cores<=4||ram<=4?'equilibrado':'alta'
}
export function normalizeSettings(obj,base=recommended()){
 const defaults=profiles[base],value={...defaults}
 for(const [key,min,max,step] of [['resolution',50,125,5],['distance',50,125,5],['shadows',0,3,1],
  ['materials',0,1,1],['contact',0,2,1],['reflections',0,2,1],['limit',0,2,1]]){
  const n=obj?.[key]
  if(Number.isInteger(n)&&n>=min&&n<=max&&n%step===0)value[key]=n
 }
 if(typeof obj?.dynamic==='boolean')value.dynamic=obj.dynamic
 value.fps=obj?.fps===true
 value.minimap=Number.isInteger(obj?.minimap)&&minimapSizes[obj.minimap]?obj.minimap:1
 return value
}
export function matchingProfile(value){
 return Object.keys(profiles).find(k=>Object.entries(profiles[k]).every(([key,v])=>v===value[key]))
}
function initial(){
 const name=new URLSearchParams(globalThis.location?.search).get('graficos')
 let saved
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const settings=globalThis.robledoGraphics??saved
 if(isProfile(name))return normalizeSettings({...profiles[name],minimap:settings?.minimap},name)
 return normalizeSettings(settings)
}
export const graphics=initial()
// Geometry, texture downloads and the antialias buffer are chosen on startup.
export const detailed=graphics.materials===1
// Average a window of real frames, limiting the weight of an isolated pause.
// Changing resolution reallocates the colour, depth and AO buffers, so
// recover more slowly than we downscale and leave a band between thresholds.
export function adaptiveResolution(){
 let ratio=1,seconds=0,frames=0,stable=0
 return (dt,limit)=>{
  seconds+=Math.min(.1,dt)
  frames++
  if(seconds<1.6)return ratio
  const mean=seconds/frames
  seconds=frames=0
  const slow=limit===2?.041:.023
  if(mean>slow){
   ratio=Math.max(.55,ratio-(mean>slow*1.6?.15:.075))
   stable=0
  }else if(mean<(limit===2?.035:.018)){
   if(++stable>=3){ratio=Math.min(1,ratio+.05);stable=0}
  }else stable=0
  return ratio
 }
}
// Keep a separate deadline to avoid rounding a 60 FPS cap down to 48 on
// a 144 Hz display. Advance by one interval, never by a backlog of frames.
export function frameLimiter(){
 let deadline=0,previous=0
 return (time,setting=graphics.limit)=>{
  const interval=setting*1000/60
  if(!interval||setting!==previous||time>=deadline+interval)deadline=time
  previous=setting
  if(time<deadline-.7)return false
  deadline+=interval
  return true
 }
}
export function saveGraphics(settings){
 Object.assign(graphics,normalizeSettings(settings))
 globalThis.robledoGraphics={...graphics}
 try{
  localStorage.setItem(storageKey,JSON.stringify(graphics))
  return true
 }catch{return false}
}
