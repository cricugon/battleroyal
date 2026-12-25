// Bar Nuevo, cadastral parcel 3904201WH7930S. The large single OSM outline
// contains a two-storey corner, lower wings, and an open service courtyard.
import earcut from 'earcut'
import {FrontSide} from 'three'
import {houses,meshHeight,solid,prng} from './world.js'
import {frame,face,chunk,lod,addTex,blob,tint,tube,materials} from './geometry.js'
import {barShell,alero,cornisa,esquinaAnexo} from './shared/barShell.js'
import {barWalkY} from './shared/barWalk.js'
import {barFloor,barDoorOffset,barWindows,sill,windowWidth,windowHeight,barFrontPanels} from './shared/barNuevo.js'
import {reveal} from './exteriors.js'
import {shade} from './surfaces.js'
import {plant} from './foliage.js'

const cream=0xf6e7c9,trim=0xffefcf,iron=0x302b28,wood=0x68422d
const r=prng(282)
function segment(a,b){
  const u=b[0]-a[0],v=b[1]-a[1],L=Math.hypot(u,v)
  const f=frame(a[0],0,a[1],u/L,v/L)
  const base=(t,d=0)=>{
    const [x,,z]=f.pt(t,0,d)
    return meshHeight(x,z)
  }
  return {...f,L,base}
}
function surfaces(){
  // Trazo propio para que las letras exentas conserven la forma en móvil.
  addTex('barNuevo',1024,256,(g,w,h)=>{
    g.scale(w/600,h/150)
    const letras=new Path2D(`
      M32 16 Q21 63 26 132 M13 22 C80 23 101 49 29 66 C108 56 94 99 15 118
      M126 78 C104 58 71 103 91 113 Q107 122 131 76 Q120 135 158 103
      M156 70 L166 120 Q168 75 198 65
      M236 117 Q240 51 254 26 Q278 109 301 125 Q293 72 319 13
      M325 72 Q308 152 362 77 Q356 116 375 109 L397 98
      M393 98 C443 82 418 56 395 85 C367 121 433 127 448 89
      M444 73 L466 123 Q486 58 513 28
      M542 78 C519 64 490 109 510 118 C534 130 557 82 532 74 Q552 92 575 73`)
    g.strokeStyle='#fff';g.lineWidth=11;g.lineJoin='round'
    g.stroke(letras)
  })
  materials.barNuevo.alphaTest=.28
  addTex('barPanels',256,384,(g,w,h)=>{
    const color=g.createLinearGradient(0,0,w,h)
    color.addColorStop(0,'#243444');color.addColorStop(.52,'#465567');color.addColorStop(1,'#202e3a')
    g.fillStyle=color;g.fillRect(0,0,w,h)
    g.lineWidth=1.6;g.strokeStyle='#a5afb7'
    for(let i=0;i<8;i++)for(let j=0;j<12;j++)g.strokeRect(i*32+1,j*32+1,30,30)
    g.lineWidth=8;g.strokeStyle='#c8c0ab';g.strokeRect(0,0,w,h)
  })
}

// Split roof triangles at the ridge, keeping the re-entrant corners of the patio.
function wing(points,h,axis,offset,rise,tile,paint,bar=false){
  const f=segment(...axis),a=f.pt(1,0,0),b=f.pt(0,0,0),dx=a[0]-b[0],dz=a[2]-b[2]
  const u=([x,z])=>(x-b[0])*dx+(z-b[2])*dz
  const side=([x,z])=>(z-b[2])*dx-(x-b[0])*dz+offset
  const roof=p=>[p[0],h+rise*Math.max(.06,1-Math.abs(side(p))/offset),p[1]]
  const blend=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
  const intersect=(a,b)=>blend(a,b,side(a)/(side(a)-side(b)))
  const idx=earcut(points.flat())
  lod(5)
  for(let i=0;i<idx.length;i+=3){
    const tri=idx.slice(i,i+3).map(k=>points[k])
    for(const s of [-1,1]){
      const poly=[]
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3]
        if(side(a)*s>=0)poly.push(a)
        if(side(a)*side(b)<0)poly.push(intersect(a,b))
      }
      if(poly.length>2)face(poly.map(roof),tile,'tile',poly.flatMap(p=>[u(p)/4,s*side(p)/3.96]))
    }
  }
  for(let i=0;i<points.length;i++){
    if(bar&&(i===2||i===3))continue // Medianera y portada recta de la travesía.
    const a=points[i],b=points[(i+1)%points.length],f=segment(a,b)
    const w=f.L,low=Math.min(f.base(0),f.base(w))-.9
    const splits=side(a)*side(b)<0?[a,intersect(a,b),b]:[a,b]
    lod(5)
    for(let k=1;k<splits.length;k++){
      const A=splits[k-1],B=splits[k],R=roof(A),S=roof(B)
      const l=Math.hypot(A[0]-a[0],A[1]-a[1]),m=Math.hypot(B[0]-a[0],B[1]-a[1])
      face([[A[0],low,A[1]],[B[0],low,B[1]],S,R],shade(paint,[.64,.64,1,.99]),'plaster',
        [l/2,low/2,m/2,low/2,m/2,S[1]/2,l/2,R[1]/2])
      lod(0)
      tube(R,S,.072,.077,tint(tile,.8),6)
      const H=R[1],K=S[1]
      face([f.pt(l,H-.22,.01),f.pt(m,K-.22,.01),f.pt(m,K-.052,.01),f.pt(l,H-.052,.01)],tint(paint,.785))
      face([f.pt(l,H-.042,-.01),f.pt(m,K-.042,-.01),f.pt(m,K-.056,.238),f.pt(l,H-.056,.238)],tint(tile,.67))
      face([f.pt(l,H-.056,.237),f.pt(m,K-.056,.237),f.pt(m,K+.062,.237),f.pt(l,H+.062,.237)],tile,'tile',[0,0,(m-l)/3.74,0,(m-l)/3.74,.061,0,.061])
      lod(5)
    }
    lod(0)
    const level=Math.max(f.base(0),f.base(w))+.558
    f.plane(w/2,(level+low)/2,.022,w+.041,level-low,0xcdbaa2,'stone',2.91)
    f.box(w/2,level,.029,w+.076,.071,.104,0xd7c3a9)
  }
}

// La caliza continúa al doblar la esquina. El ala larga de la N-322 es
// de cal blanca, con peto escalonado y cubierta plana.
function corner(p){
  const {walls,tiles,cornerCount}=barShell(p)
  lod(5)
  for(const [i,panel] of walls.entries()){
    // La medianera 15 → 5 queda dentro de la planta baja. El salón ya
    // tiene su pared de ladrillo. Conservamos la parte sobre el techo.
    if(i===4)panel[0][1]=panel[1][1]=27.25
    const [[x,y,z],[X,,Z],end]=panel,w=Math.hypot(X-x,Z-z),h=end[1]
    // Los seis paños de la casa y el frente del bar comparten acabado.
    const caliza=i<=cornerCount,c=caliza?cream:0xfffdf7,scale=caliza?2.45:2.26
    const peto=i===walls.length-1
    if(i===cornerCount){
      // Solo se recorta la malla visible. El paño de colisión sigue parando los disparos.
      const front=segment(p[15],p[16]),light=v=>.65+.35*(v-y)/(h-y)
      for(const [a,b,base,top] of barFrontPanels(-barDoorOffset,w-barDoorOffset,y-barFloor,h-barFloor)){
        const l=a+barDoorOffset,r=b+barDoorOffset,low=base+barFloor,high=top+barFloor
        face([front.pt(l,low,0),front.pt(r,low,0),front.pt(r,high,0),front.pt(l,high,0)],
          shade(c,[light(low),light(low),light(high),light(high)]),'calizaN322',[l,low,r,low,r,high,l,high].map(v=>v/scale))
      }
    }else face(panel,peto?c:shade(c,caliza?[.65,.65,1,1]:[.86,.86,1,1]),caliza?'calizaN322':'plaster',
      [0,y,w,y,w,h,0,h].map(v=>v/scale))
    if(peto){
      const f=segment([x,z],[X,Z])
      f.box(w/2,(h+y)/2,-.111,w,h-y,.18,c)
      f.box(w/2,h,-.09,w,.062,.216,0xe6e3dc)
    }
  }
  for(const [i,panel] of tiles.entries()){
    if(i>=cornerCount){
      face(panel,0xbfb8ab,'plaster',panel.flatMap(([x,,z])=>[x/3,z/3]))
      continue
    }
    const [a,b,ridge]=panel,[x,y,z]=a,w=Math.hypot(b[0]-x,b[2]-z)
    const dx=(b[0]-x)/w,dz=(b[2]-z)/w
    face(panel,0xc49978,'tile',panel.flatMap(([X,,Z])=>[
      ((X-x)*dx+(Z-z)*dz)/3.2,((Z-z)*dx-(X-x)*dz)/3.25]))
    tube(b,ridge,.076,.084,0xac7355,6)
    if(panel[3]&&i===3)tube(ridge,panel[3],.09,.09,0xb48164,6)
    const eave=frame(x,y,z,dx,dz)
    eave.box(w/2,-.092,-.198,w,.106,.42,0x6a4830)
    eave.rod(0,-.013,0,w,-.013,0,.063,0xbb8461,6)
    lod(1)
    for(let u=.26;u<w;u+=.48)eave.box(u,-.178,-.24,.088,.094,.36,0x482f24)
    lod(5)
  }
  lod(0)
  const f=segment(p[14],p[15])
  f.box(8.01,30.96,-3.59,.48,1.81,.46,cream)
  for(const y of [31.68,31.82,31.96])f.box(8.01,y,-3.59,.57,.078,.55,0x706459)
}

// Dinteles con clave en cuña y molduras. En el bar la puerta lleva
// cortina de tiras, y la de la casa es de madera con pequeñas mirillas.
function opening(f,u,y,w,h,type,shutter=0){
  const {plane,box,pt}=f,t=y+h,m=y+h/2,door=type==='bar'||type==='portal'
  const salon=type==='salon'
  if(type!=='bar'&&!salon)reveal(f,u,y,w,h,.147,.1,trim)
  for(const s of [-1,1]){
    const x=u+s*(w/2+.065)
    box(x,m,.084,.132,h,.172,cream,true)
    if(door){
      box(x,m,.16,.069,h-.35,.042,0xe7d2af,true)
      box(x,y+.122,.107,.194,.244,.232,trim,true)
      box(x,t-.093,.116,.212,.123,.233,trim,true)
    }
  }
  box(u,t+.082,.091,w+.37,.185,.217,trim,true)
  box(u,t+.199,.125,w+.436,.064,.263,trim,true)
  if(door)box(u,t+.265,.128,w+.511,.083,.32,cream,true)
  const key=d=>[[-.08,0],[.08,0],[.143,.223],[-.143,.223]].map(([a,b])=>pt(u+a,t+b,d))
  const A=key(.19),B=key(.264)
  face(B,trim)
  for(let i=0;i<4;i++){const j=(i+1)%4;face([A[i],A[j],B[j],B[i]],0xd7bf99)}
  if(door){
    box(u,y-.054,.145,w+.19,.106,.321,0xd7c6aa)
    if(type!=='bar'){
      plane(u,m,.057,w,h,0xb06936,'wood',2.45)
      for(let j=0;j<4;j++)box(u-.29,y+.72+j*.198,.066,.132,.107,.013,0x37332a,true)
      box(u+.45,y+1.06,.104,.032,.301,.087,0xc2a675)
    }
    return
  }
  if(salon){
    // Desde la calle se conserva el reflejo incluso sin cargar el interior.
    // Por el reverso se ve directamente la calle del mundo 3D.
    materials.barGlass??=Object.assign(materials.glass.clone(),{side:FrontSide})
    plane(u,m,.063,w,h,0xdcceba,'barGlass')
    for(const Y of [y+.021,t-.021])box(u,Y,.075,w,.042,.058,wood)
  }else plane(u,m,.063,w-.04,h-.076,0xdcceba,'glass')
  for(const x of [u-w/2+.046,u,u+w/2-.046])box(x,m,.081,.065,h,.047,wood,true)
  if(shutter)plane(u,t-shutter/2,.112,w-.008,shutter,0x75462f,'shutter',1.64)
  box(u,y-.048,.12,w+.31,.081,.241,trim,true)
  if(type!=='reja'&&!salon)return
  const n=salon?8:Math.ceil(w/.145)
  for(let i=0;i<=n;i++){
    const x=u+w*(i/n-.5)
    box(x,m,.169,salon?.014:.022,h,.024,iron)
    lod(1)
    for(const Y of [y+.23,t-.23])plane(x,Y,.183,.043,.071,iron)
    lod(0)
  }
  for(const Y of salon?[y+.23,t-.23]:[y+.23,m,t-.23])box(u,Y,.174,w+.03,.023,.03,iron)
}

function balcony({box,plane},u,y){
  box(u,y-.106,.433,1.968,.19,.884,cream)
  box(u,y-.016,.452,2.038,.052,.941,trim)
  for(const H of [y+.096,y+.963]){
    box(u,H,.851,1.884,.036,.044,iron)
    for(const s of [-1,1])box(u+s*.92,H,.449,.038,.038,.803,iron)
  }
  for(let i=-7;i<=7;i++){
    const x=u+i*.131
    box(x,y+.484,.851,.024,.973,.024,iron)
    for(const h of [.26,.64])plane(x,y+h,.867,.053,.138,iron)
  }
  for(const s of [-1,1]){
    for(let i=1;i<=5;i++)box(u+s*.92,y+.484,.855-.136*i,.024,.973,.024,iron)
    box(u+s*.92,y+.982,.853,.055,.116,.055,iron)
  }
}

function frontage(p){
  const home=segment(p[14],p[15]),main=segment(p[15],p[16])
  const street=(f,u,d=.2)=>{
    const [x,,z]=f.pt(u,0,d)
    return barWalkY(x,z)
  }
  const corner=segment(esquinaAnexo,p[13]),bevel=segment(p[13],p[14])
  for(const [f,positions] of [[corner,[2.73]],[bevel,[2.03]],[home,[1.72,8.52]]]){
    for(const x of positions){
      opening(f,x,24.711,1.12,1.565,'reja',.2)
      opening(f,x,27.736,1.17,1.421,'ventana',f===bevel?.68:.432)
    }
    f.box(f.L/2,24.447,.021,f.L,.066,.073,trim,true)
    lod(1)
    for(const s of [-1,1])for(let i=0;i<19;i++){
      const w=i%2?.238:.353
      f.box((s<0?0:f.L)-s*w/2,24.214+i*.301,.018,w,.29,.052,0xf6e8d2,true)
    }
    lod(0)
  }
  const u=home.L/2
  opening(home,u,street(home,u)+.064,1.199,2.295,'portal')
  opening(home,u,27.063,1.225,2.094,'balcon',.721)
  balcony(home,u,27.063)
  for(const s of [-1,1]){
    const x=u+s*1.235,y=street(home,x,.297)
    home.rod(x,y-.025,.297,x,y+.414,.297,.162,trim,10,.254)
    home.rod(x,y+.394,.297,x,y+.45,.297,.271,0xf4debc,10)
    for(let i=-1;i<=1;i++)blob(...home.pt(x+i*.131,y+.497,.296),.164,.106,.204,0x64803e,1,.241,r)
  }
  home.rod(home.L-.113,street(home,home.L),.095,home.L-.113,alero-.036,.095,.049,0xb8a891)
  const center=barDoorOffset
  for(const offset of barWindows){
    const x=center+offset
    opening(main,x,barFloor+sill,windowWidth,windowHeight,'salon')
    main.box(x,24.938,.024,2.535,.058,.071,trim,true)
  }
  opening(main,center,street(main,center)+.04,1.573,2.344,'bar')
  for(const [y,h,d] of [[cornisa-.105,.121,.212],[cornisa,.104,.271]])
    main.box(main.L/2,y,0,main.L+.104,h,d,trim)
  main.rod(main.L-.1,street(main,main.L),.115,main.L-.1,cornisa,.115,.049,0xd3c09d)
  for(const [d,c] of [[.023,0x6b3229],[.051,0x8e3330],[.078,0xc53639]])
    main.plane(center,27.68,d,3.456,.864,c,'barNuevo')
  lod(1)
  main.box(main.L-.414,25.86,.041,.378,.543,.081,0xd7c1ab,true)
  main.plane(main.L-.414,25.86,.085,.334,.493,0xf2e5d6)
  main.box(main.L-.562,25.84,.086,.016,.093,.027,0x775740,true)
  lod(0)
  // Ventanas altas al solar cerrado de la travesía.
  const side=segment(p[16],p[17])
  for(const x of [3.3,8.92,16.827,20.36])opening(side,x,25.004,1.225,1.248,'reja',.388)
}

function plantPot(f,u,v,H){
  f.rod(u,H,v,u,H+.486,v,.241,0xb05d3e,9,.292)
  f.rod(u,H+.455,v,u,H+.533,v,.327,0xc57754,9)
  f.rod(u,H+.496,v,u,H+1.106,v,.041,wood)
  blob(...f.pt(u,H+1.111,v),.429,.543,.427,0x55713c,1,.216,r)
  const [x,,z]=f.pt(u,H,v)
  solid(x,z,.312)
}
function courtyard(p){
  const q=[p[1],p[2],p[3],p[4],p[5],p[6],p[7],p[8],p[9],p[10],p[11]]
  function paving(points,c){
    const idx=earcut(points.flat())
    const blend=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
    function patch(a,b,d,n){
      if(n){
        const A=blend(a,b),B=blend(b,d),D=blend(d,a)
        patch(a,A,D,n-1);patch(A,b,B,n-1);patch(D,B,d,n-1);patch(A,B,D,n-1)
      }else{
        const pts=[a,b,d]
        face(pts.map(([x,z])=>[x,meshHeight(x,z)+.047,z]),c,'pattern',pts.flatMap(([x,z])=>[x/2.542,z/2.542]))
      }
    }
    for(let i=0;i<idx.length;i+=3)patch(points[idx[i]],points[idx[i+1]],points[idx[i+2]],2)
  }
  lod(0)
  paving(q,0xdfc9a8)
  const t=segment(p[2],p[3])
  for(let i=0;i<3;i++){
    const u=3.01+4.152*i,d=3.886,H=t.base(u,d)+.04
    const [x,,z]=t.pt(u,H,d)
    const table=frame(x,H,z)
    table.rod(0,-.099,0,0,.718,0,.123,iron,6,.067)
    table.rod(0,.71,0,0,.764,0,.557,0xebd4ad,14)
    solid(x,z,.571)
    for(let s of [-1,1]){
      const [a,,b]=t.pt(u+s*.838,H,d)
      const chair=frame(a,t.base(u+s*.838,d),b)
      chair.box(0,.49,0,.451,.062,.44,0x846045)
      chair.box(s*.192,.757,0,.065,.515,.442,0x94603c)
      for(let j of [-.174,.174])for(let k of [-.174,.174])chair.box(j,.246,k,.04,.49,.038,iron)
      solid(a,b,.244)
    }
  }
  plantPot(t,1.53,1.36,t.base(1.53,1.36))
  plantPot(t,13.21,1.36,t.base(13.21,1.36))
  // The actual street wall and the brown double gates are provided by walls.js.
  const a=[62.6,-1081.63],b=[57.54,-1093.61],g=segment(a,b)
  paving([a,b,p[20],p[19],p[18]],0xc8bcab)
  for(const u of [.31,5.87])for(const d of [-.426,-7.306]){
    const [x,,z]=g.pt(u,0,d)
    g.box(u,23.641,d,.122,3.519,.137,0x57534d)
    solid(x,z,.125)
  }
  g.box(3.086,25.351,-3.934,5.937,.137,7.372,0x827d72)
  for(let d=-.442;d>-7.592;d-=1.29)g.box(3.08,25.219,d,5.852,.143,.081,iron)
  // Two inclined banks of solar panels above the covered loading bay.
  for(const [a,b,ha,hb] of [[.315,3.573,26.017,25.46],[3.605,5.899,25.46,26.04]]){
    const P=(u,d)=>g.pt(u,ha+(hb-ha)*(u-a)/(b-a),d)
    const points=[P(a,-.736),P(b,-.736),P(b,-6.733),P(a,-6.733)]
    face(points,0xffffff,'barPanels',[0,0,3,0,3,4,0,4])
    for(let k=0;k<4;k++)tube(points[k],points[(k+1)%4],.036,.036,0xbab9af,5)
    for(let u of [a,b])for(let d of [-.736,-3.654,-6.733])tube(g.pt(u,25.375,d),P(u,d),.024,.024,iron,4)
  }
  // Slim wall bracket and utility wire visible over the gate on the avenue.
  g.rod(5.831,g.base(5.831),.146,5.831,27.292,.146,.039,0x5b5752)
  g.rod(5.831,27.292,.146,5.831,27.752,.794,.031,0x5b5752)
  g.box(5.831,27.76,.847,.223,.126,.387,0x4c4946)
  g.box(5.831,27.694,.847,.185,.035,.329,0xf6e6c6)
  g.rod(0,27.35,.028,5.831,27.157,.146,.016,iron,4)
  const f=segment(p[17],p[18])
  for(let k=0;k<3;k++){
    const x=1.38+6.142*k,X=x+5.681
    const P=(x,d)=>f.pt(x,26.04-d*1.146/8.25,d)
    face([P(x,-.899),P(X,-.899),P(X,-6.989),P(x,-6.989)],0xf2f5ff,'barPanels',[0,0,5,0,5,3,0,3])
  }
}

export function barNuevo(scene){
  const h=houses[35],p=h.pts
  chunk(...h.ctr)
  surfaces()
  corner(p)
  wing([p[3],p[4],p[5],p[15],p[16],p[17]],27.511,[p[16],p[17]],3.342,.957,0xcb8d67,cream,true)
  wing([...p.slice(0,4),...p.slice(17)],25.933,[p[17],p[18]],8.25,1.146,0xc78b77,0xe6d6bc)
  frontage(p)
  courtyard(p)
  const g=segment([62.6,-1081.63],[57.54,-1093.61])
  const [x,,z]=g.pt(8.81,0,.628)
  const tree=plant(scene,x,meshHeight(x,z),z,1.794,141)
  tree.scale.set(.742,.849,.763)
  solid(x,z,.124)
  lod(0)
}

