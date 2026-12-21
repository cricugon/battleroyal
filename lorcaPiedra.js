import {addTex,face,grain,lod,materials} from './geometry.js'
import {ground,prng} from './world.js'
import {shade} from './surfaces.js'
import {cypress} from './cypress.js'

// Un mosaico de lajas con mortero claro. Recortar cada pieza por las
// mediatrices de sus vecinas permite variar sus lados sin formar una retícula.
export function piedra(){
 if(materials.lorcaLajas)return
 addTex('lorcaLajas',512,512,(g,w,h)=>{
  const random=prng(267),n=14,s=w/n
  const offsets=Array.from({length:n*n},()=>[random()-.5,random()-.5])
  const id=(x,y)=>(x+n)%n+n*((y+n)%n)
  const node=(x,y)=>{
   const [u,v]=offsets[id(x,y)]
   return [s*(x+.98*u),s*(y+.98*v)]
  }
  grain(g,w,h,54,231)
  g.globalCompositeOperation='multiply'
  g.lineJoin='round'
  const tones=['#e1b095','#be9680','#b68e78','#ebc49e','#c5a58e','#e6b694','#b79073']
  for(let i=-1;i<=n;i++)for(let j=-1;j<=n;j++){
   const [x,y]=node(i,j),r=prng(id(i,j)*9043+26)
   let pts=[[-s,-s],[s,-s],[s,s],[-s,s]]
   for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
    if(!a&&!b)continue
    const [X,Y]=node(i+a,j+b),u=X-x,v=Y-y
    const dist=([p,q])=>(u*u+v*v)*.5-p*u-q*v
    const next=[]
    for(let k=0;k<pts.length;k++){
     const A=pts[k],B=pts[(k+1)%pts.length],d=dist(A),e=dist(B)
     if(d>=0)next.push(A)
     if(d*e<0)next.push(A.map((m,i)=>m+(B[i]-m)*d/(d-e)))
    }
    pts=next
   }
   const col=()=>tones[Math.floor(r()*tones.length)]
   const color=g.createLinearGradient(x-s*.4,y-s*.4,x+s*.4,y+s*.4)
   color.addColorStop(0,col());color.addColorStop(1,col())
   g.beginPath()
   // Pequeños desconchones y esquinas romas dejan ver la junta.
   for(let k=0;k<pts.length;k++){
    const [a,b]=pts[k],[c,d]=pts[(k+1)%pts.length]
    for(const t of [.09,.41,.69,.92]){
     const scale=.96-r()*.085
     g.lineTo(x+(a+(c-a)*t)*scale,y+(b+(d-b)*t)*scale)
    }
   }
   g.closePath()
   g.fillStyle=color;g.fill()
   g.lineWidth=1.6;g.strokeStyle='#7d654c84';g.stroke()
  }
 })
}

export function hastialLorca({pt,box,rod,plane},L,H){
 piedra()
 const rise=1.55
 // El remate triangular sigue la cumbrera del tejado, con las mismas UV.
 const panel=points=>face(points.map(([u,v])=>pt(u,v,.014)),0xffffff,'lorcaLajas',
  points.flatMap(([u,v])=>[u/3.89,v/3.89]))
 panel([[-L,-1],[L,-1],[L,H],[-L,H]])
 panel([[-L,H],[L,H],[0,H+rise]])
 for(const s of [-1,1])rod(s*L,H,.047,0,H+rise,.047,.085,0xc87650,7)
 rod(L-.17,-.55,.09,L-.17,H+.073,.09,.063,0xf5f2ea)
 // El paso tapiado queda inmediatamente a la derecha del murete del corral.
 const u=L-3.02,[x,y,z]=pt(u,0,0),v=ground(x,z)-y
 box(u,v+1.01,.04,.893,2.095,.076,0xa27d6b)
 plane(u,v+1.01,.083,.814,2.045,0xd38761,'lightBrick',1.87)
 box(u,v+2.086,.066,.981,.085,.097,0x806456)
 lod(1)
 for(let k=0;k<5;k++)plane(u-.115+k*.036,v+1.13,.089,.017,1.19,0x98756a)
 for(const i of [-1,1])box(u+.342*i,v+1.825,.099,.068,.084,.085,0x4c3f3b)
 lod(0)
}

export function setoLorca(q,f,L,base){
 piedra()
 const {pt,box,rod}=f,r=prng(238),low=q.baseHeight,h=q.height
 const n=Math.ceil(2*L/1.18),step=2*L/n
 for(let i=0;i<n;i++){
  const a=-L+i*step,b=a+step,u=(a+b)/2,A=base(a),B=base(b)
  cypress(f,u,base(u),.55,q.hedge+r()*.087,.73*step,.44,r,true)
  for(const s of [-1,1]){
   const d=s*.105
   face([pt(a,A-.15,d),pt(b,B-.15,d),pt(b,B+low,d),pt(a,A+low,d)],
    shade(0xffffff,[.46,.46,1,1]),'lorcaLajas',[a/3.89,0,b/3.89,0,b/3.89,.226,a/3.89,.226])
  }
  face([pt(a,A+low,-.105),pt(b,B+low,-.105),pt(b,B+low,.105),pt(a,A+low,.105)],0xd3c2b1)
  // Brezo tupido por la cara de la calle. La verja y el verde asoman por encima.
  face([pt(a,A+low,-.047),pt(b,B+low,-.047),pt(b,B+h-.07,-.047),pt(a,A+h-.07,-.047)],
   shade(0x584139,[.63,.65,1,.97]),'sheetMetal',[0,0,4,0,4,.93,0,.93])
  rod(a,A+h-.044,0,b,B+h-.044,0,.018,q.color,5)
  if(i%2===0||i===n-1)box(a,A+(h+low)/2,0,.043,h-low+.076,.053,q.color)
 }
 box(L,base(L)+(h+low)/2,0,.043,h-low+.076,.053,q.color)
}
