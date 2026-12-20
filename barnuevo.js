// Bar Nuevo, cadastral parcel 3904201WH7930S. The large single OSM outline
// contains a two-storey corner, lower wings, and an open service courtyard.
import earcut from 'earcut'
import {houses,meshHeight,solid,prng} from './world.js'
import {frame,face,chunk,lod,addTex,blob,tint,tube} from './geometry.js'
import {shade} from './surfaces.js'
import {plant} from './foliage.js'

const cream=0xf6edd8,iron=0x343233,wine=0x84392d,wood=0x68422d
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
  addTex('barNuevo',768,152,(g,w,h)=>{
    g.fillStyle='#6b2c25';g.fillRect(0,0,w,h)
    g.lineWidth=4;g.strokeStyle='#e2bf8b';g.strokeRect(8,8,w-16,h-16)
    g.textAlign='center';g.fillStyle='#fff0ce';g.font='bold 92px Georgia, serif'
    g.fillText('BAR NUEVO',w/2,107,w-126)
    for(const x of [44,w-44]){
      g.beginPath();g.moveTo(x-9,76);g.lineTo(x,56);g.lineTo(x+9,76);g.lineTo(x,96);g.fill()
    }
  })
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
function wing(points,h,axis,offset,rise,tile,paint){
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

function bay(g,x,y,w,h,door=false,grille=false,shutter=0){
  const mid=y+h/2,c=door?wine:wood
  g.plane(x,mid,.059,w+.209,h+.162,0x453123)
  g.plane(x,mid,.075,w,h,0xd3cdba,'glass')
  for(const s of [-1,1]){
    g.box(x+s*w/2,mid,.128,.088,h+.077,.117,c)
    g.box(x+s*(w/2+.116),mid,.077,.118,h+.25,.173,0xe6d5bd)
  }
  for(const H of [y,y+h])g.box(x,H,.116,w+.145,.085,.133,c)
  g.box(x,y+h+.093,.118,w+.419,.131,.236,0xe9d8bd)
  g.box(x,y-.082,.159,w+.33,.122,.351,0xd7c1a8)
  g.box(x,mid,.115,.052,h,.068,c)
  g.box(x,y+h-.301,.121,w,.056,.075,c)
  if(door){
    for(let d of [-1,1]){
      g.box(x+d*w*.25,y+.325,.125,w*.478,.651,.121,c)
      g.plane(x+d*w*.25,y+.338,.189,w*.402,.49,0x996543,'wood')
      g.box(x+d*.081,y+1.077,.181,.027,.342,.085,0xc9a461)
    }
    g.box(x,y-.012,.216,w+.394,.126,.52,0xcbb59e)
  }
  if(shutter)g.plane(x,y+h-shutter/2,.154,w-.082,shutter,0xb28b64,'shutter',1.814)
  if(grille){
    lod(1)
    for(let i=-w/2;i<w/2+.043;i+=.132)g.box(x+i,mid,.223,.022,h+.076,.031,iron)
    for(let H of [y+.142,y+h-.177])g.box(x,H,.221,w+.102,.041,.045,iron)
    lod(0)
  }
}
function frontage(p){
  const left=segment(p[14],p[15]),main=segment(p[15],p[16])
  for(let [i,x] of [1.476,4.918,8.392].entries()){
    bay(left,x,24.63,1.554,1.623,false,true,.18)
    bay(left,x,27.541,1.132,1.539,false,false,[.52,.234,1.043][i])
    left.box(x,27.465,.231,1.579,.102,.492,0xd0b899)
    for(let j=-5;j<=5;j++)left.box(x+j*.141,27.866,.457,.022,.772,.023,iron)
    for(const H of [27.611,28.246])left.box(x,H,.455,1.472,.041,.042,iron)
  }
  left.box(left.L*.5,26.992,.114,left.L+.151,.136,.261,cream)
  for(let x of [.219,left.L-.205])left.rod(x,left.base(x),.086,x,29.571,.086,.049,0x73706a)
  const u=main.L/2
  for(let x of [1.284,main.L-1.278])bay(main,x,24.929,1.601,1.535,false,false,.177)
  bay(main,u,main.base(u)+.141,1.712,2.284,true)
  main.box(u,26.963,.145,3.519,.714,.216,0x5c3324)
  main.plane(u,26.963,.26,3.411,.673,0xffffff,'barNuevo')
  // Fabric canopies and paired metal stays over the street windows.
  for(let x of [1.269,main.L-1.269]){
    for(let i=-4;i<=4;i++){
      const lo=x+(i-.5)*.243,hi=lo+.243,c=i%2?0xf8e8c7:0x912f23
      face([main.pt(lo,26.95,.064),main.pt(hi,26.95,.064),main.pt(hi,26.579,.931),main.pt(lo,26.579,.931)],c)
      main.plane((hi+lo)/2,26.501,.933,.243,.157,c)
    }
    for(let d of [-1,1])main.rod(x+d*1.061,26.165,.098,x+d*1.061,26.568,.902,.019,iron,5)
    main.box(x,24.983,.258,1.29,.223,.308,0xa35336)
    main.box(x,25.094,.254,1.353,.046,.342,0x83442d)
    lod(1)
    for(let j=-4;j<=4;j++){
      blob(...main.pt(x+j*.141,25.179+r()*.099,.249),.156,.116,.133,0x47692d,0,.19,r)
      blob(...main.pt(x+j*.141,25.305+r()*.089,.339),.076,.054,.072,j%2?0xcc352d:0xf9bd93)
    }
    lod(0)
  }
  main.rod(.065,27.377,.129,main.L-.06,27.377,.128,.016,iron,4)
  main.rod(main.L-.153,24.196,.104,main.L-.153,27.616,.104,.049,0x6a665d)
  const side=segment(p[16],p[17])
  for(let t of [3.3,8.92,16.827,20.36])bay(side,t,25.004,1.225,1.248,false,true,.388)
  const returnWall=segment(p[13],p[14])
  bay(returnWall,2.471,24.699,1.62,1.511,false,true,.236)
  bay(returnWall,2.471,27.514,1.29,1.51,false,false,.276)
  const shed=segment(p[12],[.93,-1069.93])
  for(let i=0;i<4;i++)bay(shed,3.52+i*5.25,24.402,1.604,.688,false,true)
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
  const h=houses[35],p=h.pts,k=[.93,-1069.93]
  chunk(...h.ctr)
  surfaces()
  wing([k,p[13],p[14],p[15],p[5],p[6]],29.541,[p[14],p[15]],4.86,1.379,0xc69b78,0xf3e7d2)
  wing([k,...p.slice(6,13)],26.152,[p[12],k],2.587,.78,0xccac8e,0xe7d9bb)
  wing([p[3],p[4],p[5],p[15],p[16],p[17]],27.511,[p[16],p[17]],3.342,.957,0xcb8d67,cream)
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

