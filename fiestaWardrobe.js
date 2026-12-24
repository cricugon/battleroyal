import * as T from 'three'

const {smoothstep:smooth,lerp}=T.MathUtils
const {abs,PI}=Math

// Los paneles y la piel se proyectan sobre las mismas UV que los avatares.
// Un mapa pequeño por atuendo, creado solo al entrar en la escena.
function cloth(role){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=512
 const g=sheet.getContext('2d')
 g.scale(.5,.5)
 const rect=(color,...p)=>{g.fillStyle=color;g.fillRect(...p)}
 const circle=(color,x,y,r)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 function poly(color,...xy){
  g.beginPath()
  for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1])
  g.closePath()
  g.fillStyle=color;g.fill()
 }
 const ivory='#f3ecda',navy='#141d32',gold='#bb9a60'
 const [shirt,trousers]={
  fabio:['#434b4c','#b28e60'],teniente:['#236044','#e4cda2'],
  guitar:['#9e3036','#25212c'],slim:['#e8e2d3','#2a4157'],violet:['#743cb2','#542889']
 }[role]
 rect(shirt,0,0,1024,1024)
 rect(trousers,0,620,890,404)
 const pocket=(x,y,w,h)=>{
  rect('#11182299',x,y,w,h)
  rect(shirt,x+3,y+3,w-6,h-6)
  rect('#11182299',x,y+20,w,7)
  rect('#ffffff30',x,y,w,4)
  circle(gold,x+w/2,y+12,5)
 }
 if(role==='fabio'){
  rect('#303534',212,0,30,622)
  rect('#ffffff3c',216,0,3,622)
  rect('#111c1bd0',242,0,4,622)
  for(const s of [-1,1]){
   const x=224+s*107
   pocket(x-59,410,118,166)
   rect('#303536',x-11,222,22,148)
   rect('#ffffff37',x+2,222,3,147)
   rect('#112738',x-78,0,156,111)
   for(let i=0;i<6;i++){
    rect('#147567a8',x-73+i*25,0,12,111)
    rect('#d6e5e7cc',x-71+i*25,0,3,111)
    rect('#d6e5e7cc',x-76,4+i*21,152,4)
    rect('#efedef99',x-76,11+i*21,152,2)
   }
  }
  poly('#493631',81,0,368,0,304,121,224,174,144,122)
  poly(ivory,138,0,309,0,268,114,224,167,183,116)
  poly('#baac9c',177,0,273,0,224,150)
  for(let y=228;y<620;y+=88){circle('#131c20',227,y,11);circle(gold,226,y,8);circle('#e5d6af',223,y-2,3)}
  circle('#14191a',226,170,13);circle('#abada2',226,170,11);circle('#343435',226,170,7)
  for(const y of [461,487,505])rect('#292b2a',896,y,128,4)
 }else if(role==='teniente'){
  // Jersey de punto con escote en pico. Asoman el cuello y los puños de la camisa.
  const knit='#17432f',oxford='#edf3f7',leather='#59321f'
  for(let x=0;x<1024;x+=6)rect('#daf1db13',x,0,2,620)
  poly(knit,84,0,364,0,224,208)
  poly('#548265',91,0,357,0,224,197)
  poly(knit,94,0,354,0,224,192)
  poly(oxford,110,0,338,0,224,168)
  rect('#bbcbd1',216,68,3,82)
  for(const [x,y,w,h] of [[0,557,896,63],[896,532,128,55]]){
   rect(knit,x,y,w,h)
   for(let u=x;u<x+w;u+=7)rect('#6093757a',u,y,3,h)
   rect('#11282080',x,y,w,4)
  }
  rect(oxford,896,587,128,45)
  rect('#b9ccd4',896,590,128,3)
  // Correa de cuero, pespuntes, trabillas de la propia tela y hebilla de latón.
  rect(leather,0,620,896,31)
  for(const y of [625,647])rect('#b38455',0,y,896,1.8)
  for(const x of [149,305,575,770]){
   rect('#49301d77',x-11,620,22,32)
   rect(trousers,x-8,620,16,34)
  }
  rect('#e3c587',190,622,68,28)
  rect('#402517',196,627,56,18)
  rect('#edd79d',219,634,37,4)
  for(const x of [172,274,290])circle('#281d1a',x,635,3)
 }else if(role==='violet'){
  for(const x of [224,672]){
   poly('#472070',x-224,122,x,217,x+224,122,x+224,206,x,301,x-224,206)
   poly('#efbdf2',x-224,135,x,230,x+224,135,x+224,155,x,250,x-224,155)
   poly(ivory,x-224,194,x,289,x+224,194,x+224,202,x,297,x-224,202)
   rect('#321949',x-224,570,448,53)
   for(const s of [-1,1]){
    for(const n of [119,132,145])rect('#f1d8f6',x+n*s,629,6,386)
    poly('#341753',x+124*s,407,x+134*s,414,x+84*s,491,x+74*s,484)
   }
  }
  rect('#2b1142',218,0,12,620)
  rect('#ffcf78',223,0,3,609)
  rect(gold,220,128,9,24)
  for(const y of [190,215,240])rect('#f1dafd',896,y,128,11)
  rect('#311649',899,443,125,179)
 }else{
  const dark=role==='guitar'
  if(dark)for(let y=5;y<597;y+=26){
   for(let x=14+(y%52>25?13:0);x<1024;x+=26)circle('#ffcec064',x,y,3)
  }
  poly(dark?'#251d23':navy,126,0,319,0,224,195)
  poly('#b77957',184,0,271,0,224,115)
  rect('#16171f70',222,194,5,414)
  rect('#ffffff2e',228,194,2,414)
  for(let y=210;y<585;y+=65)circle(dark?gold:navy,225,y,5)
  if(dark){
   circle(gold,224,132,14);circle('#672c22',224,132,10)
   poly(gold,179,29,227,130,269,29,266,45,226,137,182,45)
  }else{
   pocket(263,244,82,89)
   for(const y of [392,406,420])rect(navy,896,y,128,5)
  }
  rect('#231c19',0,580,896,41)
  rect(gold,196,582,56,36);rect('#2f2220',201,587,46,26)
 }
 const tex=new T.CanvasTexture(sheet)
 tex.colorSpace=T.SRGBColorSpace
 tex.flipY=false
 return tex
}

function tailor(mesh,role,waist){
 const geometry=mesh.geometry.clone()
 const {position,cut,uv}=geometry.attributes
 const base=mesh.skeleton.boneInverses[0].elements
 for(let i=0;i<position.count;i++){
  const x=(position.getX(i)*base[0]+base[12])*1000
  const y=(position.getY(i)*base[5]+base[13])*1000+895
  const z=(position.getZ(i)*base[10]+base[14])*1000
  const arm=cut.getX(i)>800
  if(role==='teniente'&&cut.getW(i)>0&&!arm){
   // El cinturón sigue la cintura inclinada del pantalón. El cuello doblado
   // tiene su propia isla y toma la tela clara del interior del escote.
   if(cut.getW(i)<4)cut.setY(i,618+uv.getY(i)*920)
   else if(y>1440&&abs(uv.getX(i)*1536-512)>170)cut.setXYZ(i,0,40,1)
  }
  const belly=arm?0:(1-smooth(abs(y-1094),46,390))*(1-smooth(abs(x),166,210))
  const jaw=(1-smooth(abs(y-1595),7,59))*smooth(z,10,75)
  const cheek=(1-smooth(abs(y-1640),7,39))*smooth(abs(x),19,51)*smooth(z,40,90)
  const nose=(1-smooth(abs(x),8,26))*(1-smooth(abs(y-1640),6,29))*smooth(z,114,136)
  const face=role==='teniente'?-.45:role==='fabio'||role==='guard'?1:waist*.6
  const baggy=role==='violet'&&cut.getW(i)>0
  const pant=baggy&&cut.getW(i)<4?smooth(y,141,255)*(1-smooth(y,713,945)):0
  const sleeve=baggy&&arm?(1-smooth(abs(y-1130),49,238)):0
  const offset=pant*(x-Math.sign(x)*104)*.28+sleeve*(x-Math.sign(x)*(266-(y-860)*.13))*.3
  const dx=x*(.24*waist*belly+.08*jaw*face+.059*face*cheek+.1*nose*face)+offset
  const dz=belly*waist*(129*smooth(z,-52,128)-14)+face*(5*cheek+4*jaw-4*nose)+pant*.25*z+sleeve*.2*z
  position.setX(i,position.getX(i)+dx/(base[0]*1000))
  position.setZ(i,position.getZ(i)+dz/(base[10]*1000))
 }
 mesh.geometry=geometry
 return geometry
}

// Tono y densidad de la barba, cejas y variante del sombreado compartido.
const faces={
 fabio:[0x948e88,.44,1,1],teniente:[0x261815,.93,.86,2],guard:[0x28201e,.86,.71,3],
 violet:[0x1e1713,.92],red:[0xac5c2c,.99],guitar:[0x241914,.32],slim:[0x211c1a,.1]
}
function face(material,role,uniformMap){
 const [shade,amount,brow=.33,id=0]=faces[role],color=new T.Color(shade)
 const before=material.onBeforeCompile
 material.customProgramCacheKey=()=>'fiestaRostro'
 material.onBeforeCompile=(shader,renderer)=>{
  before(shader,renderer)
  if(uniformMap)shader.uniforms.uniformMap.value=uniformMap
  shader.uniforms.fiestaBeard={value:new T.Vector4(color.r,color.g,color.b,amount)}
  shader.uniforms.fiestaBrow={value:brow}
  shader.uniforms.fiestaRole={value:id}
  shader.uniforms.lining.value.set(role==='fabio'?0xcabdab:role==='teniente'?0xc2d6e0:role==='violet'?0x592691:role==='guitar'?0x342027:0x19312b)
  shader.fragmentShader=`uniform vec4 fiestaBeard;
  uniform float fiestaBrow;
  uniform int fiestaRole;
  const int FABIO=1, TENIENTE=2, GUARDIA=3;
  `+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   // Tapar la botonadura original sólo donde la cubre el jersey.
   if(fiestaRole==TENIENTE && vCut.w>4. && vCut.z>0.){
    float knit=smoothstep(164.,182.,vCut.y)*(1.-smoothstep(12.,32.,abs(vCut.x)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1./vCut.w),knit);
   }
  `).replace('#include <color_fragment>',`
   #include <color_fragment>
   if(vCut.w < -.5 && vMapUv.x > .66667 && vMapUv.y < .28){
    float x=abs(vCut.x),y=vCut.y,z=vCut.z;
    float jaw=y-.0078*x*x;
    float chin=(1.-smoothstep(-2.,13.,jaw-6.*step(.3,fiestaBeard.r)))*smoothstep(-45.,-8.,y);
    float side=smoothstep(61.,69.,x)*smoothstep(20.,32.,z)*(1.-smoothstep(43.,49.,z))*smoothstep(6.,31.,y);
    float moustache=(1.-smoothstep(3.,10.,abs(y-34.+.008*x*x)))*(1.-smoothstep(21.,36.,x));
    float tuft=1.-smoothstep(.2,1.15,length(vec2(x/9.,(y-10.)/6.)));
    float lip=(1.-smoothstep(4.,8.,abs(y-23.)))*(1.-smoothstep(21.,29.,x));
    vec2 uv=vec2(99.*atan(vCut.x,max(1.,abs(z))),y+.8*x)*vec2(.52,.38);
    vec3 hash=fract(floor(uv.xyx)*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    vec2 seed=fract((hash.xx+hash.yz)*hash.zy)-.5;
    float grain=(1.-smoothstep(.05,.4,length((fract(uv)-.5-.59*seed)*vec2(1.33,.75))))-.15;
    grain*=1.-smoothstep(.25,.95,length(fwidth(uv)));
    float beard=max(side,max(max(chin,tuft),moustache)*smoothstep(12.,44.,z))*(1.-lip);
    float arch=y-106.-.17*x+.013*pow(max(0.,x-30.),2.);
    float brow=(1.-smoothstep(1.,6.+fwidth(arch),abs(arch)+.64*grain))*smoothstep(4.,14.,x)*(1.-smoothstep(34.,58.,x))*smoothstep(73.,101.,z);
    vec3 bristle=fiestaBeard.rgb;
    if(fiestaRole==GUARDIA){
     float forehead=smoothstep(115.,143.,y)*smoothstep(27.,64.,z);
     float wrinkle=abs(y+.002*x*x+.54*sin(x*.32)-140.);
     vec3 tanSkin=vec3(.512,.218,.108)*(1.+.045*grain-.13*(1.-smoothstep(.2,2.,wrinkle)));
     diffuseColor.rgb=mix(diffuseColor.rgb,tanSkin,forehead);
     // Bigote recortado y barba corta algo canosa en la barbilla.
     float shadow=(1.-smoothstep(2.,33.,jaw))*smoothstep(-44.,-12.,y)*(1.-.52*smoothstep(-7.,28.,y));
     float whisker=(1.-smoothstep(4.,12.,abs(y-34.+.008*x*x)))*(1.-smoothstep(26.,38.,x));
     beard=max(.72*side,max(max(shadow,whisker),.68*tuft)*smoothstep(12.,44.,z))*(1.-lip);
     float grey=(1.-smoothstep(14.,38.,x))*(1.-smoothstep(2.,16.,y));
     bristle+=vec3(.18,.17,.16)*grey*(.6+grain);
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,bristle*(.98-.43*grain),clamp(fiestaBeard.w*(.98+grain*.36)*beard,0.,1.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.032,.019,.014),fiestaBrow*brow);
    if(fiestaRole==FABIO){
     // La textura del modelo también lleva pelo pintado. Prolongar la piel
     // sobre la coronilla y dejar una franja de canas detrás de las orejas.
     float scalp=max(smoothstep(116.,143.,y),(1.-smoothstep(-20.,8.,z))*smoothstep(-18.,21.,y));
     scalp=max(scalp,smoothstep(55.,71.,x)*smoothstep(86.,113.,y));
     float fringe=(1.-smoothstep(100.,145.,y+.35*z))*smoothstep(12.,48.,y)*(1.-smoothstep(23.,63.,z));
     vec3 skin=vec3(.617,.305,.178)*(1.+.035*grain);
     vec3 grey=vec3(.24,.22,.20)*(.75+.45*grain);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(skin,grey,fringe),scalp);
     float orbit=length(vec2((x-33.)*.49,y-86.));
     float bag=(1.-smoothstep(.4,2.1,abs(orbit-16.)))*(1.-smoothstep(68.,84.,y));
     float fold=abs(mod(y+.003*x*x+.48*sin(x*.37)+.5*sin(y*.27+x*.12),8.6)-4.3);
     float crease=(1.-smoothstep(.25,1.5,fold))*smoothstep(116.,124.,y)*(1.-smoothstep(141.,147.,y));
     float line=length(vec2(x-8.,.56*(y-8.)));
     float smile=(1.-smoothstep(.5,3.8,abs(line-28.)))*smoothstep(10.,35.,x);
     diffuseColor.rgb*=1.-(.34*bag+.23*crease+.32*smile)*smoothstep(60.,100.,z);
    }
   }else if(vCut.w==0. && vCut.y>75.){
    diffuseColor.rgb*=mix(vec3(.39,.19,.085),vec3(1.),smoothstep(.19,.49,diffuseColor.r));
   }
  `)
 }
}

// Mechones con sección elíptica y puntas irregulares. El largo en el mentón
// se mantiene separado del cuello al girar y la boca queda libre para cantar.
function chinHair(head,lite){
 const xyz=[],rgb=[],idx=[]
 const color=new T.Color(0x291e18)
 const {sin,cos}=Math
 const slices=lite?4:6,stops=lite?4:5
 function lock(root,tip,width,depth,seed){
  const first=xyz.length/3,shade=.92+.29*sin(seed*21.2)
  for(let i=0;i<=stops;i++){
   const t=i/stops
   const x=lerp(root[0],tip[0],t)+1.4*sin(t*9+seed)*t
   const y=lerp(root[1],tip[1],t)
   const z=lerp(root[2],tip[2],t)+7*sin(3*t)
   const size=(1-t)**.52*(.45+.55*smooth(t,0,.2))
   for(let j=0;j<slices;j++){
    const a=2*PI*j/slices,lum=shade*(.83+t*.13+.11*cos(a))
    xyz.push((x+width*size*cos(a))*.001,y*.001,(z+depth*size*sin(a))*.001)
    rgb.push(color.r*lum,color.g*lum,color.b*lum)
    if(i){
     const u=first+i*slices+j,v=first+i*slices+(j+1)%slices
     idx.push(u-slices,u,v,v,v-slices,u-slices)
    }
   }
  }
 }
 const half=lite?10:16
 for(let i=-half;i<=half;i++){
  const t=i/half,s=abs(t)
  const root=[46*t,4+20*s*s,104-32*s*s]
  const tip=[30*t,-209+115*s**1.55+14*sin(i*7),154-17*s]
  lock(root,tip,8,11,i)
  lock([root[0],root[1]-6,root[2]-22],[tip[0],tip[1]+4,tip[2]-14],11,20,i+2.7)
 }
 for(const s of [-1,1])for(let i=0;i<8;i++){
  const u=i/7
  lock([s*(3+24*u),35-4*u,125-10*u],[s*(17+22*u),30-18*u,122-13*u],4,4,73+i)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geometry.setIndex(idx)
 geometry.computeVertexNormals()
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92})
 const beard=new T.Mesh(geometry,material)
 head.add(beard)
 return ()=>{beard.removeFromParent();geometry.dispose();material.dispose()}
}

function styleHair(head,role){
 const hair=head.children.find(child=>child.isMesh)
 if(role==='fabio'){hair.visible=false;return}
 const {position:p}=hair.geometry.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  if(role==='guitar'){
   // Peinar hacia atrás a ambos lados de la cara y ondular la nuca.
   const k=smooth(abs(x),.055,.084)*(1-smooth(y,.023,.165))
   const neck=(1-smooth(y,.005,.089))*(1-smooth(z,-.032,.094))
   p.setXYZ(i,x*(1+.012*k)+Math.sin(80*y+29*x)*.003*k,y-.067*neck+.014*k,z-.063*k-.012*neck)
  }else if(role==='guard'){
   // Retirar el flequillo sobre la bóveda de la cabeza sin mover la nuca.
   const k=smooth(y,.156,.246)
   const a=smooth(z,.027,.077)*(.32+.18*smooth(abs(x),.021,.067))
   const h=y-.10-.019*k,d=z-.016-.012*k,c=Math.cos(a),s=Math.sin(a)
   p.setXYZ(i,x*(1-.10*smooth(abs(x),.045,.09)),.10+h*c+d*s,.016+d*c-h*s)
  }else if(role==='teniente'){
   const k=smooth(y,.195,.265)
   p.setXYZ(i,x,y-.016*k,z-.005*k)
  }
 }
 if(role==='guard')hair.geometry.computeVertexNormals()
}

export function dressFiesta(actor,role,waist){
 const mesh=actor.children[0],head=actor.userData.joints.Head
 const geometry=tailor(mesh,role,waist)
 const uniformMap=role==='guard'||role==='red'?null:cloth(role)
 face(mesh.material,role,uniformMap)
 if(role==='fabio'||role==='guitar'||role==='teniente'||role==='guard')styleHair(head,role)
 const removeBeard=role==='violet'&&chinHair(head,mesh.material.map.image.width<1024)
 return ()=>{geometry.dispose();uniformMap?.dispose();if(removeBeard)removeBeard()}
}
