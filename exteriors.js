import {ground,prng,roads,houses,clamp,dist,solid,closestRoad} from './world.js'
import {chunk,face,frame,tube,flush,lod,blob,tint,colour,addTex} from './geometry.js'
import {shade} from './surfaces.js'
import roofs from './terrain/roofdata.json'
import tones from './geo/visual/paint.json'
const r=prng(311),pick=a=>a[Math.floor(r()*a.length)],steel=0x343338
const choices=[0xf1ece4,0xf4efe6,0xe3d3bd,0xf2eee6,0xf3f0e9,0xdead90]
const real={
 36:[0xecd4b4,0xbeaf9b,'old',0x654730,1],
 41:[0xd99062,0xcba077,'rock',0x8c5138,1],
 42:[0xf6f3eb,0xbeb9b1,'plaster',0x6c4541,2],
 79:[0xcd7951,0xb59a80,'rock',0x774838,2],
 80:[0xe5d2b3,0xe1c7ac,'rock',0xdcdad4,2],
 87:[0xd1c2af,0x97876c,'old',0x59463a,1],
 377:[0xe0b68b,0xcdb19c,'rock',0x624737,2],
 300:[0xae3b30,0xe7ddd0,'plaster',0x663031,2],
 104:[0xd6c6ab,0x9d8e76,'plaster',0x584139,2],
 105:[0xeee9bb,0xb2946c,'stone',0x435f58,2],
 106:[0xf6f5ef,0xb5a798,'pattern',0x644331],107:[0xf5f2eb,0xe3bf93,'rock',0x744824],108:[0xf5f2eb,0xe3bf93,'rock',0x744824],
 109:[0xf3eee6,0xc8836b,'plaster',0x603827],110:[0xdac9af,0xab9d80,'old',0x60342c],
 120:[0xf6f4f0,0xccab87,'rock',0x5c4836],121:[0xeeeae3,0x9b9792,'plaster',0x656765],
 126:[0xede9dc,0xad977f,'pattern',0x766650],128:[0xf8f6f0,0xd4b68f,'rock',0x574839],
 129:[0xf7f6f2,0xb88a85,'pattern',0x58463a,2],223:[0xf9f7f0,0xa9a29e,'pattern',0x4c3731],227:[0xf4f3ef,0xa9a29e,'pattern',0x4c3731,2],
 228:[0xc5744f,0xdbbc8f,'stone',0x71412f,2],158:[0xdec9ac,0xbca586,'plaster',0x69823d,2],
 217:[0xf8e8d1,0xc3b192,'stone',0x69402b],218:[0xe6cfb0,0xd8bf98,'stone',0x69402b],
 212:[0xfffbf4,0xddc4a4,'rock',0x674335,2],248:[0xe7be96,0xccae87,'stone',0x6a4530,1],
 397:[0xead6bd,0xcf9776,'plaster',0xb88357,3],316:[0xe4c194,0xd0b490,'plaster',0x663031,2]
}
export function housing(i,h){
 let d=real[i],q=tones[i],t=roofs[i],n=d?.[4]||h.levels;
 let soc=d?.[1]??pick([0x998e84,0x999494,0xc7a883,0xd0bfa4,0x887671,0xded1b4,0xb89c87,0xaba7a3])
 let mat=d?.[2]||pick(['plaster','plaster','stone','rock','pattern','pattern','plaster'])
 let paint=d?.[0]??q?.paint??pick(choices)
 let age=[87,104,110,112,159,72,126,215].includes(i)||(!d&&r()<.104)
 const brick=i===41||!d&&q?.type==='brick'||i===152||i===147
 let wall=brick?'lightBrick':age?'old':'plaster'
 const ind=h.type==='industrial'
 let H=ind?clamp(t.height??4.6,3.8,8.85):clamp(t.height??(n*(2.87+r()*.4)+.32),n*2.7+.25,n*3.59+.42)
 if(i===109)H=5.1
 if(i===104)H=5.36
 return {soc,mat,paint,wall,wood:d?.[3]??pick([0x6f4e3b,0x623728,0x574035,0x6f6354,0xa7a494,0x795945,0x704132,0x404c45,0x6c655b]),n,H,tile:t.color}
}
const lerp=(a,b,q)=>a+(b-a)*q
// Ambient shade below eaves, stains on the base, and light falloff inside the window reveals.
export function wallSkin(f,a,b,H,L,paint,material,visible){
 const low=Math.min(a,b,-.15)-1.15
 let hi=H+0.001;
 for(let [v,w] of (visible?[[low,.48],[.2,.74],[1.29,.99],[hi-.51,1.019],[hi-.085,.68],[hi,.31]]:[[low,.74],[hi,1]]).reduce((a,p,i,arr)=>i?[...a,[arr[i-1],p]]:a,[])){
 if(w[0]<v[0])continue
 let t=material==='lightBrick'?1.65:material==='old'?5.31:3.74
 face([f.pt(-L,v[0],-.004),f.pt(L,v[0],-.004),f.pt(L,w[0],-.004),f.pt(-L,w[0],-.004)],shade(paint,[v[1],v[1],w[1],w[1]]),material,[0,v[0]/t,L*2/t,v[0]/t,L*2/t,w[0]/t,0,w[0]/t])
 }
}
export function baseboard(f,L,a,b,high,c,k){
 let top=high,baseline=Math.min(a,b)-.36
 const s=k==='pattern'?1.8:2.86
 const n=Math.max(1,Math.ceil(L/1.26))
 for(let i=0;i<n;i++){
 let u=i/n,v=(i+1)/n,X=-L+2*L*u,Y=-L+2*L*v
 const [x,,z]=f.pt(X,0,0),[x2,,z2]=f.pt(Y,0,0)
 const P=ground(x,z)-f.pt(0,0,0)[1],Q=ground(x2,z2)-f.pt(0,0,0)[1]
 for(let [d,e,j,t] of [[-.35,0,.33,.52],[0,.32,.52,.9],[.32,top,.9,1]]){
 face([f.pt(X,P+d,.019),f.pt(Y,Q+d,.019),f.pt(Y,Q+e,.019),f.pt(X,P+e,.019)],shade(c,[j,j,t,t]),k,[X/s,d/s,Y/s,d/s,Y/s,e/s,X/s,e/s])
 }
 face([f.pt(X,P+top,.03),f.pt(Y,Q+top,.03),f.pt(Y,Q+top+.05,.03),f.pt(X,P+top+.05,.03)],tint(c,.73))
 }
}
export function reveal(f,u,v,w,h,z,margin=.1,color=0xeff1e9){
 let left=u-w/2,right=u+w/2
 for(let x of [left,right])face([f.pt(x,v,.035),f.pt(x,v,z),f.pt(x,v+h,z),f.pt(x,v+h,.035)],shade(color,[.41,.84,.71,.22]))
 face([f.pt(left,v+h,z),f.pt(right,v+h,z),f.pt(right,v+h,.035),f.pt(left,v+h,.035)],tint(color,.5))
 face([f.pt(left,v,z),f.pt(right,v,z),f.pt(right,v,.035),f.pt(left,v,.035)],tint(color,.91))
 f.plane(u,v+h/2,.031,w+.012,h+.012,0x211c1a)
}
export function wires(f,L,h,y,idx,j){
 const {pt,box:b,rod}=f
 const Y=idx===13?3.23:clamp(h-.37,2.77,3.34)
 let c=0x443f3a
 let Seg=Math.min(8,Math.max(3,Math.floor(L/1.22)))
 function wire(a,b,c){face([a,b,[b[0],b[1]+.027,b[2]],[a[0],a[1]+.027,a[2]]],c)}
 for(let k=0;k<Seg;k++){
 let a=-L+2*L*k/Seg,b=-L+2*L*(k+1)/Seg,sag=t=>Y-.059*Math.sin(t*9.425/Seg);
 for(let m of [0,.061])wire(pt(a,sag(k)+m,.196),pt(b,sag(k+1)+m,.196),c)
 }
 if(L>2.65){
 let u=L-.57
 b(u,Y+.115,.144,.186,.29,.151,0xcec5b3,true)
 b(u,Y+.15,.224,.128,.116,.016,0x7d817f,true)
 let prev=pt(u,Y,.19)
 for(let k=1;k<=11;k++){let a=Math.PI*2*k/11,p=pt(u+.136*Math.sin(a),Y+.131*Math.cos(a)-.13,.207);wire(prev,p,c);prev=p}
 let s=idx===13?-1:r()>.5?1:-1
 if(h>4.5){
 rod(u,Y,.153,L-.23,h-.23,.168,.017,c,4);
 rod(L-.23,h-.23,.168,L,h-.23,.168,.017,c,4)
 }}
}
export function overhead(x,z,X,Z,dy=5.3,count=2){
 chunk(x,z,1)
 let a=ground(x,z)+dy,b=ground(X,Z)+dy+.09;
 for(let n=0;n<count;n++){
 let last
 for(let j=0;j<=12;j++){
 let t=j/12,d=.039+4*t*(1-t)*(.53+n*.122);
 let p=[lerp(x,X,t)+n*.094,lerp(a,b,t)-d,lerp(z,Z,t)+n*.049]
 if(last)tube(last,p,.013,.013,0x343438,3)
 last=p
 }}
}
export function pavement(f,len,depth,kind=0){
 let n=Math.ceil(len/.672),m=len/n,d=depth-.137;
 let p=(a,b,e)=>{let [x,y,z]=f.pt(a,0,b);return[x,ground(x,z)+e,z]}
 for(let k=0;k<n;k++){
 let x=k*m-len*.5,X=x+m
 face([p(x,-.05,.128),p(x,d,.095),p(X,d,.095),p(X,-.05,.128)],shade(0xffffff,[.42,1,1,.42]),kind?'plaster':'curb',[x/2.3,0,x/2.3,d/2.3,X/2.3,d/2.3,X/2.3,0])
 face([p(x,d,.102),p(x,depth,.095),p(X,depth,.095),p(X,d,.102)],k%2?0xb7afa2:0xbdb6a9)
 face([p(x,depth,.095),p(x,depth,-.135),p(X,depth,-.135),p(X,depth,.095)],shade(0x9e9b90,[.85,.29,.29,.85]))
 face([p(x,depth,.096),p(x-.012,depth,.096),p(x-.012,d,.103),p(x,d,.103)],0x77736c)
 if(k===0||k===n-1){
 let t=k===0?x:X
 face([p(t,depth,.094),p(t,depth,-.073),p(t,0,-.073),p(t,0,.127)],0x8e8477)}
 }
}
export function tileLip(f,len,H,tile,hall){
 let n=Math.max(2,Math.round(len/.218)),s=len/n
 let color=tint(tile,hall?1.38:1.04)
 let {pt}=f
 const p=(a,t,d)=>pt(a+s*.486*Math.cos(t),H+.016+s*.371*Math.sin(t)-d*.113,d)
 for(let i=0;i<n;i++){
 let a=-len/2+(i+.5)*s,c=tint(color,.793+r()*.428)
 for(let k=0;k<4;k++){
 let t=k*Math.PI/4,b=t+Math.PI/4
 face([p(a,t,.31),p(a,b,.31),p(a,b,-.013),p(a,t,-.013)],c)
 face([p(a,t,.31),p(a,b,.31),pt(a,H-.022,.311)],tint(c,.49))
 }
 }
}
