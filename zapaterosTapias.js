import {prng} from './world.js'
import {face,lod,tint,materials} from './geometry.js'
import {shade} from './surfaces.js'
import {tileLip} from './exteriors.js'
import {halfWidth} from './shared/enclosures.js'

// Las zonas descascarilladas siguen las juntas de la piedra y del bloque.
// Ambos acabados reutilizan la textura de cal vieja del resto del pueblo.
function encalar(nombre,base,formula){
 if(materials[nombre])return
 const m=materials[nombre]=materials[base].clone()
 m.normalScale?.setScalar(.47)
 m.customProgramCacheKey=()=>nombre
 m.onBeforeCompile=shader=>{
  shader.uniforms.cal={value:materials.old.map}
  shader.fragmentShader='uniform sampler2D cal;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 muro=texture2D(map,vMapUv).rgb;
   vec3 yeso=texture2D(cal,vMapUv*.67).rgb;
   ${formula}
  `)
 }
}

// El mismo paramento pasa por el frente del corral de la parcela 172.
// P y Q son las cotas superiores en los dos extremos del tramo.
export function mampuesto({pt},u,v,P,Q,d,R){
 encalar('piedraCal','rock',`
  float luz=dot(muro,vec3(.3,.57,.13));
  float desgaste=smoothstep(.13,.41,vMapUv.y*.52+(.74-yeso.g)*1.3+(.58-luz)*.46);
  vec3 fondo=mix(vec3(.32,.23,.17),vec3(.81,.758,.708),smoothstep(.31,.77,luz));
  diffuseColor.rgb*=mix(yeso*1.2,fondo*yeso*1.34,desgaste);
 `)
 const t=1.42
 for(const side of [-1,1]){
  const x=side>0?u:v,y=side>0?v:u,A=side>0?P:Q,B=side>0?Q:P
  for(const [a,b,l,h] of [[-2.95,-1.92,.17,.73],[-1.92,-1.46,.73,1],[-1.46,0,1,.91]]){
   face([pt(x,A+a,d*side),pt(y,B+a,d*side),pt(y,B+b,d*side),pt(x,A+b,d*side)],
    shade(0xf0ebe0,[l,l,h,h]),'piedraCal',[x/t,1+a/t,y/t,1+a/t,y/t,1+b/t,x/t,1+b/t])
  }
 }
 face([pt(u,P,d),pt(v,Q,d),pt(v,Q,-d),pt(u,P,-d)],0xb1a28e,'old',[u/t,0,v/t,0,v/t,.19,u/t,.19])
 lod(0)
 const n=Math.ceil((v-u)/.264),w=(v-u)/n
 for(let k=0;k<n;k++){
  const a=u+k*w,b=a+w,A=P+(Q-P)*k/n,B=A+(Q-P)/n,r=.023+.067*R(),s=.02+.073*R()
  const c=tint(0xd0c3ad,.73+.42*R())
  for(const side of [-1,1]){
   const z=side*d
   face([pt(a,A-.07,z*1.07),pt(b,B-.061,z*1.07),pt(b-.015,B+s,z*1.026),pt(a+.014,A+r,z*1.023)],
    c,'old',[a/t,.11,b/t,.11,b/t,.23,a/t,.23])
  }
  face([pt(a+.014,A+r,1.023*d),pt(b-.015,B+s,1.026*d),pt(b-.015,B+s,-1.026*d),pt(a+.014,A+r,-1.023*d)],
   c,'old',[a/t,0,b/t,0,b/t,.24,a/t,.24])
 }
 lod(4)
}

function porton({pt,box,rod},L,base,q,R){
 const visera=q.color==='#ae6341',c=q.color,trim=tint(c,.56)
 const y=(base(-L)+base(L))*.5,top=y+q.height,H=top-(visera?.046:.214)
 const w=L-(visera?.081:.215),bottom=Math.max(base(-w),base(w))+.019
 box(0,bottom-.15,0,2*w,.309,.22,0x94897c)
 box(0,(bottom+H)/2,0,2*w,H-bottom,.091,trim)
 for(const s of [-1,1]){
  const z=s*.048
  face([pt(-w,bottom,z),pt(w,bottom,z),pt(w,H,z),pt(-w,H,z)],c,'sheetMetal',[0,0,w*1.56,0,w*1.56,1,0,1])
  const jamb=(w+L)*.5*s,low=base(s*L)-.183
  box(jamb,(top+low)/2,0,L-w+.026,top-low,.342,0xefe9dd)
  face([pt(s*w,low,-.173),pt(s*L,low,-.173),pt(s*L,top,-.173),pt(s*w,top,-.173)],
   shade(0xfffaf0,[.48,.48,.95,.95]),'old',[0,0,.094,0,.094,.92,0,.92])
 }
 for(const x of [-w,0,w])box(x,(bottom+H)/2,-.056,.039,H-bottom,.04,trim)
 box(0,bottom+.042,-.058,2*w,.091,.032,trim)
 if(visera)box(0,top-.026,-.036,2*L+.18,.056,.596,0x58514b)
 else{
  box(0,top-.107,0,2*L+.05,.219,.368,0xf7f3e8)
  box(0,top-.054,-.032,2*L+.11,.082,.471,0xd5ccbb)
 }
 lod(1)
 if(!visera)tileLip({pt:(x,y,z)=>pt(-x,y,-z)},2*L+.126,top,0xbb7449,false,R)
 for(const x of [-w,w])for(const a of [bottom+.21,H-.41])rod(x,a,-.092,x,a+.154,-.092,.024,trim,6)
 box(-.081,bottom+.966,-.082,.082,.175,.038,trim)
 box(-.14,bottom+1.01,-.116,.17,.027,.063,0xa39b88)
 lod(4)
}

export function tapiasZapateros(q,f,len,base){
 const {pt}=f,L=len*.5,h=q.height,d=halfWidth(q)
 const R=prng(798+Math.round(len*311))
 if(q.zapateros==='porton')return porton(f,L,base,q,R)
 const bloques=q.zapateros==='bloques',piedra=q.zapateros==='piedra'
 const n=Math.ceil(len/1.648),step=len/n
 const t=bloques?1.63:3.85,k=bloques?'bloqueCal':'old'
 if(bloques)encalar(k,'cinder',`
  float desgaste=1.-smoothstep(.41,.74,yeso.g);
  vec3 lechada=mix(muro*1.07,yeso,desgaste*.71);
  diffuseColor.rgb*=lechada*(.79+.29*yeso.g);
 `)
 // Dieciséis hiladas, las tres últimas de bloque visto.
 const fila=t/8
 const capas=bloques?[[-.32,.11,0xac997e,.34,.86],[.11,3*fila,0xe9e1d1,.66,1],
  [3*fila,h-3*fila,0xfdf9ee,1,1.15],[h-3*fila,h,0xd4d0c3,.93,.97]]:
  [[-.32,.29,0xf1eddd,.29,.8],[.29,h,0xf9f7ef,.8,1]]
 for(let j=0;j<n;j++){
  const u=j*step-L,v=u+step,A=base(u),B=base(v)
  if(piedra){
   mampuesto(f,u,v,A+h,B+h,d,R)
   continue
  }
  for(const s of [-1,1])for(const [a,b,c,l,r] of capas){
   const x=s>0?u:v,y=s>0?v:u,F=s>0?A:B,G=s>0?B:A
   face([pt(x,F+a,s*d),pt(y,G+a,s*d),pt(y,G+b,s*d),pt(x,F+b,s*d)],
    shade(c,[l,l,r,r]),k,[x/t,a/t,y/t,a/t,y/t,b/t,x/t,b/t])
  }
  face([pt(u,A+h,d),pt(v,B+h,d),pt(v,B+h,-d),pt(u,A+h,-d)],0xd6cdbc)
  if(q.teja){
   lod(1)
   const front={pt:(x,y,z)=>pt((u+v)/2-x,y+(A+B)/2+x*(A-B)/step,-z)}
   tileLip(front,step,h,0xc57850,false,R)
   lod(4)
  }
 }
 for(const u of [-L,L]){
  const a=base(u)
  face([pt(u,a-.31,d),pt(u,a-.31,-d),pt(u,a+h,-d),pt(u,a+h,d)],
   piedra?0xb7aa95:bloques?0xc2bdb0:0xe9e4d7,'old',[0,0,.11,0,.11,1,0,1])
 }
}
