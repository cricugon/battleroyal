import {BufferGeometry,Float32BufferAttribute,Uint8BufferAttribute,Mesh,MeshBasicMaterial,Color,DoubleSide,MathUtils} from 'three'
import {makeAvatar} from './online/avatarModel.js'
import {detailed} from './quality.js'
import {labels,colours,sign} from './superLabels.js'
import {behindTill} from './superHardware.js'

const {sin,cos,PI,atan2}=Math
const white=0xffffff,navy=0x293d6a,blue=0x1558ae,gold=0xf8c64b,steel=0xc6ced1,milk=0xf8f5e9,charcoal=0x28323b
const plain=71,metal=68,wood=69,glass=66
const color=new Color()

// Un lote para todos los muebles y embalajes y otro para los cristales y
// las sombras de contacto. La luz de los tubos queda pintada en los vértices.
export function shopFixtures(group,{map,uv}=labels(),name='Super M',lightAt){
 function batch(translucent){
  const vertices=[],colors=[],tex=[],indices=[]
  function face(points,paint,tag=plain,shade=1,opacity=1,projection){
   const [u,v,U,V]=uv[tag]
   const j=vertices.length/3
   color.setHex(paint)
   const {r,g,b}=color
   for(let i=0;i<points.length;i++){
    const [x,y,z]=points[i],light=255*(Array.isArray(shade)?shade[i]:shade)*(lightAt?lightAt(x,y,z):1)
    vertices.push(x,y,z)
    colors.push(Math.round(r*light),Math.round(g*light),Math.round(b*light),Math.round(opacity*255))
    if(i===2)indices.push(j,j+1,j+2)
    if(i===3)indices.push(j,j+2,j+3)
    if(projection)tex.push(u+projection[i][0]*(U-u),v+projection[i][1]*(V-v))
    else tex.push(i===1||i===2?U:u,i<2?V:v)
   }
  }
  function finish(){
   const geo=new BufferGeometry()
   geo.setAttribute('position',new Float32BufferAttribute(vertices,3))
   geo.setAttribute('color',new Uint8BufferAttribute(colors,4,true))
   geo.setAttribute('uv',new Float32BufferAttribute(tex,2))
   geo.setIndex(indices)
   const mat=new MeshBasicMaterial({map,vertexColors:true,transparent:translucent,depthWrite:!translucent,toneMapped:false})
   if(translucent){mat.side=DoubleSide;mat.forceSinglePass=true}
   const mesh=new Mesh(geo,mat)
   mesh.name=name+(translucent?' · cristalería':' · género')
   group.add(mesh)
  }
  return {face,finish}
 }
 const opaque=batch(false),clear=batch(true),face=opaque.face
 function frame(x,z,dir=0){
  const dx=cos(dir),dz=sin(dir)
  const pt=(a,b,c)=>[x+a*dx+c*dz,b,z-a*dz+c*dx]
  function card(a,b,c,w,h,paint,tag,shade=1){
   face([pt(a-w/2,b-h/2,c),pt(a+w/2,b-h/2,c),pt(a+w/2,b+h/2,c),pt(a-w/2,b+h/2,c)],paint,tag,shade)
  }
  // Piezas alargadas en el plano de la pared. El último parámetro permite
  // afilar la pieza hacia el extremo contrario sin mallas independientes.
  function bar(x,y,X,Y,z,w,c,end=w){
   const len=Math.hypot(X-x,Y-y),u=(y-Y)*.5/len,v=(X-x)*.5/len
   const corners=[[x-u*w,y-v*w],[X-u*end,Y-v*end],[X+u*end,Y+v*end],[x+u*w,y+v*w]]
   const front=corners.map(([a,b])=>pt(a,b,z))
   const back=corners.map(([a,b])=>pt(a,b,z-.022))
   face(front,c,plain,[.72,.79,1,.97])
   for(let j=0;j<4;j++){
    const k=(j+1)%4
    face([back[j],back[k],front[k],front[j]],c,plain,j===2?.76:.51)
   }
  }
  function pane(a,b,c,w,B,C,opacity=.39){
   clear.face([pt(a-w/2,b,c),pt(a+w/2,b,c),pt(a+w/2,B,C),pt(a-w/2,B,C)],white,glass,1,opacity)
  }
  function shadow(a,c,w,d,opacity=.68){
   clear.face([pt(a-w/2,.006,c+d/2),pt(a+w/2,.006,c+d/2),pt(a+w/2,.006,c-d/2),pt(a-w/2,.006,c-d/2)],white,67,1,opacity)
  }
  function downlight(a,c){
   for(const [y,r,paint] of [[2.939,.172,0xa0a5a9],[2.931,.148,0xe2e6ef],[2.925,.13,white]]){
    const edge=i=>pt(a+r*sin(i*PI/6),y,c+r*cos(i*PI/6))
    for(let i=1;i<11;i++)face([edge(0),edge(i+1),edge(i)],paint)
   }
  }
  function parcel(a,b,c,tag,angle){
   const Q=(u,v)=>pt(a+u*cos(angle)-v*sin(angle),b,c+v*cos(angle)+u*sin(angle))
   box(a,b-.036,c,.258,.066,.147,colours[tag][0])
   face([Q(-.142,.081),Q(.142,.081),Q(.142,-.081),Q(-.142,-.081)],white,tag,[.55,.93,1,.67])
  }
  function box(a,b,c,w,h,d,paint,tag=plain,shade=1,closed=true){
   const l=a-w/2,r=a+w/2,t=b+h/2,m=b-h/2,f=c+d/2,k=c-d/2
   const A=pt(l,m,f),B=pt(r,m,f),C=pt(r,t,f),D=pt(l,t,f)
   const E=pt(l,m,k),F=pt(r,m,k),G=pt(r,t,k),H=pt(l,t,k)
   face([A,B,C,D],paint,tag,[.68*shade,.69*shade,.94*shade,.98*shade])
   face([D,C,G,H],paint,tag===wood?wood:plain,[shade,shade,.7*shade,.7*shade])
   face([E,A,D,H],paint,plain,.67*shade)
   face([B,F,G,C],paint,plain,.53*shade)
   if(closed){
    face([F,E,H,G],paint,plain,.78*shade)
    face([E,F,B,A],paint,plain,paint===white?1:.41*shade)
   }
  }
  // Botellas, piezas de embutido, tarros y lonchas. Perfil por alturas,
  // radios y desplazamiento del centro para el jamón colgado por la pezuña.
  function round(a,b,c,rx,rz,rings,top=plain,n=8,display=false,stripe){
   const [level,,paint,offset=0]=rings.at(-1)
   const point=(ring,i)=>{
    const angle=(i-.5)*2*PI/n
    return pt(a+rx*ring[1]*sin(angle)+(ring[3]||0),b+ring[0],c+rz*ring[1]*cos(angle))
   }
   for(let i=0;i<n;i++){
    const side=cos(i*2*PI/n)
    // Las botellas y las latas exponen tres caras y la tapa, las otras
    // quedan contra la segunda fila. Los productos sueltos sí giran 360°.
    if(!display||side>-.1)for(let k=1;k<rings.length;k++){
     const u=rings[k-1],v=rings[k]
     const light=.63+.33*cos(i*2*PI/n+.66)
     face([point(u,i),point(u,i+1),point(v,i+1),point(v,i)],stripe&&i%2?stripe:u[2],plain,[.76*light,.76*light,light,light])
    }
    if(display){
     if(i>0&&i<n-1)face([point(rings.at(-1),0),point(rings.at(-1),i),point(rings.at(-1),i+1)],paint,top)
    }else face([point(rings.at(-1),i),point(rings.at(-1),i+1),pt(a+offset,b+level,c)],paint,top)
   }
  }
  function product(a,b,c,w,h,d,id,shade){
   const [tint,cap]=colours[id]
   if(id>=40&&id<56||id>=56&&id%2){
    const wine=id>=45&&id<=51
    const radius=w*.48,y=wine?.64:.76
    const bottle=id===44?0x9cdadd:wine?0x425231:id<42?0x5d2920:id===43?0xf9a823:tint
    round(a,b,c,radius,radius,[[0,1,bottle],[h*y,1,bottle],[h*.92,.42,cap],[h,.42,cap]],plain,detailed?5:4,true)
    card(a,b+h*.38,c+radius*.85,w*.86,h*(wine?.36:.52),white,id,shade)
    return
   }
   if(id>=16&&id<24||id>=36&&id<40){
    const r=w*.49
    round(a,b,c,r,r,[[0,1,tint],[h*.92,1,steel],[h,1,steel]],metal,detailed?5:4,true)
    card(a,b+h*.46,c+r*.85,w*.88,h*.9,white,id,shade)
    return
   }
   const bag=id>=24&&id<32
   if(bag){
    const L=a-w/2,R=a+w/2,F=c+d/2,B=c-d/2
    const A=pt(L,b,F),U=pt(R,b,F),V=pt(L,b+h,c),Q=pt(R,b+h,c)
    face([A,U,Q,V],white,id,[.55,shade,shade,.86])
    face([pt(L,b,B),A,V],tint,plain,.57)
    face([U,pt(R,b,B),Q],tint,plain,.76)
   }else{
    const A=pt(a-w/2,b,c+d/2),B=pt(a+w/2,b,c+d/2)
    const C=pt(a+w/2,b+h,c+d/2),D=pt(a-w/2,b+h,c+d/2)
    const G=pt(a+w/2,b+h,c-d/2),H=pt(a-w/2,b+h,c-d/2)
    face([A,B,C,D],white,id,[shade*.59,shade*.66,shade,shade])
    face([D,C,G,H],tint,plain,[shade,shade,.42,.42])
    face([pt(a-w/2,b,c-d/2),A,D,H],tint,plain,.56)
    face([B,pt(a+w/2,b,c-d/2),G,C],tint,plain,.34)
   }
  }
  function slice(a,b,c,tag){
   const corners=[],skin=[]
   for(let k=0;k<8;k++){
    const dx=sin(k*PI/4),dz=cos(k*PI/4)
    corners.push(pt(a+dx*.101,b,c+dz*.128));skin.push([.5+dx*.5,.5+dz*.5])
   }
   for(let j=1;j<7;j++)face([corners[0],corners[j],corners[j+1]],white,tag,.97,1,[skin[0],skin[j],skin[j+1]])
  }
  return {card,box,product,shadow,round,pane,slice,downlight,parcel,bar}
 }
 return {frame,finish(){opaque.finish();clear.finish()}}
}

function stock(f,w,h,d,rows,ice=false){
 const {box,card,product}=f
 const pitch=(h-.16)/rows.length
 box(0,.084,-d*.52,w,.15,d*.92,charcoal)
 box(0,h/2,-d+.019,w,h,.036,0xece6d5)
 for(let row=0;row<rows.length;row++){
  const start=rows[row],y=.16+pitch*row
  card(0,y+pitch/2,-d+.04,w,pitch,ice?0xccf4ff:milk,65)
  box(0,y-.018,-d/2,w,.036,d,ice?steel:milk)
  box(0,y-.024,.009,w,.049,.016,ice?charcoal:blue)
  const partitions=Math.round(w/(ice?.56:.71))
  const span=w/partitions
  for(let i=0;i<partitions;i++){
   const id=start+(i+row)%4
   const left=-w/2+i*span
   const bottle=id>=40&&id<56,can=id>=16&&id<24||id>=36&&id<40
   const group=can||bottle?(detailed?.11:.14):id>=32?.113:.156
   const count=Math.floor(span/group+.28)
   const pack=span/count
   const height=Math.min(pitch-.023,can?.141:bottle?.29:(id>=24&&id<32?.24:.217)+.025*Math.cos(i+row*2))
   const depth=Math.min(d-.09,can||bottle?pack:.165)
   const stack=can&&pitch>.315?2:1
   // El relleno al fondo solo necesita un canto oscuro tras la fila delantera.
   box(left+span/2,y+height*stack*.42,-(d+depth)*.5,span-.04,height*stack*.84,d-depth-.04,colours[id][0],plain,.56,false)
   for(let j=0;j<count;j++){
    const x=left+(j+.5)*pack
    const inset=.015+.013*(1+sin(j*3.47+i*3.9))
    const z=-depth/2-inset-((i*3+j+row)%13===8?.063:0)
    for(let k=0;k<stack;k++)product(x,y+height*k,z,pack*.922,height,depth,id,.88+.1*cos(j+i*2))
   }
   card(left+span/2,y-.023,.019,.089,.056,white,sign.price+(row*7+id*3+i)%32)
  }
 }
 for(const s of [-1,1])box(s*(w/2-.012),h/2,-d+.038,.032,h,.063,steel)
}

function aisle(frame){
 const x=3.03,wide=3.12,h=1.69
 stock(frame(x-.39,-4.04,-PI/2),wide,h,.39,[0,24,4,0,8])
 stock(frame(x+.39,-4.04,PI/2),wide,h,.39,[8,28,16,20,8])
 const f=frame(x,-4.04)
 f.shadow(0,0,1.58,6.45)
 f.box(0,h,0,.76,.045,wide,steel)
 const head=frame(x,-1.96)
 // Cabecera de conservas con tarros de aceitunas llenos hasta la tapa.
 head.box(0,.85,-.474,.775,1.70,.052,white)
 head.box(0,.065,-.25,.78,.13,.475,charcoal)
 for(let row=0;row<5;row++){
  const y=.16+row*.303
  head.box(0,y-.02,-.25,.78,.044,.5,white)
  head.box(0,y-.022,0,.78,.049,.014,blue)
  for(let i=0;i<5;i++){
   const a=(i-2)*.148
   if(row===0||row===3){
    head.product(a,y,-.132,.134,.233,.22,24+i%4,1)
   }else{
    const tint=row===4?0x9e8d42:row===2?0xa9a23c:0x708639
    for(const z of [-.272,-.089])head.round(a,y,z,.071,.071,
     [[0,.89,tint],[.024,1,tint],[.177,1,0xc0ad58],[.206,.85,gold],[.228,.86,gold]],plain,6,true)
    head.card(a,y+.096,-.024,.112,.094,white,22)
   }
  }
  head.card(0,y-.023,.01,.095,.059,white,sign.price+row)
 }
 head.box(0,1.664,-.25,.78,.036,.5,white)
 head.card(0,1.666,.004,.78,.041,blue)
 head.card(0,1.652,.008,.258,.082,white,sign.deal)
 // Rejilla trasera con bolsas colgadas y pequeños lotes textiles plegados.
 const end=frame(x,-5.61,PI)
 end.box(0,.84,-.032,.78,1.68,.041,white)
 for(let i=0;i<=15;i++){
  end.box((i-7.5)*.05,1.04,-.006,.005,1.29,.009,steel)
  end.box(0,1.638-i*.08,-.003,.75,.005,.009,steel)
 }
 for(let i=0;i<3;i++){
  for(let k=0;k<4;k++)end.product((i-1)*.225,1.344-k*.206,.048,.193,.242,.077,24+(i+k%2)%8,1)
 }
 for(let k=0;k<6;k++)for(const s of [-1,1])end.box(.175*s,.153+k*.048,.02,.319,.048,.17,[0x97c6e8,milk,0xee9395][k%3])
 end.box(0,.091,.022,.78,.06,.192,blue)
}

function freezers(frame){
 for(const [index,z] of [-2.874,-4.721].entries()){
  const f=frame(5.04,z)
  f.shadow(0,0,1.53,2.84)
  f.box(0,.083,0,.706,.164,1.76,charcoal)
  f.box(0,.367,0,.768,.497,1.83,white)
  for(const s of [-1,1]){
   f.box(.352*s,.754,0,.064,.369,1.83,white)
   f.box(0,.756,.881*s,.707,.376,.064,white)
   f.box(.361*s,.954,0,.061,.041,1.832,steel)
   f.box(0,.954,.881*s,.721,.042,.065,steel)
   f.box(0,.954,.038*s,.672,.037,.026,steel)
   f.box(.231*s,.981,.06*s,.122,.034,.033,0x69757a)
   // Dos hojas de vidrio en sus carriles dejan ver las bolsas.
   f.pane(0,.935,.441*s+.422,.65,.935,.441*s-.422,.62)
   f.box(.309*s,.858,0,.02,.023,1.69,steel)
  }
  for(let i=0;i<5;i++){
   const c=-.836+i*.418
   f.box(0,.857,c,.62,.021,.022,steel)
   for(let j=0;j<12;j++)f.box((j-5.5)*.05,.74,c,.006,.22,.006,steel)
   if(i===4)break
   for(const s of [-1,1])for(let k=0;k<2;k++){
    const u=i*3+index+k+(s===1?1:0)
    f.parcel(s*.147,.783+.05*cos(u*1.22),c+.099+k*.203,12+u%4,.073*sin(u))
   }
  }
  f.card(0,.717,.918,.57,.166,white,sign.frozen)
  f.card(.197,.291,.918,.247,.111,white,sign.grill)
  const list=frame(5.04,z+.41,-PI/2)
  list.box(0,.957,0,.045,.099,.034,0x848786)
  list.box(0,.949,0,.414,.028,.049,steel)
  list.box(0,1.296,0,.414,.66,.019,steel)
  list.card(0,1.30,.012,.397,.636,white,sign.list)
  frame(5.04,z+.41,PI/2).card(0,1.3,.012,.397,.636,white,sign.list)
 }
}
function chiller(f,width,rows,label){
 const {box,card,pane,shadow}=f,h=2.06
 shadow(0,-.17,width*1.72,1.18)
 stock(f,width,h,.63,rows,true)
 const count=Math.round(width/.82)
 const step=width/count
 for(let i=0;i<=count;i++){
  const x=i*step-width/2
  box(x,1.078,.031,.048,1.91,.068,charcoal)
  if(i===count)break
  box(x+.029,1.1,.017,.022,1.805,.013,white)
  box(x+.071,1.135,.078,.024,.507,.035,0x646e77)
  for(const s of [-1,1])box(x+.071,1.135+s*.25,.066,.023,.021,.045,charcoal)
  pane(x+step/2,.165,.044,step-.04,h,.044,.46)
 }
 for(const y of [.07,2.073])box(0,y,-.273,width,.148,.68,0x353d45,metal)
 for(const s of [-1,1])box(s*(width/2-.022),1.146,-.286,.049,2.29,.715,charcoal)
 box(0,2.244,-.289,width,.263,.69,milk)
 card(0,2.244,.063,width-.06,.24,navy)
 card(0,2.244,.065,.887,.234,white,label)
 for(const s of [-1,1]){
  card(s*(width/4+.225),2.244,.065,width/2-.53,.005,gold)
  card(s*width*.256,.071,.074,width*.443,.112,white,sign.grill)
 }
}

function coldWall(frame){
 const ranges=[[40,44,40,44,40],[32,36,32,36,32],[36,32,36,32,36]]
 for(let i=0;i<3;i++){
  const f=frame(6.655,-1.421-2.505*i,-PI/2)
  chiller(f,2.495,ranges[i],[sign.drinks,sign.dairy,sign.fresh][i])
 }
 const f=frame(4.04,-7.03)
 stock(f,4.98,2.10,.623,[56,52,56,52,56])
 f.shadow(0,-.09,7.55,1.44)
 for(let i=0;i<2;i++){
  f.box(-1.25+i*2.5,2.204,-.285,2.5,.235,.651,navy)
  f.card(-1.25+i*2.5,2.205,.046,.844,.221,white,i?sign.clean:sign.home)
 }
}

function produce(frame){
 const f=frame(3.88,-.601,PI)
 f.shadow(0,-.05,9,.97)
 f.box(0,.363,-.213,5.34,.726,.421,0x745337,wood)
 const citrus=[0xe28921,0xce4028,0x8db941,0xecc536,0x9b2330,0xebb562,0x7d9852,0xbc432a]
 for(let i=0;i<8;i++){
  const a=-2.318+i*.663
  f.box(a,.705,-.205,.65,.165,.393,0xab7747,wood)
  f.box(a,.773,-.205,.605,.083,.32,0x53392a)
  f.box(a,.529,.005,.483,.107,.026,0x8e5732,wood)
  f.card(a,.712,.008,.112,.066,white,sign.price+i)
  for(let j=0;j<14;j++){
   const h=.077+sin(j*3.93)*.01
   f.round(a-.245+j%7*.081,.777,-.117-Math.floor(j/7)*.154,.047,.05,
    [[0,.77,citrus[i]],[h*.54,1,citrus[i]],[h,.72,citrus[i]],[h+.014,.16,0x704428]],plain,detailed?6:4,true)
  }
 }
}

// Enfrente del lateral del mostrador queda el acceso de servicio.
// La hoja permanece cerrada, independiente de las correderas de la calle.
function serviceDoor({box,card,shadow}){
 const frame=0x5c635f,enamel=0xe0e2d5
 shadow(0,0,1.28,.45)
 box(0,1.062,.019,.898,2.124,.036,frame)
 box(0,1.039,.032,.811,2.053,.03,0x243232)
 box(0,1.042,.044,.798,2.024,.018,enamel)
 for(const s of [-1,1])box(s*.424,1.044,.05,.046,2.088,.04,steel,metal)
 box(0,2.092,.05,.898,.053,.04,steel,metal)
 box(0,.15,.055,.786,.23,.006,steel,metal)
 for(const x of [-.36,.36])for(const y of [.052,.247])card(x,y,.059,.009,.009,frame)
 for(const y of [.32,1.83])box(-.401,y,.068,.017,.114,.019,frame,metal)
 box(0,1.59,.056,.445,.152,.013,frame)
 card(0,1.59,.063,.428,.14,white,sign.private)
 // Escudo de la cerradura, bocallave y manilla de aluminio.
 box(.332,.974,.065,.06,.203,.023,frame,metal)
 card(.332,.933,.078,.013,.028,charcoal)
 box(.332,1.037,.091,.028,.03,.042,steel)
 box(.275,1.037,.115,.145,.024,.024,white,metal)
}

function bananas({round},a,b,c){
 for(let j=0;j<2;j++)for(let i=0;i<3;i++){
  const x=a+(i-1)*.195,y=b+.005*j+.005*sin(i*12+j*4)
  for(let k=-2;k<=2;k++){
   const z=c-.067-.162*j+.012*cos(k)
   const tint=[0xf1ba16,0xffdb29,0xffeb50,0xffca18,0xf5c11a][k+2]
   // Cinco plátanos se curvan hacia el mismo tallo.
   round(x,y+j*.18,z,.02,.031,[[0,.44,0x635125,k*.039],[.014,.73,tint,k*.039],
    [.065,1,tint,k*.029],[.118,.92,tint,k*.017],[.145,.53,0x739331,k*.006],
    [.164,.45,0x665024,k*.005]],plain,5,true)
  }
 }
}

function fruitStand(f){
 const {box,card,bar,shadow,round}=f
 const green=0x205339,pine=0xe8ba77
 shadow(0,-.12,4.35,1.09)
 box(0,1.06,-.507,2.73,2.12,.063,0x51432b,wood)
 box(0,.151,-.248,2.71,.295,.46,green)
 for(const s of [-1,1]){
  box(s*1.345,1.086,-.365,.044,2.17,.314,green)
  card(s*.898,2.155,-.028,.64,.21,white,sign.orchard)
 }
 box(0,2.155,-.253,2.74,.277,.44,green)
 card(0,2.155,-.028,1.035,.25,white,sign.fruit)
 for(const y of [2.023,2.287])box(0,y,-.031,2.74,.015,.022,gold)
 box(0,2.004,-.11,2.61,.022,.038,0xfffadc)
 // Color, número de piezas por fila, filas y altura relativa de cada variedad.
 const stock=[
  [0x498238,3,2,1.02],[0xc5c469,3,2,1.18],[0xf39134,5,3,1.24],[0x527528,5,3,1.36],
  [0xc6cf3a,6,4,1.34],[0xd02926,6,4,.93],[0xff8011,6,4,1],[0x87386f,7,4,1.07],
  null,[0x97ce31,6,4,.95],[0xffdf24,6,4,1.13],[0xfa885a,6,4,1]
 ]
 for(let id=0;id<stock.length;id++){
  const row=Math.floor(id/4),x=(id%4-1.5)*.656,y=.294+row*.568,z=-.023-row*.034
  // Cajas de listones escalonados, inclinadas hacia el pasillo.
  const [base,n,rows,aspect]=stock[id]||[0,0,2,0]
  const rise=rows===4?.098:rows===3?.129:.18,run=.39/rows
  for(let k=0;k<rows;k++)box(x,y+.015+k*rise,z-(k+.5)*run,.649,.177,run+.002,0x674529,wood)
  for(const s of [-1,1]){
   const edge=x+s*.309
   for(let j=0;j<4;j++)box(edge,y+.115+j*.109,z-.064-j*.097,.022,.17,.121,pine,wood)
   box(edge,y+.067,z-.039,.026,.148,.073,pine,wood)
  }
  for(const h of [.027,.098])box(x,y+h,z,.645,.056,.027,pine,wood)
  box(x,y+.05,z+.014,.21,.115,.012,0xaa7137,wood)
  card(x,y+.05,z+.021,.193,.097,white,sign.fruitPrice+id)
  if(id===8){bananas(f,x,y+.104,z);continue}
  const step=.592/n
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
   const phase=sin(i*36+j*52+id*3)
   const a=x+(i-(n-1)*.5)*step+phase*.006
   const b=y+.104+j*rise
   const depth=z-(j+.51)*run+.007*cos(i+id+j*17)
   const r=step*(.524+.035*phase),h=r*aspect
   const paint=phase>.42?base+0x000901:phase<-.4?base-0x0c0705:base
   const pear=id===4||id===3
   round(a,b,depth,r,r,[[0,.46,paint],[.71*h,1,paint],[1.41*h,pear?.71:.95,paint],
    [1.85*h,pear?.42:.62,paint],[2*h,.18,0x604922]],plain,id===0?12:detailed?7:5,true,id===0?0x26532c:null)
   if(id>1&&(i+j)%3===0){
    bar(a,b+2*h-.004,a+.006,b+2*h+.02,depth,.006,0x685028)
    bar(a+.003,b+2*h+.011,a-.034,b+2*h+.033,depth,.019,0x4c8c20,.002)
   }
  }
 }
}

function curedMeats(f){
 const {box,round,card}=f
 box(0,.435,-.193,4.17,.862,.512,milk)
 box(0,.88,-.218,4.18,.076,.578,steel,metal)
 box(0,1.526,-.433,4.15,1.255,.02,0xc99972,wood)
 box(0,2.149,-.18,4.145,.044,.454,charcoal)
 box(0,2.117,-.002,4.141,.023,.059,white)
 box(0,2.418,-.382,4.128,.311,.105,0x92362d)
 card(0,2.418,-.324,1.55,.291,white,sign.deli)
 for(const s of [-1,1])card(s*1.41,2.418,-.324,1.06,.012,gold)
 // Situar las tres piezas a la derecha del tendero deja la vista libre
 // desde la puerta, sin taparlas con el expositor en ángulo de la esquina.
 for(let i=0;i<3;i++){
  const x=-.469+i*.345,y=2.111
  box(x+.03,y-.05,-.16,.016,.168,.014,charcoal)
  const brown=i%2?0xa25826:0x83371b
  round(x,1.21+sin(i*3)*.047,-.16,.14,.12,
   [[0,.38,brown,-.036],[.082,.85,brown,-.034],[.24,1,0xc67b39,-.011],[.38,.96,brown,.002],
    [.57,.53,0xab5b29,.06],[.72,.29,0x623620,.067],[.76,.295,0xcd3830,.058],[.79,.27,0x4c3021,.047],[.842,.222,0x573021,.03]],plain,10)
  card(x,1.503+sin(i*3)*.047,-.039,.109,.083,white,sign.logo)
 }
 for(let i=0;i<17;i++){
  const a=i<7?-1.63+i*.154:.557+(i-7)*.154
  const h=1.48+.165*sin(i*4.12+.92)
  box(a,2.00,-.134,.009,.251,.009,charcoal)
  const hue=[0x8d3623,0xba6046,0xc18356,0x79381e][i%4]
  round(a,h,-.14,.051,.056,[[0,.46,hue],[.04,1,hue],[1.84-h,1,hue],[1.93-h,.225,hue]],plain,6)
  card(a,1.765,-.082,.08,.048,white,sign.logo)
 }
 for(let i=0;i<16;i++){
  const x=1.79-i*.233
  if(i>=11){
   f.product(x,.919,-.151,.118,.254,.169,48+i%4,1)
   continue
  }
  for(let k=0;k<2;k++){
   const col=(i+k)%2?0xdcab54:0xbb6035
   round(x,.924+k*.088,-.13,.118,.123,[[0,1,col],[.088,1,0xf5c976]],plain,7)
  }
 }
}

function showcase(f){
 const {box,card,pane,round,shadow}=f
 const w=2.71
 shadow(0,-.21,4.38,1.52)
 box(0,.26,-.471,w,.52,.925,0x1f3761)
 box(0,.061,-.448,w-.09,.118,.865,charcoal)
 box(0,.266,-.021,w,.281,.088,navy)
 box(0,.437,-.021,w,.038,.06,steel)
 card(0,.267,.026,.566,.195,white,sign.logo)
 for(const s of [-1,1])card(s*.868,.261,.027,.825,.147,white,sign.grill)
 // Vitrina curva en tres paños y un plano superior, con sus cantoneras.
 let y=.52,z=.002
 for(const [Y,Z] of [[.782,-.014],[1.023,-.1],[1.129,-.222],[1.158,-.715]]){
  pane(0,y,z,w,Y,Z,.46)
  for(const s of [-1,1]){
   const x=s*(w/2-.015)
   box(x,(y+Y)/2,(z+Z)/2,.022,Y-y+.022,Math.abs(z-Z)+.016,steel)
  }
  y=Y;z=Z
 }
 box(0,1.129,-.222,w,.039,.037,steel)
 box(0,1.158,-.715,w,.035,.038,steel)
 box(0,.75,-.849,w,.44,.177,0x686967,metal)
 box(0,.994,-.816,w,.062,.28,milk)
 box(0,.96,-.673,w,.039,.033,0xffefbf)
 // Repisa superior con envases y tarrinas de queso fresco.
 box(0,.879,-.548,w,.023,.274,steel,metal)
 for(let k=0;k<14;k++){
  const a=-1.2+k*.184
  const lid=[blue,0xa12d2d,0x318767,navy][k%4]
  round(a,.901,-.532,.078,.073,[[0,.82,milk],[.077,1,lid],[.092,1,milk]],plain,8)
  card(a,.94,-.46,.092,.049,white,32+k%4)
 }
 for(let i=0;i<6;i++)for(let row=0;row<2;row++){
  const x=(i-2.5)*.443,z=-.194-.339*row,t=.565+.135*row
  box(x,t-.04,z,.425,.076,.326,steel,metal)
  box(x,t-.003,z,.39,.025,.291,0xedece3)
  const id=row?[1,0,3,2,4,4][i]:[0,2,3,1,3,4][i]
  const side=[0x8a2a19,0xcf755a,0x91331d,0xc83832,0xd79842][id]
  if(i===5){
   for(let j=0;j<2;j++){
    box(x-.068+j*.141,t+.038,z,.13,.076,.236,0xffcf5a,64)
    card(x-.068+j*.141,t+.039,z+.119,.088,.051,white,39)
   }
  }else if(!row&&i===0){
   for(let k=0;k<5;k++)round(x+(k-2)*.074,t,z,.032,.128,
    [[0,.94,side],[.024,1.12,side],[.049,.71,side],[.058,.44,side]],60+id)
  }else if(!row&&i===4){
   for(let k=0;k<4;k++)round(x-.095+k%2*.191,t,z-.066+Math.floor(k/2)*.137,.086,.061,
    [[0,.96,side],[.039,1,side],[.053,.94,milk]],60+id,10)
  }else if(row){
   for(let k=0;k<3;k++)round(x+(k-1)*.12,t,z,.068,.071,[[0,1,side],[.105+sin(k*3)*.022,1,milk]],60+id)
  }else{
   for(let k=0;k<5;k++){
    const dx=x+(k-2)*.055
    const h=t+.034+k*.014
    box(dx,h,z,.143,.044,.224,side,60+id)
    f.slice(dx,h+.026,z,60+id)
   }
  }
  card(x,t+.037,z+.154,.097,.06,white,sign.price+4*i+row)
 }
}

function checkout(f){
 const {box,card,shadow}=f
 shadow(0,-.265,2.5,1.52)
 for(const s of [-1,1]){
  box(s*.677,.448,-.134,.091,.886,.093,0x7b4b2d,wood)
  box(s*.677,.448,-.836,.091,.886,.093,0x7b4b2d,wood)
 }
 box(0,.632,-.262,1.303,.442,.052,0xb47642,wood)
 box(0,.897,-.544,1.54,.102,1.086,0xe0b573,wood)
 box(0,.862,-.018,1.515,.025,.023,navy)
 card(.16,.654,-.232,.482,.194,white,sign.logo)
 // Cajón de efectivo, visor orientado al cliente, datáfono y tickets.
 box(.014,1.014,-.461,.479,.132,.467,charcoal)
 box(.014,1.162,-.39,.043,.201,.037,charcoal)
 box(.014,1.25,-.36,.385,.177,.065,0x22262e)
 card(.014,1.25,-.324,.335,.106,white,sign.register)
 box(.248,.987,-.117,.097,.077,.136,charcoal)
 box(.248,1.027,-.143,.087,.007,.072,0x9cdde6)
 for(let j=0;j<4;j++)for(let i=0;i<3;i++)box(.248+(i-1)*.024,1.027,-.096+.012*j,.017,.01,.009,j===3?[0xcf3732,gold,0x46ac57][i]:milk)
 box(.018,.974,-.116,.123,.051,.11,milk)
 // Balanza al lado de la unión entre el mármol y la madera.
 box(.599,1.005,-.385,.27,.11,.364,steel,metal)
 card(.599,1.005,-.201,.24,.079,white,sign.scale)
 box(.599,1.081,-.385,.315,.044,.389,milk,metal)
}
function lamps(frame){
 const {downlight}=frame(0,0)
 for(const x of [-1.6,.81,3.8,5.83])for(const z of [-1.48,-4,-6.27])downlight(x,z)
}

function merchant(actor,t,x,z,talking){
 const {pose,joints:b}=actor.userData
 const look=MathUtils.clamp(atan2(x-actor.position.x,z-actor.position.z),-1.21,1.21)
 const beat=talking?sin(t*5.2):0
 actor.rotation.y=.16*look
 pose(0,0,0,{player:true,time:t,speed:0})
 b.Spine.rotateX(.086+.012*beat)
 b.Spine2.rotateY(.16*look)
 b.Head.rotateY(.66*look+.043*sin(1.37*t))
 b.Head.rotateX(-.05+.053*beat+.024*cos(2*t))
 for(const s of [-1,1]){
  const side=s<0?'R':'L'
  b[side+'_UpperArm'].rotateX(-.5-.06*beat)
  b[side+'_Forearm'].rotateX(s<0?-.57-.13*beat:-1.04-.18*beat+.056*sin(2*t))
  b[side+'_Forearm'].rotateZ(.071*s)
  b[side+'_Hand'].rotateX(.018+.157*beat)
  b[side+'MouthCorner'].position.y+=.003+(talking?.004*sin(t*24):0)
 }
}

export function createSuperDecor(group){
 const {frame,finish}=shopFixtures(group)
 lamps(frame)
 fruitStand(frame(-2.2,-1.56,PI/2))
 serviceDoor(frame(-2.75,-3.40,PI/2))
 behindTill(frame)
 produce(frame)
 coldWall(frame)
 aisle(frame)
 freezers(frame)
 curedMeats(frame(-.62,-6.06))
 checkout(frame(-1.975,-3.891))
 showcase(frame(.156,-3.891))
 finish()
 let actor
 return (t,x,z,talking=false)=>{
  if(!actor){
   actor=makeAvatar({body:0,skin:1,hair:2,hairColor:1,outfit:'tendero',glasses:0,hat:0})
   actor.name='Tendero'
   actor.position.set(-1.253,.017,-5.145)
   actor.children[0].castShadow=false
   group.add(actor)
  }
  merchant(actor,t,x,z,talking)
 }
}
