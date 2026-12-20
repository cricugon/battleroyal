import {frame,face,chunk,lod,addTex,materials,grain,tint} from './geometry.js'
import {solid,prng,ground} from './world.js'
import {football,tennis,court,terrace,bar,playArea} from './sportsGround.js'

const white=0xf9f6ec,steel=0x9ca5a5,green=0x345c50,iron=0x394244
const twoPi=2*Math.PI

// A shared periodic roughness field. Noise is generated only once and sampled
// directly into each texture without reading back a finished GPU canvas.
function roughness(){
 const R=prng(6543),a=new Float32Array(512*512)
 for(let size=1,amp=.24;size<=128;size*=2,amp*=.94){
   const n=512/size,cell=new Float32Array(n*n)
   for(let i=0;i<cell.length;i++)cell[i]=R()-.5
   for(let z=0,j=0;z<512;z++){
     const row=Math.floor(z/size)*n,next=(row+n)%(n*n),t=(z%size)/size
     for(let x=0;x<512;x++,j++){
       const i=Math.floor(x/size),u=(x%size)/size,k=(i+1)%n
       a[j]+=amp*((cell[row+i]*(1-u)+cell[row+k]*u)*(1-t)+(cell[next+i]*(1-u)+cell[next+k]*u)*t)
     }
   }
 }
 return a
}

// Construct the dry areas and the wear in the paint in metres, so the marks
// stay aligned to the playing surface in every mip level.
function surface(p,k,noise){
 const grass=p===football,blue=p===tennis,r=prng(grass?2906:blue?810:475)
 addTex(k,grass?1280:1024,grass?832:640,(g,w,h)=>{
   const {L,W}=p
   g.translate(w/2,h/2);g.scale(w/(2*L),h/(2*W))
   const line=(x,z,X,Z)=>{g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);g.stroke()}
   const circle=(x,z,a,start=0,end=twoPi)=>{g.beginPath();g.arc(x,z,a,start,end);g.stroke()}
   const img=g.createImageData(w,h),a=img.data
   const patch=grass?new Float32Array(w*h):null
   if(grass){
     // The largest bare patches are on the NE goal mouth and the touchlines.
     const marks=[[24.8,3.8,4.3,3.5],[20.7,-1.7,2.4,2.9],[21,5.4,3.1,1.8],
       [-16,17.2,5,1.9],[-8,-18,5,2],[-8,-8,2.8,2.1],[-1,-5.2,2.7,1.7],
       [4,8.4,5.9,1.1],[12,6.5,5,1.5],[-25.9,0,2.5,1.4],[19.4,16,6.4,2.2]]
     for(let i=0;i<125;i++)marks.push([60*r()-30,38*r()-19,1+r()*3,.23+r()*.84])
     marks.forEach(([u,v,A,B],i)=>{
       const cx=(u+L)*w/(2*L),cy=(v+W)*h/(2*W),rx=A*w/(2*L),ry=B*h/(2*W)
       for(let y=Math.max(0,Math.floor(cy-ry));y<Math.min(h,cy+ry);y++)
         for(let x=Math.max(0,Math.floor(cx-rx));x<Math.min(w,cx+rx);x++){
           const d=1-((x-cx)/rx)**2-((y-cy)/ry)**2,j=y*w+x
           if(d>0)patch[j]=Math.max(patch[j],d*(i<13?1.32:.58))
         }
     })
   }
   for(let y=0,j=0,i=0;y<h;y++){
     const v=Math.abs(y/h*2-1)*W
     for(let x=0;x<w;x++,j++,i+=4){
       const u=Math.abs(x/w*2-1)*L
       const n=noise[(y&511)*512+(x&511)],s=(r()-.5)*(grass?47:23)
       const t=n*(grass?90:57)+s
       if(grass){
         const burn=Math.max(0,Math.min(1,patch[j]+1.63*n-.14))
         a[i]=64+130*burn+t;a[i+1]=94+79*burn+t;a[i+2]=56+77*burn+t
       }else{
         const c=blue?(u<11.89&&v<5.485?0x9aa5c0:u<14.14&&v<7.53?0xa8b1c8:0xac8783):(u>19.7?0x92bfd3:0xc89180)
         a[i]=(c>>16)+t;a[i+1]=((c>>8)&255)+t;a[i+2]=(c&255)+t
       }
       a[i+3]=255
     }
   }
   g.putImageData(img,0,0)
   if(grass){
     for(let i=0;i<11;i++){g.fillStyle=i%2?'#8f994310':'#27352412';g.fillRect(-L+i*5.5,-W,5.5,2*W)}
     g.strokeStyle='#eee9ce75';g.lineWidth=.11
     g.strokeRect(-27.26,-17.35,54.52,34.7);line(0,-17.35,0,17.35);circle(0,0,6)
     for(let s of [-1,1]){
       g.strokeRect(s*18.26,-10.9,s*9,21.8);g.strokeRect(s*24.26,-6,s*3,12)
       circle(s*18.26,0,4,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2)
     }
   }else if(blue){
     g.strokeStyle='#f9fbfacf';g.lineWidth=.067
     g.strokeRect(-11.89,-5.485,23.78,10.97)
     g.strokeRect(-11.89,-4.115,23.78,8.23);line(-6.40,0,6.40,0)
     for(let s of [-1,1]){line(s*6.4,-4.115,s*6.4,4.115);line(s*11.89,0,s*11.75,0)}
   }else{
     g.strokeStyle='#613e3c2b';g.lineWidth=.022
     for(let i=-5;i<6;i++)line(i*4,-W,i*4,W)
     for(let i=-2;i<3;i++)line(-L,i*4,L,i*4)
     g.strokeStyle='#f8efdac4';g.lineWidth=.086
     g.strokeRect(-19.7,-10,39.4,20);line(0,-10,0,10);circle(0,0,1.76)
     for(let s of [-1,1]){
       g.save();g.scale(s,1)
       line(13.7,-1.5,13.7,1.5)
       circle(19.7,-1.5,6,Math.PI,Math.PI*1.5)
       circle(19.7,1.5,6,Math.PI*.5,Math.PI)
       g.strokeStyle='#fce7ac98';g.lineWidth=.063
       g.strokeRect(14,-2.46,5.7,4.92);circle(14,0,1.8,Math.PI/2,1.5*Math.PI)
       circle(18.14,0,6.7,Math.PI/2,Math.PI*1.5)
       line(18.14,-6.7,19.7,-6.7);line(18.14,6.7,19.7,6.7)
       g.restore()
     }
   }
 })
}
function meshTextures(){
 for(const [key,diamond] of [['cyclone',true],['netting',false]]){
   addTex(key,128,128,g=>{
     g.strokeStyle='#fff';g.lineWidth=diamond?2.45:3.5;g.beginPath()
     for(let j=-128;j<=256;j+=32){
       if(diamond){g.moveTo(j,0);g.lineTo(j+128,128);g.moveTo(j,0);g.lineTo(j-128,128)}
       else{g.moveTo(j,0);g.lineTo(j,128);g.moveTo(0,j);g.lineTo(128,j)}
     }
     g.stroke()
   })
   const m=materials[key]
   // Use fractional alpha for distant meshes. Leave the shadow pass
   // alpha-tested so a fence never casts a solid rectangular shadow.
   m.transparent=true;m.depthWrite=false;m.forceSinglePass=true;m.alphaTest=.46
   m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>','if(diffuseColor.a < .025)discard;')}
 }
}
// Each court has its own drawable group. Mesh façades are single textured
// quads, with a matching row of collision bounds and gaps at the gates.
function base(p,k,noise){
 const {x,z,dx,dz,L,W,y}=p
 const f=frame(x,y+.046,z,dx,dz),{box:b,pt}=f
 const stop=(u,v,r)=>solid(x+dx*u-dz*v,z+dz*u+dx*v,r)
 function barrier(a,v,A,V,r=.085){
   const count=Math.ceil(Math.hypot(A-a,V-v)/.55)
   for(let i=0;i<=count;i++)stop(a+(A-a)*i/count,v+(V-v)*i/count,r)
 }
 chunk(x,z,5)
 if(k){
   if(p!==terrace&&p!==playArea)surface(p,k,noise)
   lod(3)
   b(0,-.514,0,L*2,1,W*2,p===football?0x776a51:0xad9b8a)
   face([pt(-L,0,-W),pt(-L,0,W),pt(L,0,W),pt(L,0,-W)],0xffffff,k,[0,1,0,0,1,0,1,1])
   lod(5)
 }
 function mesh(a,v,A,V,low,high,col,t=.34,key='cyclone',H=high){
   const u=Math.hypot(A-a,V-v)/t
   face([pt(a,low,v),pt(A,low,V),pt(A,H,V),pt(a,high,v)],col,key,[0,0,u,0,u,(H-low)/t,0,(high-low)/t])
 }
 function fence(a,v,A,V,h,c,wall=.19){
   const n=Math.ceil(Math.hypot(A-a,V-v)/3)
   const rail=(y,d,w,col)=>b((a+A)/2,y,(v+V)/2,Math.abs(A-a)+w,d,Math.abs(V-v)+w,col)
   barrier(a,v,A,V)
   if(wall)rail(wall-.35,.7,.13,0xbfb5a4)
   for(let i=0;i<=n;i++)b(a+(A-a)*i/n,h/2,v+(V-v)*i/n,.069,h+.045,.069,c)
   rail(h,.046,.046,c);rail(wall+.11,.029,.028,c)
   if(h>3)rail(2,.03,.03,c)
   mesh(a,v,A,V,wall,h,tint(c,.73))
 }
 return {...f,stop,barrier,mesh,fence}
}
function lights(f,u,v,H){
 const {box:b,rod,stop}=f
 stop(u,v,.155);rod(u,-.28,v,u,H,v,.105,steel,7,.056)
 b(u,.245,v,.324,.61,.324,0xb7b09c)
 b(u,H,v,1.21,.074,.08,iron)
 for(let s of [-1,1]){
   b(u+s*.298,H+.18,v,.482,.343,.26,iron)
   b(u+s*.298,H+.18,v-Math.sign(v)*.14,.42,.28,.036,white)
 }
}
function goal(f,s,dist,w,h,striped){
 const {box:b,rod,stop,pt}=f
 const x=s*dist,D=striped?.97:1.75,T=D*.58
 for(let side of [-1,1]){
   const z=side*w/2
   stop(x,z,.068);b(x,h/2,z,.088,h,.088,white)
   if(striped)for(let y=h-.22;y>0;y-=.4)b(x,y,z,.092,.196,.092,0xb53028)
   rod(x,h,z,x+s*T,h-.096,z,.025,steel,5)
   rod(x+s*T,h-.096,z,x+s*D,.035,z,.025,steel,5)
   rod(x,.035,z,x+s*D,.035,z,.025,steel,5)
   face([pt(x,0,z),pt(x+s*D,0,z),pt(x+s*T,h-.096,z),pt(x,h,z)],0xece9df,'netting',[0,0,D*2,0,T*2,h*2,0,h*2])
 }
 b(x,h,0,.088,.088,w+.088,white)
 if(striped)for(let i=-3;i<=3;i++)b(x,h,i*.4,.092,.092,.20,0xb53028)
 const point=(d,y,v)=>pt(x+s*d,y,v*w/2)
 face([point(0,h,-1),point(T,h-.096,-1),point(T,h-.096,1),point(0,h,1)],white,'netting',[0,0,T*2,0,T*2,w*2,0,w*2])
 face([point(D,0,-1),point(T,h-.096,-1),point(T,h-.096,1),point(D,0,1)],white,'netting',[0,0,0,h*2,w*2,h*2,w*2,0])
}
function footballField(noise){
 const {L,W}=football,f=base(football,'footballField',noise),{fence,box:b,barrier}=f
 for(let s of [-1,1]){
   goal(f,s,27.26,6,2,false)
   fence(L*s,-W,L*s,W,3.65,green,.11)
 }
 fence(-L,-W,L,-W,1.81,green,.105)
 // Low stepped concrete stand on the long side facing the tennis court.
 b(0,-.153,W+1.29,37.54,.38,2.7,0xb0a99b)
 for(let s of [-1,1])barrier(s*18.72,W+.4,s*18.72,W+2.2,.15)
 for(let u of [-12.5,0,12.5]){
   for(let i=0;i<4;i++){
     b(u,.156+i*.32,W+.32+i*.64,12.5,.32,.65,0xbab9af)
     b(u,.32+i*.32,W+.32+i*.64,12.49,.048,.692,0xddd8c9)
     if(i)b(u,i*.16-.045,W+.32+i*.64,12.5,i*.32+.09,.63,0xaaa79d)
   }
   barrier(u-6,W+.46,u+6,W+.46,.17);barrier(u-6,W+2.2,u+6,W+2.2,.19)
 }
 for(let s of [-1,1]){
   fence(20*s,W,26.8*s,W,1.08,steel,.14)
   for(let j of [-1,1])lights(f,s*20.55,j*(W+.26),8.6)
 }
}
function tennisCourt(noise){
 const p=tennis,{L,W}=p,f=base(p,'tennisCourt',noise),{fence,box:b,mesh,rod,barrier}=f
 for(let s of [-1,1]){
   fence(L*s,-W,L*s,W,3.76,green,.18)
   fence(-L,s*W,-12.1,s*W,3.76,green,.18)
   fence(-10.52,s*W,L,s*W,3.76,green,.18)
   for(let j of [-1,1])lights(f,j*9.51,s*(W+.18),6.3)
   rod(0,0,s*6.40,0,1.12,s*6.40,.052,green,8)
   rod(0,.914,0,0,1.07,s*6.40,.028,white,6)
   mesh(0,0,0,s*6.4,.043,.914,0x0b1216,.31,'netting',1.07)
 }
 b(0,.46,0,.022,.92,.043,white)
 barrier(0,-6.4,0,6.4,.055)
}
function hoop(f,s){
 const {box:b,rod,stop}=f
 const u=18.41*s,p=21.18*s
 stop(p,0,.15)
 b(p,1.72,0,.155,3.44,.155,0x316555)
 b((p+u)/2,3.36,0,2.77,.14,.12,0x316555)
 for(let t of [-1,1])rod(p,2.27,0,u,3.21,t*.51,.042,green,5)
 b(u,3.48,0,.068,1.05,1.80,white)
 for(let t of [-1,1]){
   b(u-s*.038,3.294,t*.272,.017,.444,.045,0x353538)
   b(u-s*.038,3.294+t*.2,0,.017,.046,.57,0x353538)
 }
 b(u-s*.11,3.04,0,.162,.042,.126,0xbd4625)
 const x=u-s*.42
 for(let i=0;i<14;i++){
   const a=twoPi*i/14,A=a+twoPi/14
   rod(x+.225*Math.cos(a),3.05,.225*Math.sin(a),x+.225*Math.cos(A),3.05,.225*Math.sin(A),.015,0xc84828,4)
   rod(x+.225*Math.cos(a),3.05,.225*Math.sin(a),x+.138*Math.cos(A),2.68,.138*Math.sin(A),.006,white,3)
 }
}
function cypresses(f,W,L){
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
 const {pt}=f
 const count=26
 for(let i=0;i<count;i++){
   const u=(i+.5)*2*L/count-L,v=W+1.01+R()*.23,height=3.11+R()*.72,rx=1.11+R()*.27
   const radii=[1,1.015,.82,.46,.02],rings=[-.32,height*.69,height*.9,height*.98,height]
   const point=(j,a)=>pt(u+rx*radii[j]*Math.cos(a),rings[j],v+.79*radii[j]*Math.sin(a))
   for(let j=0;j<4;j++)for(let k=0;k<8;k++){
     const a=twoPi*k/8,A=twoPi*(k+1)/8
     const c=tint(0xeeffde,.58+.12*j+R()*.12),v0=rings[j]/height,v1=rings[j+1]/height
     face([point(j,a),point(j+1,a),point(j+1,A),point(j,A)],c,'cypress',[k/4,v0,k/4,v1,(k+1)/4,v1,(k+1)/4,v0])
   }
 }
 f.barrier(-L,W+1,L,W+1,.63)
}
function multiCourt(noise){
 const {L,W}=court,f=base(court,'multiCourt',noise)
 const {box:b,barrier,rod,mesh}=f
 const paint=0x215d4e
 for(let s of [-1,1]){
   const u=s*L
   barrier(u,-W,u,W,.14)
   b(u,.13,0,.24,1.34,W*2,paint)
   b(u,1.09,0,.234,.58,W*2,white)
   b(u,1.404,0,.277,.056,W*2,0xdfd7c6)
   for(let i=-4;i<=4;i++)b(u,4.14,W*i/4,.066,5.48,.066,green)
   mesh(u,-W,u,W,1.42,3.54,green)
   mesh(u,-W,u,W,3.54,6.87,0x89928d,.57,'netting')
   for(let h of [3.54,6.87])b(u,h,0,.032,.03,W*2,steel)
   goal(f,s,19.7,3,2,true);hoop(f,s)
   for(let i of [-1,0,1])lights(f,i*15.65,s*(W+.20),6.3)
 }
 function wall(a,c,v){
   barrier(a,v,c,v,.121)
   b((a+c)/2,.01,v,c-a,1.16,.22,paint)
   b((a+c)/2,.612,v,c-a,.048,.25,0xcacbc1)
   const n=Math.ceil((c-a)/2.25)
   for(let i=0;i<=n;i++)b(a+(c-a)*i/n,1.05,v,.056,.89,.056,green)
   for(let h of [.84,1.16,1.47])rod(a,h,v,c,h,v,.029,green,7)
 }
 wall(-L,16.9,-W);wall(19.21,L,-W);wall(-L,L,W)
 for(let i=0;i<5;i++){
   const h=.271-.098*Math.abs(i-2),v=-W+.58-i*.38
   b(18.055,h-.29,v,2.29,.58,.383,0xbaafa1)
   b(18.055,h+.008,v,2.31,.026,.419,0xded8c9)
 }
 for(let u of [16.9,19.21]){
   rod(u,1.46,-W,u,1.33,-W-1.11,.03,green)
   rod(u,.04,-W-1.11,u,1.33,-W-1.11,.03,green)
 }
 cypresses(f,W,L)
}
export function sports(scene){
 const noise=roughness()
 meshTextures();footballField(noise);tennisCourt(noise);multiCourt(noise)
 cafe();playground()
}

// The club buildings use the surveyed footprints in data.json. The flat
// upper roof and the hipped roof below it follow the IGN LiDAR samples.
function cafe(){
 const {dx,dz}=bar
 const {box:b,rod,pt,stop,barrier}=base(bar)
 addTex('terraceFloor',768,768,(g,w,h)=>{
   grain(g,w,h,34,217)
   const R=prng(164)
   for(let i=0;i<32;i++)for(let j=0;j<32;j++){
     g.fillStyle='rgba(164,93,52,'+(.34+R()*.22)+')';g.fillRect(i*24,j*24,23,23)
     g.fillStyle='#77564455';g.fillRect(i*24,j*24,1,24);g.fillRect(i*24,j*24,24,1)
   }
 })
 addTex('poolBar',512,112,(g,w,h)=>{
   g.fillStyle='#194846';g.fillRect(0,0,w,h)
   g.strokeStyle='#ecdbbc';g.lineWidth=3;g.strokeRect(6,6,w-12,h-12)
   g.textAlign='center';g.fillStyle='#fff9e7';g.font='bold 62px Georgia';g.fillText('BAR  PISCINA',256,78,466)
 })
 base(terrace,'terraceFloor');chunk(bar.x,bar.z,5)
 const cream=0xf4eee2,stone=0xb39c82,brown=0x5a4136,slate=0x1e363d
 // Upper, road-facing volume with a shallow parapet and chamfered corner.
 const footprint=[[4.91,-21.58],[4.9,-24.76],[-7.38,-24.64],[-9.42,-22.85],[-9.36,-8.87],[4.98,-8.98]]
 function walls(a,v,A,V,h){
   const d=Math.hypot(A-a,V-v),s=(A-a)/d,t=(V-v)/d
   const f=frame(...pt((a+A)/2,0,(v+V)/2),s*dx-t*dz,s*dz+t*dx)
   f.plane(0,(h-1.6)/2,0,d,h+1.6,cream,'plaster',3)
   f.box(0,h+.062,0,d+.1,.136,.227,stone)
   f.box(0,h-.149,0,d,.115,.118,white)
   return f
 }
 for(let i=0;i<footprint.length;i++){
   const a=footprint[i],c=footprint[(i+1)%footprint.length]
   const f=walls(...a,...c,5.46)
   face([pt(a[0],5.42,a[1]),pt(c[0],5.42,c[1]),pt(-1,5.42,-16)],0xd3c2a8,'plaster',[0,0,3,0,1.5,2])
   if(i===3){
     for(let j=0;j<4;j++)opening(f,j*3.06-4.76,1.77-j*.246,j===2?1.86:1.55,j===2)
     f.plane(1.34,4.24,.061,3.54,.777,white,'poolBar')
     f.box(1.34,3.79,.235,3.76,.09,.69,green)
   }
   if(i===1)for(let j=-1;j<3;j++)opening(f,j*2.88-1.33,2.1,1.34,false)
   if(i===4)for(let j of [-3,0,3])opening(f,j,-.06,1.46,j===0)
 }
 function opening(f,u,h,w,door){
   const y=h+(door?-.16:.89),H=door?2.36:1.25
   f.box(u,y+H/2,.046,w+.13,H+.138,.115,0xe7d9c6)
   f.box(u,y+H/2,.112,w,H,.045,brown)
   f.box(u,y+H/2,.136,w-.13,H-.107,.031,slate)
   f.box(u,y+H/2,.16,.053,H,.045,0x897462)
   f.box(u,y+H*.787,.16,w,.05,.05,brown)
   if(!door){
     f.box(u,y-.04,.126,w+.2,.08,.23,stone)
     for(let j=-3;j<=3;j++)f.box(u+j*w/8,y+H/2,.194,.021,H,.021,iron)
   }else f.box(u+.11,y+.95,.185,.036,.42,.045,steel)
 }
 b(7.91,2.57,-17.16,5.91,5.26,8.75,cream)
 b(7.91,5.28,-17.16,6.11,.16,9,0x8c9495)
 for(let i=-5;i<=5;i++)b(7.91+i*.545,5.37,-17.16,.031,.028,8.97,steel)
 const east=frame(...pt(10.876,0,-17.16),dz,-dx)
 opening(east,-1.92,.1,1.56,true);opening(east,1.47,.72,1.68,false)
 const south=frame(...pt(7.91,0,-12.78),dx,dz)
 opening(south,0,-.045,2.62,false);south.box(0,.92,.19,3.3,.104,.55,stone)
 // Lower changing rooms. Deep eaves, off-white render, tiled hip roof.
 b(-1.11,.69,1.86,11.79,4.93,16.33,cream)
 b(5.89,1.41,-3.72,2.24,3.49,5.28,cream)
 b(-1.11,-.81,1.86,11.86,1.82,16.39,stone)
 b(-1.11,3.134,1.86,12.31,.187,16.91,brown)
 b(5.86,3.126,-3.68,2.79,.21,5.76,0x8d9599)
 const roof=[[-7.26,3.23,-6.59],[5.04,3.23,-6.59],[5.04,3.23,10.31],[-7.26,3.23,10.31]]
 const ridge=[[-1.11,4.79,-.67],[-1.11,4.79,4.45]]
 for(let i=0;i<4;i++){
   const a=roof[i],c=roof[(i+1)%4],q=ridge[i===0||i===3?0:1],r=ridge[i===0||i===1?0:1]
   const poly=i%2?[a,c,q,r]:[a,c,q]
   const D=i%2?7.04:5.125
   face(poly.map(p=>pt(...p)),0x966d57,'tile',i%2?[0,0,D,0,4.56,2.7,2.48,2.7]:[0,0,D,0,D/2,2.7])
   rod(...c,...q,.083,0x9d7158,6)
 }
 rod(...ridge[0],...ridge[1],.079,0xa37a5e,6)
 for(let i of [-1,1]){
   b(i*1.35,4.64,-3.56,.578,1.02,.58,cream)
   b(i*1.35,5.18,-3.56,.70,.105,.7,brown)
 }
 const west=frame(...pt(-7.015,0,1.86),-dz,dx)
 for(let j=0;j<5;j++)opening(west,j*3.04-6.02,-.05-.29*j,1.46,j===1||j===3)
 const lower=frame(...pt(-1.11,0,10.041),dx,dz)
 for(let u of [-4,-2,0,2,4])opening(lower,u,-1.22,1.12,false)
 const garden=frame(...pt(4.799,0,4.42),dz,-dx)
 for(let u of [-3,0,3])opening(garden,u,-.8,1.63,u===0)
 const kiosk=frame(...pt(7.021,0,-3.72),dz,-dx)
 opening(kiosk,0,0,2.72,false)
 kiosk.box(0,.912,.274,3.31,.107,.639,brown)
 kiosk.plane(0,2.57,.026,2.79,.59,white,'poolBar')
 // Render the open-air bar terrace seen in the municipal pool photograph.
 chunk(bar.x,bar.z,4)
 for(let [a,v,A,V] of [[11,-13,16.1,-13],[16.1,-13,16.1,-.93],[16.1,-.93,12.2,-.93]]){
   const count=Math.ceil(Math.hypot(A-a,V-v)/.183)
   barrier(a,v,A,V)
   for(let i=0;i<=count;i++){
     const x=a+(A-a)*i/count,z=v+(V-v)*i/count
     b(x,.602,z,.024,1.216,.024,iron)
     rod(x,1.203,z,x+(V-v)*.006,1.398,z+(a-A)*.008,.013,iron,4)
   }
   for(let y of [.095,1.14])rod(a,y,v,A,y,V,.023,iron,5)
 }
 for(let u of [8.44,11.62,14.61])for(let v of [-10.54,-6.99,-3.42]){
   stop(u,v,.781)
   rod(u,.735,v,u,.78,v,.485,white,16)
   rod(u,.01,v,u,.74,v,.046,white,6)
   rod(u,.011,v,u,.048,v,.26,white,8)
   for(let i=0;i<3;i++){
     const t=i*twoPi/3+v,s=Math.sin(t),c=Math.cos(t)
     const chair=frame(...pt(u+.766*c,0,v+.766*s),dx*s+dz*c,dz*s-dx*c)
     chair.rod(0,.423,0,0,.465,0,.208,white,8)
     for(let a of [-1,1])for(let d of [-1,1])chair.rod(a*.168,.018,d*.168,a*.137,d>0?.754:.43,d*.137,.014,white,4)
     for(let j=0;j<5;j++){
       const angle=j*Math.PI/5,next=angle+Math.PI/5
       chair.rod(.14*Math.cos(angle),.754+.131*Math.sin(angle),.137,.14*Math.cos(next),.754+.131*Math.sin(next),.137,.013,white,4)
     }
   }
 }
 // White pleated awning with shaded seams and scalloped valance.
 const cloth=0xfffaeb
 for(let u of [7.62,13.13])for(let v of [-11.83,-5.51]){
   b(u,1.23,v,.068,2.5,.068,white);stop(u,v,.048)
 }
 for(let j=0;j<9;j++){
   const a=7.4+j*.668,c=a+.334,d=c+.334
   for(let s of [-1,1]){
     const v=-8.67+s*3.44
     face([pt(a,2.45,v),pt(c,2.56,v),pt(c,2.91,-8.67),pt(a,2.82,-8.67)],cloth)
     face([pt(c,2.56,v),pt(d,2.45,v),pt(d,2.82,-8.67),pt(c,2.91,-8.67)],0xf2eee6)
     face([pt(a,2.45,v),pt(c,2.56,v),pt(c,2.21,v),pt(a,2.29,v)],cloth)
     face([pt(c,2.56,v),pt(d,2.45,v),pt(d,2.29,v),pt(c,2.21,v)],cloth)
   }
 }
}

// Playground and the double timber rail along Camino de Viveros.
function playground(){
 const oak=0x9a704a,orange=0xe7701d,yellow=0xedab23
 addTex('sandy',512,256,(g,w,h)=>{
   grain(g,w,h,59,228)
   g.fillStyle='#ab70479c';g.fillRect(0,0,w,h)
   const R=prng(117)
   for(let i=0;i<3200;i++){
     g.fillStyle=i%2?'#875e3738':'#fff4d143'
     g.fillRect(w*R(),h*R(),2*R(),1+R())
   }
 })
 const {L,W}=playArea,f=base(playArea,'sandy'),{pt,box:b,rod,stop}=f
 for(let s of [-1,1]){
   b(s*L,.025,0,.13,.17,2*W,oak)
   b(0,.025,s*W,2*L,.17,.13,oak)
 }
 chunk(playArea.x,playArea.z,4)
 for(let s of [-1,1]){
   const u=4.84+2.01*s
   for(let j of [-1,1]){
     rod(u,-.055,j*1.03,u,2.38,0,.062,oak)
     rod(u,-.02,j*1.01,u,.32,j*.87,.071,green)
     stop(u,j*1.03,.095)
   }
   rod(u,1.58,-.35,u,1.58,.35,.048,orange)
   const a=4.84+.885*s
   b(a,.49,0,.51,.066,.235,iron)
   for(let j of [-1,1])rod(a+j*.231,.5,0,a+j*.278,2.38,0,.012,steel,4)
 }
 rod(2.69,2.38,0,6.99,2.38,0,.078,orange)
 // Slide, two steps of side panel and a short safety rail at the top.
 b(-2.31,1.35,0,.86,.089,.621,steel)
 for(let v of [-.32,.32]){
   for(let u of [-2.7,-1.92]){
     rod(u,0,v,u,2.12,v,.04,green)
     stop(u,v,.067)
   }
   b(-2.31,1.71,v,.86,.686,.043,orange)
   rod(-2.66,2.13,v,-1.88,2.13,v,.039,yellow)
   rod(-1.92,1.38,v,-1.32,-.03,v,.039,green)
 }
 for(let i=0;i<5;i++)b(-1.36-i*.126,.117+i*.252,0,.132,.061,.578,oak)
 const profile=[[-2.71,1.39],[-2.99,1.32],[-4.53,.333],[-4.83,.24],[-5.33,.24]]
 for(let i=0;i<profile.length-1;i++){
   const [u,h]=profile[i],[a,y]=profile[i+1]
   face([pt(u,h,-.314),pt(u,h,.314),pt(a,y,.314),pt(a,y,-.314)],0xcbd4d8)
   for(let v of [-.317,.317]){
     face([pt(u,h-.05,v),pt(a,y-.05,v),pt(a,y+.137,v),pt(u,h+.137,v)],orange)
     rod(u,h+.137,v,a,y+.137,v,.036,orange,6)
   }
 }
 for(let v of [-.231,.231])rod(-4.83,-.014,v,-4.83,.254,v,.04,green)
 f.barrier(-5.3,0,-1.38,0,.279)
 const dx=.63848,dz=-.76964
 const roadFrame=frame(-170.17,0,-1062.91,dx,dz)
 for(let [left,right] of [[.85,9.17],[10.96,25.17],[27.04,34.96]]){
   const n=Math.round((right-left)/2),v=-3.789
   let x0,y0
   for(let i=0;i<=n;i++){
     const x=left+(right-left)*i/n,[X,,Z]=roadFrame.pt(x,0,v),y=ground(X,Z)
     roadFrame.rod(x,y-.209,v,x,y+.904,v,.071,oak,7)
     solid(X,Z,.072)
     if(i){
       for(let h of [.32,.71])roadFrame.rod(x0,y0+h,v+.069,x,y+h,v+.069,.065,0x966746,7)
       for(let j=1;j<4;j++){
         const [a,,d]=roadFrame.pt(x0+(x-x0)*j/4,0,v+.07)
         solid(a,d,.06)
       }
     }
     x0=x;y0=y
   }
 }
}
