import {frame,face,lod} from './geometry.js'
import {churchGarden} from './churchGround.js'
import {churchBase,choirY,choirArches,stairDepth,stairRise,pewRows,pewSides} from './shared/church.js'
import {churchFinishes} from './churchFinishes.js'
import {churchAltar,choirShrine} from './churchAltar.js'
import {churchDecoration} from './churchDecoration.js'
import {towerStaircase} from './towerStaircase.js'

const {point,dx,dz}=churchGarden
const axis=-4.268,loft=choirY-churchBase
const oak=0x61341e,walnut=0x49271a,edge=0x925332,stone=0xe3c7a2,plaster=0xf5ebd9

// Todos los elementos del interior se dibujan en los mismos ejes que los
// pasos, los peldaños y las coberturas del servidor.
export function churchInterior(){
 churchFinishes()
 const [x,z]=point(0,0),f=frame(x,churchBase,z,dx,dz)
 const west=frame(x,churchBase,z,dz,-dx)
 lod(0)
 nave(f)
 roof(f)
 choir(f,west)
 staircase(f,west)
 towerStaircase(f,west)
 sacristy(f)
 lod(1)
 churchAltar(f)
 choirShrine(west)
 pews(f)
 churchDecoration(f,west)
 lod(0)
}

function nave(f){
 const {pt,box}=f
 face([pt(0,0,0),pt(23.578,0,0),pt(23.578,0,-8.536),pt(0,0,-8.536)],
  0xffffff,'churchFloor',[0,0,1,0,1,1,0,1])
 for(const [v,a,b,h] of [[-.16,4.39,6.49,2.34],[-8.376,16.5,17.9,2.25]]){
  for(const [l,r,y] of [[.16,a,0],[a,b,h],[b,23.41,0]]){
   const u=(l-.16)/23.25,U=(r-.16)/23.25
   face([pt(l,y,v),pt(r,y,v),pt(r,5.7,v),pt(l,5.7,v)],0xffffff,'churchWall',
    [u,y/5.7,U,y/5.7,U,1,u,1])
   if(!y){
    box((l+r)/2,.057,v,r-l,.115,.052,0x71442b)
    box((l+r)/2,.121,v,r-l,.015,.062,edge)
   }
  }
  const d=v> -1?-.08:-8.536
  for(const j of [a,b])box(j,h/2,d,.046,h,Math.abs(v-d)*2+.03,oak)
  box((a+b)/2,h+.033,d,b-a+.06,.07,Math.abs(v-d)*2+.03,walnut)
 }
 // El pasillo continúa por las tres contrahuellas del presbiterio.
 const runner=(u,h,U,H)=>{
  const left=axis-.548,right=axis+.548,L=Math.hypot(U-u,H-h)/1.1
  face([pt(u,h,right),pt(U,H,right),pt(U,H,left),pt(u,h,left)],0xffffff,'churchRunner',[0,0,0,L,1,L,1,0])
 }
 runner(4.29,.009,18.384,.009)
 for(let i=0;i<3;i++){
  const u=18.4+i*.32,y=(i+1)*.15
  box((u+23.47)/2,y-.075,axis,23.47-u,.15,8.26,0xcdab90)
  box(u+.143,y-.021,axis,.31,.043,8.25,0xf5e4ce)
  runner(u-.016,y-.141,u-.016,y+.009)
  runner(u-.016,y+.009,u+(i===2?.8:.304),y+.009)
 }
 face([pt(19.22,.452,-.16),pt(23.41,.452,-.16),pt(23.41,.452,-8.376),pt(19.22,.452,-8.376)],
  0xe7d9c9,'plaster',[0,0,3,0,3,6,0,6])
}

function roof(f){
 const {pt,box}=f
 const a=[.14,5.69,-.14],b=[23.43,5.69,-.14],c=[23.43,5.69,-8.396],d=[.14,5.69,-8.396]
 const l=[4.2,7.21,axis],r=[19.38,7.21,axis]
 function slope(points,end=false){
  face(points.map(p=>pt(...p)),0xc4b5a8,'churchTimber',points.flatMap(([u,h,v])=>[(end?v:u)/3,(h-5.69)/.64]))
 }
 slope([a,b,r,l]);slope([c,d,l,r]);slope([d,a,l],true);slope([b,c,r],true)
 box(11.79,7.13,axis,15.31,.21,.23,walnut)
 for(const [p,q] of [[a,l],[b,r],[c,r],[d,l]])f.rod(...p,...q,.125,walnut,6)
 for(let i=0;i<9;i++){
  const x=4.2+i*1.897
  for(const s of [-1,1]){
   const v=axis+s*4.108
   f.rod(x,5.64,v,x,7.15,axis,.109,oak,4)
   if(i%2===0){
    box(x,5.073,v-s*.18,.36,.33,.365,walnut)
    box(x,5.168,v-s*.29,.41,.13,.61,oak)
    box(x,5.248,v-s*.34,.464,.052,.68,edge)
    f.rod(x-.19,5.096,v-s*.35,x+.19,5.096,v-s*.35,.129,oak,10)
   }
  }
  if(i%2)continue
  box(x,5.465,axis,.352,.405,8.255,walnut)
  box(x,5.303,axis,.377,.035,8.249,edge)
  for(const side of [-1,1]){
   const u=x+side*.178
   face([pt(u,5.33,-.16),pt(u,5.33,-8.376),pt(u,5.67,-8.376),pt(u,5.67,-.16)],0xb1a093,'churchTimber',[0,0,2.45,0,2.45,.177,0,.177])
  }
 }
}

function pews(f){
 const {box,pt}=f
 for(const x of pewRows)for(const [v,V] of pewSides){
  const w=V-v,z=(v+V)/2
  box(x,.445,z,.466,.057,w,oak)
  box(x-.198,.849,z,.061,.16,w,walnut)
  box(x-.198,.92,z,.079,.04,w+.026,0x77412b)
  box(x+.124,.158,z,.07,.092,w-.09,walnut)
  box(x-.113,.132,z,.16,.036,w-.09,0x70412a)
  for(const a of [v+.07,z,V-.07]){
   box(x-.187,.437,a,.071,.86,.066,oak)
   box(x+.169,.218,a,.061,.43,.066,walnut)
   box(x,.033,a,.48,.066,.089,walnut)
   box(x,.394,a,.438,.066,.076,oak)
   for(const s of [-1,1]){
    const b=a+s*.034
    face([pt(x-.185,.767,b),pt(x-.185,.532,b),pt(x-.098,.72,b),pt(x-.044,.767,b)],oak)
   }
  }
 }
}

function choir(f,west){
 const {box,rod,pt}=f
 box(1.93,loft-.095,axis,3.84,.186,8.32,stone)
 box(1.925,loft-.019,axis,3.85,.038,8.32,oak)
 face([pt(.09,loft+.003,-.12),pt(3.84,loft+.003,-.12),pt(3.84,loft+.003,-8.41),pt(.09,loft+.003,-8.41)],
  0xddd2bb,'churchTimber',[0,0,0,2.1,2.8,2.1,2.8,0])
 // Los huecos en el testero se abren a distinta altura y en tramos opuestos.
 for(const [v,V,b,t] of [[.16,2.42,0,5.7],[2.42,3.70,2.25,loft],[2.42,3.70,5.37,5.7],[3.70,3.84,0,5.7],
  [3.84,5.12,0,3.12],[3.84,5.12,5.37,5.7],[5.12,8.38,0,5.7]]){
  west.plane((v+V)/2,(b+t)/2,.16,V-v,t-b,plaster)
  const bottom=Math.max(loft,b)
  if(t>bottom)west.plane((v+V)/2,(bottom+t)/2,.165,V-v,t-bottom,0xae9b89,'churchTimber',2.45)
 }
 for(const v of [-2.86,-5.68]){
  box(3.68,.176,v,.315,.352,.315,stone)
  rod(3.68,.324,v,3.68,2.16,v,.127,0xeed6ba,12,.099)
  for(const [y,h,r,R] of [[.33,.064,.175,.154],[.394,.09,.148,.115],[2.033,.036,.127,.126],[2.11,.116,.113,.191]])
   rod(3.68,y,v,3.68,y+h,v,r,stone,12,R)
  box(3.68,2.258,v,.405,.071,.405,0xf8e2c5)
 }
 for(const arch of choirArches){
  for(let i=1;i<arch.length;i++){
   const [u,h]=arch[i-1],[U,H]=arch[i]
   for(const d of [3.53,3.83]){
    face([west.pt(u,h,d),west.pt(U,H,d),west.pt(U,2.961,d),west.pt(u,2.961,d)],0xf2debd)
    face([west.pt(u,h,d+.009),west.pt(U,H,d+.009),west.pt(U,H+.062,d+.009),west.pt(u,h+.062,d+.009)],stone)
   }
   face([west.pt(u,h,3.53),west.pt(U,H,3.53),west.pt(U,H,3.83),west.pt(u,h,3.83)],0xd3b697)
  }
 }
 for(const [y,d,h,c] of [[2.93,.36,.044,0xbba184],[2.976,.385,.056,stone],[3.088,.45,.065,0xe8d6b7],
  [3.156,.22,.076,walnut],[4.006,.126,.086,oak],[4.049,.149,.021,edge]])
  box(3.688,y,axis,d,h,8.24,c)
 for(let i=0;i<=36;i++){
  const v=axis+(i-18)*.225
  if(i%6===0){
   box(3.745,3.57,v,.115,.8,.115,oak)
   for(const h of [3.267,3.882])box(3.745,h,v,.138,.101,.138,edge)
  }else if(i%2===0){
   // Balaustres calados en forma de ocho, alternados con piezas torneadas.
   for(const base of [3.237,3.588]){
    const rim=(k,s,d,offset=0)=>pt(3.745+d,base+k*.043875,v+s*(.058*Math.sin(k*Math.PI/8)+offset))
    for(let k=0;k<8;k++)for(const s of [-1,1]){
     const a=rim(k,s,.029),b=rim(k+1,s,.029)
     const c=rim(k+1,s,-.029),d=rim(k,s,-.029)
     face([a,b,c,d],oak)
     face([a,b,rim(k+1,s,.029,.024),rim(k,s,.029,.024)],edge)
     face([c,d,rim(k,s,-.029,.024),rim(k+1,s,-.029,.024)],edge)
    }
   }
   for(const h of [3.222,3.59,3.946])box(3.745,h,v,.076,.067,.095,edge)
  }else{
   for(const [y,h,r,R] of [[3.19,.108,.056,.031],[3.298,.162,.031,.053],[3.46,.104,.053,.029],
    [3.564,.064,.05,.05],[3.628,.286,.022,.04],[3.914,.06,.044,.058]])rod(3.745,y,v,3.745,y+h,v,r,oak,6,R)
  }
 }
 lod(1)
 for(const v of [2.86,5.68]){
  west.plane(v,2.812,3.927,.401,.391,0xffffff,'churchRelief')
  west.box(v,3.04,3.92,.025,.113,.022,0xd3ac4b)
 }
 west.box(4.268,2.822,.189,8.225,.059,.071,oak)
 for(const v of [-.192,-8.344])box(1.862,2.822,v,3.454,.059,.071,oak)
 lod(0)
}

function staircase(f,w){
 const {box,rod}=f
 box(-3.566,2.87,-3.77,.092,5.77,2.74,plaster)
 box(-1.06,loft/2,-3.77,2.36,loft,.14,0xe3ceaf)
 box(-2.88,1.51,-3.77,1.28,.1,2.7,oak)
 for(const [v,V,H] of [[-2.42,-3.06,0],[-5.12,-4.48,loft]]){
  const side=Math.sign(v-V)
  box(-1.8,2.87,v+side*.041,3.61,5.77,.082,plaster)
  rod(-2.27,2.41,v-side*.07,-.03,H+.87,v-side*.07,.038,oak,8)
  for(let i=0;i<9;i++){
   const y=(H?18-i:i+1)*stairRise,u=-(i+.5)*stairDepth
   box(u,y-.104,V,stairDepth,.2,1.28,stone)
   box(u,y-.017,V,stairDepth+.018,.034,1.277,walnut)
  }
 }
 for(const [V,H] of [[-3.06,0],[-4.48,loft],[-3.06,loft]]){
  for(const a of [-V-.64,-V+.64]){
   w.box(a,H+1.123,.042,.062,2.25,.285,walnut)
   w.box(a,H+1.128,.193,.112,2.26,.072,oak)
  }
  w.box(-V,H+2.271,.061,1.419,.082,.347,oak)
  w.box(-V,H+2.339,.197,1.47,.049,.107,edge)
 }
 w.box(4.48,1.488,.018,1.28,2.967,.256,plaster)
 w.box(4.48,5.554,.018,1.28,.367,.256,stone)
 w.box(3.06,2.685,.018,1.28,.87,.256,plaster)
 w.box(3.06,5.554,.018,1.28,.367,.256,stone)
}

function sacristy(f){
 const {box}=f
 box(19.19,-.054,-10.835,8.69,.106,4.602,0x987a61)
 face([[14.88,-8.536],[23.41,-8.536],[23.41,-13.1],[14.88,-13.1]].map(([u,v])=>f.pt(u,0,v)),
  0xb5b0a7,'churchTile',[0,0,4.6,0,4.6,2.5,0,2.5])
 box(19.16,3.598,-10.868,8.64,.076,4.638,0x8e745b)
 for(const x of [15.2,17.1,19,20.9,22.8])box(x,3.48,-10.89,.145,.182,4.49,walnut)
 box(14.86,1.78,-10.87,.08,3.56,4.57,0xd7c9ae)
 box(19.18,1.78,-13.14,8.69,3.56,.08,0xb9ac91)
 for(const [a,b,h] of [[14.86,16.5,0],[16.5,17.9,2.25],[17.9,23.5,0]])
  box((a+b)/2,(3.56+h)/2,-8.65,b-a,3.56-h,.092,0xc3b194)
 for(const [v,V,h] of [[-13.11,-10.325,0],[-10.325,-9.285,2.07],[-9.285,-8.636,0]]){
  box(23.447,(3.56+h)/2,(v+V)/2,.074,3.56-h,V-v,plaster)
 }
 for(const v of [-10.325,-9.285])box(23.469,1.045,v,.242,2.09,.042,walnut)
 box(23.469,2.103,-9.805,.241,.068,1.106,oak)
 box(23.493,-.087,-9.805,.234,.174,1.071,stone)
}
