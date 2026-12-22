import {ground,prng,roads,houses,clamp,dist,solid,closestRoad} from './world.js'
import {chunk,face,frame,tube,flush,lod,blob,tint,colour,addTex} from './geometry.js'
import {shade} from './surfaces.js'
import roofs from './terrain/roofdata.json'
import tones from './geo/visual/paint.json'
const r=prng(311),pick=a=>a[Math.floor(r()*a.length)],steel=0x343338
const choices=[0xf1ece4,0xf4efe6,0xe3d3bd,0xf2eee6,0xf3f0e9,0xdead90]
export const caravistaHuertas=0xd99062
const real={
 36:[0xecd4b4,0xbeaf9b,'old',0x654730,1],
 41:[caravistaHuertas,0xcba077,'rock',0x8c5138,1],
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
 397:[0xead6bd,0xcf9776,'plaster',0xb88357,3],316:[0xedd3b6,0xd0b490,'plaster',0x663031,2]
}
// Acabados del frente observado en las vistas de calle. Se aplican después
// de generar cada casa para conservar los sorteos de las demás fachadas.
const finish=(paint,soc,mat,wood,wall='plaster')=>({paint,soc,mat,wood,wall})
const twoTone=(paint,soc,mat,wood)=>finish(paint,soc,null,wood,{soc,mat})
const observed={
 // Federico García Lorca. La vivienda del fondo queda bajo la acera.
 21:finish(0xe4cfae,0xd4ad85,'stone',0x69412c),
 22:finish(0xdcae9e,0xb89580,'plaster',0x776451),
 23:finish(0xf3f1eb,0xb99772,'rock',0x8c2631),
 26:finish(0xfaf8ef,0xd4a37a,'rock',0x44332a),
 29:twoTone(0xca8053,0xd8ad86,'rock',0x594032),
 // Vera-Cruz, desde la esquina con Mayor hasta la curva
 245:finish(0xf1dfbf,0xb7a58d,'stone',0x594032),
 372:finish(0xf4eee2,0xb9a893,'rock',0x4a673c),
 242:finish(0xe4aa67,0xd4ac84,'rock',0x482d25),
 // Consultorio y farmacia
 15:finish(0xf8f7f3,0xbcaa95,'rock',0x375599),
 77:twoTone(0xf9f8f5,0xdac6a6,'rock',0xe9e9e5),
 // Mayor
 210:finish(0xfaf8f1,0x9d9790,'old',0x654130),
 246:finish(0xf7ecda,0xc0a284,'rock',0x654130),
 247:finish(0xf3ddbf,0xcba885,'stone',0x754533),
 251:finish(0xfaf8f4,0xb7afac,'stone',0x773439),
 319:finish(0xe4c49f,0xc0a484,'rock',0x76432e,'stone'),
 118:finish(0xf4e7d2,0xa9a4a3,'plaster',0x815b42),
 119:finish(0xece1cf,0xb59f85,'rock',0x805034),
 123:finish(0xf0af9a,0xd3b69a,'stone',0x674534),
 149:finish(0xfbf7ed,0xd1b793,'rock',0x804531),
 153:finish(0xead5b4,0xb7aa9c,'plaster',0xe8ddca),
 254:finish(0xd0bda4,0xb5a18e,'old',0x63564a,'old'),
 45:finish(0xf7f4ed,0xbcaa93,'rock',0x724030),
 73:finish(0xcbb999,0xbca483,'rock',0x556b44,'rock'),
 273:finish(0xe4cba3,0xcb9271,'lightBrick',0xede4d4,'rock'),
 274:finish(0xece0d4,0xb59772,'rock',0x986633),
 324:finish(0xf9f7f3,0xd2a575,'rock',0xb18448),
 // Esquina de la Fragua y calle Cubillico
 285:finish(0xf4eedf,0xcbad84,'rock',0x77523e),
 286:finish(0xdfc9a7,0xd6bf9e,'rock',0x61382c,'rock'),
 289:finish(0x9b3736,0xf4eee4,'plaster',0x67372e),
 191:finish(0xf6f3eb,0xd7b88d,'rock',0x68422a),
 194:finish(0xf8f5ed,0xc3ac95,'stone',0x62372c),
 196:finish(0xd9ccb9,0xc9bca6,'old',0x718365,'old'),
 200:finish(0xf0d2b0,0xcc9071,'plaster',0xa57146),
 201:finish(0xf7f6f1,0xc5a881,'rock',0x74452d),
 288:finish(0xfaf9f4,0xb79770,'rock',0x39733b),
 290:finish(0xdcd3c1,0xccc1aa,'old',0x508946,'old'),
 292:finish(0xf8f6ef,0xcb775a,'plaster',0x275144),
 293:finish(0xfafaf6,0xdedcd4,'plaster',0x4c4941),
 336:finish(0xf7f4ed,0xad8a65,'rock',0xe8e3d8),
 337:finish(0xc69b78,0xad8a65,'rock',0x80563c,'rock'),
 338:finish(0xf8f6f1,0xb09884,'old',0x367739),
 339:finish(0xece6da,0x9b9388,'old',0x72422b,'old'),
 350:finish(0xfaf9f4,0xc0ad96,'rock',0x186338),
 // Esquina de la N-322 y Travesía Carretera
 67:finish(0xefbb91,0xc0a482,'pattern',0x514333),
 // Huertas
 130:finish(0xf8f5ee,0xc3ac91,'rock',0x5e4433),
 135:finish(0xf8f5ee,0xc3ac91,'rock',0x5e4433),
 136:finish(0xe8c69f,0xae8b72,'rock',0x774230),
 137:finish(0xf8f5ee,0xc3ac91,'rock',0x5e4433),
 40:finish(0xf8f5ee,0xc3ac91,'rock',0x5e4433),
 43:finish(0xf6f2e7,0xd1b7a0,'rock',0xe8e4d8),
 44:finish(0xebd2b2,0xdac6ae,'plaster',0x755541),
 139:finish(0xe3c7ac,0xb89c82,'rock',0xc2b7a6),
 393:finish(0xceb797,0xbd986f,'stone',0xd1c7ae,'old'),
 142:finish(0xbfa882,0xd3a56e,'stone',0x653c25,'old'),
 143:finish(0xf8efd8,0xcac0ad,'stone',0x6a4830),
 147:twoTone(0xf6ebdf,0xe0b69d,'lightBrick',0x925c36),
 148:twoTone(0xe4d5c1,0xdac6ae,'plaster',0x604731),
 54:finish(0xf7f6f0,0xb9987e,'rock',0x654431),
 55:finish(0xf7f6f0,0xb9987e,'rock',0x654431),
 52:finish(0xf8f7ef,0xcb9270,'rock',0x785442),
 114:finish(0xf9f7f2,0xb95b32,'plaster',0x53392a),
 112:finish(0xcab79f,0x9a8b7b,'old',0x8c483a,'old'),
 68:finish(0xf8edd5,0xe2c188,'plaster',0x875239),
 // Tramos del casco norte y entorno de Correos
 141:finish(0xf0dabb,0xc19771,'rock',0xbb926c),
 144:finish(0xe4d6c6,0xc9976e,'stone',0x654730),
 140:finish(0xf5e7bf,0xc6b399,'rock',0x928e87),
 138:finish(0xfaf8f1,0xd0b38b,'rock',0xafa396),
 175:finish(0xf5f2eb,0xb0a99e,'plaster',0xc09f7c),
 174:finish(0xf7f4ee,0xbb784f,'lightBrick',0x754d31),
 176:finish(0xf7f4ef,0xd4c9ad,'rock',0x5c4235),
 // Correos, desde la tapia del cruce de Mayor hasta el cuartel.
 211:finish(0xfaf8f1,0xb7b4af,'old',0x955c37),
 199:finish(0xfaf9f4,0xcac5be,'plaster',0x753f28),
 197:finish(0xc9ae85,0xa68a6e,'old',0x61442d,'old'),
 193:finish(0xfaf7ef,0xe3d9d0,'plaster',0x654130),
 192:finish(0xf4f1ed,0xded7cb,'plaster',0x6a4830),
 190:finish(0xf7f5ef,0xd6c7b5,'rock',0x753f28),
 208:finish(0xf9f6ec,0xd4b68f,'rock',0x71412f),
 207:finish(0xf4f3ec,0xcdb492,'rock',0x766050),
 206:finish(0xf8f5ef,0xc1bcb8,'plaster',0x766050),
 188:finish(0xf8f6f1,0xded8c9,'old',0x71614c),
 185:finish(0xbfaa8b,0xb5896d,'old',0x693e23,'old'),
 186:finish(0xe3c9a9,0x938777,'old',0x674225),
 167:finish(0xefd6bc,0xc29769,'rock',0x714231),
 182:{...finish(0xe6ded0,0x545255,'stone',0xeee9e1),tile:0x56545a},
 375:{...finish(0xe6ded0,0x545255,'stone',0xeee9e1),tile:0x56545a},
 32:{...finish(0xece3d6,0xb48973,'plaster',0xebe6df),tile:0xc5764b},
 172:finish(0xb7a58d,0xc8b89e,'old',0xa5a7a4,'old'),
 173:finish(0xd8c6a9,0xc3ac8f,'old',0x785339,'old'),
 169:finish(0xf2cdb9,0xc69974,'rock',0x623d30),
 168:finish(0xefdfca,0xbc996f,'rock',0x8e613b),
 170:finish(0xf2ebe2,0xbc9e7f,'rock',0x52605a,'old'),
 159:finish(0xf5ecdf,0xb06e54,'plaster',0x53372a,'old'),
 213:finish(0xe8ae98,0xd5b391,'plaster',0x633e30)
}
// Mantener la secuencia de acabados al sustituir aleros automáticos.
export function skipFinish(n){
 for(let i=0;i<n;i++)r()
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
 const wood=d?.[3]??pick([0x6f4e3b,0x623728,0x574035,0x6f6354,0xa7a494,0x795945,0x704132,0x404c45,0x6c655b])
 return {soc,mat,paint,wall,wood,n,H,tile:t.color,...observed[i]}
}
const lerp=(a,b,q)=>a+(b-a)*q
// Ambient shade below eaves, stains on the base, and light falloff inside the window reveals.
export function wallSkin(f,a,b,H,L,paint,material,visible){
 const low=Math.min(a,b,-.15)-1.15
 let hi=H+0.001;
 const split=typeof material==='object',cut=H*.5
 const stops=visible?[[low,.48],[.2,.74],[1.29,.99],[hi-.51,1.019],[hi-.085,.68],[hi,.31]]:[[low,.74],[hi,1]]
 if(split)stops.splice(visible?3:1,0,[cut,1])
 for(let i=1;i<stops.length;i++){
 const v=stops[i-1],w=stops[i]
 if(w[0]<v[0])continue
 const lower=split&&w[0]<=cut,k=split?(lower?material.mat:'plaster'):material
 const t=k==='lightBrick'?1.65:k==='old'?5.31:k==='rock'?2.86:3.74
 face([f.pt(-L,v[0],-.004),f.pt(L,v[0],-.004),f.pt(L,w[0],-.004),f.pt(-L,w[0],-.004)],shade(lower?material.soc:paint,[v[1],v[1],w[1],w[1]]),k,[0,v[0]/t,L*2/t,v[0]/t,L*2/t,w[0]/t,0,w[0]/t])
 }
}
export function baseboard(f,L,a,b,high,c,k){
 if(!k)return // El revestimiento ya cubre la planta baja.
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
 const Y=idx===13?3.23:idx===67&&j>=6?29-y:clamp(h-.37,2.77,3.34)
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
export function tileLip(f,len,H,tile,hall,random=r,exposed=len){
 let n=Math.max(2,Math.round(len/.218)),s=len/n
 let color=tint(tile,hall?1.38:1.04)
 let {pt}=f
 const p=(a,t,d)=>pt(a+s*.486*Math.cos(t),H+.016+s*.371*Math.sin(t)-d*.113,d)
 for(let i=0;i<n;i++){
 let a=-len/2+(i+.5)*s,c=tint(color,.793+random()*.428)
 if(a+len/2>exposed)continue // Los hastiales pueden ocultar parte o todo el alero.
 for(let k=0;k<4;k++){
 let t=k*Math.PI/4,b=t+Math.PI/4
 face([p(a,t,.31),p(a,b,.31),p(a,b,-.013),p(a,t,-.013)],c)
 face([p(a,t,.31),p(a,b,.31),pt(a,H-.022,.311)],tint(c,.49))
 }
 }
}
