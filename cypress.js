import {addTex,materials,face,tint} from './geometry.js'
import {prng} from './world.js'

function needles(){
 const R=prng(2013)
 addTex('cypress',256,512,(g,w,h)=>{
   const gr=g.createLinearGradient(0,0,w,0)
   gr.addColorStop(0,'#1d3b20');gr.addColorStop(.52,'#4e672c');gr.addColorStop(1,'#243b21')
   g.fillStyle=gr;g.fillRect(0,0,w,h)
   for(let j=0;j<32000;j++){
     const x=R()*w,y=R()*h
     const n=20+17*R()+7*Math.sin(x*.087+y*.04)-y*.015
     g.fillStyle='hsla('+(81+R()*38)+',37%,'+n+'%,.47)'
     g.fillRect(x,y,1+R()*3,1+R()*9)
   }
 })
}

// Keep clipped hedges low and nearly level, with distinct tips on the taller trees.
export function cypress({pt},u,y,v,height,rx,rz,R,clipped=false){
 if(!materials.cypress)needles()
 const radii=clipped?[1,1,.97,.85,.02]:[.86,1,.96,.87,.68,.39,.02]
 const rings=clipped?[-.12,.87,.96,.99,1]:[-.04,.27,.5,.68,.8,.93,1]
 const n=clipped?8:12
 const ring=rings.map((h,j)=>Array.from({length:n},(_,k)=>{
   const a=2*Math.PI*k/n,r=radii[j]*(clipped?1:.86+.28*R())
   const dy=clipped||!j||h===1?0:(R()-.5)*.11
   return pt(u+rx*r*Math.cos(a),y+height*(h+dy),v+rz*r*Math.sin(a))
 }))
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){
   const m=(k+1)%n,c=tint(0xe4f0ce,.5+.077*j+R()*.18),v0=rings[j],v1=rings[j+1]
   face([ring[j][k],ring[j+1][k],ring[j+1][m],ring[j][m]],c,'cypress',[k/4,v0,k/4,v1,(k+1)/4,v1,(k+1)/4,v0])
 }
 if(clipped)return
 // Short sprays break up the outer edge of the conifers by the pool.
 for(let i=0;i<42;i++){
   const a=i*2.4,h=.21+R()*.66,r=1.03-Math.max(0,h-.51)*1.12
   const p=(angle,t,b)=>pt(u+rx*t*Math.cos(angle),y+height*b,v+rz*t*Math.sin(angle))
   const tip=p(a,r*(1.07+.14*R()),h+.08+.12*R())
   const c=tint(0xe0f3cb,.49+.37*R())
   for(const s of [-1,1])face([p(a+s*.3,r*.88,h-.04),p(a,r*1.14,h+.02),tip],c,'cypress',[0,0,.25,0,.18,.35])
 }
}
