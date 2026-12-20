import fences from './geo/fences.json'
import {frame,face,tint,lod,chunk,addTex,grain,materials} from './geometry.js'
import {dist,meshHeight,barrier,prng,ground} from './world.js'
import {shade} from './surfaces.js'
const iron=0x323331
const extra=[
 {pts:[[71.91,-1060.86],[73.11,-1056.61]],type:'wall',height:2.1,color:0xe9d3ac},
 {pts:[[62.6,-1081.63],[62.02,-1083.06]],type:'wall',height:2.49,color:0xf0debb},
 {pts:[[62.02,-1083.06],[60.515,-1086.60]],type:'gate',height:2.71,color:0x50342b,grille:true},
 {pts:[[60.515,-1086.60],[57.54,-1093.61]],type:'wall',height:2.39,color:0xe8dec4,blocks:true},
 {pts:[[50.49,-1110],[42.41,-1128.02]],type:'wall',height:1.885,color:0xe6d7bd,blocks:true},
 {pts:[[42.41,-1128.02],[32.11,-1113.86],[33.29,-1098.64]],type:'wall',height:1.889,color:0xd9cbb5,blocks:true}
]
export const allFences=[...fences,...extra]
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
 addTex('sheetMetal',512,512,(g,w,h)=>{
  grain(g,w,h,28,229)
  for(let k=0;k<16;k++){
   let x=k*32
   g.fillStyle='#211c1544';g.fillRect(x,0,9,h)
   g.fillStyle='#1f18164f';g.fillRect(x,0,4,h)
   g.fillStyle='#ffffff90';g.fillRect(x+10,0,3,h)
  }
  let f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,'#fff0');f.addColorStop(.83,'#46261106');f.addColorStop(1,'#3624196a')
  g.fillStyle=f;g.fillRect(0,0,w,h)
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
 const low=q.baseHeight??(rail?.635:mesh?.198:h)
 let thick=k==='stone'||k==='low'?.145:.105
 chunk((X+x)/2,(Z+z)/2,4)
 barrier(a,b,thick)
 if(k==='gate'){
  let floor=.5*(base(-len/2)+base(len/2))
  const arch=dist(x,z,26.42,-1029.44)<2||dist(x,z,-160,-841)<3
  gate(f,len,h,floor-.031,c,q.material==='wood',q.grille,arch)
  return
 }
 const backing=mesh||rail?(q.base==='brick'?0xb86c43:q.base==='white'?0xf1eddd:q.base==='stone'?0xbba889:0xc2b7a7):c
 let skin=q.base==='brick'?'lightBrick':q.base==='stone'||k==='stone'||k==='low'?'rock':q.blocks?'cinder':seed%4===0?'plaster':'old'
 let tile=skin==='lightBrick'?1.67:skin==='rock'?2.86:skin==='cinder'?1.66:3.34
 const count=Math.ceil(len/(rail?2.36:mesh?2.871:1.648)),step=len/count
 for(let j=0;j<count;j++){
  const u=j*step-len*.5,v=u+step,A=base(u),B=base(v)
  const lA=A+low,lB=B+low
  const tA=A+h,tB=B+h
  let pp=(a,y,s)=>pt(a,y,thick*s)
  for(let s of [-1,1]){
   let U=u,V=v,F=A,G=B
   if(s===-1){U=v;V=u;F=B;G=A}
   face([pp(U,F-.141,s),pp(V,G-.141,s),pp(V,G+low,s),pp(U,F+low,s)],shade(backing,[.387,.387,1,1]),skin,[U/tile,-.141/tile,V/tile,-.141/tile,V/tile,low/tile,U/tile,low/tile])
   if(q.cap)face([pp(U,F+low,s),pp(V,G+low,s),pp(V,G+h,s),pp(U,F+h,s)],0xd6cdbd,'cinder',[U/1.66,0,V/1.66,0,V/1.66,.25,U/1.66,.25])
   if(j===0||j===count-1){
    const t=j===0?u:v,bs=base(t)
    face([pp(t,bs-.134,1),pp(t,bs-.134,-1),pp(t,bs+(q.cap?h:low),-1),pp(t,bs+(q.cap?h:low),1)],backing)
   }
  }
  let P=q.cap?tA:lA,Q=q.cap?tB:lB
  face([pp(u,P,1),pp(v,Q,1),pp(v,Q,-1),pp(u,P,-1)],tint(backing,1.11),'old',[0,0,step*.41,0,step*.41,.115,0,.115])
  if(!mesh&&!rail){
   if(!q.cap&&k==='wall'&&!q.blocks){
    let cornice=seed%5===1?0xad5534:0xd1c3aa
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
   for(let d of [low+.113,h-.167])rod(u,A+d,0,v,B+d,0,.022,c,4)
   lod(0)
   let n=Math.ceil(step/.137)
   for(let k=1;k<n;k++){
    let x=u+k*step/n,y=A+(B-A)*k/n
    box(x,y+(h+low)*.5,0,.021,h-low,.024,c)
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
}
