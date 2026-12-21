import {face,tint,addTex,grain,materials} from './geometry.js'
import {ground,prng} from './world.js'

// The plot on Mayor ends at an old single-storey storehouse. Its timber
// door faces the pavement, the gable facing the field has no windows.
function storehouse(f,L,H){
 if(!materials.limewash)addTex('limewash',512,512,(g,w,h)=>{
  const R=prng(3112)
  grain(g,w,h,34,223)
  for(let i=0;i<195;i++){
   const x=w*R(),y=h*R(),a=3+31*R()
   g.fillStyle=R()<.52?'#fff5e263':'#8462413e'
   for(let j=0;j<15;j++){
    g.beginPath();g.ellipse(x+a*(R()-.5),y+a*(R()-.5),R()*a*.48,R()*a*.31,3*R(),0,Math.PI*2);g.fill()
   }
  }
 })
 f.plane(0,(H-1)/2,.01,2*L,H+1,0xd3c0a3,'limewash',3.65)
 const [x,y,z]=f.pt(-.48,0,.12),v=ground(x,z)-y+.093
 const {box,plane}=f
 plane(-.48,v+1.14,.026,1.56,2.34,0x443a30)
 for(let s of [-1,1]){
  const u=-.48+s*.35
  for(let i=-2;i<=2;i++)plane(u+i*.135,v+.99,.048,.132,1.98,0x888170,'wood')
  for(let h of [.11,1.86])box(u,v+h,.059,.67,.092,.03,0x686050)
  for(let h of [.56,1.37])box(u+.25*s,v+h,.072,.16,.036,.034,0x393834)
  for(let i=-1;i<=1;i++)plane(u+.215*i,v+2.113,.046,.183,.209,0xc2b7a0)
  box(u-s*.314,v+1.11,.062,.054,2.26,.056,0x6e6254)
 }
 box(-.48,v+.009,.123,1.59,.066,.23,0xbaaa92)
}

function archedDoor(f,L){
 const {plane,box,pt}=f
 const w=Math.min(L-.34,1.64),c=0x9e4735
 plane(0,1.18,.038,w*2,2.54,0x59402d,'wood',2.4)
 for(const s of [-1,1]){
  box(s*(w+.088),1.2,.049,.18,2.56,.078,c)
  box(s*.037,1.406,.064,.056,2.95,.072,0x493127)
  box(s*.107,1.17,.102,.056,.17,.065,0x2d2726)
 }
 const p=(a,t)=>pt((w+t)*Math.cos(a),2.45+(.48+t)*Math.sin(a),.089)
 for(let j=0;j<18;j++){
  const a=j*Math.PI/18,b=a+Math.PI/18
  face([pt(0,2.44,.038),p(a,0),p(b,0)],0x513927)
  face([p(a,0),p(a,.18),p(b,.18),p(b,0)],tint(c,1-.08*(j%3)))
 }
}

function cubillicoGarage({pt,plane,box,rod},L,H){
 const door=-L+1.79,win=L-2.27,green=0x165436,iron=0x383934
 const [x,y,z]=pt(door,0,.23),floor=ground(x,z)-y+.038
 const end=door+1.54
 plane((end+L)/2,.23,.012,L-end,1.16,0xbeae92,'rock',1.8)
 plane(door,floor+1.55,.018,2.94,3.12,0x284432)
 plane(door,floor+1.51,.028,2.84,3.03,0x236b37,'sheetMetal',1.12)
 for(const u of [-L+.13,end+.14,L-.12])rod(u,-.19,.051,u,H-.21,.051,.041,green)
 plane(win,1.89,.025,1.47,1.55,0x605950)
 plane(win,1.89,.031,1.38,1.46,0xe6e1d2)
 for(let i=0;i<24;i++)box(win,1.21+.059*i,.046,1.36,.011,.014,0xc7c5be)
 for(let i=-6;i<=6;i++)box(win+.117*i,1.89,.108,.021,1.55,.023,iron)
 for(const h of [1.12,1.76,2.66])box(win,h,.108,1.47,.027,.029,iron)
 box(win,1.085,.067,1.55,.058,.162,0xc7b5a2)
}

export function streetFront(i,j,f,L,H){
 if(i===350){
  if(j===4)cubillicoGarage(f,L,H)
  return true
 }
 if(i===254){
  if(j===7)storehouse(f,L,H)
  return true
 }
 if(i===45&&j===3){
  archedDoor(f,L)
  return true
 }
 if(i===69&&j===1)return true
 if(i===73&&j===8){
  const u=-L+2.13,h=Math.min(2.63,H-.13)
  f.plane(u,h/2,.03,3.54,h,0x456641,'sheetMetal',2.1)
  for(const s of [-1,1])f.box(u+s*1.83,h/2,.047,.155,h,.22,0xc3b194)
  return true
 }
 return false
}
