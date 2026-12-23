import {palms} from './shared/casaRoja.js'
import {ground,prng} from './world.js'
import {addTex,blob,chunk,face,grain,materials,tint} from './geometry.js'

const {sin,cos,PI}=Math

// Las dos hileras de folíolos comparten un recorte. El nervio central y
// los bordes se arquean por separado en la geometría de cada hoja.
function leafTexture(g,w,h){
 const rand=prng(3117)
 g.translate(0,h/2)
 for(const side of [-1,1]){
  for(let i=0;i<32;i++){
   const t=i/32,x=52+423*t+rand()*5
   const length=side*(.8+.19*rand())*h*.5*sin(PI*(.09+.91*t))**.61
   const reach=Math.min(w-x-2,28+rand()*21+49*sin(PI*t)),wide=14+rand()*9
   const light=29+rand()*13,hue=85+rand()*22
   const blade=g.createLinearGradient(0,0,0,length)
   blade.addColorStop(0,'hsl('+hue+',56%,'+(light-11)+'%)')
   blade.addColorStop(.63,'hsl('+hue+',51%,'+light+'%)')
   blade.addColorStop(1,'hsl('+(hue-13)+',54%,'+(light+10)+'%)')
   g.beginPath()
   g.moveTo(x,0)
   g.quadraticCurveTo(x+reach*.22,length*.67,x+reach,length)
   g.quadraticCurveTo(x+reach*.22+wide,length*.67,x+wide,0)
   g.fillStyle=blade
   g.fill()
   g.beginPath()
   g.moveTo(x+wide*.48,0)
   g.quadraticCurveTo(x+reach*.22+wide*.5,length*.67,x+reach,length)
   g.strokeStyle='#e7ef9480'
   g.stroke()
  }
 }
 g.beginPath()
 g.moveTo(0,-6);g.lineTo(w,0);g.lineTo(0,6)
 g.fillStyle='#b4af50';g.fill()
}

function barkTexture(g,w,h){
 const rand=prng(3119)
 grain(g,w,h,54,226)
 for(let i=0;i<460;i++){
  const x=rand()*w,y=rand()*h
  g.fillStyle=i%3?'#462a1938':'#fff4da73'
  g.fillRect(x,y,.8+rand(),3+rand()*19)
 }
 for(let i=0;i<40;i++){
  const x=w*rand(),y=i%2?h:0,end=y+(i%2?-1:1)*rand()*h*.62
  g.fillStyle='#452b1d85'
  g.beginPath()
  g.moveTo(x,y);g.lineTo(x+2,end);g.lineTo(x+4,y);g.fill()
 }
 g.fillStyle='#472c1f51';g.fillRect(0,h-4,w,4)
 g.fillStyle='#fff9e379';g.fillRect(0,0,w,3)
}

function crown(x,y,z,rotation,rand){
 // Espiral de hojas viejas colgantes a brotes de punta más verticales.
 for(let i=0;i<17;i++){
  const age=i/16,angle=rotation+i*2.4+rand()*.21
  const dx=cos(angle),dz=sin(angle)
  const length=1.99+rand()*.39+.42*sin(age*PI)-.44*age
  const tilt=.49+1.12*age+.2*rand(),bend=1.94-.97*age
  const hue=i<2?0xe9c081:i<8?0xb7e6bd:i<13?0xd4f8d6:0xffffae
  const width=.39+.09*rand(),roll=rand()-.5
  let prev
  for(let k=0;k<=7;k++){
   const t=k/7,phi=tilt-bend*t
   const r=(sin(tilt)-sin(phi))*length/bend
   const rise=(cos(phi)-cos(tilt))*length/bend
   const drift=roll*t*t*.6,height=y+rise+age*.3
   const row=[-1,0,1].map(side=>{
    const lateral=drift+side*width
    const drop=Math.abs(side)*width*(.43+.4*t+side*roll)
    return [x+dx*r-dz*lateral,height-drop,z+dz*r+dx*lateral]
   })
   if(prev)for(let j=0;j<2;j++){
    const v=j/2,u=(k-1)/7
    face([prev[j],prev[j+1],row[j+1],row[j]],tint(hue,(.66+.48*t)*(1+j*.12)),
     'palmLeaf',[u,v,u,v+.5,t,v+.5,t,v])
   }
   prev=row
  }
 }
 for(let i=0;i<6;i++){
  const a=rotation+i*1.94
  blob(x+.2*cos(a),y-.09+rand()*.18,z+.2*sin(a),.105,.142,.105,i%2?0xa2973d:0x887332)
 }
}

export function patioPalms(){
 if(!materials.palmLeaf){
  addTex('palmLeaf',512,192,leafTexture)
  materials.palmLeaf.alphaTest=.39
  addTex('palmBark',256,64,barkTexture)
 }
 const rand=prng(3103)
 chunk(...palms[0].slice(0,2))
 for(const [x,z,height,rotation] of palms){
  const y=ground(x,z),dx=cos(rotation),dz=sin(rotation)
  // El pie del tronco es más ancho. Los anillos tienen un labio oscuro
  // irregular donde se desprendieron las hojas de años anteriores.
  const rings=Math.round(height/.17)
  let last
  function ring(t,radius,color){
   const lean=.26*t*t-.06*sin(PI*t)
   const row=Array.from({length:10},(_,i)=>{
    const a=rotation+i*PI/5
    return [x+dx*lean+radius*cos(a),y+t*height+.019*sin(a*3+13*t),z+dz*lean+radius*sin(a)]
   })
   if(last)for(let i=0;i<10;i++){
    const j=(i+1)%10,u=i*.2+t*7
    face([last[i],row[i],row[j],last[j]],tint(color,.89+rand()*.21),'palmBark',[u,0,u,1,u+.2,1,u+.2,0])
   }
   last=row
  }
  ring(-.04,.24)
  for(let i=0;i<=rings;i++){
   const t=i/rings,r=.137+.094*(1-t)**9+.045*t**8+.012*rand()
   ring(t,r,tint(0xbe9972,.78+.36*rand()))
   ring(t+.018/height,r-.016,0x684930)
  }
  blob(x+.26*dx,y+height+.05,z+.26*dz,.187,.241,.187,0x697331)
  crown(x+.26*dx,y+height,z+.26*dz,rotation,rand)
 }
}
