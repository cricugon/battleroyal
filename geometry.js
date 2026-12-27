import * as T from 'three';
import {prng,ground} from './world.js';
const rgb=new T.Color(),cols=new Map();
export function colour(col){if(Array.isArray(col))return col;if(!cols.has(col))cols.set(col,rgb.set(col).toArray());return cols.get(col)}
export const tint=(c,a)=>colour(c).map(n=>n*a);
export function canvas(w,h,draw){
 const can=document.createElement('canvas'); can.width=w;can.height=h;draw(can.getContext('2d'),w,h);return can;
}
export function texture(can,repeat=true,srgb=true){
 let t=new T.CanvasTexture(can);if(srgb)t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export function grain(g,w,h,amount=14,s=238){
 let img=g.createImageData(w,h),a=img.data,r=prng(727);
 for(let i=0;i<a.length;i+=4){let n=s+(r()+r()-1)*amount;a[i]=n;a[i+1]=n;a[i+2]=n;a[i+3]=255}
 g.putImageData(img,0,0)
}
export const materials={};
function mat(map){return new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:map||null})}
export function addTex(name,w,h,draw){materials[name]=mat(texture(canvas(w,h,draw)))}
materials.std=mat()
addTex('plaster',256,256,(g,w,h)=>grain(g,w,h,20,245))
addTex('tile',256,256,(g,w,h)=>{
 grain(g,w,h,21,231);const r=prng(234)
 for(let i=0;i<8;i++)for(let j=0;j<5;j++){
 const x=w*i/8,y=h*j/5;
 g.fillStyle='rgba(65,30,30,'+(r()*.24)+')';g.fillRect(x,y,32,h/5);
 let gr=g.createLinearGradient(x,y,x+32,y);
 gr.addColorStop(0,'#0007');gr.addColorStop(.33,'#fff6');gr.addColorStop(.7,'#ad543012');gr.addColorStop(1,'#0006')
 g.fillStyle=gr;g.fillRect(x,y,32,51.2);g.fillStyle='#381c16a0';g.fillRect(x,y,32,3)
 }
})
addTex('stone',512,512,(g,w,h)=>{
 let r=prng(162);g.fillStyle='#957c6c';g.fillRect(0,0,w,h)
 for(let i=0;i<12;i++){
 let y=i*512/12;
 for(let j=-1;j<7;j++){
 let l=512/6,x=j*l+i%2*l*.53;
 let n=180+r()*75;g.fillStyle='rgb('+n+','+(n-7)+','+(n-11)+')';
 g.beginPath();g.roundRect(x+1,y+1,l-2,41,3+r()*8);g.fill();
 }}
 for(let j=0;j<40000;j++){g.fillStyle=j%2?'#36220b12':'#fff2';g.fillRect(r()*w,r()*h,r()*6,r()*2)}
})
// Facades and enclosures both use these finishes. Register them before
// the first batch of buildings is flushed.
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
class Batch{
 constructor(){this.pos=[];this.col=[];this.uv=[];this.idx=[]}
 face(pts,c,uv){let i=this.pos.length/3,flat=c.corners?null:colour(c);
 for(let j=0;j<pts.length;j++){let cl=flat||c.corners[j];this.pos.push(...pts[j]);this.col.push(cl[0],cl[1],cl[2]);this.uv.push(uv?uv[j*2]:0,uv?uv[j*2+1]:0)}
 this.idx.push(i,i+1,i+2);if(pts.length===4)this.idx.push(i,i+2,i+3)
 }
 mesh(mat){
 let g=new T.BufferGeometry();
 for(let [key,a,n] of [['position',this.pos,3],['uv',this.uv,2],['color',this.col,3]])g.setAttribute(key,new T.Float32BufferAttribute(a,n))
 g.setIndex(this.idx);g.computeVertexNormals();g.computeBoundingSphere()
 let m=new T.Mesh(g,mat)
 // La sombra opaca de la tela metálica ocultaría el suelo a través de la malla.
 m.castShadow=mat!==materials.wireMesh&&mat!==materials.siteMesh&&mat!==materials.churchGlow&&mat!==materials.stream
 m.receiveShadow=true;return m
 }
}
const sets=new Map()
let sector='',farSector='',detail=0
export const solids=[],meshes=[];
export function chunk(x,z,l=0){
 const size=l===3?120:28
 sector=Math.floor(x/size)+':'+Math.floor(z/size)
 farSector=Math.floor(x/64)+':'+Math.floor(z/64)
 detail=l
}
export function lod(l){detail=l}
export function face(pts,c,k='std',uv){
 let tag=(detail>=4?farSector:sector)+':'+detail+':'+k,unit=sets.get(tag);
 if(!unit){unit={batch:new Batch(),k,detail};sets.set(tag,unit)}
 unit.batch.face(pts,c,uv)
}
export function flush(scene,nearOnly=false){
 for(let [tag,{batch,k,detail}] of sets){
 // Keep distant walls and roofs together across successive house batches.
 if(nearOnly&&detail>=4)continue
 let obj=batch.mesh(materials[k]);obj.userData.k=k;
 obj.matrixAutoUpdate=obj.matrixWorldAutoUpdate=false
 let s=obj.geometry.boundingSphere;
 obj.userData.range=[98,32,25,595,172,278][detail]+s.radius*.78;
 obj.userData.center=s.center;obj.userData.tris=obj.geometry.index.count/3;obj.userData.detail=detail;obj.userData.radius=s.radius;
 scene.add(obj);meshes.push(obj)
 if(detail!==3)solids.push(obj)
 sets.delete(tag)
 }
}
export function cull(x,z,scale=1){
 for(const m of meshes){
  const {center:c,radius,range,detail}=m.userData
  // Keep the solid outlines of buildings, walls and cover in every profile.
  const factor=detail>=3?Math.max(.81,scale):scale
  m.visible=(x-c.x)**2+(z-c.z)**2<(radius+(range-radius)*factor)**2
 }
}
export function frame(x,y,z,dx=1,dz=0){
 const pt=(a,b,d)=>[x+a*dx-d*dz,y+b,z+dz*a+d*dx];
 function plane(a,b,d,w,h,c,k='std',factor=0){face([pt(a-w/2,b-h/2,d),pt(a+w/2,b-h/2,d),pt(a+w/2,b+h/2,d),pt(a-w/2,b+h/2,d)],c,k,factor?[0,0,w/factor,0,w/factor,h/factor,0,h/factor]:[0,0,1,0,1,1,0,1])}
 function box(a,b,d,w,h,depth,c,trim=false){
 let l=a-w/2,r=a+w/2,B=b-h/2,t=b+h/2,f=d+depth/2,K=d-depth/2;
 let v=pt(l,B,f),u=pt(r,B,f),j=pt(r,t,f),q=pt(l,t,f),V=pt(l,B,K),U=pt(r,B,K),J=pt(r,t,K),Q=pt(l,t,K);
 face([v,u,j,q],c);face([Q,q,j,J],c);face([V,v,q,Q],c);face([u,U,J,j],c);
 if(!trim)face([U,V,Q,J],c);
 face([v,V,U,u],c)
 }
 function rod(a,b,d,A,B,D,w,c,n=7,w2=w){tube(pt(a,b,d),pt(A,B,D),w,w2,c,n)}
 return {pt,box,plane,rod}
}
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0)
export function tube(p,q,r,r2,c,n=7){
 const dir=new T.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
 const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.94?right:up).normalize(),v=new T.Vector3().crossVectors(dir,u);
 let prev,bef;
 for(let i=0;i<=n;i++){
 let s=i*6.283185307/n,a=Math.cos(s),b=Math.sin(s),x=a*u.x+b*v.x,y=a*u.y+b*v.y,z=a*u.z+b*v.z
 let f=[p[0]+x*r,p[1]+y*r,p[2]+z*r],g=[q[0]+x*r2,q[1]+y*r2,q[2]+z*r2];
 if(i){face([prev,f,g,bef],c);if(r2)face([bef,g,q],c);if(r)face([prev,p,f],c)}
 prev=f;bef=g
 }
}
let icos=[0,1,2].map(k=>new T.IcosahedronGeometry(1,k).attributes.position.array);
export function blob(x,y,z,a,b,d,c,res=0,jitter=0,random=Math.random){
 let pos=icos[res],j;
 for(let i=0;i<pos.length;i+=9){
 let vs=[]
 for(let k=i;k<i+9;k+=3){let f=1+jitter*Math.sin(pos[k]*37+pos[k+1]*42+pos[k+2]*85);vs.push([x+a*f*pos[k],y+b*f*pos[k+1],z+d*f*pos[k+2]])}
 j=1+pos[i+1]*.19;
 face(vs,tint(c,j*(jitter?(.86+random()*.27):1)))
 }
}
