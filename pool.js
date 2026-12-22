import * as T from 'three'
import {frame,face,tube,chunk,addTex,grain,blob} from './geometry.js'
import {ground,grounds,meshHeight,solid,prng} from './world.js'
import {serviceGate,poolPath,bank} from './shared/poolLane.js'
import {cypress} from './cypress.js'

// Rejilla al pie del muro blanco.
function entrance(){
 const f=frame(-88.61,0,-995.04,-.809,.588)
 const p=(u,v,h)=>{
  const [x,,z]=f.pt(u,0,v)
  return [x,meshHeight(x,z)+h,z]
 }
 chunk(-88,-995,1)
 const strip=(a,b,h,c)=>face([p(a,-.2,h),p(b,-.2,h),p(b,.2,h),p(a,.2,h)],c)
 for(let i=0;i<34;i++){
  const u=i*.05-.85
  strip(u,u+.05,.021,0x2b2b26)
  strip(u,u+.028,.035,0x807d6a)
 }
 for(const side of [-1,1])tube(p(-.86,.2*side,.03),p(.86,.2*side,.03),.023,.023,0x756954,4)
}

// La malla y los marcos de las hojas se construyen en walls con la misma
// traza que la colisión. Aquí van los tirantes, el pasador y el umbral.
function gateDetails(){
 const {x,z,dx,dz,span}=serviceGate,r=span/2
 const y=(meshHeight(x-dx*r,z-dz*r)+meshHeight(x+dx*r,z+dz*r))/2
 const f=frame(x,y,z,dx,dz),{box,rod}=f
 const zinc=0xb9c0bd,iron=0x5b625d
 chunk(x,z,0)
 box(0,.005,0,span+.12,.102,.36,0xcac1ab)
 for(const side of [-1,1]){
  const u=side*r
  rod(u/2,.095,0,u/2,2.13,0,.022,zinc,6)
  for(const h of [.28,1.87]){
   rod(u,h-.065,-.035,u,h+.065,-.035,.035,iron,6)
   box(u-side*.088,h,-.039,.18,.049,.022,zinc)
  }
 }
 rod(-r,1.79,0,-r-1.08,.32,-.02,.029,zinc,6)
 box(0,.93,-.04,.34,.11,.027,iron)
 rod(-.16,.94,-.078,.19,.94,-.078,.022,zinc,6)
 rod(.08,.94,-.055,.08,.04,-.055,.016,iron,5)
 const R=prng(4528)
 for(const [u,v,h] of [[-2.27,3.8,1.87],[-2.63,5.25,2.28],[2.28,5.96,2.16],[-3.14,8.52,2.92]]){
  const [X,,Z]=f.pt(u,0,v)
  cypress(f,u,meshHeight(X,Z)-y,v,h,.68,.77,R)
 }
}

// Bordillos del paseo y cuneta al pie del talud. Los tramos cortos
// siguen la pendiente sin cortar la entrada a Viveros ni al paso inferior.
function verges(){
 const R=prng(986)
 for(const line of [bank.slice(0,5),poolPath]){
  const path=line===poolPath
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[X,Z]=line[i],L=Math.hypot(X-x,Z-z)
   const {pt}=frame(x,0,z,(X-x)/L,(Z-z)/L)
   const p=(u,v,h)=>{
    const [a,,b]=pt(u,0,v)
    return [a,meshHeight(a,b)+h,b]
   }
   chunk(x,z,1)
   const count=Math.ceil(L/.72)
   for(let j=0;j<count;j++){
    const a=L*j/count,b=L*(j+1)/count
    if(path){
     for(const side of [-1,1]){
      const v=side*.98
      tube(p(a,v,.013),p(b,v,.013),.061,.061,0xede6d7,4)
     }
    }else{
     face([p(a,-.135,.018),p(a,-.32,.018),p(b,-.32,.018),p(b,-.135,.018)],0x8c8676)
     const [u,h,v]=p(a+.2,.27+R()*1.25,0),r=.068+.103*R()
     blob(u,h,v,r*1.41,r*.69,r,j%4?0x76703c:0xae9572,0,.32,R)
    }
   }
  }
 }
}

// Oriented to the municipal basin shown in the PNOA orthophoto. Local +u
// follows its 25 m length. The shorter +v axis leads to the children's pool.
export function pool(scene){
 entrance()
 gateDetails()
 verges()
 const [x,z]=grounds[13].center,dx=.84745,dz=.53086
 const L=12.5,W=6.4
 const X=(u,v)=>x+u*dx-v*dz,Z=(u,v)=>z+u*dz+v*dx
 const level=(u,v)=>ground(X(u,v),Z(u,v))
 const high=(u,v,a,b)=>Math.max(...[-1,0,1].flatMap(i=>[-1,0,1].map(j=>level(u+i*a,v+j*b))))
 const y=high(0,0,L+2.7,W+2.7)
 const {pt,box:b,rod}=frame(x,y,z,dx,dz),steel=0xc6d2d7,cream=0xfff9ec
 const stop=(u,v,r)=>solid(X(u,v),Z(u,v),r)
 chunk(x,z,4)
 addTex('poolstone',256,256,(g,w,h)=>{
   grain(g,w,h,34,232)
   for(let i=0;i<8;i++){
     g.fillStyle='#82715a91';g.fillRect(0,i*32,256,1.3);g.fillRect(i*32,0,1.3,256)
     g.fillStyle='#fff9';g.fillRect(0,i*32+2,256,.9);g.fillRect(i*32+2,0,.9,256)
   }
 })
 const t={value:0}
 const water=new T.MeshLambertMaterial({color:0xffffff})
 water.onBeforeCompile=shader=>{
   shader.uniforms.seconds=t
   shader.vertexShader='varying vec2 tileUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n tileUV = uv;')
   shader.fragmentShader='varying vec2 tileUV; uniform float seconds;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     vec2 q=tileUV*vec2(25.,12.8);
     float n=seconds*.84;
     float f=sin(q.x*4.+q.y*2.+n)+sin(q.y*13.+q.x*3.-n*1.6)+.65*cos(q.x*11.+q.y*4.+n);
     float k=sin(q.y*18.-q.x*6.+n*1.43+f)+cos(q.x*7.+q.y*9.+n+f);
     vec2 s=q+.023*vec2(f,k);
     vec2 ed=min(q,vec2(25.,12.8)-q);
     float edge=min(ed.x,ed.y);
     float lines=abs(fract(s.y/2.13333)-.5);
     float lane=(1.-smoothstep(.029,.059,lines))*smoothstep(.62,1.,ed.x);
     lane=max(lane,(1.-smoothstep(.054,.115,abs(min(s.x,25.-s.x)-1.12)))*(1.-smoothstep(.14,.20,lines)));
     vec3 tone=mix(vec3(.006,.441,.676),vec3(.18,.792,.843),clamp(.19+.13*f+.17*k,0.,1.));
     tone*=1.-.52*lane*smoothstep(.35,2.,edge);
     tone+=.153*pow(abs(sin(s.x*11.+s.y*9.+k*.8)),8.)*pow(abs(sin(s.y*13.-s.x*6.+f)),5.);
     tone+=vec3(.19,.21,.206)*pow(max(0.,k*.5),7.);
     tone*=.61+.39*smoothstep(.0,.44,edge);
     diffuseColor.rgb=tone;
   `)
 }
 function basin(u,v,a,d,base,pad,big){
   const deck=base+.089
   b(u,base-.418,v,(a+pad)*2,.81,(d+pad)*2,0xc0ad98)
   const top=(l,r,m,n,h,c)=>{
     face([pt(l,h,m),pt(l,h,n),pt(r,h,n),pt(r,h,m)],c,'poolstone',[0,0,0,(n-m)/3.43,(r-l)/3.43,(n-m)/3.43,(r-l)/3.43,0])
   }
   for(let s of [-1,1]){
     let m=v+s*d,j=u+s*a
     top(u-a-pad,u+a+pad,Math.min(m,m+s*pad),Math.max(m,m+s*pad),deck,0xe2cbae)
     top(Math.min(j,j+s*pad),Math.max(j,j+s*pad),v-d,v+d,deck,0xe2cbae)
     b(u,base+.073,m+s*.225,a*2+.90,.147,.45,cream)
     b(j+s*.225,base+.073,v,.45,.147,d*2,cream)
     b(u,base+.095,m+s*.53,a*2+1.12,.018,.116,0x95836f)
     b(j+s*.53,base+.095,v,.116,.018,d*2+1.12,0x95836f)
     for(let q=-a+.36;q<a;q+=.69)stop(u+q,m-s*.29,.37)
     for(let q=-d+.33;q<d;q+=.69)stop(j-s*.29,v+q,.37)
   }
   // Keep clicks on the map from placing the player inside either basin.
   const nx=Math.ceil(a),nz=Math.ceil(d)
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
     stop(u+((2*i+1)/nx-1)*a,v+((2*j+1)/nz-1)*d,Math.min(a/nx,d/nz))
   }
   const mesh=new T.Mesh(new T.PlaneGeometry(a*2,d*2),water)
   mesh.rotation.order='YXZ';mesh.rotation.set(-Math.PI/2,-Math.atan2(dz,dx),0)
   mesh.position.set(...pt(u,base+.058,v));mesh.receiveShadow=true
   mesh.onBeforeRender=()=>{t.value=performance.now()*.001}
   scene.add(mesh)
   if(!big)return
   // Paired bent, stainless ladder rails on the long sides.
   for(let s of [-1,1])for(let q of [-9.36,8.85]){
     for(let offset of [-.282,.282]){
       let U=q+offset
       let p=pt(U,.09,s*(W+.68))
       for(let j=0;j<=10;j++){
         const a=j*.1*Math.PI,o=pt(U,.534+.418*Math.sin(a),s*(W+.25+.434*Math.cos(a)))
         tube(p,o,.027,.027,steel,7);p=o
       }
       tube(p,pt(U,.061,s*(W-.184)),.026,.026,steel,7)
       rod(U,.092,s*(W+.68),U,.128,s*(W+.68),.075,0x9ca5a6,8)
     }
     b(q,.108,s*(W-.184),.531,.052,.095,steel)
   }
 }
 basin(0,0,L,W,0,2.93,true)
 const small=high(8.13,12.58,4.76,3.54)-y
 basin(8.13,12.58,3.72,2.46,small,1.02,false)
 // Lower perimeter rail, with two openings to the lawn.
 for(let sign of [-1,1]){
   const line=(u,v,U,V,n)=>{
     const dark=0x456655
     for(let j=0;j<=n;j++){
       let s=j/n,a=u+(U-u)*s,d=v+(V-v)*s
       rod(a,.059,d,a,.984,d,.023,dark,5);stop(a,d,.048)
     }
     for(let ht of [.147,.51,.952])rod(u,ht,v,U,ht,V,.012,dark,4)
   }
   line(-15.27,sign*9.17,4.09,sign*9.17,8)
   line(12.1,sign*9.17,15.27,sign*9.17,2)
   line(sign*15.27,-9.17,sign*15.27,-1.2,3)
   line(sign*15.27,1.2,sign*15.27,9.17,3)
 }
 // Painted sunshades and loungers on the grass.
 function shade(u,v,r,c){
   const h=level(u,v)-y
   stop(u,v,.073)
   rod(u,h-.05,v,u,h+2.62,v,.033,cream,7)
   let p=pt(u,h+2.684,v)
   let ring=(i,a,b)=>pt(u+Math.cos(i*Math.PI/6)*a,h+b,v+Math.sin(i*Math.PI/6)*a)
   for(let j=0;j<12;j++){
     let a=ring(j,r*.61,2.515),d=ring(j+1,r*.61,2.515),l=ring(j,r,2.215),m=ring(j+1,r,2.215)
     face([a,d,p],c);face([l,m,d,a],c)
     face([l,ring(j,r,2.124),ring(j+1,r,2.124),m],j%2?c:cream)
     tube(p,l,.013,.012,cream,4)
   }
 }
 function seat(u,v){
   const h=level(u,v)-y
   stop(u,v,.37)
   for(let s of [-1,1]){
     rod(u+s*.28,h+.302,v-.926,u+s*.28,h+.302,v+.39,.028,cream,6)
     rod(u+s*.28,h+.302,v+.391,u+s*.28,h+.835,v+.889,.03,cream,6)
     for(let t of [-.67,.33])rod(u+s*.28,h-.04,v+t,u+s*.28,h+.308,v+t,.027,cream,5)
   }
   let p=(a,d,b)=>pt(u+a,h+b,v+d)
   face([p(-.278,-.926,.308),p(.278,-.926,.308),p(.278,.39,.308),p(-.278,.39,.308)],0xe7f5f2)
   face([p(-.278,.39,.308),p(.278,.39,.308),p(.278,.889,.835),p(-.278,.889,.835)],0xa5ccdf)
 }
 for(let a of [-12.41,-6.76,-1.11])for(let d of [14.41,20.18])shade(a,d,1.62,0x97a787)
 shade(1.63,11.86,1.31,0xec3840)
 seat(.45,11.71);seat(2.84,11.71);seat(-7.85,13.07);seat(-12.15,12.8)
}
