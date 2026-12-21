import {ground,solid,dist,prng} from './world.js'
import {frame,face,tint,lod,chunk,blob,addTex} from './geometry.js'
import {overhead} from './exteriors.js'
import {shade} from './surfaces.js'
import {correosStreet} from './correos.js'
const tau=2*Math.PI
function ring(x,z,a,r,h){
 const u=x+r*Math.cos(a),v=z-r*Math.sin(a)
 return [u,ground(u,v)+h,v]
}
export function drain(x,z,h=.003){
 chunk(x,z,1)
 const p=a=>ring(x,z,a,.326,h),uv=a=>[.5+.5*Math.cos(a),.5+.5*Math.sin(a)]
 for(let i=0;i<24;i++){
 let a=i*tau/24,b=(i+1)*tau/24
 face([[x,ground(x,z)+h,z],p(a),p(b)],0xf2eee3,'sewer',[.5,.5,...uv(a),...uv(b)])
 }
}
export function treeBed(x,z,big){
 chunk(x,z)
 if(!big){
 let {box}=frame(x,ground(x,z),z,.774,.633)
 box(0,.01,0,1.26,.111,1.26,0xa69e90)
 box(0,.061,0,1.084,.019,1.084,0x6e5539)
 return
 }
 const p=(a,r,h)=>ring(x,z,a,r,h)
 for(let i=0;i<60;i++){
 const a=tau*i/60,b=a+tau/60,u=p(a,2.01,.04),v=p(b,2.01,.04),w=p(a,2.015,.169),q=p(b,2.015,.169),X=p(a,2.418,.17),Z=p(b,2.418,.17)
 face([[x,ground(x,z)+.032,z],u,v],shade(0x986939,[.38,.83,.83]),'old',[0,0,Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b)])
 face([w,u,v,q],0x8e8477)
 face([w,X,Z,q],tint(0xb5ab9d,.97+.103*Math.sin(i*12.23)),'old',[0,0,.64,0,.64,.28,0,.28])
 if(i%2===0)face([w,X,p(a+.005,2.418,.174),p(a+.005,2.015,.174)],0x675e54)
 face([X,p(a,2.42,-.07),p(b,2.42,-.07),Z],shade(0xb9b0a2,[1,.38,.38,1]))
 }
}
function fuente(){
 let x=94.61,z=-836.15,y=ground(x,z)
 chunk(x,z)
 const {box:b,plane:p,rod:r,pt}=frame(x,y,z,-.30,.95394)
 const c=0xbb624a,m=0xd9cbb4, brass=0x5d513e
 function pier(u,h,w,H,d,depth){
 b(u,h,d,w,H,depth,c)
 p(u,h,d+depth*.5+.002,w,H,0xc96b4c,'lightBrick',1.22)
 for(let f of [-1,1]){
 let a=u+f*(w/2+.001)
 face([pt(a,h-H*.5,d+depth*.5),pt(a,h-H*.5,d-depth*.5),pt(a,h+H*.5,d-depth*.5),pt(a,h+H*.5,d+depth*.5)],0xbd6042,'lightBrick',[0,0,depth/1.22,0,depth/1.22,H/1.22,0,H/1.22])
 }
 }
 for(let s of [-1,1]){
 pier(s*.846,.964,.343,2.27,0,.417);b(s*.846,.128,0,.41,.42,.465,m)
 b(s*.846,2.062,0,.42,.081,.52,0x904533)
 let [a,,d]=pt(s*.846,0,0);solid(a,d,.226)
 }
 pier(0,2.212,2.24,.249,0,.49);b(0,2.355,0,2.37,.07,.558,0xf5ebda)
 b(0,2.427,0,2.46,.079,.601,0xa44d33)
 b(0,.55,0,.688,1.464,.441,0xefe9dd)
 p(0,.657,.223,.688,1.249,0xf5ede2,'plaster',1.3)
 pier(0,1.351,.813,.155,0,.526);b(0,1.454,0,.842,.052,.579,0xc16e55)
 b(0,.153,.52,.912,.404,.691,m)
 b(0,.36,.509,.936,.072,.732,0xdfd5c2)
 b(0,.402,.534,.752,.012,.494,0x62685d)
 for(let i=-1;i<=1;i+=2)b(.423*i,.427,.52,.092,.085,.693,m)
 b(0,.429,.838,.936,.083,.086,m)
 r(0,.934,.226,0,.934,.277,.098,brass,12)
 r(0,.934,.265,0,.934,.518,.032,brass,12);r(0,.954,.512,0,.854,.512,.033,brass,12)
 r(0,.862,.512,0,.841,.512,.041,brass,12)
 r(0,.942,.376,0,1.011,.376,.018,brass);r(-.069,1.017,.376,.069,1.017,.376,.012,brass)
 solid(x,z,.43);solid(x-.56,z-.14,.43)
 for(let i=0;i<14;i++){
 const a=-1.05-i*.493,d=-.164
 const h=k=>{let [A,,B]=pt(k,0,d);return ground(A,B)-y}
 const U=a-.493,T=h(a),B=h(U)
 let [X,,Z]=pt(a,0,d)
 let col=0x292a28
 solid(X,Z,.141)
 b(a-.247,(T+B)*.5-.06,d,.506,.676,.233,0xaea69a)
 p(a-.247,(T+B)*.5-.06,d+.118,.501,.676,0xe8cdaa,'stone',2.8)
 r(a,T+.214,d,a,T+1.168,d,.023,col,6)
 for(let v of [.394,1.132])r(a,T+v,d,U,B+v,d,.028,col,6)
 for(let k=1;k<4;k++)r(a-k*.123,T+.39,d,a-k*.123,T+1.117,d,.011,col,5)
 }
}
function marigolds(x,z,r){
 const v=prng(34667),y=ground(x,z)
 const f=frame(x,y,z)
 f.rod(0,-.074,0,0,.395,0,r*.57,0xbe6c44,15,r*.798)
 f.rod(0,.348,0,0,.424,0,r*.827,0xd57b4e,15)
 f.rod(0,.411,0,0,.425,0,r*.751,0x452a17,15)
 for(let i=0;i<101;i++){
 let ang=i*2.3999,s=Math.sqrt((i+.5)/101),dx=s*r*Math.cos(ang),dz=s*r*Math.sin(ang)
 let h=r*.635*Math.sqrt(1-s*s), X=x+dx,Z=z+dz,b=y+.427+h+v()*.164
 if(i%3===0)blob(X,b-.1,Z,.204,.174,.167,v()<.55?0x4a691b:0x516627,1,.244,v)
 let u=.032+v()*.04
 blob(X,b+.051,Z,u,u*.83,u,v()<.346?0xffb512:0xff6a00,0,.144,v)
 }
 solid(x,z,r*.8)
}
function buzon(){
 const x=-27.911,z=-873.79,y=ground(x,z),yellow=0xffbd13
 chunk(x,z)
 const {rod:r,box:b,plane:p}=frame(x,y,z,-.86,.51)
 solid(x,z,.263)
 r(0,-.12,0,0,.13,0,.283,0x4c4940,24)
 r(0,.12,0,0,1.322,0,.247,yellow,24)
 for(let h of [.194,1.236,1.316])r(0,h,0,0,h+.033,0,.269,0xe6a109,24)
 r(0,1.339,0,0,1.417,0,.268,yellow,24,.135)
 r(0,1.417,0,0,1.448,0,.136,yellow,24,.031)
 addTex('buzon',256,224,(g,w,h)=>{
 g.fillStyle='#ffbf12';g.fillRect(0,0,w,h);g.fillStyle='#192e50';g.textAlign='center';g.font='bold 34px sans-serif';g.fillText('CORREOS',128,46)
 g.beginPath();g.arc(128,115,41,0,tau);g.lineWidth=12;g.strokeStyle='#233756';g.stroke()
 g.fillRect(61,164,137,9)
 })
 p(0,.887,.25,.268,.238,0xffffff,'buzon')
 b(0,1.134,.25,.291,.077,.032,0x272621);b(0,1.178,.269,.34,.031,.086,yellow)
 marigolds(-26.84,-874.26,.53)
 marigolds(-43.251,-874.54,.561)
 marigolds(-56.72,-890.316,.364)
}
export function details(){
 buzon();fuente()
 correosStreet()
 for(let p of [[-43.9,-881.64],[-37.68,-892.12],[-53.12,-898.18]])drain(...p)
 overhead(-45,-894,-58,-889,5,3);overhead(-36.4,-898.64,-30.6,-897.13,5.218,2)
}
