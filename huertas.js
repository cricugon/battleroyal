import {face,frame,lod,tint,chunk} from './geometry.js'
import {ground,meshHeight,prng,rand,solid} from './world.js'
import {baseboard,overhead,reveal,skipFinish,tileLip,wires} from './exteriors.js'
import {windowSpans} from './shared/enclosures.js'

const iron=0x343032,cream=0xe6d6c1,rust=0x984334
// Conservar la secuencia de fachadas del resto del pueblo al cambiar el
// antiguo bloque 139 por la cochera y el ala posterior del solar.
const draws={
 44:{2:[30,38],3:[46,64]},
 52:{8:[9,16],9:[10,14],10:[11,38],11:[10,20],12:[10,20]},
 139:{0:[52,69],4:[12,21],5:[13,16],6:[17,18],7:[13,21],9:[23,34],11:[26,33],12:[0,0]},
 142:{5:[43,45],7:[31,40]},393:{0:[15,31]}
}
function barred(f,u,y,w,h,coat,bars=true){
 const {plane,box}=f
 reveal(f,u,y,w,h,.121,.09,coat)
 plane(u,y+h/2,.045,w-.07,h-.07,0x423c33)
 plane(u,y+h*.76,.052,w-.08,h*.44,0x907353,'sheetMetal',1.23)
 box(u,y+h/2,.061,.041,h,.06,coat,true)
 box(u,y-.023,.095,w+.16,.073,.22,coat)
 lod(1)
 for(const x of [u-w/2,u+w/2])box(x,y+h/2,.081,.068,h+.07,.11,coat,true)
 if(bars){
  for(const v of [.04,h*.5,h-.04])box(u,y+v,.169,w,.032,.029,iron,true)
  const n=Math.ceil(w/.116)
  for(let k=0;k<=n;k++)box(u-w/2+k*w/n,y+h/2,.157,.019,h,.022,iron,true)
 }else{
  box(u,y+.21,.16,w,.035,.038,iron)
  for(let k=-4;k<=4;k++)box(u+w*k/9,y+.11,.16,.022,.22,.022,iron)
 }
 lod(0)
}
function entrance(f,x,width,c,garage=false){
 const {plane,box}=f,[X,Y,Z]=f.pt(x,0,.11),y=ground(X,Z)-Y+.09,h=garage?2.36:2.22
 reveal(f,x,y,width,h,.127,.067,cream)
 plane(x,y+h/2,.043,width-.05,h-.035,c,garage?'sheetMetal':'wood',garage?1.38:2.08)
 box(x,y,.089,width,.061,.265,0xb6a08b)
 box(x,y+h+.051,.089,width+.162,.113,.155,cream,true)
 for(const u of [-1,1])box(x+u*(width+.063)/2,y+h/2,.083,.086,h+.04,.159,cream,true)
 if(garage)box(x,y+h/2,.064,.046,h,.056,tint(c,.6),true)
 box(x+(garage?.099:width*.33),y+1,.089,.111,.042,.076,iron,true)
}
export function huertasFront(i,j,f,L,H,a,b,tile){
 const n=draws[i]?.[j]
 if(!n)return false
 for(let k=0;k<n[0];k++)rand()
 skipFinish(n[1])
 const {pt,box,rod}=f
 if(i===139&&j!==0)return true
 box(0,H-.075,.064,2*L+.055,.154,.236,cream,true)
 lod(1)
 tileLip(f,L*2,H,tile,false,prng(i*29+j))
 if(i!==52)wires(f,L,H,pt(0,0,0)[1],i,j)
 lod(0)
 if(i===52){
  // Medianera ciega detrás de la zona de aparcamiento.
  baseboard(f,L,a,b,.723,0xc28b6b,'rock')
 }else if(i===44){
  baseboard(f,L,a,b,.64,0xd1b99a,'plaster')
  box(0,2.93,.017,2*L,.041,.045,0xc3a88a,true)
  const row=j===2?[-2.2,1.52]:[-5.66,-2.36,1.83,5.49]
  for(const u of row){
   if(j===3&&u===5.49)entrance(f,u,1.31,0x664332)
   else barred(f,u,1.06,1.58,1.214,cream)
   barred(f,u,H-2.31,1.23,1.48,cream,false)
  }
  rod(L-.15,.05,.106,L-.15,H,.106,.066,0xb89679,7)
 }else if(i===142){
  baseboard(f,L,a,b,.68,0xd7b37c,'stone')
  if(j===5){
   entrance(f,-2.4,1.19,0x603825)
   for(const u of [.52,3.18])barred(f,u,1.01,1.195,1.58,0xa18b69)
   for(const u of [-2.4,.51,3.18])barred(f,u,H-2.24,1.16,1.43,0xcfbfa3,false)
  }else{
   entrance(f,-1.89,3.29,0x344636,true)
   barred(f,1.66,1.06,1.49,1.19,cream)
   for(const u of [-2.04,1.66])barred(f,u,H-2.35,1.16,1.51,cream,false)
  }
 }else{
  baseboard(f,L,a,b,.6,0xc2a078,'stone')
  entrance(f,-.03,Math.min(3.41,L*1.41),i===139?0xd4cbb8:0xbab9a4,true)
  rod(-L+.12,-.05,.11,-L+.12,H,.11,.058,0x987963,7)
  box(L-.54,1.36,.055,.26,.35,.086,0xd3c8ae,true)
 }
 return true
}

// La ventana y el acceso de la obra son huecos reales, también vistos desde el solar.
export function concretePanels(q,{box,plane,rod},len,base){
 const L=len/2,h=q.height,y=base(0)
 const spans=q.opening?windowSpans(len,h,q.opening):[[0,len,-.55,h]]
 for(const [a,b,low,top] of spans){
  const u=(a+b)*.5-L,w=b-a
  box(u,y+(low+top)*.5,0,w,top-low,.21,0xc5bdb0)
  if(q.blocks){
   for(const s of [-1,1])plane(u,y+(low+top)*.5,s*.106,w,top-low,q.color,'cinder',1.72)
   continue
  }
  for(let t=low;t<top-.001;){
   const end=Math.min(top,(Math.floor((t+.01)/1.04)+1)*1.04)
   for(const s of [-1,1]){
    plane(u,y+(t+end)*.5,s*.106,w,end-t,tint(q.color,end>2.2?1:.92),'plaster',2.4)
    if(end<top)box(u,y+end,s*.107,w,.018,.009,0x867f77)
   }
   t=end
  }
 }
 if(q.blocks){
  for(const u of [-L,0,L])box(u,y+(h-.24)/2,0,.117,h+.24,.245,0x645c57)
  return
 }
 for(const u of [-L,0,q.opening?L-.24:L]){
  const bottom=Math.min(y-.18,base(u)-.06),top=y+h+.18
  box(u,(top+bottom)/2,0,.064,top-bottom,.273,0x71322a)
  for(const s of [-1,1])box(u,(top+bottom)/2,s*.154,.147,top-bottom,.029,rust)
 }
 if(!q.opening)return
 lod(1)
 // Alvéolos visibles en el canto que da a la entrada.
 for(let k=0;k<23;k++)rod(L+.001,y+.14+k*.136,0,L+.006,y+.14+k*.136,0,.041,0x595456,7)
 lod(4)
}
export function huertasFence(q,f,len,base){
 const {pt,plane,box,rod}=f,L=len/2,y=base(0),h=q.height
 if(q.huertas==='panel')concretePanels(q,f,len,base)
 else if(q.huertas==='chapa'){
  const c=q.color
  box(0,y+h/2,0,len,h,.07,c)
  for(const s of [-1,1]){
   plane(0,y+h/2,.039*s,len-.063,h-.1,c,'old',2.47)
   box(s*(L-.031),y+h/2,0,.062,h,.106,0x81906a)
   box(0,y+h-.03,.051*s,len,.055,.028,0x748557)
   box(-L+.117,y+.92,s*.075,.119,.047,.07,0x594238)
  }
 }else if(q.huertas==='tapial'){
  box(0,y+h/2-.117,0,len,h+.234,.21,q.color)
  for(const s of [-1,1]){
   plane(0,y+h/2,s*.106,len,h,q.color,'old',2.71)
   plane(0,y+.254,s*.111,len,.73,0xc9a16f,'stone',2.73)
  }
  box(0,y+h-.062,0,len,.103,.293,0xb46943)
  lod(1)
  tileLip({pt:(x,v,z)=>pt(-x,v,-z)},len,y+h,0xb7522b,false,prng(197))
  rod(-L,y+h-.236,.151,L,y+h-.276,.151,.016,iron)
  lod(4)
 }else return false
 return true
}

export function huertasPole(x,z){
 const {rod,box}=frame(x,ground(x,z),z)
 solid(x,z,.1)
 const wood=x<43
 rod(0,-.06,0,0,6.51,0,.102,wood?0x8c7453:0xafa691,8,.079)
 for(const v of [4.34,4.52,5.29,5.71,6.04])box(0,v,0,.208,.051,.21,iron)
 if(wood)for(let j=0;j<12;j++){
  const t=j*Math.PI/6,k=t+Math.PI/6
  rod(.28*Math.cos(t),5.18+.28*Math.sin(t),.13,.28*Math.cos(k),5.18+.28*Math.sin(k),.13,.016,iron,4)
 }
}
export function huertasStreet(){
 overhead(42.12,-1020.35,35.59,-1027.85,4.44)
 frame(35.59,ground(35.59,-1027.85),-1027.85).rod(0,2.52,0,0,4.66,0,.035,iron)
 overhead(42.12,-1020.35,43.69,-1019.31,5.52,1)
 overhead(43.69,-1019.31,56.44,-1026.41,4)
 overhead(43.08,-1019.3,36.1,-1000.67,5.84,2)
 overhead(43.08,-1019.3,52.5,-1014.97,4.53,3)
 overhead(74.13,-1043.24,67.58,-1027.31,3.98,1)
 // Tierra removida de la entrada, dejando la boca libre de escombros.
 const random=prng(741)
 chunk(49,-1010,1)
 const {pt}=frame(52.5,0,-1014.97,-.786,.618)
 for(let j=0;j<73;j++){
  const [x,,z]=pt(.3+random()*5,0,-.34-random()*5.93)
  const d=.025+random()*.103
  face([[x-d,meshHeight(x-d,z)+.02,z],[x,meshHeight(x,z)+d*.74,z],[x+d,meshHeight(x+d,z)+.02,z],[x,meshHeight(x,z+d)+.022,z+d]],j%3?0xb98460:0xc9a983)
 }
 lod(0)
}
