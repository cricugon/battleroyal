// Planta en los ejes de la iglesia. El primer sector sale del rellano del
// coro. Tras una vuelta y 60 grados el último desemboca junto a la campana.
export const shaft={left:-3.29,right:-.57,back:-4.92,front:-2.59}
export const spindle={u:-1.64,v:-3.77,r:.153}
export const base=3.12,top=9.10,steps=35,rise=(top-base)/steps
const rad=Math.PI/180
const {left,right,front,back}=shaft
const {u:x,v:z}=spindle

// Para el mismo punto en planta puede haber otro peldaño justo encima.
// La altura del último apoyo permite distinguirlos incluso al saltar.
export function spiralHeight(u,v,current,r){
 const du=u-x,dv=v-z
 if(du*du+dv*dv<(spindle.r+r)**2)return
 const angle=(Math.atan2(dv,du)/rad+360)%360
 const last=Math.round((current-base)/rise)
 let n=Math.ceil((angle-30)/12)
 if(last>=35&&du<=0){
  if(dv<=0&&du> -r)return
  n=steps
 }else if(last>=26&&angle<155)n+=30
 n=Math.min(steps,Math.max(0,n))
 if(Math.abs(n-last)>2)return
 if(n<=3&&du>0){
  if(dv<.07+r||v> -2.42-r||u<=right-r&&v>front-r)return
  if(u>right)n=0
 }else{
  if(u>right-r||u<left+r||v<back+r||v>front-r)return
 }
 return base+n*rise
}

// Cada sector se recorta contra las esquinas de la caja real, evitando
// huecos triangulares entre el vuelo exterior y los cuatro paramentos.
function cornerAngle(u,v){
 return (Math.atan2(v-z,u-x)/rad+360)%360
}
const corners=[cornerAngle(left,back),cornerAngle(right,back),cornerAngle(left,front),
 cornerAngle(right,front)].flatMap(a=>[a,a+360]).sort((a,b)=>a-b)
function edge(a){
 const c=Math.cos(a*rad),s=Math.sin(a*rad)
 const d=Math.min(c?(c>0?right-x:left-x)/c:Infinity,s?(s>0?front-z:back-z)/s:Infinity)
 return [x+c*d,z+s*d]
}
export const treads=Array.from({length:steps+1},(_,n)=>{
 const a=n===0?0:30+(n-1)*12,b=30+n*12
 const angles=[a,...corners.filter(t=>t>a&&t<b),b]
 return {n,h:base+n*rise,rim:angles.map(edge)}
})

// Mismo perfil para las tablas visibles y las caras que paran los disparos.
export function stairFaces(panel){
 for(const {n,h,rim} of treads){
  const down=h-(n?rise:.145)
  const center=[x,z,h],foot=[x,z,down]
  for(let i=1;i<rim.length;i++){
   const a=rim[i-1],b=rim[i]
   panel([center,[...a,h],[...b,h]],'top',n)
   panel([foot,[...b,down],[...a,down]],'base',n)
   panel([[...a,down],[...b,down],[...b,h],[...a,h]],'side',n)
  }
  panel([foot,[...rim[0],down],[...rim[0],h],center],'riser',n)
  panel([center,[...rim.at(-1),h],[...rim.at(-1),down],foot],'side',n)
 }
}
