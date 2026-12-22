// Colegio Público Sierra de Alcaraz, Robledo. OSM perimeter and building,
// two-storey cadastral footprint 3905803WH7930S and IGN MDT05/PNOA.
import {meshHeight,houses,solid,prng,barrier} from './world.js'
import {frame,face,chunk,lod,addTex,grain,tint,materials,blob} from './geometry.js'
import {shade} from './surfaces.js'
import {lamp} from './buildings.js'
import {plant} from './foliage.js'
import {schoolParcel,yardLevel as Y} from './schoolGround.js'

const [A,C,D,E,F]=schoolParcel
const ochre=0xc39853,burgundy=0x89332c,cream=0xede4cc,white=0xfaf8ed
const fence=[0x4c90c0,0xc34a42,0x458268,0xd4a551]
const rnd=prng(71839)

function finishes(){
  // Long, fine courses with light mortar and small tone differences.
  addTex('schoolBrick',576,576,(g,w,h)=>{
    const rand=prng(2439)
    grain(g,w,h,34,217)
    for(let i=0;i<24;i++)for(let j=-1;j<8;j++){
      const x=j*72+36*(i%2),y=i*24
      g.fillStyle='rgba('+(97+rand()*48)+','+(32+rand()*23)+',18,'+(.34+rand()*.28)+')'
      g.fillRect(x+1.1,y+1.5,69.9,21.5)
      g.fillStyle='rgba(57,30,23,.32)'
      g.fillRect(x+1,y+1,70,1.26)
    }
  })
  addTex('yardWall',384,384,(g,w,h)=>{
    const r=prng(14977)
    grain(g,w,h,34,241)
    for(let i=0;i<530;i++){
      const x=r()*w,y=r()*h,size=1+9*r()
      g.fillStyle='rgba(98,89,82,'+(.03+r()*.134)+')'
      for(let j=0;j<14;j++)g.fillRect(x+r()*size,y+r()*size,r()*4,r()*4)
    }
  })
  // Fine netting without thousands of shadow-casting rods.
  addTex('ballNet',256,256,(g,w,h)=>{
    g.clearRect(0,0,w,h)
    g.strokeStyle='#e7e2db';g.lineWidth=1.135
    g.beginPath()
    for(let k=0;k<256;k+=32){
      g.moveTo(k+1,0);g.lineTo(k+1,256)
      g.moveTo(0,k+1);g.lineTo(256,k+1)
    }
    g.stroke()
  })
  Object.assign(materials.ballNet,{transparent:true,opacity:.54,alphaTest:.008,depthWrite:false})
}

function span(a,b,y=Y){
  const u=b[0]-a[0],v=b[1]-a[1],L=Math.hypot(u,v)
  const f=frame(a[0],y,a[1],u/L,v/L)
  const at=(s,d=0,h=0)=>{
    const [x,,z]=f.pt(s,0,d)
    return [x,meshHeight(x,z)+h,z]
  }
  return {...f,at,L}
}

function schoolhouse(){
  const p=houses[14].pts
  const H=6.942
  const sides=p.map((q,i)=>span(q,p[(i+1)%p.length]))
  const [front,south,returnSouth,east,back,north,returnNorth,west]=sides
  // The wall surfaces face the street. The elevation is tied to the court.
  for(const [i,g] of sides.entries()){
    const L=g.L
    lod(5)
    g.plane(L/2,H/2-.157,0,L,H+.314,0xe89d7b,'schoolBrick',1.936)
    g.plane(L/2,.132,.013,L+.027,.491,burgundy,'plaster',1.65)
    const rafters=i===2||i===6?.038:.36
    g.box(L/2,H-.083,.228,L+2*rafters,.22,.547,0x984737)
    g.box(L/2,H+.019,.252,L+2*rafters+.056,.084,.625,0xa95641)
    lod(0)
    const a=0,b=L,u=H-.153,v=H-.435
    face([g.pt(a,v,.004),g.pt(b,v,.004),g.pt(b,u,.004),g.pt(a,u,.004)],
      shade(0xbd6553,[.94,.94,.56,.56]),'schoolBrick',[0,0,L/1.94,0,L/1.94,.17,0,.17])
    lod(1)
    const n=Math.ceil((L+rafters*2)/.199)
    for(let j=0;j<n;j++){
      const m=(L+rafters*2)*(j+.5)/n-rafters
      const points=[[-.081,0],[-.045,.065],[.045,.065],[.081,0]]
      const edge=points.map(([x,h])=>g.pt(m+x,H+.059+h,.598))
      const back=points.map(([x,h])=>g.pt(m+x,H+.143+h,.326))
      face(edge,0x713424)
      const color=tint(0xbf714c,.782+.324*rnd())
      for(let k=0;k<3;k++)face([edge[k],edge[k+1],back[k+1],back[k]],color)
    }
    lod(0)
    if(i===0||i===5||i===4){
      g.rod(.134,.234,.069,.134,H-.072,.069,.049,0xb2b0a7,7)
      for(let h of [.579,3.8,6.147])g.box(.134,h,.063,.112,.054,.143,0x534743)
    }
  }
  // Hipped tiled roofs with a shared valley at the T junction.
  const f=front,W=f.L,M=W/2,depth=6.721,h=H+.09,top=h+1.15
  const peak=(x,d)=>[x,top,d],edge=(x,d)=>[x,h,d]
  const l=-.54,r=W+.54,b=-depth-.514,v=.535,q=1.493,Q=W-q,V=-16.616
  const a=edge(l,v),c=edge(r,v),d=edge(l,b),e=edge(r,b)
  const j=edge(q,b),k=edge(Q,b),s=edge(q,V),t=edge(Q,V)
  const U=peak(3.355,-depth/2),T=peak(W-3.355,-depth/2),B=peak(M,-depth/2),Z=peak(M,-12.809)
  function tile(points,axis,start){
    const uv=points.flatMap(([x,y,d])=>[(axis?d:x)/3.842,Math.hypot(y-h,(axis?x:d)-start)/3.842])
    face(points.map(t=>f.pt(...t)),0xc68364,'tile',uv)
  }
  lod(5)
  tile([a,c,T,U],0,v)
  tile([d,a,U],1,l);tile([c,e,T],1,r)
  tile([d,j,B,U],0,b);tile([k,e,T,B],0,b)
  tile([s,j,B,Z],1,q);tile([k,t,Z,B],1,Q)
  tile([t,s,Z],0,V)
  // Close the soffits against the non-rectangular corners of the measured outline.
  f.box(M,H-.044,(v+b)/2,r-l,.244,v-b,0x904737)
  f.box(M,H-.045,(V+b)/2,Q-q,.242,b-V+.033,0x874432)
  lod(0)
  for(const [from,to] of [[U,T],[B,Z],[s,Z],[t,Z],[a,U],[d,U],[c,T],[e,T]])
    f.rod(...from,...to,.091,0xb36a4c,7)
  f.box(M-1.024,H+1.173,-5.875,.439,1.584,.483,0xa05440)
  f.box(M-1.024,H+1.892,-5.875,.575,.104,.615,0xd29977)
  f.box(M-1.024,H+1.991,-5.875,.494,.096,.534,0x7d4637)
  for(let i=0;i<2;i++)f.box(M-1.024,H+1.815,-5.875+.244*(2*i-1),.259,.114,.021,0x3a2821)

  const reveal=(g,x,b,w,h)=>{
    const V=b+h
    g.plane(x,b+h/2,.021,w+.158,h+.144,0x67382c)
    g.plane(x,b+h/2,.035,w,h,0xc5c6b7,'glass')
    for(let q of [-1,1]){
      g.box(x+q*w/2,b+h/2,.073,.065,h+.038,.112,0xad6b52)
      g.box(x+q*(w/2-.054),b+h/2,.059,.046,h,.041,cream)
    }
    g.box(x,V,.076,w+.114,.091,.198,0xae674c)
    g.box(x,b-.045,.074,w+.156,.074,.248,0xd7b395)
  }
  function windowAt(g,x,b,w,h,shutter=0,bars=false){
    reveal(g,x,b,w,h)
    const n=w>1.61?3:w>.895?2:1
    for(let i=1;i<n;i++)g.box(x+w*(i/n-.5),b+h/2,.064,.043,h,.045,0xd0c8b9)
    if(h>1.14)g.box(x,b+h-.311,.058,w-.106,.035,.038,0xd6c6b1)
    if(shutter)g.plane(x,b+h*(1-shutter*.5),.09,w-.119,h*shutter,0xddd2bb,'shutter',1.67)
    if(bars){
      lod(1)
      for(let j=.138;j<w-.055;j+=.123)g.box(x-w/2+j,b+h/2,.139,.018,h,.019,0x5e4d44)
      for(let v of [.169,h-.189])g.box(x,b+v,.142,w-.053,.019,.023,0x514843)
      lod(0)
    }
  }
  function door(g,x,b,w,h,col){
    reveal(g,x,b,w,h)
    g.plane(x,b+h/2,.079,w-.108,h-.029,col,'plaster',2.2)
    g.box(x,b+.167,.102,w-.187,.258,.041,tint(col,.81))
    for(let k=0;k<7;k++)g.plane(x,b+.081+k*.031,.13,w-.264,.012,tint(col,.48))
    g.box(x-w*.316,b+.914,.149,.153,.033,.08,0x685142)
    g.box(x,b-.033,.243,w+.279,.109,.503,0xccb59b)
  }
  // West elevation and the long façade facing the sandy part of the yard.
  front.box(W/2,3.536,.113,W+.067,.335,.283,0x974736)
  front.box(W/2,3.728,.094,W+.089,.062,.28,0xae6249)
  windowAt(front,.92,2.184,.658,.641)
  door(front,2.076,.429,.902,2.241,0xdb992e)
  front.box(2.069,.191,.337,1.362,.333,.744,burgundy)
  windowAt(front,3.572,2.527,1.197,.534)
  front.box(4.676,2.435,.047,.504,1.056,.087,white)
  front.plane(4.676,2.437,.098,.411,.921,0x254872)
  front.plane(4.676,2.844,.102,.382,.078,0xa53f36)
  for(let i=0;i<4;i++)front.plane(4.676,2.679-i*.064,.106,i<3?.32:.19,.024,white)
  windowAt(front,5.973,1.028,1.248,1.484,.977)
  windowAt(front,5.973,4.474,1.262,1.509,.986)
  door(west,west.L-1.24,.104,.933,2.031,0xe1a423)
  windowAt(west,west.L-2.536,1.575,.612,.655)
  windowAt(west,west.L-.669,5.702,.681,.474)
  windowAt(west,west.L-1.816,5.694,.711,.481)
  windowAt(west,2.022,4.371,1.637,1.492,0,true)
  const porch=west.L-5.656
  west.box(porch,1.243,.485,1.874,2.536,1.037,0xb2745d)
  west.plane(porch,1.191,1.017,1.228,2.304,0xa7acaa,'plaster')
  west.box(porch,2.615,.525,2.06,.213,1.181,burgundy)
  for(let i=0;i<4;i++){
    let u=1.345+i*2.186
    windowAt(east,u,1.111,1.715,1.544,.264+(i%3)*.187,true)
    windowAt(east,u,4.515,1.715,1.534,.124+(i%3)*.241)
  }
  back.rod(back.L-.105,.16,.069,back.L-.105,H-.146,.069,.061,0xb4b3ad,8)
  for(let x of [1.737,4.515]){
    windowAt(south,x,1.094,1.509,1.491,.335,true)
    windowAt(south,x,4.546,1.504,1.487,.368)
  }
  for(let k of [1.78,4.347,7.011])windowAt(north,k,4.736,1.33,1.166,.218)
  for(let k of [1.83,6.97])windowAt(north,k,1.612,1.233,.924,.168,true)
}


function yard(){
  const cx=89.346,cz=-1080.264
  const p=(a,h=.029)=>[a[0],Y+h,a[1]]
  lod(5)
  for(let i=0;i<schoolParcel.length;i++){
    const pts=[p(schoolParcel[i]),p(schoolParcel[(i+1)%schoolParcel.length]),[cx,Y+.029,cz]]
    face(pts,0xe0c599,'plaster',pts.flatMap(([x,,z])=>[x/2.336,z/2.336]))
  }
  const f=span(A,C)
  const slab=(u,v,U,V,h,c)=>{
    face([[u,v],[U,v],[U,V],[u,V]].map(([x,z])=>f.pt(x,h,z)),c,'plaster',[0,0,(U-u)/2.43,0,(U-u)/2.43,(V-v)/2.43,0,(V-v)/2.43])
  }
  // The muted red play surface measures about 30 by 11 m in the ortho.
  const x0=.376,x1=30.336,z0=.278,z1=11.981,X=(x0+x1)/2,Z=(z0+z1)/2
  slab(x0,z0,x1,z1,.045,0xbd7966)
  slab(6.036,z1,24.182,13.438,.042,0xd1b7a3)
  lod(0)
  const line=(u,v,U,V)=>slab(u-.036,v-.036,U+.036,V+.036,.055,0xe6e1d2)
  const L=x0+1.328,R=x1-1.328,B=z0+1.08,T=z1-1.08
  for(let x of [L,R,X])line(x,B,x,T)
  for(let z of [B,T])line(L,z,R,z)
  for(let [x,s] of [[L,1],[R,-1]]){
    const t=x+3.89*s
    for(let d of [-1,1])line(Math.min(x,t),Z+1.755*d,Math.max(x,t),Z+1.755*d)
    line(t,Z-1.755,t,Z+1.755)
  }
  for(let j=0;j<40;j++){
    const c=(i,d)=>f.pt(X+Math.cos(i*Math.PI/20)*d,.055,Z+Math.sin(i*Math.PI/20)*d)
    face([c(j,1.708),c(j+1,1.708),c(j+1,1.786),c(j,1.786)],0xefe9dc)
  }
  // Fine ball-stop nets on the four edges, with no roof over the court.
  for(let [u,v,U,V] of [[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0]]){
    const n=Math.ceil(Math.hypot(U-u,V-v)/4.3)
    const at=(i,h)=>f.pt(u+(U-u)*i/n,h,v+(V-v)*i/n)
    for(let i=0;i<n;i++){
      f.rod(u+(U-u)*i/n,.034,v+(V-v)*i/n,u+(U-u)*i/n,4.379,v+(V-v)*i/n,.041,0x76504a,6)
      const width=Math.hypot(U-u,V-v)/n
      face([at(i,.351),at(i+1,.351),at(i+1,4.32),at(i,4.32)],0x985e51,'ballNet',[0,0,width,0,width,4,0,4])
      face([at(i,4.336),at(i+1,4.336),at(i+1,4.311),at(i,4.311)],0x714f49)
    }
  }
}

function pavement(f,width,avenue){
  lod(0)
  const n=Math.ceil(f.L/.591),step=f.L/n,edge=width-.144
  const height=(u,h)=>!avenue?h:h*Math.min(1,.197+Math.max(0,Math.abs(u-12.5)-1.75)*1.69)
  const p=(u,d,h)=>f.at(u,d,height(u,h))
  for(let i=0;i<n;i++){
    const a=step*i,b=a+step,t=2.356
    const curb=avenue?0xd4a23a:i%2?0xa9a397:0xaba498
    face([p(a,.022,.132),p(b,.022,.132),p(b,edge,.101),p(a,edge,.101)],shade(0xf2f1e4,[.62,.62,1,1]),'curb',[a/t,0,b/t,0,b/t,edge/t,a/t,edge/t])
    face([p(a,edge,.103),p(b,edge,.103),p(b,width,.093),p(a,width,.093)],curb)
    face([p(a,width,.093),p(b,width,.093),f.at(b,width,-.247),f.at(a,width,-.247)],shade(curb,[.82,.82,.22,.22]))
    if(i===n-1||i===0){
      const u=i?b:a
      face([p(u,.022,.132),p(u,width,.094),f.at(u,width,-.261),f.at(u,.022,-.261)],0xaa9e91)
    }
  }
}
function pavementCorner(incoming,outgoing,w,W,paint=false){
  const a=(d,h)=>incoming.at(incoming.L,d,h),b=(d,h)=>outgoing.at(0,d,h)
  const pts=[a(.022,.132),b(.022,.132),b(W-.144,.101),a(w-.144,.101)]
  face(pts,0xe5e4d7,'curb',pts.flatMap(([x,,z])=>[(x-90)/2.356,(z+1080)/2.356]))
  const c=paint?0xd4a23a:0xb1a79a
  face([a(w-.144,.103),b(W-.144,.103),b(W,.093),a(w,.093)],c)
  face([a(w,.093),b(W,.093),b(W,-.247),a(w,-.247)],shade(c,[.84,.84,.21,.21]))
}
function retainingWall(f,a,b,Ha,Hb,inside=0xf4eee2,col=white){
  const n=Math.ceil((b-a)/1.451)
  for(let i=0;i<n;i++){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n
    const p=(u,h,d)=>f.pt(u,h-Y,d)
    const H=Ha+(Hb-Ha)*i/n,K=Ha+(Hb-Ha)*(i+1)/n
    const foot=Math.min(Y,H,K,f.at(u)[1],f.at(v)[1])-.52
    for(let d of [-.119,.119]){
      const t=2.135,k=d<0?inside:col,sh=d<0?[.64,.64,1,1]:[.46,.46,1,1]
      face([p(u,foot,d),p(v,foot,d),p(v,K,d),p(u,H,d)],shade(k,sh),'yardWall',[u/t,foot/t,v/t,foot/t,v/t,K/t,u/t,H/t])
    }
    face([p(u,H,-.12),p(v,K,-.12),p(v,K,.12),p(u,H,.12)],0xede6d7)
    for(let j of [-.12,.12])face([p(u,H-.071,j),p(v,K-.071,j),p(v,K,j),p(u,H,j)],0xd6cfc0)
    if(i===0||i===n-1){
      for(const [x,h] of [[u,H],[v,K]])face([p(x,foot,-.12),p(x,foot,.12),p(x,h,.12),p(x,h,-.12)],0xece7df)
    }
  }
}
function boundary(){
  const av=span(A,F),corner=span(F,E),high=span(E,D),east=span(D,C),rear=span(C,A)
  for(let i=0;i<schoolParcel.length;i++)barrier(schoolParcel[i],schoolParcel[(i+1)%schoolParcel.length],.118)
  pavement(av,1.344,true)
  pavement(east,.824,false)
  pavement(high,1.521,false)
  pavement(corner,1.213,false)
  pavementCorner(av,corner,1.344,1.213,true)
  pavementCorner(corner,high,1.213,1.521)
  pavementCorner(high,east,1.521,.824)
  // Pilar de la esquina que se ve desde Federico García Lorca. La placa
  // azul de calle sin salida queda encima del bordillo, hacia el cruce.
  const pillar=frame(D[0],meshHeight(...D),D[1],.943,-.3328)
  pillar.box(0,1.02,0,.49,2.4,.477,white)
  pillar.box(0,2.238,0,.56,.11,.558,0xaa876a)
  pillar.box(0,2.315,0,.474,.068,.474,0xb5997b)
  pillar.box(0,1.392,.252,.414,.414,.026,0xd7d8d1)
  pillar.plane(0,1.392,.266,.382,.382,0x24558f)
  pillar.plane(0,1.36,.268,.06,.237,0xf4f5ea)
  pillar.plane(0,1.499,.269,.183,.072,0xf6f5ef)
  pillar.plane(0,1.499,.27,.169,.058,0xc83534)
  lod(4)
  retainingWall(rear,0,rear.L,25.39,25.39)
  // Closely spaced galvanized links on the high side, above a concrete wall.
  const segments=Math.ceil(east.L/2.642)
  for(let i=0;i<segments;i++){
    const a=east.L*i/segments,b=east.L*(i+1)/segments
    const H=east.at(a)[1]+.787,K=east.at(b)[1]+.787
    lod(4)
    retainingWall(east,a,b,H,K,0xe4ddca,0xe6e2d9)
    lod(0)
    const size=.736,len=(b-a)/size,V=1.768/size,c=0x8c928e
    const p=(a,h)=>east.pt(a,h-Y,0)
    face([p(a,H),p(b,K),p(b,K+1.768),p(a,H+1.768)],c,'ballNet',[0,0,len,len,len-V,len+V,-V,V])
    east.rod(a,H-Y,0,a,H+1.838-Y,0,.033,c,6)
    for(const h of [.077,.873,1.72])east.rod(a,H+h-Y,0,b,K+h-Y,0,.009,0x717572,4)
  }
  function bars(g,a,b,h,H,col){
    const w=b-a,n=Math.floor(w/.121)
    const z=h-Y
    lod(0)
    g.box(a,z+H/2,0,.085,H+.054,.084,tint(col,.846))
    g.box(b,z+H/2,0,.059,H+.054,.059,tint(col,.846))
    for(let y of [H-.041,.175])g.box((a+b)/2,z+y,.002,w,.045,.057,col)
    for(let k=1;k<n;k++){
      const u=a+w*k/n
      g.plane(u,z+H/2,.016,.029,H,col)
      lod(1)
      face([g.pt(u-.0145,z,.016),g.pt(u-.0145,z+H,.016),g.pt(u-.0145,z+H,-.018),g.pt(u-.0145,z,-.018)],tint(col,.68))
      lod(0)
    }
  }
  // La verja de colores dobla la esquina y se ve desde el parque.
  bars(rear,rear.L-5.14,rear.L-2.57,25.39,1.45,fence[1])
  bars(rear,rear.L-2.57,rear.L,25.39,1.45,fence[2])
  // West gate and fence, viewed uphill along the avenue.
  const edges=[0,3.567,7.134,10.698,14.302,17.893,21.484,25.074,av.L]
  for(let i=0;i<8;i++){
    const a=edges[i],b=edges[i+1],m=(a+b)/2,level=av.at(m)[1]
    if(i===3){
      const h=Math.max(Y+.063,av.at(b)[1]+.044)
      lod(4)
      retainingWall(av,a,b,h,h)
      face([av.pt(a,h-Y,.121),av.pt(b,h-Y,.121),av.at(b,.443,.051),av.at(a,.443,.051)],0xcbc4b8)
      for(const u of [a,m]){
        bars(av,u,u+1.802,h,2.025,ochre)
        av.box(u+.901,h-Y+.234,0,1.786,.455,.072,0xc69853)
        av.box(u+.901,h-Y+.447,.043,1.80,.057,.044,0xb8874a)
        av.box(u+.901,h-Y+1.005,.028,1.799,.05,.024,0xb89355)
      }
      av.box(m,.927,.079,.186,.157,.065,0x896a46)
      continue
    }
    const Head=Math.max(Y+.265,level+.652)
    lod(4)
    retainingWall(av,a,b,Head,Head)
    bars(av,a,b,Head,1.764,fence[i%4])
    if(i===4){
      av.box(a+.488,Head-Y+.758,.115,.38,.383,.169,0x326543)
      av.box(a+.488,Head-Y+.944,.125,.437,.056,.24,0x2a553a)
      av.plane(a+.488,Head-Y+.859,.209,.306,.046,0x293324)
      av.plane(a+.488,Head-Y+.704,.212,.12,.038,0xd7d8bd)
    }
  }
  // Colour changes at each bay along the upper street.
  for(let g of [corner,high]){
    const n=Math.ceil(g.L/3.697)
    for(let j=0;j<n;j++){
      const a=g.L*j/n,b=g.L*(j+1)/n,H=g.at((a+b)/2)[1]+.557
      lod(4)
      retainingWall(g,a,b,H,H)
      bars(g,a,b,H,1.804,fence[j%4])
    }
  }
}


function planting(scene){
  const av=span(A,F),high=span(E,D)
  // Large evergreen oak on the sandy half of the yard.
  for(let [x,z,r,i] of [[85.86,-1063.291,3.98,33],[82.51,-1068.093,3.024,34]]){
    const tree=plant(scene,x,Y+.019,z,r,i)
    tree.scale.set(1.194,1.123,1.154)
    const rgb=tree.children[1].geometry.attributes.color
    for(let n=0;n<rgb.count;n++)rgb.setXYZ(n,rgb.getX(n)*.42,rgb.getY(n)*.451,rgb.getZ(n)*.46)
    solid(x,z,.247)
  }
  // Pollarded trunks in square tree wells on the avenue.
  lod(0)
  for(const [f,a,w] of [[av,3.614,.792],[av,8.689,.79],[av,18.414,.79],[av,24.218,.784],[high,9.78,.913],[high,19.588,.913]]){
    const [x,y,z]=f.at(a,w,.092),[nx,,nz]=f.pt(1,0,0),[ox,,oz]=f.pt(0,0,0)
    const g=frame(x,y,z,nx-ox,nz-oz)
    g.box(0,0,0,.689,.097,.689,0xb5a798)
    g.box(0,.049,0,.581,.031,.581,0x765540)
    solid(x,z,.125)
    // Summer foliage on the pruned street trees, retaining the winter branching.
    const tree=plant(scene,x,y+.31,z,1.725,87+Math.floor(a*w))
    tree.children[0].visible=false
    tree.scale.set(.823,.905,.794)
    const rgb=tree.children[1].geometry.attributes.color
    const plum=f===av&&(a>20||a<7)
    for(let n=0;n<rgb.count;n++)rgb.setXYZ(n,rgb.getX(n)*(plum?1.32:.93),rgb.getY(n)*(plum?.18:.894),rgb.getZ(n)*(plum?.935:.86))
    const bark=0x665348
    g.rod(0,0,0,.055,1.148,-.064,.132,bark,8,.089)
    g.rod(.055,1.148,-.064,0,2.218,.056,.091,bark,7,.073)
    const offset=rnd()*6.28
    for(let j=0;j<5;j++){
      const s=j*1.257+offset,u=Math.sin(s),v=Math.cos(s),h=2.533+rnd()*.502
      const pt=[u*.412,h,v*.406]
      g.rod(0,1.81+rnd()*.383,.042,...pt,.061,bark,6,.037)
      blob(...g.pt(...pt),.076,.103,.071,0x5d493b)
      lod(1)
      for(let k=0;k<4;k++){
        const d=.45+rnd()*.567
        g.rod(...pt,u*d+rnd()*.245,h+.575*rnd(),v*d+rnd()*.289,.019,bark,4,.006)
      }
      lod(0)
    }
  }
  // Wall-side litter bin and lamp. The bins by the gate are in shared/containers.js.
  const [x,y,z]=av.at(15.543,.757,.114)
  const bin=frame(x,y,z)
  bin.rod(0,-.116,0,0,1.086,0,.041,0x4d5650,7)
  bin.rod(.153,.334,0,.153,.923,0,.157,0x526653,9,.188)
  bin.rod(.153,.909,0,.153,.95,0,.195,0x243b31,9)
  solid(x,z,.169)
  const [a,b,c]=high.at(.947,.89,.103)
  lamp(a,c,b)
}

export function buildSchool(scene){
  chunk(...houses[14].ctr)
  finishes()
  yard()
  schoolhouse()
  boundary()
  planting(scene)
  lod(0)
}

