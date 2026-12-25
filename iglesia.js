// Iglesia de la Purísima Concepción. Coordinates are metres measured from
// the SW quoin along the entrance façade. +v points out to the churchyard.
import {ground,terrainY,solid,prng} from './world.js'
import {sacristy,churchPanels,enclosure} from './churchGround.js'
import {frame,face,tint,lod,blob} from './geometry.js'
import {plant} from './foliage.js'
import {jardinIglesia} from './jardinIglesia.js'
import {piedra} from './lorcaPiedra.js'
import {shade} from './surfaces.js'

const lime=0xfffdf5, trim=0xf5eddc, sand=0xd4be9e, iron=0x262625
const terra=0xb65b39, oldTile=0xce8d6a, darkWood=0x442619
const rand=prng(1177)
const doorCenter=5.44
// En la torre y en la nave el mismo paso se ve desde lados opuestos.
// Cada hueco se expresa como centro, semiancho, umbral y dintel.
const towerDoors=[[-3.06,.64,.235,2.485],[-4.48,.64,3.355,5.605]]

// Las aberturas se pasan de izquierda a derecha en el eje del paño.
// Se corta cada capa para conservar las juntas y el paso a cualquier distancia.
function rectangles(doors,l,r,b,t,draw){
  for(const [x,w,low,high] of doors){
    if(b>=high||t<=low||l>=x+w||r<=x-w)continue
    const a=Math.max(l,x-w),z=Math.min(r,x+w)
    if(a>l)draw(l,a,b,t)
    if(low>b)draw(a,z,b,low)
    if(high<t)draw(a,z,high,t)
    l=z
  }
  if(l<r)draw(l,r,b,t)
}

function wallPanel(g,doors,w,b,t,d,color,scale){
  rectangles(doors,-w/2,w/2,b,t,(l,r,y,h)=>{
    const row=[[l,y],[r,y],[r,h],[l,h]]
    face(row.map(([x,z])=>g.pt(x,z,d)),color,scale?'plaster':'std',
      scale?row.flatMap(([x,z])=>[(x+w/2)/scale,(z-b)/scale]):undefined)
  })
}

function moulding(g,doors,w,y,d,h,depth,color){
  rectangles(doors,-w/2,w/2,y-h/2,y+h/2,(l,r,b,t)=>{
    g.box((l+r)/2,(b+t)/2,d,r-l,t-b,depth,color)
  })
}

// Half-round reveals. Both the wood and the moulding follow the arch.
function arch(f,x,base,w,spring,border,stone,opening,kind='window',d=.04){
  const r=w/2,R=r+border,top=spring+r,H=spring-base
  const door=kind==='door',bell=kind==='bell',aisle=kind==='aisle',n=door?17:11
  const key=door?'wood':'std'
  function panel(arr,color=opening){
    face(arr.map(([a,b])=>f.pt(x+a,b,d)),color,key,
      arr.flatMap(([a,b])=>[.5+a/w,(b-base)/(top-base)]))
  }
  function block(arr,front,color,shadow=false) {
    const p=arr.map(([a,b])=>f.pt(x+a,b,front))
    const b=arr.map(([a,b])=>f.pt(x+a,b,d-.019))
    face(p,color,'plaster',arr.flatMap(([a,b])=>[a,b]))
    for(let i of [1,3]){
      const j=(i+1)%4
      face([p[i],p[j],b[j],b[i]],tint(color,shadow?.75:.92))
    }
    if(door){
      face([p[0],p[1],b[1],b[0]],color)
      face([p[2],p[3],b[3],b[2]],color)
    }
  }
  if(!bell&&!door)panel([[-r,base],[r,base],[r,spring],[-r,spring]])
  const front=door?.282:bell?.113:.145
  for(let i=0;i<n;i++){
    const t=i*Math.PI/n,T=(i+1)*Math.PI/n
    const arc=(a,q)=>[Math.cos(a)*q,Math.sin(a)*q+spring]
    if(!bell)panel([arc(t,r+.003),arc(T,r+.003),[0,spring]],aisle?trim:opening)
    const keystone=door&&i===(n-1)/2
    const a=R+(keystone?.077:0),g=door?.004:0
    block([arc(t+g,r),arc(t+g,a),arc(T-g,a),arc(T-g,r)],front+(keystone?.032:0),tint(stone,.84+rand()*.28),true)
  }
  for(const s of [-1,1]){
    const center=x+s*(r+border/2),ct=door?7:4
    for(let i=0;i<ct;i++){
      const h=H/ct-.005, y=base+(i+.5)*H/ct
      f.box(center,y,(front+d-.024)/2,border,h,front-d+.024,tint(stone,.85+rand()*.26))
    }
    // En el portal, mantener la cara exterior de la piedra y enrasar
    // su borde interior con la jamba para respetar los 2,10 m de paso.
    const ledge=door?.0315:.063
    f.box(center+(door?s*ledge/2:0),spring,front*.51,border+ledge,.067,front+.075,stone)
    if(door){
      f.box(center+s*.0165,base+.14,front*.51,border+.033,.28,front+.09,0xb59c7c)
      f.box(center+s*.00825,spring-.063,front*.51,border+.0165,.058,front+.049,stone)
    }
  }
  if(!door&&kind!=='tower')f.box(x,base-.054,front*.57,R*2+.155,.109,front+.136,stone)
  if(kind==='window'||aisle){
    // Los barrotes de la nave lateral continúan por el arco encalado.
    if(aisle){
      f.plane(x,base+H/2,d+.007,w-.071,H-.07,0xfffdf0,'glass')
      f.box(x,spring-.032,d+.038,w,.064,.056,0x4a382c)
      f.box(x,base-.027,d+.073,w+.054,.062,.153,0x89725e)
    }else lod(1)
    const num=Math.floor(w/(aisle?.117:.105))
    for(let i=1;i<num;i++){
      const a=i/num*w-r,h=spring+Math.sqrt(r*r-a*a)-base
      f.box(x+a,base+h/2,d+.043,.022,h,.024,iron)
    }
    for(let y of [base+.18,spring-.08])f.box(x,y,d+.07,w,.033,.031,iron)
    f.box(x,base+H/2,d+.01,.041,H,.04,darkWood)
    lod(0)
  }
}

function entrance(f,lamp){
  const m=doorCenter,y=.215
  arch(f,m,y,2.1,2.58,.375,0xcdb393,0x845133,'door',.061)
  f.box(m,.118,.355,3.11,.175,.734,0xb8a084)
  f.box(m,.183,.212,2.96,.104,.397,0xd4c4a9)
  // El tímpano de madera queda fijo sobre las hojas abiertas.
  f.box(m,2.607,.084,2.1,.054,.05,darkWood)
  f.box(m,3.102,.084,.057,1.044,.05,darkWood)
  // Above the portal is a small inset stone panel under a projecting ledge.
  f.box(m,4.406,.066,2.462,.596,.178,0xbca487)
  f.box(m,4.401,.153,2.281,.44,.03,0xddcbb0)
  f.box(m,4.708,.13,2.783,.135,.38,sand)
  f.box(m,4.781,.115,2.996,.096,.469,0xe6d9c6)
  f.box(m,4.132,.091,2.62,.071,.272,sand)
  lod(1)
  for(const s of [-1,1]){
    f.box(m+s*.36,2.966,.098,.72,.054,.024,darkWood)
    for(let i=.085;i<.72;i+=.168)f.rod(m+s*i,2.966,.099,m+s*i,2.966,.14,.025,0x332c25,5,.008)
    f.box(m+s*1.72,3.742,.044,.177,.567,.125,iron)
    f.rod(m+s*1.72,3.8,.06,m+s*1.72,3.8,.556,.036,iron)
    f.rod(m+s*1.72,3.538,.06,m+s*1.72,3.8,.456,.023,iron)
    const [x,a,z]=f.pt(m+s*1.72,0,.532)
    lamp(x,z,a,3.971,true)
    f.rod(m+s*1.72,3.932,.061,m+s*1.72,5.732,.061,.012,iron,4)
  }
  f.rod(.13,5.766,.054,10.223,5.763,.054,.015,iron,4)
  lod(0)
  f.box(1.379,3.42,.033,.623,.648,.077,0xe6dccc)
  f.plane(1.379,3.42,.076,.522,.528,0x2a2723)
  for(let j=-1;j<=1;j++){
    f.box(1.379+j*.127,3.42,.106,.018,.528,.024,0x988a72)
    f.box(1.379,3.42+j*.131,.112,.522,.018,.027,0x988a72)
  }
  // Cruz de madera independiente del muro, sobre un pedestal escalonado.
  f.box(13.45,2.13,.473,.228,3.1,.203,darkWood)
  f.box(13.45,3.01,.473,1.598,.222,.21,darkWood)
  f.plane(13.45,2.13,.577,.222,3.1,0x965c39,'wood',1.64)
  f.plane(13.45,3.01,.581,1.598,.211,0x925332,'wood',1.64)
  for(const [w,y,h] of [[.91,.411,.22],[.748,.579,.128],[.573,.715,.15]]){
    f.box(13.45,y,.473,w,h,w*.85,0xb79a73)
    f.plane(13.45,y,.475+w*.425,w,h,0xc3aa8b,'stone',.982)
  }
  arch(f,18.3,2.594,.984,4.671,.11,0xf2eedf,0x322d29)
  for(const side of [-1,1])f.box(18.3+side*.482,3.602,.138,.074,2.12,.106,0x965b36)
  f.box(18.3,4.626,.138,1.018,.078,.106,0x78442b)
  f.box(18.3,2.575,.131,1.028,.067,.112,0xa97552)
}


function roof(f,x0,x1,v0,v1,eave,rise,col,hip,lean=false,attic=[]){
  const level=eave+.065,top=level+rise,z=lean?v1:(v0+v1)/2
  const p=(u,v)=>[u,level,v],a=p(x0,v0),b=p(x1,v0),c=p(x1,v1),d=p(x0,v1)
  const l=[x0+hip,top,z],r=[x1-hip,top,z]
  const pyramid=x1-x0<=2*hip+.001
  const slope=(points,axis,origin)=>{
    const uv=points.flatMap(([u,h,v])=>[(axis?v:u)/3.82,Math.hypot((axis?u:v)-origin,h-level)/3.83])
    face(points.map(t=>f.pt(...t)),col,'tile',uv)
  }
  slope(pyramid?[a,b,r]:[a,b,r,l],0,v0)
  slope([b,c,r],1,x1)
  slope([d,a,l],1,x0)
  if(lean){
    face([d,c,r,l].map(t=>f.pt(...t)),lime,'plaster',[0,0,6,0,5,1,1,1])
  }else slope(pyramid?[c,d,l]:[c,d,l,r],0,v1)
  // El alero rodea la bóveda sin atravesarla a la altura de la cornisa.
  rectangles(attic,x0,x1,v0,v1,(a,b,c,d)=>
    f.box((a+b)/2,eave-.004,(c+d)/2,b-a,.137,d-c,0x936952))
  lod(0)
  const ridge=tint(col,.84)
  if(x1-x0>2*hip+.08)f.rod(...l,...r,.104,ridge,8)
  for(const [start,end] of [[a,l],[b,r],[c,r],[d,l]])f.rod(...start,...end,.102,ridge,8)
}

function cornice(f,w,y,step=true){
  lod(0)
  if(step)for(let j=0;j<3;j++)
    f.box(0,y-.315+j*.09,.046+j*.035,w+.174+j*.135,.103,.119+j*.067,trim)
  f.box(0,y-.112,.143,w+.53,.089,.323,0xe2d7bf)
  f.box(0,y-.035,.167,w+.621,.052,.377,0x865441)
  lod(1)
  const n=Math.floor((w+.662)/.208),pitch=(w+.662)/n
  for(let i=0;i<n;i++){
    const u=(i+.5-n/2)*pitch, c=tint(terra,.785+rand()*.41)
    const p=(a,h,v)=>f.pt(u+a,y+h,v)
    const a=step?.396:.349
    const lip=[[-.081,.021],[-.046,.089],[.046,.089],[.081,.021]]
    const ends=lip.map(([x,h])=>p(x,h,a)),back=lip.map(([x,h])=>p(x,h+.088,.127))
    face(ends,0x592f24)
    for(let j=0;j<3;j++)face([ends[j],back[j],back[j+1],ends[j+1]],j===1?c:tint(c,.858))
    if(step&&i%2===0)f.box(u,y-.218,.148,.115,.184,.146,trim,true)
  }
  lod(0)
}

// Piedra de tamaños irregulares en el zócalo de la torre y la sacristía.
// La mancha de humedad se pierde hacia la parte alta del paño.
function masonry(g,width,top,start=0,end=true,doors=[]){
  // La junta entre nave y sacristía comparte dibujo aunque cambie la altura.
  const a=-width/2-(start?0:.038),b=width/2+(end?.038:0)
  rectangles(doors,a,b,-1.5,top,(l,r,y,h)=>{
    const row=[[l,y],[r,y],[r,h],[l,h]]
    face(row.map(([u,h])=>g.pt(u,h,.038)),shade(0xe4fce9,row.map(([,h])=>.81+.16*h)),
      'lorcaLajas',row.flatMap(([u,h])=>[(start+width/2+u)/4.42,(h+1.5)/4.42]))
  })
}

function steeple(f,wall){
  const x=-1.928,v=-3.755,w=3.651,d=3.133,T=13.398
  lod(5)
  f.box(x,8.925,v,w+.162,.149,d+.159,0x984932)
  f.box(x,9.061,v,w+.402,.202,d+.393,0xae5235)
  f.box(x,9.202,v,w+.544,.117,d+.524,0x753323)
  f.box(x,9.295,v,w+.541,.092,d+.533,0xcc7143)
  const a=w/2-.253,b=d/2-.186
  for(const s of [-1,1])for(const q of [-1,1]){
    const x0=s<0?x-a:x+.514, x1=s<0?x-.514:x+a
    const v0=q<0?v-b:v+.514, v1=q<0?v-.514:v+b
    f.box((x1+x0)/2,11.31,v+q*(b-.108),x1-x0,4.14,.216,lime)
    f.box(x+s*(a-.108),11.31,(v1+v0)/2,.216,4.14,v1-v0,lime)
  }
  f.box(x,9.637,v,2*a,.697,2*b,lime)
  f.box(x,12.746,v,2*a,1.269,2*b,lime)
  f.box(x,12.119,v,2*a-.316,.089,2*b-.316,0x584134)
  f.box(x,11.038,v,1.361,2.127,1.216,0x332926)
  roof(f,x-a-.491,x+a+.491,v-b-.489,v+b+.489,T,.88,0xe3b48e,a+.491)
  for(const side of [0,1,2,3]){
    const point=(a,b)=>[[x,v+b],[x+a,v],[x,v-b],[x-a,v]][side]
    const g=wall(...point(a,b),side),lower=wall(...point(w/2,d/2),side)
    const width=side%2?2*b:2*a,lowerWidth=side%2?d:w
    const doors=side===1?towerDoors.map(([z,...rest])=>[v-z,...rest]):[]
    lod(5)
    wallPanel(lower,doors,lowerWidth,-1.305,8.905,0,lime)
    lod(0)
    wallPanel(lower,doors,lowerWidth,-1.289,8.889,.009,lime,2.52)
    masonry(lower,lowerWidth,1.121,0,true,doors)
    moulding(lower,doors,lowerWidth+.13,1.135,.059,.088,.097,trim)
    arch(lower,0,7.082,.844,8.036,.143,0xb29976,0x574b39,'tower')
    for(let i=-1;i<2;i++)lower.plane(i*.205,7.573,.054,.011,.975,0xb7996a)
    for(let i=1;i<=4;i++)lower.plane(0,7.082+i*.199,.057,.844,.011,0xb7996a)
    for(const s of [-1,1])g.plane(s*(width+1.028)/4,11.358,.009,(width-1.028)/2,4.022,lime,'plaster',2.82)
    g.plane(0,9.642,.007,1.028,.667,lime,'plaster',2.82)
    g.plane(0,12.745,.007,1.028,1.265,lime,'plaster',2.82)
    arch(g,0,9.986,1.028,11.596,.149,0x914029,null,'bell')
    lod(1)
    // Juntas radiales del ladrillo visto en el arco del campanario.
    for(let j=0;j<=29;j++){
      const t=j*Math.PI/29
      const p=(a,r)=>g.pt(r*Math.cos(a),11.596+r*Math.sin(a),.118)
      face([p(t-.007,.514),p(t+.007,.514),p(t+.007,.663),p(t-.007,.663)],0xc78660)
    }
    for(const s of [-1,1])for(let i=1;i<25;i++)
      g.plane(s*.588,9.986+i*.064,.119,.149,.008,0xc98867)
    lod(0)
    if(side===0||side===2){
      g.box(0,11.541,-.281,1.169,.169,.189,0x502e20)
      for(const s of [-1,1]){
        g.rod(s*.192,11.442,-.171,-s*.134,11.904,-.171,.029,0xa69783,5)
        g.rod(s*.134,11.904,-.171,0,11.982,-.171,.032,0xad9b88,5)
      }
      g.rod(-.191,11.463,-.171,.191,11.463,-.171,.032,0xc2b7a3,5)
      g.rod(0,10.469,-.287,0,10.56,-.287,.437,0x56391e,12,.426)
      g.rod(0,10.56,-.287,0,10.69,-.287,.417,0x8e6131,12,.288)
      g.rod(0,10.69,-.287,0,11.099,-.287,.288,0x775332,12,.206)
      g.rod(0,11.099,-.287,0,11.257,-.287,.207,0xb18a54,12,.108)
      g.rod(0,11.257,-.287,0,11.491,-.287,.073,iron)
      g.rod(0,10.336,-.287,0,10.476,-.287,.069,iron)
    }else{
      for(let j=-4;j<=4;j++)g.box(j*.111,10.961,-.068,.022,1.931,.024,iron)
      g.box(0,10.31,-.069,1.045,.036,.034,iron)
      g.box(0,11.489,-.069,1.045,.036,.034,iron)
    }
    for(let i=0;i<12;i++){
      const p=a=>[.514*Math.cos(a),11.596+.514*Math.sin(a)]
      const [u,h]=p(i*Math.PI/12),[U,H]=p((i+1)*Math.PI/12)
      face([g.pt(u,h,0),g.pt(U,H,0),g.pt(U,12.12,0),g.pt(u,12.12,0)],lime)
      face([g.pt(u,h,0),g.pt(U,H,0),g.pt(U,H,-.262),g.pt(u,h,-.262)],0x724332)
    }
    for(let j=0;j<5;j++)g.box((j-2)*(width-.38)/4,T-.18,.189,.132,.179,.479,0x613720)
    g.box(0,T-.127,.111,width+.472,.105,.32,0xc3ac8f)
  }
  lod(5)
  // Forged weather vane over the pyramid.
  f.rod(x,T+.789,v,x,T+2.271,v,.031,iron,6,.02)
  f.rod(x-.54,T+1.782,v,x+.54,T+1.782,v,.025,iron,6)
  lod(0)
  blob(...f.pt(x,T+1.069,v),.136,.16,.136,0x625441,1)
  for(let i=-3;i<=3;i++)f.rod(x+i*.138,T+1.746,v,x+i*.138,T+1.97,v,.037,iron,5,.009)
}



function nave(f,wall){
  piedra()
  const W=23.578,D=8.536,B=13.266,H=6.17,A=4.023
  const front=wall(W/2,0,0),rear=wall(W/2,-D,2),left=wall(0,-D/2,3),right=wall(W,-D/2,1)
  const aisle=wall(W/2,-B,2),aisleRight=wall(W,-(B+D)/2,1),aisleLeft=wall(0,-(B+D)/2,3)
  const tower=towerDoors.map(([v,...rest])=>[v+D/2,...rest]).reverse()
  const sideDoor=[-sacristy[1].v-(D+B)/2,.52,sacristy[1].steps[0].y,2.306]
  for(const [g,w,h,doors=[]] of [
    [front,W,H,[[doorCenter-W/2,1.05,.235,2.58]]],
    [rear,W,H,[[W/2-17.2,.7,.235,2.485]]],
    [left,D,H,tower],[right,D,H],[aisle,W,A],
    [aisleRight,B-D,A,[sideDoor]],[aisleLeft,B-D,A]
  ]){
    const ais=h===A
    lod(5)
    wallPanel(g,doors,w,ais?-1.822:-1.837,h,0,lime)
    wallPanel(g,doors,w,-1.66,h,.009,lime,2.847)
    const b=ais?.56:1.324,stoneBase=ais||g===left||g===right
    if(stoneBase)masonry(g,w,b,g===left?B-D:g===aisleRight?D:0,g!==aisleLeft&&g!==right,doors)
    else wallPanel(g,doors,w+.044,-1.5,b,.038,0xe6d6bf,1.935)
    lod(0)
    if(!ais){
      for(const s of [-1,1]){
        if(g===rear||g===left&&s<0||g===right&&s>0){
          // Sillares alternos con junta blanca en las dos esquinas traseras.
          for(let j=0;j<14;j++){
            const l=j%2?.334:.454
            g.plane(s*(w-l+.036)/2,b+.25+j*.324,.029,l,.293,0x917d64,'old',.82)
          }
        }else g.plane(s*(w-.421)/2,(h-1.36)/2,.017,.456,h+1.36,0xc0a891,'stone',2.401)
      }
      if(!stoneBase){
        lod(1)
        for(let j=0;j<7;j++){
          const y=b-.172-j*.209
          wallPanel(g,doors,w,y-.0045,y+.0045,.045,0xbca489)
        }
      }
    }
    // Los cercos de las puertas de calle interrumpen también las molduras.
    const opening=g===front?doorCenter-W/2:g===aisleRight?sideDoor[0]:
      g===aisleLeft?sacristy[0].v+(B+D)/2:null
    const gaps=opening===null?doors:[[opening,g===front?1.28:.65,0,h]]
    if(!ais)moulding(g,gaps,w+.124,b+.021,.041,.074,.08,0xebdccc)
    moulding(g,gaps,w+.146,b+.061,.063,.041,.092,trim)
    cornice(g,w,h,!ais)
  }
  lod(5)
  roof(f,-.347,W+.347,-D-.346,.346,H,1.763,oldTile,4.538,false,[[W/2,W/2,-D,0]])
  lod(5)
  roof(f,-.301,W+.301,-B-.311,-D+.015,A,1.313,0xb99377,2.77,true)
  // Narrow wrought iron grilles, fieldstone base and recessed sacristy door.
  for(let i=0;i<6;i++)arch(aisle,(i-2.5)*3.827,1.272,1.238,2.547,.155,0xbaaa92,0x35312d,'aisle')
  for(const entry of sacristy)sideEntrance(wall(entry.wall,entry.v,entry.sign<0?3:1),entry)
  aisle.rod(-W/2-.24,A-.045,.326,W/2+.24,A-.045,.326,.065,0x4a3e33,8)
  for(const x of [-W/2+.25,W/2-.25]){
    aisle.rod(x,A-.064,.326,x,A-.308,.106,.048,0x4e4136)
    aisle.rod(x,-1,.106,x,A-.308,.106,.048,0x4e4136)
    for(const y of [.34,1.9,3.54])aisle.rod(x,y,.106,x,y+.048,.106,.058,iron)
  }
  // Canalón y bajantes de la fachada de Zapateros.
  f.rod(-.21,6.097,.374,W+.21,6.097,.374,.076,0x714832,10)
  for(const u of [.705,22.731]){
    f.rod(u,6.083,.372,u,5.796,.114,.056,0x654130)
    f.rod(u,5.796,.114,u,-.032,.114,.057,0x654130)
    for(let i=0;i<4;i++)f.rod(u,1.024+i*1.468,.114,u,1.077+i*1.468,.114,.069,iron)
  }
  steeple(f,wall)
}

// La puerta de la avenida tiene seis gradas concéntricas de baldosa.
// En Correos el desnivel es menor y se salva con dos peldaños.
function sideEntrance(g,{steps,sign}){
  const west=sign<0,base=steps[0].y,w=west?1.265:1.04,H=2.234
  for(let i=0;i<steps.length;i++){
    const {depth,half,y}=steps[i],bottom=steps[i+1]?.y??(west?-1.127:-.647)
    const start=steps[i-1]?.depth??0
    g.box(0,(bottom+y-.026)/2,depth/2,2*half,y-bottom-.026,depth,0xece3d6)
    g.box(0,y-.013,depth/2,2*half+.021,.026,depth+.019,0x904933)
    lod(1)
    // Las baldosas de barro vuelven por ambos costados del escalón.
    const slab=(a,b,c,d,k)=>face([[a,c],[a,d],[b,d],[b,c]].map(([u,v])=>g.pt(u,y+.002,v)),
      tint(0xb37252,.87+.052*(k%5)),'plaster',[0,0,0,.57,.57,.57,.57,0])
    const n=Math.ceil(2*half/.31)
    for(let j=0;j<n;j++){
      const x=half*(2*j/n-1)
      slab(x+.003,x+2*half/n-.003,start+.003,depth-.003,i+j*3)
    }
    if(i>0)for(const s of [-1,1]){
      const m=Math.ceil(start/.31)
      for(let j=0;j<m;j++)slab(s*(steps[i-1].half+.012),s*(half-.003),
        j*start/m+.003,(j+1)*start/m-.003,i+j)
    }
    lod(0)
  }
  const mid=base+H/2
  if(west){
    // Hoja doble acristalada dentro del cerco blanco de la avenida.
    g.plane(0,mid,.046,w+.03,H,0x271f1a)
    g.plane(0,mid,.053,w,H-.046,0xe5d1b3,'glass')
    for(const s of [-1,1]){
      g.box(s*(w+.13)/2,mid,.095,.13,H,.19,lime)
      g.box(s*w/4,base+.216,.078,w/2-.038,.406,.041,0x694331)
      g.plane(s*w/4,base+.218,.104,w/2-.127,.286,0x633f2c,'wood')
    }
    g.box(0,base+H+.061,.095,w+.26,.122,.19,lime)
    for(let j=-4;j<=4;j++)g.box(w*j/8,mid,.091,j%4?.025:.063,H,.055,0x5c3b29)
    for(const h of [.427,1.78,H-.031])g.box(0,base+h,.108,w,.051,.035,0x5c3b29)
    g.box(.057,base+1.052,.129,.072,.191,.026,iron)
    g.rod(.057,base+1.074,.146,.204,base+1.074,.161,.016,0xa88c60)
    lod(1)
    // Timbre, placa roja y pequeña ménsula redonda a la derecha.
    g.box(-1.029,1.167,.047,.086,.129,.045,0xbbb2a5)
    g.rod(-1.029,1.168,.069,-1.029,1.168,.081,.017,iron,8)
    g.plane(-1.05,1.917,.036,.219,.299,0xa53929)
    g.plane(-1.05,2.012,.042,.19,.076,trim)
    g.plane(-1.05,1.902,.042,.114,.019,trim)
    g.rod(1.468,2.421,.032,1.468,2.421,.131,.071,0x524f4d,8)
    lod(0)
  }else{
    for(const s of [-1,1])g.box(s*(w+.1315)/2,mid,.056,.1315,H,.174,lime)
    g.box(0,base+H+.051,.056,w+.263,.102,.174,lime)
  }
}

function ironwork(pt,span){
  lod(1)
  const band=(x,y,r,X,Y,R)=>{
    face([pt(x,y-r),pt(X,Y-R),pt(X,Y+R),pt(x,y+r)],iron)
  }
  const ring=(x,y,r)=>{
    const p=(j,d)=>pt(x+d*Math.cos(j*Math.PI/5),y+d*Math.sin(j*Math.PI/5))
    for(let i=0;i<10;i++)face([p(i,r-.007),p(i+1,r-.007),p(i+1,r+.007),p(i,r+.007)],iron)
  }
  const m=span/2
  for(let j=0;j<12;j++)for(const h of [.099,.668])ring((j+.5)*span/12,h,.05)
  for(const side of [-1,1]){
    const u=m+side*span/12
    for(const h of [.207,.561]){
      band(m,h,.012,u,.383,.012)
      ring(m+side*.039,h,.037)
    }
    ring(u+side*.047,.383,.04)
  }
  ring(m,.383,.037)
  lod(0)
}

function parvis(scene,lamp,point,edge,footpath,datum){
  // The main gate opens by Zapateros. The second gap is on Calle Correos.
  const [[a,b],[c,d],[e,j]]=enclosure
  const centre=[10.81,4.76]
  // La pendiente del atrio tapaba el primer peldaño. Rodear su huella
  // y meter unos milímetros de baldosa bajo los bordes de la piedra.
  const l=[doorCenter-1.55,.718],r=[doorCenter+1.55,.718]
  const corners=[a,[-.06,-2.14],[0,0],l,r,j,e,d,c,b]
  // Triangulate the apron separately beside the return of the bell tower.
  function paving(a,b,c,n=8){
    const p=(u,v)=>{
      const x=a[0]+((b[0]-a[0])*u+(c[0]-a[0])*v)/n
      const z=a[1]+((b[1]-a[1])*u+(c[1]-a[1])*v)/n
      const pos=point(x,z,.053)
      if(Math.abs(x-doorCenter)<=1.551&&z<=.72)pos[1]=Math.min(pos[1],datum+.196)
      return [pos,x/2.791,z/2.791]
    }
    const slab=arr=>face(arr.map(t=>t[0]),0xd1c9b9,'rock',arr.flatMap(t=>t.slice(1)))
    for(let i=0;i<n;i++)for(let k=0;k<n-i;k++){
      const A=p(i,k),B=p(i+1,k),C=p(i,k+1)
      if(i+k===n-1)slab([A,B,C])
      else slab([A,B,p(i+1,k+1),C])
    }
  }
  lod(0)
  paving(corners[0],corners[1],corners[2],4)
  paving(corners[0],corners[2],b,4)
  for(let i=2;i<corners.length;i++)paving(centre,corners[i],corners[i+1]||corners[2])
  paving(corners[2],l,[l[0],0])
  paving(j,[r[0],0],r)
  // Whitewashed parapet with coping, including both returns at the gates.
  function parapet(A,B){
    const [x,z]=A,[X,Z]=B,L=Math.hypot(X-x,Z-z),dx=(X-x)/L,dz=(Z-z)/L
    const n=Math.ceil(L/1.18)
    edge(A,B,.157)
    for(let i=0;i<n;i++){
      const p=(t,q,h)=>point(x+(X-x)*t/n-q*dz,z+(Z-z)*t/n+q*dx,h)
      for(const [w,H,K,col] of [[.157,-.15,.783,lime],[.185,.783,.846,trim]]){
        for(const s of [-1,1]){
          face([p(i,w*s,H),p(i+1,w*s,H),p(i+1,w*s,K),p(i,w*s,K)],col,'plaster',[0,0,.8,0,.8,.67,0,.67])
          if((i===0&&s===-1)||(i===n-1&&s===1)){
            const end=s>0?n:0
            face([p(end,w,K),p(end,-w,K),p(end,-w,H),p(end,w,H)],col)
          }
        }
        face([p(i,w,K),p(i,-w,K),p(i+1,-w,K),p(i+1,w,K)],col)
      }
    }
  }
  for(const [A,B] of enclosure)parapet(A,B)
  churchPanels((points,stone)=>{
    if(stone)face(points,lime,'plaster',points.flatMap(([x,y,z])=>[(x+z)/2.51,y/2.09]))
    else face(points,iron)
  },terrainY,ironwork)
  for(const [u,v] of [b,c,d,e]){
    const [x,y,z]=point(u,v)
    const p=frame(x,y,z,.952,.306)
    p.box(0,.801,0,.42,1.688,.42,0x927c62)
    for(let i=0;i<4;i++){
      const dx=Math.cos(i*Math.PI/2+.319),dz=Math.sin(i*Math.PI/2+.319)
      frame(x,y,z,dx,dz).plane(0,.801,.214,.424,1.688,0xaa8764,'rock',1.19)
    }
    p.box(0,1.637,0,.467,.122,.467,sand)
    p.box(0,1.721,0,.412,.068,.412,0xa18b69)
    lamp(x,z,y,1.946,true)
    solid(x,z,.264)
  }
  footpath(a,b,.175,1.023,'curb',.073)
  footpath(b,c,0,1.023,'curb',.073)
  footpath(c,d,.185,1.023,'curb',.073)
  footpath(e,j,.185,1.002,'curb',.073)
  footpath(d,e,-.224,.971,'curb',.078)
  for(const [u,v,i,r] of [[7.056,4.384,17,2.627],[11.659,5.498,18,3.179],[17.182,4.009,19,2.339],[6.96,8.212,20,2.418]]){
    const [x,y,z]=point(u,v,.023),g=frame(x,y,z)
    g.box(0,.031,0,1.156,.136,1.156,0xbba68f)
    g.box(0,.105,0,1.019,.034,1.019,0x6a5139)
    plant(scene,x,y,z,r,i)
    solid(x,z,.176)
  }
}

export function buildChurch(h,lamp,scene){
  const [[x,z],[a,b]]=h.pts,L=Math.hypot(a-x,b-z),dx=(a-x)/L,dz=(b-z)/L
  const y=ground(x,z),f=frame(x,y,z,dx,dz)
  function wall(u,v,dir){
    const q=[[dx,dz],[dz,-dx],[-dx,-dz],[-dz,dx]][dir]
    return frame(...f.pt(u,0,v),...q)
  }
  const point=(u,v,H=0)=>{
    const [x,,z]=f.pt(u,0,v)
    return [x,terrainY(x,z)+H,z]
  }
  const post=(u,v,r)=>{
    const [x,,z]=f.pt(u,0,v)
    solid(x,z,r)
  }
  const edge=([x,z],[X,Z],r)=>{
    const count=Math.ceil(Math.hypot(X-x,Z-z)/(1.695*r))
    for(let i=0;i<=count;i++)post(x+(X-x)*i/count,z+(Z-z)*i/count,r)
  }
  const footpath=([u,v],[U,V],s,e,key,h)=>{
    const L=Math.hypot(U-u,V-v),n=Math.ceil(L/1.836),a=(U-u)/L,b=(V-v)/L
    const g=(i,k)=>point(u+a*i*L/n-b*k,v+b*i*L/n+a*k,h)
    const t=key==='curb'?2.4:2.16
    for(let i=0;i<n;i++){
      const j=i*L/n/t,k=(i+1)*L/n/t
      face([g(i,s),g(i,e),g(i+1,e),g(i+1,s)],0xe8dbc4,key,[j,0,j,(e-s)/t,k,(e-s)/t,k,0])
    }
  }
  nave(f,wall)
  entrance(f,lamp)
  // El contorno de nave y sacristía ya está en churchOutline.
  parvis(scene,lamp,point,edge,footpath,y)
  jardinIglesia(lamp)
  lod(0)
}

