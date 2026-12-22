import {allFences,halfWidth,vaultProfile} from './shared/enclosures.js'
import {tapiasZapateros} from './zapaterosTapias.js'
import {solarMayor} from './solarMayor.js'
import {tapiaMayorBaja} from './mayorBaja.js'
import {portonMayor} from './underpass.js'
export {allFences}
import {frame,face,tint,lod,chunk,addTex,grain,materials,blob} from './geometry.js'
import {dist,meshHeight,barrier,prng} from './world.js'
import {cypress} from './cypress.js'
import {shade} from './surfaces.js'
import {veraCruzGate} from './veraCruz.js'
import {lorcaFence} from './lorca.js'
import {puertaChalet,hiedraN322} from './arboledaN322.js'
import {huertasEntradaFence} from './huertasEntrada.js'
import {huertasFence} from './huertas.js'
import {correosFence} from './correos.js'
import {portadasIglesia} from './calleIglesia.js'
import {tapiaFragua} from './fraguaAlta.js'
const iron=0x323331
function skins(){
 addTex('cinder',512,512,(g,w,h)=>{
  const R=prng(98);grain(g,w,h,34,217)
  for(let i=0;i<8;i++)for(let j=-1;j<4;j++){
   let x=j*128+(i%2)*64,y=i*64
   g.fillStyle='rgba(119,96,76,'+(.033+.146*R())+')';g.fillRect(x,y,128,64)
   g.strokeStyle='#635950c1';g.lineWidth=2.3;g.strokeRect(x,y,128,64)
   g.fillStyle='#fffa';g.fillRect(x,y+1.5,128,1.9)
   for(let p=0;p<147;p++){g.fillStyle=R()<.7?'#46382b33':'#fffcf67d';g.fillRect(x+128*R(),y+64*R(),.7+1.2*R(),.9+R())}
  }
 })
 addTex('wireMesh',512,512,(g,w,h)=>{
  g.clearRect(0,0,w,h)
  for(let col of ['#1f211fd9','#e4ede8']){
   g.lineWidth=col[1]==='1'?3.19:1.41;g.strokeStyle=col;g.beginPath()
   for(let i=-16;i<=32;i++)for(let j of [-1,1]){g.moveTo(i*32,0);g.lineTo(i*32+512*j,512)}
   g.stroke()
  }
 })
 Object.assign(materials.wireMesh,{transparent:true,opacity:.88,depthWrite:false,alphaTest:.016})
 addTex('lattice',128,128,(g,w,h)=>{
  grain(g,w,h,34,227)
  g.strokeStyle='#756f62';g.lineWidth=3;g.strokeRect(0,0,w,h)
  for(const x of [37,91])for(const y of [37,91]){
   g.beginPath();g.ellipse(x,y,25,25,0,0,Math.PI*2);g.stroke()
   g.save();g.clip();g.clearRect(0,0,w,h);g.restore()
  }
 })
 materials.lattice.alphaTest=.45
 addTex('siteMesh',128,128,(g,w,h)=>{
  g.clearRect(0,0,w,h)
  g.fillStyle='#959490'
  for(let i=0;i<6;i++)g.fillRect(i*w/6,0,1.67,h)
  for(let i=0;i<3;i++)g.fillRect(0,i*h/3,w,1.71)
 })
 Object.assign(materials.siteMesh,{transparent:true,opacity:.81,depthWrite:false,alphaTest:.02})
}

function buildingSite(f,len,base,h){
 // Light temporary panels in front of the collapsed section on Mayor.
 const n=Math.ceil(len/3.5),step=len/n
 for(let i=0;i<n;i++){
  const u=i*step-len*.5+.021,v=u+step-.042,A=base(u),B=base(v)
  for(const [x,y] of [[u,A],[v,B]])f.rod(x,y,0,x,y+h,0,.024,0x77766f,6)
  f.box(u,A+.041,0,.265,.133,.443,0x968e82)
  for(const t of [.125,h-.034])f.rod(u,A+t,0,v,B+t,0,.014,0x918e85,5)
  face([f.pt(u,A+.125,0),f.pt(v,B+.125,0),f.pt(v,B+h,0),f.pt(u,A+h,0)],0xb7b4a3,'siteMesh',[0,0,step/.64,0,step/.64,2.5,0,2.5])
 }
}

function rubble(){
 const R=prng(7742),stones=[0xbba389,0xc0ad8e,0x956746,0xdac7a7]
 chunk(102,-779,0)
 for(let i=0;i<155;i++){
  const edge=i<70,t=R()
  const x=edge?102.93+1.54*t+R()*.76:97.84-7.22*t+R()*3.2
  const z=edge?-784.2+4.32*t+R()*.53:-775.36+6.11*t+R()*3.51
  const r=edge?.06+.145*R():.035+.103*R()
  blob(x,meshHeight(x,z)+r*.14,z,r*1.27,r*.78,r,stones[i%4],0,.27,R)
 }
 for(let i=0;i<52;i++){
  const x=93.7+R()*7.07,z=-779.34+R()*3.16,h=R()*.87+.34
  blob(x,meshHeight(x,z)+h*.35,z,.51,h*.64,.49,i%4?0x656231:0x877b4b,0,.43,R)
 }
}
function chainGate({plane,rod},L,h,y,c){
 for(const s of [-1,1]){
  const u=s*L/2
  for(const x of [u,s*.026])rod(x,y,0,x,y+h,0,.033,c,6)
  for(const t of [.09,.93,h])rod(u,y+t,0,0,y+t,0,.029,c,6)
  plane(u/2,y+h/2,0,L/2,h,0x939891,'wireMesh',1.64)
 }
}
function coping(pt,u,v,P,Q,c,R){
 // Small individual stones break the skyline without changing the walking line.
 const n=Math.ceil((v-u)/.39)
 for(let i=0;i<n;i++){
  const a=u+(v-u)*i/n,b=u+(v-u)*(i+1)/n-.006
  const A=P+(Q-P)*i/n,B=P+(Q-P)*(i+1)/n
  const l=.017+.086*R(),r=.017+.082*R(),w=.143+R()*.037
  const col=tint(c,.73+.49*R())
  for(const s of [-1,1]){
   face([pt(a,A-.112,w*s),pt(b,B-.099,w*s),pt(b-.024,B+r,.134*s),pt(a+.021,A+l,.129*s)],col)
  }
  face([pt(a+.021,A+l,.129),pt(b-.024,B+r,.134),pt(b-.024,B+r,-.134),pt(a+.021,A+l,-.129)],tint(col,1.08))
 }
}
function gate(f,L,h,y,c,wood,grate,arch){
 let {plane:p,box:b,rod:r}=f,m=grate?h-.62:arch?.763:h
 let trim=tint(c,.73),n=L>2.05?2:1
 for(let side of [-1,1]){
  const x=side*L*.5
  b(x,y+h/2,0,.138,h+.03,.16,trim)
  for(let j of [.192,h*.791])b(x,y+j,0,.204,.107,.253,0x423e37)
 }
 for(let i=0;i<n;i++){
  const w=L/n-.054,a=(i+.5)*L/n-L*.5
  b(a,y+m/2-.012,0,w,m,.083,c)
  for(let d of [-1,1]){
   p(a,y+m/2,d*.043,w-.058,m,wood?tint(c,1.91):c,wood?'wood':'sheetMetal')
   if(arch)for(let k=0;k<4;k++){
    let u=a+(k-1.5)*w/4
    for(let v of [.208,.551])b(u,y+v,d*.052,w*.209,.274,.021,tint(c,1.38))
   }
  }
  for(let j of [0,m-.032])b(a,y+j,0,w,.068,.117,trim)
  for(let d of [-1,1])b(a+w*.49*d,y+h*.5,0,.054,h,.108,trim)
  b(a,y+h,0,w,.059,.127,trim)
  if(arch||grate){
   let count=Math.floor(w/.121)
   for(let j=1;j<count;j++){
    let x=a+w*(j/count-.5)
    let top=h+(arch?.227:.117)*Math.cos(3.14*x/L)
    b(x,y+(top+m)*.5,0,.026,top-m,.032,trim)
    if(arch)r(x,y+top,0,x,y+top+.092,0,.041,trim,5,.002)
   }
  }
 }
 b(n===1?L*.327:.104,y+.904,.095,.191,.041,.19,0x9a8b6a)
}
function fence(a,b,q,seed){
 let [x,z]=a,[X,Z]=b,len=dist(x,z,X,Z)
 if(len<.054)return
 const dx=(X-x)/len,dz=(Z-z)/len,f=frame((X+x)/2,0,(Z+z)/2,dx,dz),{pt,box,rod}=f
 const base=u=>meshHeight((x+X)/2+dx*u,(z+Z)/2+dz*u)
 const c=q.color||0xbbb297,h=q.height,k=q.type,rail=k==='rail',mesh=k==='mesh'
 const low=q.baseHeight??(rail?.635:mesh?.198:q.screen?h-.32:h)
 const R=prng(1139+seed*79+Math.round(len*11))
 const thick=halfWidth(q)
 chunk((X+x)/2,(Z+z)/2,4)
 barrier(a,b,thick,vaultProfile(q))
 if(q.fragua)tapiaFragua(f,len,base)
 if(q.portonMayor)return portonMayor(f,len,base(0),h)
 if(q.porche)return // La reja y las pilastras se dibujan junto al porche del 19.
 if(q.parada)return // El hueco y el dintel de piedra se rematan junto al alero del anexo.
 if(q.zapateros)return tapiasZapateros(q,f,len,base)
 if(q.iglesia)return portadasIglesia(f,len,base,h,c)
 if(q.correos)return correosFence(q,f,len,base)
 if(q.veraCruz)return veraCruzGate(f,len,base,h,c)
 if(q.lorca&&lorcaFence(q,f,len,base))return
 if(q.huertas&&(huertasEntradaFence(q,f,len,base)||huertasFence(q,f,len,base)))return
 if(q.welded)return buildingSite(f,len,base,h)
 if(q.solarMayor)return solarMayor(q,f,len,base,b===q.pts.at(-1))
 if(q.bajadaMayor)return tapiaMayorBaja(q,f,len,base)
 if(q.hiedra&&a===q.pts[0])return puertaChalet(f,len,base,h)
 if(k==='gate'){
  let floor=.5*(base(-len/2)+base(len/2))
  if(q.wire)return chainGate(f,len,h,floor,c)
  const arch=dist(x,z,26.42,-1029.44)<2||dist(x,z,-160,-841)<3
  gate(f,len,h,floor-.031,c,q.material==='wood',q.grille,arch)
  return
 }
 const backing=q.baseColor??(mesh||rail?(q.base==='brick'?0xb86c43:q.base==='white'?0xf1eddd:q.base==='stone'?0xbba889:0xc2b7a7):c)
 let skin=q.base==='brick'?'lightBrick':q.base==='white'||q.tapiaMayor?'plaster':q.base==='stone'||k==='stone'||k==='low'?'rock':q.blocks?'cinder':seed%4===0?'plaster':'old'
 let tile=skin==='lightBrick'?1.67:skin==='rock'?2.86:skin==='cinder'?1.66:3.34
 const count=q.lorca==='reja'?2:Math.ceil(len/(rail?2.36:mesh?2.871:1.648)),step=len/count
 // Ingletes en las curvas de las tapias del puente. Ambas caras y la
 // coronación comparten los vértices de la bisectriz, sin cortes a la vista.
 function miter(p,side){
  if(!q.curve)return 0
  const next=q.pts[q.pts.indexOf(p)+side]
  if(!next)return 0
  const a=side*(next[0]-p[0]),b=side*(next[1]-p[1])
  return (a*dz-b*dx)/(Math.hypot(a,b)+a*dx+b*dz)
 }
 const start=miter(a,-1),end=miter(b,1)
 if(q.hiedra)hiedraN322(f,len,base,q.hedge,q.pts.indexOf(a),R)
 else if(q.hedge){
  const clipped=q.hedge<3,n=Math.ceil(len/(clipped?1.18:1.83))
  for(let i=0;i<n;i++){
   const u=len*((i+.5)/n-.5)
   cypress(f,u,base(u),clipped?.55:.94,q.hedge+R()*(clipped?.1:1.26),.73*len/n,clipped?.44:.97,R,clipped)
  }
  if(q.cypressAtEnd)cypress(f,len/2-.49,base(len/2),.73,5.51,.64,.65,R)
 }
 for(let j=0;j<count;j++){
  const u=j*step-len*.5,v=u+step,A=base(u),B=base(v)
  const lA=A+low,lB=B+low
  const tA=A+h,tB=B+h
  const pp=(a,y,s)=>pt(a+thick*s*(a===u&&!j?start:a===v&&j===count-1?end:0),y,thick*s)
  for(let s of [-1,1]){
   let U=u,V=v,F=A,G=B
   if(s===-1){U=v;V=u;F=B;G=A}
   face([pp(U,F-.141,s),pp(V,G-.141,s),pp(V,G+low,s),pp(U,F+low,s)],shade(backing,[.387,.387,1,1]),skin,[U/tile,-.141/tile,V/tile,-.141/tile,V/tile,low/tile,U/tile,low/tile])
   if(q.cap)face([pp(U,F+low,s),pp(V,G+low,s),pp(V,G+h,s),pp(U,F+h,s)],0xd6cdbd,'cinder',[U/1.66,0,V/1.66,0,V/1.66,.25,U/1.66,.25])
   if(q.screen){
    const cols=Math.round(step/.32),rows=Math.max(1,Math.round((h-low)/.32))
    face([pp(U,F+low,s),pp(V,G+low,s),pp(V,G+h,s),pp(U,F+h,s)],c,'lattice',[0,0,cols,0,cols,rows,0,rows])
   }
  }
  for(const t of [u,v]){
   if(t===u?j!==0:j!==count-1)continue
   if(t===u?start:end)continue
   const bs=base(t),top=bs+(q.cap||q.screen?h:low)
   face([pp(t,bs-.134,1),pp(t,bs-.134,-1),pp(t,top,-1),pp(t,top,1)],backing)
  }
  let P=q.cap?tA:lA,Q=q.cap?tB:lB
  face([pp(u,P,1),pp(v,Q,1),pp(v,Q,-1),pp(u,P,-1)],tint(backing,1.11),'old',[0,0,step*.41,0,step*.41,.115,0,.115])
  if(!mesh&&!rail){
   if(q.screen)face([pp(u,tA,1),pp(v,tB,1),pp(v,tB,-1),pp(u,tA,-1)],c)
   if(q.rough){lod(0);coping(pt,u,v,P,Q,c,R);lod(4)}
   if(q.coping||!q.cap&&k==='wall'&&!q.blocks){
    let cornice=q.coping?0xf8f2de:seed%5===1?0xad5534:0xd1c3aa
    for(let s of [-1,1])face([pp(u,P-.074,1.12*s),pp(v,Q-.074,1.12*s),pp(v,Q+.014,1.12*s),pp(u,P+.014,1.12*s)],cornice)
    face([pp(u,P+.014,1.12),pp(v,Q+.014,1.12),pp(v,Q+.014,-1.12),pp(u,P+.014,-1.12)],cornice)
   }
   continue
  }
  for(let a of j===0?[u,v]:[v]){
    let y=base(a)
    if(q.base==='brick'){box(a,y+.91,0,.26,1.82,.33,0xb46946);box(a,y+1.836,0,.31,.072,.36,0xd7c7b1)}
    else if(rail&&q.base==='white')box(a,y+.91,0,.251,1.85,.29,0xf5eee0)
    else box(a,y+(low+h)/2,0,rail?.063:.054,h-low+.143,rail?.066:.053,c)
  }
  if(mesh){
   face([pt(u,lA,0),pt(v,lB,0),pt(v,tB,0),pt(u,tA,0)],tint(c,2.1),'wireMesh',[0,0,step/1.67,0,step/1.67,(h-low)/1.67,0,(h-low)/1.67])
   rod(u,tA,0,v,tB,0,.014,c,4)
  }else{
   for(let d of [low+.113,q.plain?h-.012:h-.167])rod(u,A+d,0,v,B+d,0,.022,c,4)
   lod(0)
   let n=Math.ceil(step/.137)
   for(let k=1;k<n;k++){
    let x=u+k*step/n,y=A+(B-A)*k/n
    box(x,y+(h+low)*.5,0,.021,h-low,.024,c)
    if(q.plain)continue
    if(q.base==='white'||k%2===0)rod(x,y+h-.035,0,x,y+h+.081,0,.041,c,4,.002)
    if(q.base==='white'&&k%2===1){
     let r=.069
     for(let t=0;t<6;t++){
      let m=t*Math.PI/3
      rod(x+r*Math.sin(m),y+h-.29+r*Math.cos(m),0,x+r*Math.sin(m+Math.PI/3),y+h-.29+r*Math.cos(m+Math.PI/3),0,.009,c,3)
     }
    }
   }
   lod(4)
  }
 }
}
export function enclosures(){
 skins()
 for(let [i,q] of allFences.entries())for(let j=1;j<q.pts.length;j++)fence(q.pts[j-1],q.pts[j],q,i)
 rubble()
}
