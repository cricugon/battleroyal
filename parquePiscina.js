import * as T from 'three'
import {addTex,blob,chunk,face,frame,grain,tint,tube} from './geometry.js'
import {barrier,meshHeight,prng,solid} from './world.js'
import {piedra} from './lorcaPiedra.js'
import {pond,point,rim,walks,flagstones,benches,stoneSeats,gates,signs,rails,patio,hut,westStep,stepWidth,rise,steps,parkEdges,parkPosts} from './shared/charca.js'

const iron=0x293339,rock=0xc9b394,oak=0x986842,brick=0xb36a48
const {x,z,dx,dz,L,W,y}=pond
const onGround=([a,b],offset=0)=>[a,meshHeight(a,b)+offset,b]
const join=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const normal=([a,b],[c,d])=>{
 const l=Math.hypot(c-a,d-b)
 return [(b-d)/l,(c-a)/l]
}

// Una solera de hormigón con sardinel de barro y juntas transversales.
// Se remuestrean también los bordes para seguir la pendiente del terreno.
function pavement(){
 addTex('sardinel',384,768,(g,w,h)=>{
  const random=prng(385)
  grain(g,w,h,34,214)
  g.fillStyle='#eddfc729';g.fillRect(0,0,w,h)
  function tile(a,b,u,v){
   g.fillStyle='#6b5445';g.fillRect(a,b,u,v)
   g.fillStyle=['#a65536','#c06d50','#c77850','#b76542','#cf825f'][Math.floor(random()*5)]
   g.fillRect(a+1,b+1,u-2,v-2)
   g.fillStyle='#f6d6988a';g.fillRect(a+1,b+1,2,v-2)
  }
  for(const a of [0,w-23])for(let i=0;i<16;i++)tile(a,i*48,23,48)
  for(let i=0;i<8;i++)tile(23+42.25*i,0,42.25,20)
  g.fillStyle='#47352035';g.fillRect(23,0,3,h);g.fillRect(w-27,0,4,h)
  for(let i=0;i<10000;i++){
   g.fillStyle=i%2?'#71483420':'#f7eed94a'
   g.fillRect(random()*w,random()*h,random()*4,random()*2)
  }
 })
 for(const [index,line] of walks.entries()){
  const stone=line===flagstones,half=stone?.71:index===3?.83:.89
  const side=line.map((p,i)=>{
   const a=i?normal(line[i-1],p):normal(p,line[1])
   const b=i<line.length-1?normal(p,line[i+1]):a
   const r=half/(1+a[0]*b[0]+a[1]*b[1])
   return [(a[0]+b[0])*r,(a[1]+b[1])*r]
  })
  let offset=0
  for(let j=1;j<line.length;j++){
   const a=line[j-1],b=line[j],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/.52)
   chunk(...a,4)
   const cross=normal(a,b).map(u=>u*half)
   const pos=(i,t)=>{
    const p=join(a,b,i/n)
    const v=join(i<n/2?side[j-1]:side[j],cross,Math.min(1,d*.58,Math.min(i,n-i)*d/n*.92))
    return onGround([p[0]+t*v[0],p[1]+t*v[1]],.041+index*.0035)
   }
   for(let i=0;i<n;i++){
    const u=offset+i*d/n/3.5,v=u+d/n/3.5
    for(let k=0;k<4;k++){
     const l=k*.5-1,r=l+.5
     const pts=[pos(i,l),pos(i,r),pos(i+1,r),pos(i+1,l)]
     if(stone)face(pts,0xeafeff,'lorcaLajas',pts.flatMap(([a,,b])=>[a/4,b/4]))
     else face(pts,0xfffdf4,'sardinel',[k/4,u,(k+1)/4,u,(k+1)/4,v,k/4,v])
    }
    for(const sign of [-1,1]){
     if(stone)face([pos(i,sign),pos(i+1,sign),pos(i+1,sign*1.14),pos(i,sign*1.14)],brick)
     const p=pos(i,sign),q=pos(i+1,sign)
     face([p,q,[q[0],q[1]-.1,q[2]],[p[0],p[1]-.1,p[2]]],brick)
    }
    if(index===0&&j>=5){
     face([pos(i,1),pos(i+1,1),pos(i+1,1.22),pos(i,1.22)],0x70685c)
     face([pos(i,1.22),pos(i+1,1.22),pos(i+1,1.33),pos(i,1.33)],brick)
    }
   }
   offset+=d/3.5
  }
 }
}

// Agua verdosa a la sombra, reflejo azul rasante y ondas pequeñas en la lámina.
// La única superficie animada es el plano interior. El pretil proyecta sombra.
function water(scene){
 const time={value:0}
 const material=new T.MeshLambertMaterial()
 material.onBeforeCompile=shader=>{
  shader.uniforms.seconds=time
  shader.vertexShader='varying vec2 basin;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n basin=(uv-.5)*vec2(16.,10.);')
  shader.fragmentShader='varying vec2 basin; uniform float seconds;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 p=basin;
   float t=seconds*.74;
   vec2 d=vec2(8.,5.)-abs(p);
   float edge=min(d.x,d.y);
   float chop=sin(p.x*10.+p.y*4.+t)+.67*sin(p.y*17.-p.x*5.-t*1.6);
   float wave=sin(p.y*31.+p.x*12.+chop+t)+.6*cos(p.x*21.-p.y*13.-chop-t);
   vec3 view=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
   vec3 ray=reflect(-view,normalize(vec3(.004*chop,1.,.007*wave)));
   float fresnel=pow(1.-clamp(ray.y,0.,1.),2.);
   vec2 sky=ray.xz/max(ray.y,.12);
   float mottling=sin(sky.x*5.+sky.y*3.)+.48*cos(sky.y*9.+sky.x*4.)+.24*sin(sky.x*21.-sky.y*25.);
   float trees=smoothstep(.07,.88,mottling+length(sky)*.24-.37);
   vec3 reflected=mix(vec3(.144,.324,.57),vec3(.059,.092,.032),trees);
   vec3 bottom=mix(vec3(.32,.276,.091),vec3(.075,.118,.074),smoothstep(.0,2.8,edge+chop*.06));
   vec3 col=mix(bottom,reflected,.37+.51*fresnel);
   col+=vec3(.003,.004,.005)*wave+.035*pow(max(0.,wave*.621),18.);
   diffuseColor.rgb=col*(.45+.55*smoothstep(.05,.51,edge));
  `)
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(2*L,2*W),material)
 mesh.rotation.set(-Math.PI/2,-Math.atan2(dz,dx),0,'YXZ')
 mesh.position.set(x,y+.082,z)
 mesh.onBeforeRender=()=>{time.value=performance.now()*.001}
 mesh.receiveShadow=true
 scene.add(mesh)
}

function basin(scene){
 const random=prng(873)
 chunk(x,z,4)
 water(scene)
 for(let i=0;i<4;i++){
  const [a,b]=rim[i],[c,d]=rim[(i+1)%4],len=i%2?2*W:2*L
  const {box,plane,rod,pt}=frame(a,y,b,(c-a)/len,(d-b)/len)
  for(const s of [-1,1]){
   plane(len/2,-.044,s*.19,len+.38,.728,0xeee7d9,'lorcaLajas',3.65)
   if(s===1)plane(len/2,.132,.193,len,.103,0x948f63,'stone',2.3)
  }
  const count=Math.round(len/.58)
  for(let j=0;j<count;j++){
   const a=len*j/count,b=len*(j+1)/count,h=.33+.02*random()
   box((a+b)/2,h,0,b-a-.004,.071,.42,tint(0xd0c1a8,.8+random()*.22))
   face([pt(a,h+.037,-.207),pt(a,h+.037,.207),pt(b,h+.037,.207),pt(b,h+.037,-.207)],rock,'rock',[a/2,0,a/2,.23,b/2,.23,b/2,0])
  }
  for(const h of [.403,1.251])box(len/2,h,0,len+.041,.034,.032,iron)
  const panels=Math.round(len/2)
  for(let j=0;j<panels*12;j++){
   const u=len*j/(panels*12),r=j%12?.016:.044
   box(u,.807,0,r,.899,r,iron)
  }
  if(i===2)for(const u of [3.15,4.27]){
   rod(u,.214,.185,u,.214,.229,.094,0x8e8477,10)
   rod(u,.214,.23,u,.214,.236,.071,0x292d28,10)
  }
 }
 const {pt}=frame(x,y,z,dx,dz)
 for(const [u,v,w,h] of [[-1.6,.76,.83,.44],[2.37,1.97,.68,.39],[4.05,-3.76,.46,.22],[-5.4,-1.7,.39,.2]]){
  const [a,b,c]=pt(u,0,v)
  blob(a,b+.048,c,w,h*.75,w*.79,0x665f4e,1,.25,random)
  blob(a,b+.04,c,w*1.17,.071,w*.99,0x3e503b,1,.13,random)
 }
}

function masonry({plane,pt},u,v,length,depth,bottom,top,c=rock){
 const a=u-length/2,b=u+length/2,l=v-depth/2,r=v+depth/2
 const rubble=top-bottom>1.3,skin=rubble?'lorcaLajas':'stone',size=rubble?4.21:2.24
 if(rubble)c=0xf5ebd2
 for(const s of [l,r])plane(u,(bottom+top)/2,s,length,top-bottom,c,skin,size)
 for(const i of [a,b])face([pt(i,bottom,l),pt(i,bottom,r),pt(i,top,r),pt(i,top,l)],c,skin,
  [0,0,depth/size,0,depth/size,(top-bottom)/size,0,(top-bottom)/size])
 face([pt(a,top,l),pt(a,top,r),pt(b,top,r),pt(b,top,l)],0xe1d6bc,'rock',
  [0,0,0,depth/2.2,length/2.2,depth/2.2,length/2.2,0])
}

function arbor(){
 chunk(...point(-15,0),4)
 const f=frame(x,patio,z,dx,dz),{box,pt,rod}=f
 const random=prng(179),green=0x465945
 // Losas irregulares de la escalera y la mesa circular de piedra.
 for(let i=0;i<steps;i++){
  const u=westStep+stepWidth*(i+.48)
  let a=-.75
  for(let j=0;j<5;j++){
   const b=j===4?2.75:-.75+.7*(j+1)+.22*(random()-.5)
   masonry(f,u+.026*random(),(a+b)/2,stepWidth+.065,b-a-.009,i*rise-.18,(i+1)*rise+.042+.016*random())
   a=b
  }
 }
 masonry(f,-15.41,1,5.86,5.11,-.27,.063)
 // Lajas sobre el descansillo alto. La zona de la escalera queda abierta.
 masonry(f,-8.768,0,1.14,10.69,rise*steps-.29,rise*steps+.043)
 masonry(f,-18.34,1,.54,4.94,-1.23,.86)
 for(let j=0;j<19;j++)box(-18.21,.079,-1.43+j*.27,.17,.06,.255,tint(brick,.84+.37*random()))
 rod(-15.34,.04,1,-15.34,.74,1,.34,0xa8967d,10,.26)
 rod(-15.34,.724,1,-15.34,.844,1,.93,0xb7ad94,28)
 for(const seat of stoneSeats)for(let i=1;i<seat.length;i++){
  const [a,b]=seat[i-1],[u,v]=seat[i],length=Math.hypot(u-a,v-b)
  const [X,Y,Z]=pt((a+u)/2,0,(b+v)/2)
  const side=frame(X,Y,Z,(dx*(u-a)-dz*(v-b))/length,(dz*(u-a)+dx*(v-b))/length)
  masonry(side,0,0,length+.073,.43,.05,.488)
  side.box(0,.485,0,length+.075,.062,.46,tint(0xbfaf92,.92+.09*random()))
 }
 for(const u of [-17.36,-13.32]){
  for(const v of [-1.09,3.09]){
   masonry(f,u,v,.53,.53,.057,.49)
   rod(u,.43,v,u,2.68,v,.044,green,7)
   for(const s of [-1,1])rod(u,2.18,v,u+s*.42,2.66,v,.019,green,5)
  }
  rod(u,2.64,-1.45,u,2.64,3.45,.058,green,6)
 }
 for(let i=0;i<=7;i++){
  const v=-1.24+i*.64
  rod(-17.72,2.69,v,-12.97,2.69,v,.036,green,6)
 }
 for(let i=0;i<11;i++){
  const u=-17.53+i*.443
  rod(u,2.728,-1.35,u,2.728,3.35,.016,green,4)
 }
 // Sarmientos sobre la celosía, con hojas que asoman por los huecos.
 for(const [v,len] of [[-1.11,4.52],[-.69,3.83],[-.19,2.72],[2.91,2.93]]){
  rod(-17.36,.41,v,-17.36,2.77,v,.035,0x645439,5)
  rod(-17.36,2.77,v,-17.36+len,2.77,v,.023,0x706640,5)
  for(let i=0;i<len*15;i++){
   const u=-17.36+i/15,h=2.74+.12*random(),z=v+(i%2?1:-1)*(.08+.21*random())
   const r=.079+.084*random(),color=tint(0x658033,.67+random()*.55)
   face([pt(u-r,h,z),pt(u,h+.026,z-r),pt(u+r,h-.093,z),pt(u,h+.013,z+r)],color)
  }
 }
}

function hutAndFountain(){
 const [a,b,c,d]=hut,h=meshHeight(a,b)
 chunk(a,b,4)
 const f=frame(a,h,b,c,d),{pt,rod}=f
 masonry(f,0,0,3.37,2.13,-.65,1.49)
 // Caseta baja de piedra, teja envejecida y faldón único hacia el paseo.
 for(const s of [-1,1])face([pt(1.686*s,1.48,-1.065),pt(1.686*s,2.28,-1.065),pt(1.686*s,1.48,1.065)],
  rock,'stone',[0,0,0,.36,1,0])
 f.plane(0,1.88,-1.066,3.37,.8,rock,'stone',2.23)
 face([pt(-1.83,2.35,-1.19),pt(-1.83,1.46,1.24),pt(1.83,1.46,1.24),pt(1.83,2.35,-1.19)],
  0xb18a6b,'tile',[0,1.38,0,0,1.8,0,1.8,1.38])
 for(let i=0;i<21;i++){
  const u=-1.8+.18*i
  rod(u,1.469,1.23,u,2.359,-1.21,.081,i%3?0x9c7658:0xb69b77,6)
 }
 const center=point(-15.085,5.25)
 const spring=frame(center[0],meshHeight(...center),center[1],dx,dz)
 masonry(spring,0,0,1.63,1.04,-.64,2.14)
 spring.plane(0,.68,.526,.71,1.35,0x231e1a)
 for(let j=0;j<12;j++){
  const arch=(i,r)=>spring.pt(Math.cos(i*Math.PI/12)*r,1.35+Math.sin(i*Math.PI/12)*r,.543)
  face([arch(j,0),arch(j,.36),arch(j+1,.36)],0x231e1a)
  face([arch(j,.36),arch(j,.5),arch(j+1,.5),arch(j+1,.36)],j%2?rock:0xb19a79)
 }
 for(let s of [-1,1]){
  const p=spring.pt
  face([p(-.955,2.14,s*.68),p(.955,2.14,s*.68),p(.955,2.55,0),p(-.955,2.55,0)],0xb28e68,'tile',[0,0,1.5,0,1.5,.51,0,.51])
  spring.box(.42*s,.68,.55,.13,1.4,.085,0xc0ad8e)
  face([p(s*.81,2.13,-.68),p(s*.81,2.55,0),p(s*.81,2.13,.68)],rock,'stone',[0,0,.3,.2,.6,0])
 }
}

function entrance(){
 // Señal de madera a dos aguas junto al portillo de mampostería.
 addTex('viverosPanel',384,256,(g,w,h)=>{
  grain(g,w,h,19,225)
  g.fillStyle='#426050';g.fillRect(0,0,w,55)
  g.fillStyle='#fffced';g.font='bold 31px Georgia';g.textAlign='center'
  g.fillText('Parque de la piscina',192,39,358)
  g.save();g.translate(214,157);g.scale(4.6,4.6);g.translate(221,1082)
  function outline(pts){
   g.beginPath()
   for(const p of pts)g.lineTo(...p)
  }
  g.fillStyle='#619a9f';outline(rim);g.fill()
  g.strokeStyle='#a57049';g.lineWidth=.85
  for(const line of walks){outline(line);g.stroke()}
  g.restore()
 })
 for(const [a,b] of gates){
  chunk(a,b,4)
  const f=frame(a,meshHeight(a,b),b,.865,-.502)
  masonry(f,0,0,.585,.57,-.56,1.83)
  f.box(0,1.87,0,.65,.1,.629,0xc6b092)
 }
 for(const [a,b,c,d] of signs){
  chunk(a,b)
  const {box,rod,plane}=frame(a,meshHeight(a,b),b,-c,-d)
  for(const s of [-1,1]){
   rod(s*.65,-.29,0,s*.65,2.04,0,.079,oak,8)
   rod(-.82,1.93,s*.46,.82,1.93,s*.46,.052,0x835b39,7)
   for(let j=0;j<4;j++)box(0,2.222-.083*j,(j+.5)*.117*s,1.73,.085,.146,oak)
   for(let k of [-1,1])rod(.782*k,1.912,s*.47,.782*k,2.29,0,.061,0x7d5531,5)
  }
  box(0,1.391,0,1.35,1.02,.105,0x71472e)
  plane(0,1.39,.054,1.17,.82,0xfffcf6,'viverosPanel')
 }
 for(const line of rails)for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/2.31)
  chunk(...a,4)
  for(let j=0;j<=n;j++){
   const p=join(a,b,j/n)
   if(j||i===1)tube(onGround(p,-.16),onGround(p,1.069),.079,.07,oak,7)
   if(!j)continue
   const q=join(a,b,(j-1)/n)
   for(const h of [.401,.868])tube(onGround(q,h),onGround(p,h),.062,.062,0xa97b51,7)
  }
 }
}

export function parquePiscina(scene,bench){
 piedra()
 pavement()
 basin(scene)
 arbor()
 hutAndFountain()
 entrance()
 for(const seat of benches){chunk(seat[0],seat[1]);bench(...seat)}
 for(const [a,b,r] of parkPosts)solid(a,b,r)
 for(const [a,b,c,d,r] of parkEdges)barrier([a,b],[c,d],r)
}
