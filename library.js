import {garden,axis,gardenY as Y} from './libraryGround.js'
import {ground,houses,solid,prng,meshHeight} from './world.js'
import {frame,face,tube,chunk,addTex,materials,grain,blob,tint,lod} from './geometry.js'

const {cos,sin,PI,hypot}=Math, TAU=2*PI, ink=0x202327,cream=0xfff8ec,wine=0x8c3640
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const local=(u,v)=>[68+.946*u+.324*v,-1119-.324*u+.946*v]
const uv=([x,z])=>[(x-68)*.946-(z+1119)*.324,axis(x,z)]
function between([x,z],[a,b],y){
 const l=hypot(a-x,b-z),dx=(a-x)/l,dz=(b-z)/l
 return {...frame(x,y,z,dx,dz),l,dx,dz}
}
function surfaces(){
 if(materials.parkPaving)return
 addTex('parkPaving',512,512,(g,w,h)=>{
   grain(g,w,h,34,227)
   const r=prng(742)
   for(let j=0;j<4;j++)for(let i=0;i<4;i++){
     const x=i*128,z=j*128
     g.fillStyle='rgba(104,96,81,'+r()*.13+')'
     g.fillRect(x,z,128,128)
     g.strokeStyle='#83796baf';g.lineWidth=2;g.strokeRect(x,z,128,128)
     g.beginPath();g.roundRect(x+24,z+24,80,80,24)
     for(let [a,b] of [[-24,-24],[80,-24],[-24,80],[80,80]])g.roundRect(x+a,z+b,72,72,25)
     g.strokeStyle='#776e6155';g.stroke()
   }
 })
 addTex('parkScroll',256,256,(g,w,h)=>{
   g.strokeStyle='#212226';g.lineCap='round';g.lineWidth=11
   for(const flip of [1,-1]){
     g.save();g.translate(flip===1?0:w,0);g.scale(flip,1)
     for(let j=0;j<2;j++){
       g.beginPath();g.moveTo(5,245)
       g.bezierCurveTo(8,110,137,156,111,62)
       g.bezierCurveTo(91,-4,9,47,51,74)
       g.stroke()
     }
     g.restore()
   }
 })
 materials.parkScroll.alphaTest=.5
 addTex('parkPine',512,512,(g,w,h)=>{
   const r=prng(1249)
   for(let i=0;i<130;i++){
     const rad=185*Math.sqrt(r()),t=i*2.39,x=256+cos(t)*rad,y=256+sin(t)*rad
     const br=.5+r()*.45
     g.strokeStyle='rgb('+[95,126,69].map(c=>Math.round(c*br)).join(',')+')'
     for(let k=0;k<34;k++){
       const a=r()*TAU,d=12+r()*51
       g.beginPath();g.lineWidth=2+r()*4;g.moveTo(x,y)
       g.lineTo(x+d*cos(a),y+d*sin(a));g.stroke()
     }
   }
 })
 materials.parkPine.alphaTest=.45
 addTex('libraryNotice',512,192,(g,w,h)=>{
   g.fillStyle='#283e62';g.fillRect(0,0,w,h);g.strokeStyle='#eee4c9';g.lineWidth=5;g.strokeRect(8,8,496,176)
   g.fillStyle='#faf3ea';g.textAlign='center';g.font='bold 59px serif';g.fillText('BIBLIOTECA',256,86)
   g.font='bold 40px serif';g.fillText('MUNICIPAL',256,143)
 })
}
function tileArea(points,dy=0,c=0xdfddd5,m='parkPaving') {
 // Split the paving exactly along the two changes in grade.
 function clip(poly,v,s){
   const out=[]
   for(let j=0;j<poly.length;j++){
     let a=poly[j],b=poly[(j+1)%poly.length],k=s*(axis(...a)-v),n=s*(axis(...b)-v)
     if(k>=0)out.push(a)
     if(k*n<0)out.push(mix(a,b,k/(k-n)))
   }
   return out
 }
 for(let [a,b] of [[-100,-5],[-5,11],[11,100]]){
   const p=clip(clip(points,a,1),b,-1)
   for(let j=2;j<p.length;j++){
     const tri=[p[0],p[j-1],p[j]]
     face(tri.map(([x,z])=>[x,Y(x,z)+dy,z]),c,m,tri.flatMap(uv).map(n=>n/1.53))
   }
 }
}
function stoneBlock(a,b,y0,y1,d,c){
 const {plane,box,l}=between(a,b,y0),h=y1-y0
 box(l*.5,h*.5,0,l,h,d-.024,c)
 plane(l*.5,h*.5,d/2,l,h,c,'stone',2.1)
 plane(l*.5,h*.5,-d/2,l,h,c,'stone',2.1)
 box(l*.5,h-.02,0,l+.025,.081,d+.04,0xcbbb9e)
}
function fence(a,b,n,open=false){
 const L=hypot(a[0]-b[0],a[1]-b[1])
 for(let i=0;i<n;i++){
   const A=mix(a,b,i/n),B=mix(a,b,(i+1)/n),C=mix(A,B,.5)
   const top=Math.max(Y(...C)+.34,ground(C[0]-.29,C[1])+.565)
   stoneBlock(A,B,top-2.7,top,.355,0xded1b8)
   const {box,pt,l,plane}=between(A,B,top)
   for(let h of [.11,.75,.93])box(l/2,h,0,l,.033,.036,ink)
   box(0,.46,0,.057,.96,.057,ink)
   const count=Math.ceil(l/.16)
   for(let j=0;j<=count;j++)plane(j*l/count,.484,0,.023,.898,ink)
   face([pt(0,.752,0),pt(l,.752,0),pt(l,.93,0),pt(0,.93,0)],0xffffff,'parkScroll',[0,0,count,0,count,1,0,1])
   for(let j=0;j<l;j+=.55){
     let [x,,z]=pt(j,0,0);solid(x,z,.195)
   }
 }
 for(const v of (open===2?[a]:open?[b]:[a,b])){
   const {dx,dz}=between(a,b,0),[x,z]=v,h=Y(x,z)
   const u=mix(v,[x+dx,z+dz],-.245),w=mix(v,[x+dx,z+dz],.245)
   stoneBlock(u,w,h-2,h+1.67,.49,0xe4d7bf)
   let {box}=frame(x,h,z,dx,dz),{plane}=frame(x,h,z,-dz,dx)
   for(let s of [-1,1])plane(0,-.165,s*.247,.49,3.54,0xe4d7bf,'stone',2.1)
   box(0,1.682,0,.56,.091,.56,0xc6b79c);box(0,1.761,0,.448,.073,.448,0xddd0b6)
   solid(x,z,.29)
 }
}
function parkWalls(){
 let [A,B,C,,,N]=garden
 const left=mix(A,B,.891),right=mix(A,B,.967)
 fence(A,left,14);fence(right,B,1);fence(B,[71.6,-1094.42],2,true)
 fence(N,A,9,2)
 stoneBlock(N,garden[4],17,21.13,.28,0xdbceb6)
 stoneBlock(left,right,18,21.865,.25,0xeddfc7)
}
function libraryWall(a,b,top,mode='',base=21.04){
 const {plane,box,rod,l,pt}=between(a,b,base)
 const h=top-base
 plane(l/2,(h-3.1)/2,0,l,h+3.1,cream,'plaster',3.3)
 if(mode!=='school'&&mode!=='rear'&&mode!=='north'){
   plane(l/2,-.92,.025,l,3.8,wine,'plaster',2)
   box(l/2,.991,.031,l,.043,.072,0x762c34)
 }
 box(l/2,h-.075,.052,l+.07,.142,.156,cream)
 box(l/2,h+.012,.125,l+.13,.088,.265,mode==='rear'&&l>8?0xb9a590:0xb46048)
 if(mode==='tower'){
   for(let q of [.17,l-.17])box(q,h/2,.042,.334,h,.085,wine)
 }
 function bay(u,w,y=1.36,door=false,upper=false){
   const H=door?2.54:upper?1.38:1.425
   const c=mode==='school'?0xac654a:wine
   box(u,y+H/2,.054,w+.35,H+.30,.108,c)
   plane(u,y+H/2,.11,w,H,door?0x624133:0xe9e5d7,door?'wood':'shutter',door?2.4:1.75)
   box(u,y-.016,.137,w+.133,.059,.139,0xe9e3ce)
   if(upper)return
   if(door){
     plane(u,y+1.75,.128,w-.106,1.21,0xcfd8d7,'glass')
     box(u,1.29,.156,.064,2.52,.053,ink);box(u+.145,.98,.17,.22,.036,.055,0xcebb95)
   }
   const n=Math.ceil(w/.151)
   for(let k=0;k<=n;k++)plane(u-w/2+w*k/n,y+H/2,.21,.023,H+.34,ink)
   for(let s of [0,.5,1])box(u,y+s*H,.202,w+.14,.033,.041,ink)
 }
 if(mode==='tower')bay(l/2,1.68,Math.min(h-2,4.38),false,true)
 if(mode==='annex')bay(l/2,1.92)
 if(mode==='school')bay(l-2.6,1.62,1.24)
 if(mode==='rear'){
   // El frente de García Lorca da a la tapia, no a las ventanas del jardín.
   const y=u=>{const [x,,z]=pt(u,0,0);return meshHeight(x,z)-base}
   if(l<8){
     plane(l/2,h-1.79,.019,l,3.54,0xe89a70,'lightBrick',1.64)
     box(l/2,.287,.031,l,.77,.071,0xeee3d6)
     const v=y(1.86)+.066
     plane(1.86,v+1.12,.071,1.62,2.24,0x714338,'sheetMetal',1.89)
     box(1.86,v+1.12,.082,.033,2.24,.037,ink)
     box(1.93,v+.99,.105,.132,.029,.067,0xc0ad91)
     plane(4.05,v+1.609,.062,1.25,1.37,0xaaa79c,'glass')
     plane(4.05,v+2.068,.078,1.25,.466,0xada692,'shutter')
     for(const a of [.94,1.64,2.29])box(4.05,v+a,.127,1.31,.04,.055,ink)
     for(let i=0;i<10;i++)box(3.43+i*.137,v+1.61,.156,.023,1.4,.033,ink)
     rod(.16,-.5,.105,.16,h,.105,.061,0x737572)
     rod(0,h-.05,.246,l,h-.05,.246,.075,0x777777)
   }else{
     const u=l*.51,v=y(u)
     plane(l/2,h-1.76,.014,l,3.43,0xf9f4f1,'plaster',3.3)
     // Manchas irregulares de escorrentía debajo de la albardilla.
     const r=prng(2701)
     lod(1)
     for(let i=0;i<38;i++){
       const a=.14+r()*(l-.28),b=h-.13-r()*.105
       for(let j=0;j<5;j++){
         const x=a+(r()-.5)*.23,d=.01+r()*.027
         plane(x,b-r()*.114,.018,d,d*(.63+r()*1.35),j%2?0xc6bdb2:0xd9d3cd)
       }
     }
     lod(5)
     box(u,v+.83,.094,.134,.436,.152,0x484644)
     rod(u,v+.53,.28,u,v+1.15,.28,.141,0x126bb5,10,.222)
     rod(u,v+1.138,.28,u,v+1.188,.28,.237,0x21232a,10)
     rod(u,v+1.235,.227,u,v+1.277,.227,.232,0x2684d0,10)
     for(const s of [-1,1])rod(u+s*.194,v+1.12,.247,u+s*.194,v+1.255,.247,.022,0x627674,5)
     box(l-.47,y(l-.47)+.65,.03,.484,.608,.072,0x6a6661)
     plane(l-.47,y(l-.47)+.65,.079,.394,.508,0xc8bcac)
   }
 }
 if(mode==='front'){
   for(let u of [1.73,5.19,12.76,16.3])bay(u,1.91)
   for(let u of [8.78,18.48])bay(u,1.24,.037,true)
   plane(8.78,3.021,.18,1.31,.48,0xffffff,'libraryNotice')
   for(let u of [.55,17.58]){
     let [x,y,z]=pt(u,2.95,.28)
     rod(u,2.93,0,u,2.94,.37,.025,ink,4)
     tube([x,y,z],[x,y+.332,z],.086,.132,0xffe6c6,4)
     tube([x,y+.332,z],[x,y+.46,z],.18,.024,ink,4)
   }
 }
}
// Tras la tapia de García Lorca asoman las dos condensadoras del ala
// interior. La pendiente de teja queda entre ellas y la papelera azul.
function rearServices(e,f){
 const {pt,box,plane,rod,l}=between(e,f,0)
 const zinc=0x88847d,ivory=0xdedbcf
 lod(0)
 // Retorno del ala del colegio detrás de la cumbrera.
 box(2.15,27.18,-6.18,7.1,2.13,3.34,0xe8c9bc)
 box(2.15,28.24,-4.43,7.28,.13,.24,0xb99c89)
 plane(2.15,28.43,-7.85,7.1,.39,0xe8c9bc)
 face([pt(-1.48,28.31,-4.31),pt(5.78,28.31,-4.31),pt(5.78,28.64,-7.95),pt(-1.48,28.64,-7.95)],
   0xc98262,'tile',[0,0,3.63,0,3.63,1.82,0,1.82])
 for(const x of [-1.4,5.7])face([pt(x,28.24,-4.51),pt(x,28.24,-7.85),pt(x,28.64,-7.85),pt(x,28.32,-4.51)],0xe8c9bc)
 rod(.08,27.52,-4.46,5.62,27.52,-4.46,.026,zinc,5)
 for(const x of [1.73,4.16]){
   box(x,27.86,-4.296,.838,.56,.349,ivory)
   box(x,27.57,-4.291,.88,.042,.431,zinc)
   rod(x-.096,27.86,-4.125,x-.096,27.86,-4.108,.228,0x6a6865,14)
   lod(1)
   for(let j=-4;j<=4;j++){
     const r=Math.sqrt(.216**2-(j*.046)**2)
     plane(x-.096,27.86+j*.046,-4.098,2*r,.013,0xb8b7ae)
   }
   rod(x-.096,27.86,-4.097,x-.096,27.86,-4.089,.046,ivory,8)
   plane(x+.274,28.045,-4.11,.138,.048,0x7d8893)
   rod(x+.438,27.77,-4.36,x+.51,27.52,-4.46,.022,0xc0bdb4,5)
   lod(0)
 }
 // Bajante y conducto de servicio en el extremo opuesto del tejado.
 rod(l-.15,26.86,-.56,l-.15,27.67,-.56,.071,zinc,7)
 rod(l-.15,27.67,-.56,l-.15,27.75,-.28,.071,zinc,7)
 rod(l-.12,27.47,-.28,l-.12,27.47,-3.41,.016,0x62544b,5)
 lod(5)
}
function roof(p,eave,k,q){
 const tile=0xd27d58
 function tri(a,b,c){
   const A=[...a],B=[...b],C=[...c]
   face([A,B,C],tile,'tile',[A,B,C].flatMap(([x,y,z])=>uv([x,z])).map(v=>v*.499))
 }
 const a=p.map(([x,z])=>[x,eave+.09,z])
 const U=[k[0],k[1],k[2]],V=[q[0],q[1],q[2]]
 tri(a[0],a[1],U);tri(a[1],a[2],V);tri(a[1],V,U);tri(a[2],a[3],V);tri(a[3],a[0],U);tri(a[3],U,V)
 tube(U,V,.095,.095,0xc17255,6)
 for(let j=0;j<4;j++)tube(a[j],j<2?U:V,.054,.086,0xc2714e,5)
}
function building(){
 const w=houses[27].pts,u=houses[376].pts
 const e=mix(w[10],w[0],.198),f=mix(w[10],w[0],.798)
 chunk(84,-1115,5)
 libraryWall(u[4],u[0],24.54,'annex')
 libraryWall(u[1],u[2],24.54)
 libraryWall(u[2],u[4],24.54)
 roof([u[4],u[0],u[1],u[2]],24.54,[76.29,25.39,-1133.31],[83.69,25.39,-1135.51])
 libraryWall(w[0],w[2],27.58)
 libraryWall(w[2],w[3],27.58,'tower')
 libraryWall(w[3],f,27.58)
 libraryWall(f,w[0],27.58,'north',24.23)
 roof([w[2],w[3],f,w[0]],27.58,[79.22,28.76,-1127.61],[86.64,28.76,-1130.26])
 libraryWall(w[4],w[5],24.79,'front')
 libraryWall(e,f,26.84,'rear',24.67)
 const edge1=[f[0],26.90,f[1]],edge2=[e[0],26.90,e[1]],l=[w[4][0],24.88,w[4][1]],r=[w[5][0],24.88,w[5][1]]
 const ridge1=[86.96,27.58,-1127.24],ridge2=[93.42,27.38,-1109.64]
 face([l,r,ridge2,ridge1],0xcb7053,'tile',[0,0,9,0,9,3.5,0,3.5])
 face([ridge1,ridge2,edge2,edge1],0xcb7053,'tile',[0,0,9,0,9,1.47,0,1.47])
 rearServices(e,f)
 libraryWall(w[5],w[6],27.38)
 libraryWall(w[6],w[7],27.38,'tower',21.5)
 libraryWall(w[7],w[8],27.38,'tower',21.98)
 libraryWall(w[8],w[9],27.38)
 libraryWall(w[9],w[10],27.38,'school',24)
 libraryWall(w[10],e,27.38,'rear',24.38)
 libraryWall(e,w[5],27.38)
 roof([w[6],w[7],w[10],e],27.38,[87.1,28.76,-1103.22],[94.8,28.76,-1107.53])
 roof([w[8],w[9],w[10],w[7]],27.38,[75.75,28.82,-1093.16],[85.22,28.82,-1098.86])
}
function fountain(){
 const [x,z]=local(3.2,.18),y=Y(x,z)
 chunk(x,z)
 const {rod,pt}=frame(x,y,z),edge=0xc4b49a
 solid(x,z,1.81)
 function bowl(profile,n=32){
   function point(j,[r,h]){return pt(cos(j*TAU/n)*r,h,sin(j*TAU/n)*r)}
   for(let j=0;j<n;j++)for(let k=1;k<profile.length;k++){
     const a=profile[k-1],b=profile[k]
     face([point(j,a),point(j+1,a),point(j+1,b),point(j,b)],b[2]||0x948267,'rock',[j*.17,a[1],(j+1)*.17,a[1],(j+1)*.17,b[1],j*.17,b[1]])
   }
 }
 bowl([[1.83,-.03],[1.83,.08],[1.68,.125],[1.68,.485],[1.77,.5],[1.77,.58],[1.48,.61],[1.43,.54],[1.43,.25]])
 rod(0,.35,0,0,.39,0,1.46,0x569b9c,32)
 for(const [h,r] of [[.35,.96],[1.48,.51]]){
   const H=h+r*1.25
   bowl([[.48*r,h],[.46*r,h+r*.24],[.31*r,h+.38*r],[.35*r,h+.83*r],[.79*r,H-.28*r],[r,H-.19*r],[1.02*r,H],[.86*r,H+.016],[.78*r,H-.22*r]],24)
   rod(0,H-.1,0,0,H-.053,0,r*.85,0x67a8a8,24)
   for(let i=0;i<8;i++){
     let a=i*TAU/8,prev
     for(let k=0;k<=5;k++){
       let t=k/5,rad=r*(1.015+t*.23),p=pt(rad*cos(a),H-(H-h-.036)*t*t,rad*sin(a))
       if(prev)tube(prev,p,.011,.008,0xb3dedb,3)
       prev=p
     }
   }
 }
 rod(0,2.03,0,0,2.39,0,.16,edge,10,.094)
 blob(...pt(0,2.46,0),.15,.19,.15,0xe4d9c3,1)
}
function pine(u,v,r,R){
 const [x,z]=local(u,v),h=Y(x,z),{rod,pt}=frame(x,h,z)
 const H=r+4.49+R()*1.25,angle=R()*TAU
 const dl=(R()-.5)*.8,dz=(R()-.5)*.84
 solid(x,z,.205)
 rod(0,-.08,0,dl,H,dz,.24,0x685143,8,.093)
 rod(0,-.04,0,dl*.057,.43,dz*.057,.313,0x56493d,7,.215)
 for(let j=0;j<20;j++){
   const a=j*2.39+angle,t=j/20,X=cos(a),Z=sin(a)
   const d=(j<4?.11:j<14?.57:.36)*r
   const c=pt(dl+d*X,H+r*(t-.66),dz+d*Z)
   if(j%2===0)tube(pt(dl*.61,Math.max(3,c[1]-h-1.6),dz*.61),c,.083,.012,0x554432,5)
   const w=r*(j<4?1.18:.64),m=w*(.78+R()*.38),lean=(R()-.48)*2.09
   const vtx=(i,s)=>[c[0]+i*Z*w+s*sin(lean)*X*m,c[1]+s*cos(lean)*m,c[2]-i*X*w+s*sin(lean)*Z*m]
   face([vtx(-1,-1),vtx(1,-1),vtx(1,1),vtx(-1,1)],tint(0xced4dc,.72+R()*.35+t*.22),'parkPine',[0,0,1,0,1,1,0,1])
 }
}
function gardenPlants(){
 const R=prng(740)
 chunk(66,-1120,4)
 for(const [u,v,w,h] of [[-8.3,-4.7,3.8,19.5],[-1.95,-7.2,6.6,12.2],[4.3,-8.5,6.6,9.3],[1.8,5.9,10.6,3.2],[3.58,-21,4.7,8.5]]){
   tileArea([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>local(u+i*w/2,v+j*h/2)),.016,0x74814d,'old')
   for(let i=0;i<7;i++){
     const [x,z]=local(u+w*(R()-.5)*.88,v+h*(R()-.5)*.91)
     const r=.26+R()*.61
     blob(x,Y(x,z)+.386*r,z,r*.9,r*.69,r*.79,i%3===0?0x384f34:0x465929,0,.17,R)
     for(let q=0;q<5;q++){
       let a=1.25663*q
       frame(x+cos(a)*r*.39,Y(x,z),z+sin(a)*r*.39,sin(a),-cos(a))
         .plane(0,r*.57,0,r*1.86,r*1.39,i%3===0?0x97bfdf:0xf2ee9c,'parkPine')
     }
   }
 }
 for(const p of [[-8.1,-.28,3.31],[-7.68,-9.6,4.12],[-.81,-2.16,3.75],[6.36,-5.51,2.96],[.22,5.91,3.37],[6.55,5.99,2.77],[4.2,-11.6,3.95],[3.5,-21.6,4.7],[-2.65,-13.6,3.31]])pine(...p,R)
}
function play(){
 const orange=0xf16a21,blue=0x1d7f97,yellow=0xf0af32
 for(const [u,v,w,h] of [[3.5,16.3,7.2,6.35],[-5.06,17.1,3.5,5.9]]){
   tileArea([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>local(u+i*w/2,v+j*h/2)),.024,0x62403e,'old')
 }
 const [x,z]=local(3.44,16.6),y=Y(x,z)
 const {rod,box,pt}=frame(x,y,z,.946,-.324)
 solid(x,z,1.06)
 for(let t of [-1,1]){
   for(let s of [-1,1])rod(s*.68,-.18,t*.68,s*.68,2.53,t*.68,.065,blue)
   box(0,1.74,t*.68,1.24,1.03,.095,orange)
   rod(0,1.81,t*.61,0,1.81,t*.754,.246,0xffd05a,12)
   rod(0,1.81,t*.606,0,1.81,t*.76,.182,0x2d6177,12)
   rod(.67,1.19,t*.36,2.8,-.012,t*.36,.074,yellow,7)
   let prev=pt(-.64,1.98,t*.52)
   for(let j=1;j<=7;j++){
     let a=j*PI/14,q=pt(-.64-2.23*sin(a),-.069+2.05*cos(a),t*.52)
     tube(prev,q,.043,.043,0xa54a39,6)
     if(t===1)rod(-.64-2.23*sin(a),-.069+2.05*cos(a),-.52,-.64-2.23*sin(a),-.069+2.05*cos(a),.52,.027,blue,5)
     prev=q
   }
 }
 box(0,1.16,0,1.5,.136,1.5,0xa26039)
 rod(0,2.47,0,0,3.14,0,1.22,blue,4,.02)
 face([pt(.62,1.19,-.35),pt(.62,1.19,.35),pt(2.83,-.051,.35),pt(2.83,-.051,-.35)],0xcbd6d6)
 for(let k=-2;k<=2;k++){const a=pt(k*1.16,0,0);solid(a[0],a[2],.54)}
 const [a,b]=local(-5.14,17.22),f=frame(a,Y(a,b),b,.324,.946)
 for(let s of [-1,1])for(let t of [-1,1])f.rod(s*2.02,-.26,t*1.12,s*2.02,2.42,0,.075,orange)
 f.rod(-2.2,2.43,0,2.2,2.43,0,.072,blue)
 for(let s of [-1,1]){
   f.box(.97*s,.52,0,.63,.094,.291,0x353238)
   for(let t of [-.283,.283])f.rod(.97*s+t,.52,0,.97*s+t,2.43,0,.017,ink,5)
   const p=f.pt(.97*s,.5,0);solid(p[0],p[2],.38)
 }
}
export function library(scene,lamp,bench){
 surfaces()
 chunk(66,-1118,5)
 tileArea(garden)
 parkWalls()
 building()
 fountain()
 gardenPlants()
 chunk(72,-1103)
 play()
 for(let [u,v,s,t] of [[-1.61,.48,1,0],[4.73,3.86,0,1],[-6.3,4.15,0,-1],[7.035,-3.18,1,0],[-1.45,10.64,0,1]]){
   const [x,z]=local(u,v),dx=s*.324-t*.946,dz=s*.946+t*.324
   const h=Y(x,z),{box,rod}=frame(x,h,z,dx,dz)
   for(let j of [-.81,.81]){
     box(j,.201,0,.105,.545,.52,0xab9f8c)
     rod(j,.178,-.159,j,.978,-.322,.063,0xafa392,4)
   }
   for(let j=-1;j<2;j++){
     box(0,.46,j*.172,2.08,.067,.154,0xb9a682)
     box(0,.765+j*.13,-.274-j*.024,2.08,.114,.066,0xb19d82)
     solid(x+j*.689*dx,z+j*.689*dz,.32)
   }
 }
 for(let [u,v] of [[-1.67,-1.69],[7.8,3.98],[-7.62,8.1],[-4.83,-13.79]]){
   let [x,z]=local(u,v)
   lamp(x,z,Y(x,z),3.34)
 }
}
