import * as THREE from 'three'
import {detailed} from './quality.js'

// Roughness and metalness by surface. One tiny lookup texture keeps different
// finishes in the same skinned draw, including all the glass and tyre rubber.
const FABRIC=0,SKIN=1,HAIR=2,LEATHER=3,PAINT=4,GLASS=5,METAL=6,RUBBER=7
const finishes=new THREE.DataTexture(new Uint8Array([
 0,224,0,255, 0,151,0,255, 0,171,0,255, 0,119,0,255,
 0,74,57,255, 0,32,48,255, 0,82,196,255, 0,210,0,255
]),8,1)
finishes.needsUpdate=true
function actorMaterial(){
 return new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,roughnessMap:finishes,
  metalness:detailed?1:.4,metalnessMap:finishes})
}
const cloth=actorMaterial(),paint=actorMaterial()
if(detailed){
 // Three strips in one atlas: cloth weave, irregular hair strands, skin grain.
 // Bind-space UVs follow the bones. Mipmaps filter the grain at road scale.
 const n=512,texels=new Uint8Array(n*n*4)
 let seed=3819
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
 for(let i=0;i<n*n;i++){
  const x=i%n,y=Math.floor(i/n)
  let tone
  if(y<320)tone=239+8*Math.sin((x+y)*Math.PI/2)+5*Math.cos(y*Math.PI)+5*noise()
  else if(y<448){
    const u=x+.13*y+3*Math.sin(.074*y+x*.012)+1.4*Math.cos(x*.037+y*.102)
    tone=210+13*Math.sin(u*.32)+14*Math.cos(1.41*u)+9*Math.sin(2.44*u)+16*noise()
  }else tone=245+11*noise()
  texels.set([tone,tone,tone,255],4*i)
 }
 const weave=new THREE.DataTexture(texels,n,n)
 weave.channel=1
 weave.wrapS=weave.wrapT=THREE.RepeatWrapping
 weave.magFilter=THREE.LinearFilter
 weave.minFilter=THREE.LinearMipmapLinearFilter
 weave.generateMipmaps=true
 weave.needsUpdate=true
 cloth.map=weave
}
const tau=2*Math.PI, {sin,cos,min,max,sqrt,acos,atan2}=Math
const RGB=new Map()
function rgb(c) {
  if(c.isColor) return c
  if(!RGB.has(c)) RGB.set(c,new THREE.Color(c))
  return RGB.get(c)
}
const tint=(c,x)=>rgb(c).clone().multiplyScalar(x)
const mix=(c,d,t)=>rgb(c).clone().lerp(rgb(d),t)
const V=(a,b)=>a.map((x,i)=>x-b[i])
const Y=[0,1,0], Z=[0,0,1], DOWN=[0,-1,0]
const signs=[-1,1]
function unit(x,y,z){
  const k=1/Math.hypot(x,y,z)
  return [x*k,y*k,z*k]
}
function contour(n,power){
 return Array.from({length:n},(_,i)=>{
  const x=sin(tau*i/n),z=cos(tau*i/n)
  const k=(Math.abs(x)**power+Math.abs(z)**power)**(-1/power)
  return [x*k,z*k]
 })
}
const rounded=contour(detailed?12:8,2.38)
const headShape=contour(detailed?24:16,2.68)
const frames=contour(detailed?20:12,2.56)
const small=contour(detailed?10:8,2)
const rect=[[-1,1],[1,1],[1,-1],[-1,-1]]
// Geometry is constructed in the bind pose, in metres; the player faces +Z.
function kit(base=FABRIC) {
  const pos=[],col=[],nor=[],bones=[],ids=[],weights=[],indices=[],uv=[],threads=[]
  let index=0,finishType=base
  const surface=type=>{finishType=type}
  function bone(parent,x,y,z) {
    const b=new THREE.Bone()
    b.userData.org=[x,y,z]
    b.position.fromArray(parent?V([x,y,z],parent.userData.org):[x,y,z])
    if(parent) parent.add(b)
    index=b.userData.index=bones.push(b)-1
    return b
  }
  function use(b) {index=b.userData.index}
  function vertex(p,n,color,along){
    const c=rgb(color)
    pos.push(...p);nor.push(...n);col.push(c.r,c.g,c.b)
    ids.push(index,0,0,0);weights.push(1,0,0,0)
    uv.push(16+finishType*32,128)
    if(detailed&&base===FABRIC){
      const [x,y,z]=p
      if(finishType===FABRIC)threads.push(x*.56+z*.29,.024+y*.32-z*.061)
      else if(finishType===HAIR)threads.push(along??.5+x*2.35+z*.91,.639+(y-1.37)*.55)
      else if(finishType===SKIN)threads.push(x*.38+z*.19,y>1.4?.471+y*.29:.755+y*.175)
      else threads.push(.5,.91)
    }
  }
  function face(points,dir,color,normals) {
    const p0=points[0], a=V(points[1],p0),b=V(points[points.length-1],p0)
    let nx=a[1]*b[2]-a[2]*b[1], ny=a[2]*b[0]-a[0]*b[2], nz=a[0]*b[1]-a[1]*b[0]
    const len=sqrt(nx*nx+ny*ny+nz*nz)
    if(len<1.e-10) return
    const flip=nx*dir[0]+ny*dir[1]+nz*dir[2]<0
    const scale=(flip?-1:1)/len
    nx*=scale; ny*=scale; nz*=scale
    const j=pos.length/3, multi=Array.isArray(color),flat=[nx,ny,nz]
    for(let i=0;i<points.length;i++){
      vertex(points[i],normals?normals[i]:flat,multi?color[i]:color)
      if(i>=2) indices.push(j,j+i-(flip?0:1),j+i-(flip?1:0))
    }
  }
  // [elevation, width, depth, centre X, centre Z, optional layer colour].
  // Differentiate the tapered profile along and around each ring. Only the
  // end caps have separate vertices, so elbows and cheeks catch soft light.
  function loft(rows,c,shape=rounded,offsetY) {
    const rings=rows.map(([y,w,d,x=0,z=0],i)=>shape.map(([a,b])=>
      [x+a*w/2,y+(offsetY?offsetY(a,b,i):0),z+b*d/2]))
    const N=shape.length,last=rings.length-1
    face(rings[0],DOWN,rows[0][5]??c)
    face(rings[last],Y,rows[last][5]??c)
    // Unwrap the hair around the head, keeping the UV seam at the nape.
    const unwrap=detailed&&finishType===HAIR, stride=unwrap?N+1:N
    for(let i=0;i<rings.length;i++)for(let k=0;k<stride;k++){
      const j=unwrap?(k+N/2)%N:k
      const a=pos.length/3,b=!unwrap&&j===N-1?a+1-N:a+1
      const ring=rings[i],u=V(ring[(j+1)%N],ring[(j+N-1)%N])
      const v=V(rings[min(last,i+1)][j],rings[max(0,i-1)][j])
      vertex(ring[j],unit(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]),rows[i][5]??c,unwrap?k/N:undefined)
      if(i&&k<N)indices.push(a-stride,b-stride,b,a-stride,b,a)
    }
  }
  function box(x,y,z,w,h,d,c){
    const top=rect.map(([a,b])=>[x+a*w/2,y+h/2,z+b*d/2])
    const bottom=top.map(([u,v,t])=>[u,v-h,t])
    face(top,Y,c);face(bottom,DOWN,c)
    for(let i=0;i<4;i++){
      const j=(i+1)%4
      face([bottom[i],bottom[j],top[j],top[i]],[rect[i][0]+rect[j][0],0,rect[i][1]+rect[j][1]],c)
    }
  }
  function finish(mat,center,radius) {
    const root=new THREE.Group(),g=new THREE.BufferGeometry()
    for(const [name,data] of Object.entries({position:pos,normal:nor,color:col})) g.setAttribute(name,new THREE.Float32BufferAttribute(data,3))
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
    g.setAttribute('uv',new THREE.Uint8BufferAttribute(uv,2,true))
    if(threads.length)g.setAttribute('uv1',new THREE.Float32BufferAttribute(threads,2))
    g.setIndex(indices)
    const mesh=new THREE.SkinnedMesh(g,mat)
    for(const b of bones) if(!b.parent) mesh.add(b)
    mesh.bind(new THREE.Skeleton(bones))
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,center,0),radius)
    mesh.castShadow=true; mesh.receiveShadow=true
    root.add(mesh)
    return root
  }
  return {bone,use,face,loft,box,finish,surface}
}

const outfits=[
  // top, trousers, accent, footwear, cut, female, hair, accessory
  [0xc85630,0x35485d,0xffdb94,0xefe7d5,'tee',0,0x412d25,'sunglasses'],
  [0xf5ebce,0x4b7580,0x903839,0x683328,'stripe',1,0x592c20,'bun'],
  [0x2a667e,0xc79962,0xf5ebcc,0x653f2d,'jacket',0,0x35231d,'beard'],
  [0xd08b2d,0x293737,0xede2c6,0xf4eee2,'blouse',1,0x2e201d,'bag'],
  [0x596d47,0x574236,0xe9dabc,0x37291f,'polo',0,0xb8a99a,'cap'],
  [0x9b3449,0x33415b,0xf6d88e,0x5d3537,'jacket',1,0x994423,'bob'],
  [0x324657,0xb79369,0xf2eee3,0xe2dbcd,'stripe',0,0x774832,'pack'],
  [0x3c8782,0xe7d2ab,0xea9859,0x754533,'tee',1,0xc08045,'sunglasses'],
  [0xa7bbc2,0x4a4b4c,0x3b4f68,0x52352a,'polo',0,0xb7b2a7,'glasses'],
  [0xba684f,0x414f46,0xffede0,0x49332b,'blouse',1,0xbcb2a6,'bun'],
  [0x44685e,0x374c5b,0xb05536,0xe9e0bc,'tee',0,0x291e1a,'cap'],
  [0x41465b,0x887063,0xf3ddad,0x59362e,'jacket',1,0x503329,'bag']
]
const skins=[0xd39266,0xe4aa80,0xb97852,0xd18d66,0xc28b6b,0xe9b38e,0xda9a72,0xe4a479,0xd7a079,0xcf8e69,0x975e43,0xe5ac85]
export function makePerson(seed=0) {
  const n=Math.abs(seed|0)%outfits.length
  const [shirt,trouser,detail,shoe,style,f,hair,acc]=outfits[n], skin=skins[n]
  const {bone,use,face,loft,box,finish,surface}=kit()
  const hips=bone(null,0,.88,0), chest=bone(hips,0,.99,0), head=bone(chest,0,1.485,.012)
  const hipWidth=f?.356:.327, waist=f?.292:.326, shoulder=f?.364:.405
  const jacket=style==='jacket', short=style==='tee'||style==='stripe'||style==='polo'
  const leather=0x493229, dark=0x292321, cuff=tint(shirt,.73), seam=tint(trouser,.67)
  const skinDark=tint(skin,.77), stubble=mix(hair,skin,.18), shoesole=tint(shoe,.58)
  use(hips)
  loft([[.829,hipWidth,.192,0,-.013,seam],[.925,hipWidth+.013,.223,0,-.012],[.995,waist,.20]],trouser)
  if(style==='polo'||style==='blouse'){
    surface(LEATHER)
    loft([[.958,waist+.018,.22],[.992,waist+.012,.216]],leather)
    surface(METAL)
    box(0,.977,.111,.056,.031,.011,0xb89461)
  }
  surface(FABRIC)
  for(const s of signs)face([[s*.04,.939,-.125],[s*.121,.939,-.109],[s*.117,.89,-.105],
    [s*.08,.876,-.117],[s*.041,.89,-.122]],[0,0,-1],seam)
  use(chest)
  const hem=(style==='polo'||style==='blouse')?.989:.932
  const hemWidth=hem<.98?hipWidth+.052:waist+.044
  const upper=[
    [hem,hemWidth,.259,0,-.008,cuff],[hem+.018,hemWidth-.004,.255,0,-.008],
    [hem+.032,hemWidth-.019,.244,0,-.006,tint(shirt,.83)],[hem+.047,hemWidth-.022,.25,0,-.006],
    [1.07,waist+.013,.208],[1.265,shoulder-.018,.247,0,.009],[1.37,shoulder+.008,.221],
    [1.427,shoulder-.027,.19,0,-.008],[1.448,.263,.173,0,-.002],
    [1.45,.255,.172,0,-.002,cuff],[1.468,.155,.143,0,.001,cuff]
  ]
  loft(upper,shirt)
  surface(SKIN)
  loft([[1.419,.143,.117,0,0,skinDark],[1.471,.129,.124,0,.006],[1.496,.121,.121,0,.012,skinDark],
    [1.558,.123,.123,0,.014,tint(skin,.47)]],skin)
  surface(FABRIC)
  if(style==='stripe') {
    for(let j=0;j<3;j++){
      const y=1.149+j*.084
      const layer=(y)=>[y,THREE.MathUtils.lerp(waist+.013,shoulder-.018,(y-1.07)/.195)+.006,.215+(y-1.07)*.2,0,(y-1.07)*.046]
      loft([layer(y),layer(y+.029)],detail)
    }
  }
  if(jacket||style==='polo'||style==='blouse') {
    const edge=jacket?.024:.018, point=jacket?.043:.013
    face([[-edge,1.419,.104],[edge,1.419,.104],[point,1.321,.14],[-point,1.321,.14]],Z,detail)
    face([[-point,1.321,.14],[point,1.321,.14],[0,jacket?1.147:1.291,.145]],Z,detail)
    for(const s of signs){
      face([[s*.055,1.461,.08],[s*.121,1.429,.093],[s*.073,1.339,.142],[s*.02,1.414,.108]],Z,jacket?cuff:tint(shirt,1.24))
      if(jacket) {
        box(s*.105,1.276,.131,.091,.017,.011,cuff)
        box(s*.103,1.275,.138,.011,.011,.006,0xd2bc89)
      }
    }
    for(let i=0;i<3;i++) box(0,1.232-.085*i,.141-i*.01,.011,.011,.007,detail)
    if(jacket) box(0,1.055,.122,.009,.222,.008,cuff)
  }
  if(acc==='bag') {
    surface(LEATHER)
    loft([[.814,.056,.212,.184,.023],[.828,.078,.242,.184,.023],[.995,.078,.242,.184,.023],[1.01,.066,.213,.184,.023]],leather)
    box(.227,.952,.023,.015,.096,.244,0x925432)
    surface(METAL)
    box(.237,.92,.026,.008,.024,.035,0xdbbc80)
    surface(LEATHER)
    face([[-.182,1.415,.093],[-.15,1.415,.103],[-.03,1.286,.145],[-.062,1.286,.145]],Z,leather)
    face([[-.062,1.286,.145],[-.03,1.286,.145],[.194,.982,.148],[.162,.982,.147]],Z,leather)
  } else if(acc==='pack'){
    surface(LEATHER)
    loft([[.998,.269,.132,0,-.15],[1.04,.337,.155,0,-.154],[1.342,.301,.148,0,-.16],[1.386,.236,.127,0,-.146]],0x94714a)
    box(0,1.123,-.241,.244,.124,.05,0x6e4a32)
    for(const s of signs)loft([[1.106,.037,.021,s*.144,.099],[1.274,.042,.022,s*.146,.122],[1.43,.04,.055,s*.117,.083]],0x745637,small)
  }
  use(head)
  const beard=acc==='beard', bald=acc==='glasses', bun=acc==='bun', hairShadow=tint(hair,.66)
  // Narrow the jaw below the cheekbones, recess the eyes under the brow.
  surface(SKIN)
  const warm=mix(skin,0xb96c59,.16)
  loft([
    [1.492,.081,.109,0,.047,beard?stubble:skinDark],[1.503,.111,.144,0,.042,beard?stubble:skin],
    [1.524,.145,.173,0,.032,beard?stubble:skin],[1.55,.164,.186,0,.027,beard?mix(stubble,skin,.33):skin],
    [1.58,.184,.198,0,.022,warm],[1.591,.186,.198,0,.02],
    [1.606,.186,.20,0,.017,tint(skin,.88)],[1.616,.186,.202,0,.017,tint(skin,.92)],
    [1.63,.186,.205,0,.018],[1.652,.185,.2,0,.015,bald?skin:skinDark],[1.692,.177,.182,0,.012],
    [1.721,.143,.152,0,.01],[1.737,.084,.093,0,.01]
  ],skin,headShape)
  loft([[1.565,.018,.02,0,.122,skinDark],[1.571,.034,.029,0,.125,skinDark],
    [1.577,.035,.038,0,.125,warm],[1.583,.026,.041,0,.125],[1.611,.016,.022,0,.117],
    [1.632,.023,.012,0,.114]],skin,small)
  const glasses=bald||acc==='sunglasses'
  const lip=beard?0x4f3026:f?0xa64e42:0x995843
  const iris=n%3===0?0x434a38:0x4a3226
  for(const s of signs){
    surface(SKIN)
    loft([[1.565,.015,.017,s*.093,.005,skinDark],[1.578,.026,.032,s*.094,.004,warm],
      [1.611,.031,.043,s*.092,0],[1.622,.019,.031,s*.09,0]],skin,small)
    if(detailed){
      face(small.map(([u,v])=>[s*(.109+u*.002),1.597+.018*v,.002+.011*u]),[s,0,0],mix(0x873f27,skin,.6))
      face(small.map(([u,v])=>[s*(.01+.004*u),1.571+.0015*v,.138+.001*v]),Z,tint(skin,.34))
    }
    if(f){
      surface(METAL)
      loft([[1.555,.006,.007,s*.1,.01],[1.562,.014,.015,s*.101,.01],[1.57,.006,.007,s*.1,.01]],0xf6c776,small)
    }
    // Paired upper and lower lips, sclera, iris and eyelids lie on the curved face.
    surface(SKIN)
    face([[0,1.537,.123],[s*.011,1.538,.123],[s*.026,1.543,.119],[0,1.542,.124]],Z,mix(lip,skin,.25))
    face([[0,1.541,.124],[s*.026,1.543,.119],[s*.008,1.546,.123],[0,1.544,.124]],Z,lip)
    if(beard)face([[0,1.546,.125],[s*.032,1.541,.12],[s*.022,1.553,.122],[0,1.56,.124]],Z,[stubble,mix(stubble,skin,.19),stubble,stubble])
    const eye=(u,v,d=0)=>[s*u,1.606+v,.019+.1*(1-(u/.093)**2.68)**(1/2.68)+d]
    if(bald||!glasses){
      face([eye(.019,-.001),eye(.03,-.005),eye(.041,-.005),eye(.053,.001),eye(.041,.006),eye(.03,.006)],Z,
        [warm,0xe5d6c6,0xe5d6c6,warm,0xc3b3a5,0xc3b3a5])
      face(small.map(([u,v])=>eye(.035+u*.006,v*.0058,.001)),Z,iris)
      if(detailed){
        face(small.map(([u,v])=>eye(.035+u*.0035,v*.0039,.0015)),Z,0x211c1a)
        face([eye(.032,.002,.002),eye(.034,.004,.002),eye(.035,.001,.002)],Z,0xffefda)
      }
      face([eye(.018,-.001,.001),eye(.033,.005,.002),eye(.033,.008,.002)],Z,dark)
      face([eye(.033,.005,.002),eye(.057,.001,.002),eye(.041,.008,.002),eye(.033,.008,.002)],Z,dark)
    }
    surface(HAIR)
    const brow=mix(hairShadow,skin,.074)
    face([eye(.012,.017,.004),eye(.044,.021,.005),eye(.045,.026,.005),eye(.013,.021,.005)],Z,brow)
    face([eye(.044,.021,.005),eye(.064,.017,.005),eye(.053,.024,.005),eye(.045,.026,.005)],Z,brow)
    if(glasses){
      surface(METAL)
      const lens=(j,k)=>{const [u,v]=frames[j];return [s*(.041+u*.034*k),1.605+v*.022*k,.133-u*.008*k]}
      for(let j=0;j<frames.length;j++){
        const k=(j+1)%frames.length
        face([lens(j,1),lens(k,1),lens(k,.87),lens(j,.87)],Z,dark)
      }
      box(s*.079,1.614,.123,.014,.005,.006,dark)
      const bar=(x,y,z)=>[x*s,1.614+y,z]
      face([bar(.085,-.002,.124),bar(.097,-.002,.001),bar(.097,.002,.001),bar(.085,.002,.124)],[s,0,0],dark)
      face([bar(.085,.002,.124),bar(.097,.002,.001),bar(.093,.002,.001),bar(.081,.002,.124)],Y,dark)
      if(!bald){
        surface(GLASS)
        face(frames.map((_,j)=>lens(j,.87)),Z,frames.map(([,v])=>mix(0x12171d,0x425560,(v+1)*.5)))
      }
    }
    surface(HAIR)
    if(!bald) loft([[1.59,.008,.013,s*.091,.041],[1.606,.016,.036,s*.091,.041],[1.645,.026,.076,s*.086,.02],
      [1.666,.039,.127,s*.083,.006],[1.697,.036,.13,s*.077,0]],hairShadow,small)
  }
  if(glasses) box(0,1.614,.14,.023,.005,.005,dark)
  if(!bald&&acc!=='cap') {
    const part=n%3===0?1:-1
    loft([[1.65,.19,.207,0,.011,hairShadow],[1.672,.202,.22,0,.011],
      [1.69,.206,.223,-.002*part,.01],[1.719,.195,.205,-.005*part,.011],
      [1.74,.164,.174,-.009*part,.014,tint(hair,1.24)],[1.752,.116,.135,-.012*part,.015],
      [1.758,.053,.077,-.014*part,.015]],hair,headShape,
      (a,b,i)=>i>1?0:(.013*b-.004*cos(8*a)+.005*sin(a*5+n))*(i?.4:1))
    if(!bun)loft([[1.637,.009,.017,-.059*part,.096,hairShadow],[1.647,.062,.047,-.043*part,.099],
      [1.665,.116,.069,-.021*part,.095],[1.693,.145,.081,.003*part,.084],
      [1.72,.121,.073,.006*part,.062,hair]],tint(hair,1.12),headShape)
  }
  if(f&&!bun){
    loft([[acc==='bob'?1.489:1.395,.223,.126,0,-.061,hairShadow],[1.588,.205,.135,0,-.065],[1.681,.194,.134,0,-.037]],hair)
  } else {
    loft([[1.553,.155,.066,0,-.044,hairShadow],[1.638,.201,.092,0,-.046],[1.68,.189,.104,0,-.038]],hair)
  }
  if(bun)loft([[1.628,.077,.068,0,-.09],[1.69,.13,.11,0,-.104],[1.742,.074,.071,0,-.098]],hair)
  if(acc==='cap'){
    surface(FABRIC)
    loft([[1.652,.218,.242,0,.007,cuff],[1.661,.219,.244,0,.007],[1.698,.213,.23,0,.004],
      [1.732,.191,.2,0,.003],[1.759,.139,.149],[1.77,.067,.083]],detail,headShape)
    loft([[1.651,.202,.16,0,.11],[1.659,.185,.154,0,.108]],tint(detail,.69),headShape,(x,z)=>.009*(1-x*x)-.008*z)
  }
  const arms=[],legs=[]
  for(const s of signs) {
    const x=(shoulder/2+.011)*s, ex=x+s*.038
    const arm=bone(chest,x,1.364,-.016)
    surface(short?SKIN:FABRIC)
    loft([[1.057,.092,.107,ex,0,short?skinDark:cuff],[1.185,.106,.112,ex,-.008],[1.297,.111,.12,x+s*.006,-.013]],short?skin:shirt)
    surface(FABRIC)
    loft([[1.164,.121,.129,ex,-.006,cuff],[1.191,.125,.139,ex,-.009],[1.351,.145,.164,x,-.011],[1.414,.11,.119,x-s*.015,-.012],[1.428,.079,.095,x-s*.031,-.01]],shirt)
    const fore=bone(arm,ex,1.081,0)
    arms.push({s,arm,fore})
    surface(SKIN)
    if(!jacket)loft([[.831,.062,.066,ex,.024],[.906,.066,.079,ex,.013],[1.01,.09,.096,ex,0],[1.098,.089,.095,ex,0]],skin)
    if(jacket||style==='blouse'){
      surface(FABRIC)
      const y=jacket?.833:.982
      loft([[y,.088,.096,ex,.013,cuff],[y+.036,.096,.105,ex,.011],[y+.041,.091,.102,ex,.01,cuff],
        [y+.054,.105,.112,ex,.008],[1.101,.103,.119,ex,0]],shirt)
    }
    surface(SKIN)
    loft([[.728,.035,.044,ex-s*.006,.043,skinDark],[.743,.058,.078,ex-s*.004,.039],
      [.767,.066,.084,ex,.034],[.811,.071,.085,ex,.029],[.853,.055,.061,ex,.022]],skin,small)
    loft([[.761,.018,.02,ex-s*.032,.073,skinDark],[.783,.025,.032,ex-s*.028,.071],
      [.822,.028,.031,ex-s*.012,.052]],skin,small)
    const tx=s*.092
    const thigh=bone(hips,tx,.88,0)
    surface(FABRIC)
    loft([[.44,.119,.133,tx,.006,seam],[.489,.13,.137,tx,.004],[.77,f?.15:.159,.194,tx,0],[.846,.158,.194,tx-s*.009,-.007],[.92,.133,.154,tx-s*.012,-.007,seam]],trouser)
    const calf=bone(thigh,tx,.475,0)
    loft([[.112,.106,.131,tx,-.005,seam],[.147,.111,.137,tx,-.003],[.158,.106,.128,tx,-.006,seam],
      [.178,.112,.14,tx,-.006],[.333,.122,.148,tx,-.014],[.417,.115,.134,tx,-.002],
      [.458,.127,.144,tx,.002],[.503,.111,.124,tx,0]],trouser)
    const foot=bone(calf,tx,.104,0)
    legs.push({s,thigh,calf,foot})
    surface(LEATHER)
    loft([[.003,.119,.272,tx,.052,shoesole],[.025,.127,.277,tx,.052,shoesole],
      [.031,.123,.274,tx,.052],[.06,.12,.266,tx,.05],[.075,.114,.244,tx,.04],
      [.117,.106,.166,tx,.001],[.143,.106,.129,tx,-.009]],shoe)
    for(let i=0;i<2;i++)box(tx,.084+i*.012,.127-i*.024,.075,.008,.012,shoesole)
  }
  const root=finish(cloth,.89,1.18), h=[1.015,.962,1.03,.984,1,.953,1.02,.985,.99,.944,1.02,.982][n], build=f?.91:n===4||n===8?1.08:1
  root.children[0].scale.set(h*build,h,h*build)
  const L=.405,K=.371, clamp=t=>max(-1,min(1,t)), slump=sin(seed*17.513+1)
  // Piecewise stance/swing trajectory, solved for knee angle and hip pitch by IK.
  function pose(phase,run=0,dead=0){
    const alive=1-dead
    const gait=cos(phase+.42*run), stride=.35+run*.103, contact=.5-.177*run
    let base=.844-(.03+.032*run)*cos(2*phase-.78*run)-.049*run
    for(const leg of legs) {
      const t=((phase/tau+(leg.s===1?0:.5))%1+1)%1, ground=t<contact
      const u=ground?t/contact:(t-contact)/(1-contact)
      const reach=ground?1-2*u:-cos(Math.PI*u)-.22*sin(tau*u)
      const pitch=ground?-.14*max(0,1-u*5)+(.24+.44*run)*max(0,4*u-3):(.24+.44*run)*(1-u)-.14*u+(.24+.68*run)*sin(Math.PI*u)
      const lift=ground?0:(.054+.217*run)*sin(Math.PI*u)
      leg.angle=pitch
      leg.y=.104*cos(pitch)+max(.19*sin(pitch),-.083*sin(pitch))+lift
      leg.z=stride*reach
      base=min(base,leg.y+sqrt((L+K)**2-leg.z**2)-.001)
    }
    hips.position.set(.018*sin(phase)*alive,base*alive+.88*dead,0)
    chest.rotation.set((.039+.21*run)*alive,gait*.105*alive,-.03*sin(phase)*alive)
    head.rotation.set((-.018-.133*run)*alive-.08*dead,-.094*gait*alive+.53*slump*dead,.025*sin(phase)*alive+.14*dead)
    for(const {s,thigh,calf,foot,y,z,angle} of legs){
      const dy=base-y, dist=sqrt(dy*dy+z*z)
      const a=-atan2(z,dy)-acos(clamp((L*L+dist*dist-K*K)/(2*L*dist)))
      const b=acos(clamp((dist*dist-L*L-K*K)/(2*L*K)))
      const fold=.18+.49*max(0,s*slump)
      thigh.rotation.set(a*alive+(.067-.47*fold)*dead,s*.21*dead,s*(.031+(.18-.123*slump*s)*dead))
      calf.rotation.x=b*alive+fold*dead
      foot.rotation.x=(angle-a-b)*alive+.32*dead
    }
    for(const {s,arm,fore} of arms){
      const splay=.74+.425*s*slump
      arm.rotation.set((s*gait*(.38+.51*run)+.127+.18*run)*alive+.207/cos(splay)*dead,0,s*((.066+.147*run)*alive+splay*dead))
      fore.rotation.x=(-.31-.91*run+.095*s*gait)*alive-.096*dead
    }
  }
  root.userData.pose=pose
  pose(0)
  return root
}

const paints=[0xba3730,0xe9e6d9,0x5388ad,0x66765e,0xe19a39,0x515762,0xa5abb3,0x2a5176,0xe2ddd1,0x8c3931,0x37484e,0xb7b8b2]
// Three-bit strokes for the registration plate digits and the letters RBL.
const plateFont=[
  [7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],
  [7,4,7,1,7],[7,4,7,5,7],[7,1,1,2,2],[7,5,7,5,7],[7,5,7,1,7],
  [6,5,6,5,5],[6,5,6,5,6],[4,4,4,4,7]
]
export function makeCar(seed=0) {
  const {bone,use,face,loft,box,finish,surface}=kit(PAINT)
  const n=Math.abs(seed|0)%paints.length, mode=n%4, wagon=mode===1, sedan=mode===2, suv=mode===3
  const body=paints[n], shadow=tint(body,.66), bright=tint(body,1.14), groove=tint(body,.24)
  const black=0x20242a, rubber=0x191b21, trim=0x323640, chrome=0xb1b5b4, silver=0xd6d7ce, red=0x9e181e
  const shell=bone(null,0,.7,0)
  const tyreR=.31, wheelbase=1.218, wheelW=.209, center=.756
  const rear=sedan?-1.462:wagon?-1.907:-1.839, rearTop=sedan?-.791:wagon?-1.602:-1.423
  const front=1.176, frontTop=sedan?.379:.48, height=[1.455,1.496,1.385,1.536][mode]
  const endZ=sedan?2.104:wagon?2.055:suv?2.03:1.946
  const yShift=suv?.047:0
  function shoulder(z){return .898-.033*z-.089*max(0,z-1.383)+yShift}
  const corner=z=>max(0,Math.abs(z)-(endZ-.154))/.154
  function width(z){return .864-.091*corner(z)**2}
  function roofX(z){return width(z)-.062}
  const sections=[-endZ,.0,endZ]
  for(const s of signs) sections.push(s*(endZ-.154),s*(endZ-.077),s*(endZ-.29))
  const cuts=detailed?[.08,.16,.23,.29,.327,.35,.358,.372]:[.161,.292,.355,.372]
  for(const s of signs){
    sections.push(s*wheelbase)
    for(const d of cuts) sections.push(s*wheelbase-d,s*wheelbase+d)
  }
  sections.sort((a,b)=>a-b)
  const arch=z=>{
    const d=Math.abs(Math.abs(z)-wheelbase)
    return d<.359?.308+sqrt(.36*.36-d*d):.194+yShift
  }
  surface(RUBBER)
  box(0,.224,0,1.294,.126,2*endZ-.212,black)
  surface(PAINT)
  for(let i=1;i<sections.length;i++) {
    const z0=sections[i-1],z1=sections[i],s0=shoulder(z0),s1=shoulder(z1),a0=arch(z0),a1=arch(z1)
    const w0=width(z0),w1=width(z1)
    const hoodNormal=(s,z)=>unit(s*.16,1,z>1.383?.122:.033)
    face([[-roofX(z0),s0,z0],[roofX(z0),s0,z0],[roofX(z1),s1,z1],[-roofX(z1),s1,z1]],Y,body,
      [hoodNormal(-1,z0),hoodNormal(1,z0),hoodNormal(1,z1),hoodNormal(-1,z1)])
    for(const s of signs) {
      const out=[s,0,0]
      const flank=(y,z)=>unit(s,y,Math.sign(z)*corner(z)*1.23)
      function strip(h0,h1,b0,b1,x0,x1,c,lo,hi){
        face([[s*(w0+x0),h0,z0],[s*(w1+x0),h1,z1],[s*(w1+x1),b1,z1],[s*(w0+x1),b0,z0]],out,c,
          [flank(lo,z0),flank(lo,z1),flank(hi,z1),flank(hi,z0)])
      }
      if(suv)surface(RUBBER)
      strip(a0,a1,a0+.04,a1+.04,-.028,.002,suv?trim:shadow,-1,-.21)
      surface(PAINT)
      strip(a0+.04,a1+.04,s0-.097,s1-.097,.002,0,[shadow,shadow,body,body],-.12,.07)
      strip(s0-.097,s1-.097,s0-.069,s1-.069,0,-.007,bright,.07,.45)
      strip(s0-.069,s1-.069,s0,s1,-.007,-.062,body,.45,3.8)
      if(a0>.2||a1>.2){
        surface(RUBBER)
        face([[.63*s,a0,z0],[s*(w0-.028),a0,z0],[s*(w1-.028),a1,z1],[.63*s,a1,z1]],DOWN,black)
        surface(PAINT)
      }
    }
  }
  // Passenger compartment. Glass vertices fade from a dark sill to a reflected sky.
  const low=0x102029, high=detailed?0x405866:0x516a78, sky=detailed?0x617c89:0x75939f
  const cap=height-.073, topX=.65
  const point=(s,z,h)=>[s*(roofX(z)*(1-h)+topX*h),shoulder(z)*(1-h)+cap*h,z]
  const mid=(p,q,t)=>p.map((x,i)=>x+t*(q[i]-x))
  const blend=(a,b,c,d,u,v)=>mid(mid(a,b,u),mid(d,c,u),v)
  function pane(a,b,c,d,dir,edging,topColour,sw,tw) {
    const p=(u,v)=>blend(a,b,c,d,u,v)
    const x=p(sw,.071),y=p(1-tw,.071),z=p(1-tw,.893),w=p(sw,.893)
    face([a,b,y,x],dir,edging)
    face([b,c,z,y],dir,edging)
    face([c,d,w,z],dir,edging)
    face([d,a,x,w],dir,edging)
    const q=(u,v)=>blend(x,y,z,w,u,v)
    const g0=q(.023,.042),g1=q(.977,.042),g2=q(.977,.94),g3=q(.023,.94)
    surface(RUBBER)
    face([x,y,g1,g0],dir,black);face([y,z,g2,g1],dir,black)
    face([z,w,g3,g2],dir,black);face([w,x,g0,g3],dir,black)
    // Vary the normal across the glass to spread reflections over its crown.
    const across=V(g1,g0),up=V(g3,g0),lateral=dir[0]!==0
    const normal=lateral?[dir[0],-dir[0]*up[0]/up[1],0]:[0,-dir[2]*up[2]/up[1],dir[2]]
    const tilt=(u,v)=>unit(...normal.map((n,i)=>n+(u-.5)*across[i]*.32+(v-.5)*up[i]*.18))
    surface(GLASS)
    face([g0,g1,g2,g3],dir,[low,low,topColour,high],[tilt(0,0),tilt(1,0),tilt(1,1),tilt(0,1)])
    if(detailed&&dir[2]===1){
      surface(RUBBER)
      const blade=(u,v)=>blend(g0,g1,g2,g3,u,v).map((value,i)=>value+.008*dir[i])
      for(const u of [.035,.488]){
        face([blade(u,.053),blade(u+.391,.029),blade(u+.391,.046),blade(u,.07)],dir,black)
        face([blade(u+.15,.048),blade(u+.31,-.057),blade(u+.346,-.057),blade(u+.177,.048)],dir,black)
      }
    }
    surface(PAINT)
  }
  for(const s of signs) {
    const z=s>0?front:rear,zt=s>0?frontTop:rearTop
    pane(point(-1,z,0),point(1,z,0),point(1,zt,1),point(-1,zt,1),[0,1,s],body,s>0?sky:high,.051,.051)
    const side=[s,0,0], p=(z,h)=>point(s,z,h)
    pane(p(rear,0),p(-.321,0),p(-.321,1),p(rearTop,1),side,body,high,wagon?.142:.187,.026)
    pane(p(-.321,0),p(front,0),p(frontTop,1),p(-.321,1),side,body,sky,.026,.072)
    surface(RUBBER)
    const rail=(z,t)=>{const a=p(z,t);a[0]+=s*.006;return a}
    face([rail(-.376,.064),rail(-.271,.064),rail(-.274,.906),rail(-.37,.906)],side,black)
    face([rail(rear,0),rail(front,0),rail(front,.041),rail(rear,.041)],side,black)
    // Door gaps, belt line, door handles, mirror shell and rear-view glass.
    const edge=(z,y)=>[s*.869,y,z]
    for(const d of [-1.156,-.317,.919]){
      const e=d<-.5?-.749:d>.6?.809:d+.022
      face([edge(d,shoulder(d)-.088),edge(d+.009,shoulder(d)-.088),edge(e+.009,.283),edge(e,.283)],side,groove)
    }
    surface(PAINT)
    for(const d of [-.958,-.139]){
      box(s*.87,shoulder(d)-.136,d,.027,.039,.159,groove)
      box(s*.886,shoulder(d)-.127,d,.021,.029,.145,suv?black:bright)
    }
    box(s*.86,.286+yShift,0,.03,.046,1.672,suv?trim:shadow)
    if(wagon)surface(METAL)
    box(s*.865,.436+yShift,.007,.018,.021,1.713,wagon?chrome:shadow)
    surface(RUBBER)
    box(s*.842,.946+yShift,.852,.139,.058,.081,black)
    surface(PAINT)
    loft([[.917+yShift,.122,.121,s*.908,.841,trim],[.974+yShift,.187,.134,s*.909,.837],[1.028+yShift,.133,.107,s*.911,.827]],body)
    surface(GLASS)
    face(rounded.map(([x,y])=>[s*.917+x*.064,.97+yShift+y*.037,.766]),[0,0,-1],sky)
    surface(PAINT)
    const outer=unit(s*1.52,1,0),inner=unit(s*.125,1,0)
    const midRoof=unit(s*.56,1,0)
    face([p(rearTop,1),p(frontTop,1),[s*.604,height-.028,frontTop-.053],[s*.604,height-.028,rearTop+.053]],Y,body,
      [outer,outer,midRoof,midRoof])
    face([[s*.604,height-.028,rearTop+.053],[s*.604,height-.028,frontTop-.053],
      [s*.525,height,frontTop-.125],[s*.525,height,rearTop+.125]],Y,bright,[midRoof,midRoof,inner,inner])
    if(wagon||suv){
      surface(METAL)
      box(s*.51,height+.051,(frontTop+rearTop)/2,.038,.045,frontTop-rearTop-.276,trim)
      for(const z of [rearTop+.212,frontTop-.212])box(s*.51,height+.018,z,.041,.046,.128,trim)
      surface(PAINT)
    }
  }
  face([[-.525,height,rearTop+.125],[.525,height,rearTop+.125],[.525,height,frontTop-.125],[-.525,height,frontTop-.125]],Y,body,
    [unit(-.12,1,-.08),unit(.12,1,-.08),unit(.12,1,.08),unit(-.12,1,.08)])
  for(const s of signs){
    const t=s>0?frontTop:rearTop
    const r0=unit(0,1,s*.84),r1=unit(0,1,s*.56),r2=unit(0,1,s*.08)
    face([[-topX,cap,t],[topX,cap,t],[.604,height-.028,t-s*.053],[-.604,height-.028,t-s*.053]],Y,body,[r0,r0,r1,r1])
    face([[-.604,height-.028,t-s*.053],[.604,height-.028,t-s*.053],[.525,height,t-s*.125],[-.525,height,t-s*.125]],Y,body,[r1,r1,r2,r2])
    // The fascia reuses the side panel profile all the way to the arch lip.
    // Crown the bumper towards its centre while keeping the corner seam closed.
    const d=endZ*s,b=shoulder(d),w=width(d),out=[0,0,s]
    const rows=[
      [.194+yShift,w-.028,0,-1.7,suv?black:shadow],[.234+yShift,w+.002,.024,-.26,shadow],
      [.382+yShift,w+.001,.032,-.19,body],[.425+yShift,w+.001,.038,.08,bright],
      [.461+yShift,w+.001,.019,.32,body],[.482+yShift,w+.001,.013,-.13,shadow],
      [b-.097,w,.018,.02,body],[b-.069,w-.007,.018,.24,body],[b,w-.062,0,1.7,body]
    ].map(([h,x,rise,ny,c])=>[-1,-.5,.5,1].map(u=>{
      const rim=Math.abs(u)===1
      return {p:[u*x,h,d+s*(rim?0:rise)],normal:unit((rim?.69:.05)*Math.sign(u),ny,s),c}
    }))
    for(let i=1;i<rows.length;i++)for(let j=1;j<4;j++){
      const points=[rows[i-1][j-1],rows[i-1][j],rows[i][j],rows[i][j-1]]
      face(points.map(k=>k.p),out,points.map(k=>k.c),points.map(k=>k.normal))
    }
    for(const q of signs) {
      const y=s===1?.653:.766
      surface(RUBBER)
      const lamp=(x,h,v)=>[q*x,y+yShift+h,d+s*(v-.05*(x-.39))]
      face([lamp(.383,-.071,.021),lamp(.744,-.049,.021),lamp(.762,.076,.021),lamp(.436,.063,.021)],out,s===1?black:red)
      surface(GLASS)
      face([lamp(.402,-.059,.024),lamp(.736,-.039,.024),lamp(.744,.061,.024),lamp(.444,.053,.024)],out,
        s===1?[0x697077,0x92979b,0xf4f5ee,0xc0c7ca]:[0x681018,red,0xfb3d32,0xdd2723])
      if(s===1){
        // Separate reflector dishes and convex projector lenses.
        for(const x of [.48,.599]){
          const ring=(r,v)=>small.map(([a,b])=>lamp(x+a*r,b*r,v))
          surface(METAL)
          face(ring(.048,.028),out,small.map(([,b])=>mix(0x484f58,silver,(1-b)/2)))
          surface(GLASS)
          face(ring(.034,.033),out,0xdcdfce,small.map(([a,b])=>unit(.7*q*a,.7*b,s)))
        }
      }else{
        for(const h of [-.032,-.006,.02]){
          face([lamp(.424,h,.03),lamp(.653,h,.03),lamp(.653,h+.012,.03),lamp(.424,h+.012,.03)],out,0xfc4939)
        }
      }
      const marker=s===1?0xf1953a:red
      face([lamp(.671,-.04,.029),lamp(.736,-.036,.029),lamp(.742,.055,.029),lamp(.671,.052,.029)],out,marker)
      const flank=(t,off)=>[q*(width(t)+.006),y+yShift+off,t]
      for(const [a,k] of [[0,.077],[.077,.154]]){
        const u=d-a*s,v=d-k*s
        face([flank(u,-.04+a*.23),flank(v,-.04+k*.23),flank(v,.052-k*.18),flank(u,.052-a*.18)],[q,0,0],marker)
      }
      const fog=(x,h)=>[q*x,.336+yShift+h,d+s*(.034-(x-.39)*.071)]
      surface(RUBBER)
      face([fog(.49,-.045),fog(.705,-.045),fog(.683,.047),fog(.48,.047)],out,trim)
      surface(GLASS)
      face(small.map(([a,b])=>[q*(.582+.049*a),.336+yShift+.028*b,d+s*.027]),out,s===1?chrome:0xd43a2d)
    }
    if(s===1){
      surface(RUBBER)
      box(0,.643+yShift,d,.824,.169,.054,black)
      for(const dy of [-.054,-.027,0,.027,.054]){
        surface(dy?RUBBER:METAL)
        box(0,.638+yShift+dy,d+.029,.775,dy?.009:.014,.014,dy?trim:chrome)
      }
      surface(RUBBER)
      face([[-.458,.277+yShift,d+.04],[.458,.277+yShift,d+.04],[.423,.391+yShift,d+.04],[-.423,.391+yShift,d+.04]],out,black)
      for(const h of [.31,.344,.378])box(0,h+yShift,d+.041,.864,.009,.009,trim)
    }else{
      surface(METAL)
      box(0,.719+yShift,d,.731,.022,.046,chrome)
      surface(GLASS)
      box(0,.884+yShift,d,.231,.024,.046,red)
      surface(METAL)
      box(.495,.19+yShift,d,.104,.057,.068,trim)
      box(.495,.19+yShift,d-.038,.077,.038,.018,black)
    }
    surface(METAL)
    box(0,.648+yShift,d+s*.037,.096,.073,.021,chrome)
    box(0,.648+yShift,d+s*.049,.055,.043,.01,trim)
    // Invented registration, identical on both bumpers.
    surface(PAINT)
    const py=(s===1?.47:.541)+yShift
    box(0,py,d+s*.04,.491,.134,.034,black)
    box(0,py,d+s*.061,.464,.11,.015,0xeeeede)
    box(-s*.205,py,d+s*.073,.045,.112,.01,0x1c548c)
    const digits=[...String(1372+n*617)].map(Number).concat([10,11,12])
    for(let i=0;i<digits.length;i++){
      const tx=s*(-.142+.049*i+(i>3?.031:0))
      const ink=(u,v)=>[tx+s*.011*(u-1.5),py+(2.5-v)*.014,d+s*.072]
      if(!detailed){
        face([ink(.55,0),ink(2.45,0),ink(2.45,5),ink(.55,5)],out,black)
        continue
      }
      const glyph=plateFont[digits[i]]
      for(let j=0;j<5;j++)for(let k=0;k<3;k++){
        if(!(glyph[j]&(4>>k)))continue
        const start=k
        while(k<2&&glyph[j]&(2>>k))k++
        face([ink(start,j),ink(k+1,j),ink(k+1,j+1),ink(start,j+1)],out,black)
      }
    }
    surface(PAINT)
  }
  // Wheel wells hide the axle, each tyre spins about its own local X.
  const wheels=[],sectors=detailed?30:18
  for(const s of signs) for(const t of signs) {
    use(shell)
    surface(RUBBER)
    const cx=s*center, cy=tyreR, cz=t*wheelbase
    const radial=(r,a,x)=>[cx+x*s,cy+r*cos(a),cz+r*sin(a)]
    for(let i=0;i<12;i++){
      const a=i/12*tau,b=(i+1)/12*tau
      if(cos(a)<-.51||cos(b)<-.51) continue
      face([[s*.625,cy,cz],radial(.358,a,-.131),radial(.358,b,-.131)],[s,0,0],black)
    }
    const rot=bone(null,cx,cy,cz)
    wheels.push(rot)
    for(let i=0;i<sectors;i++) {
      const a=i/sectors*tau,b=(i+1)/sectors*tau, side=[s,0,0], tangent=[0,cos((a+b)/2),sin((a+b)/2)]
      const q=(r,x,u=a)=>radial(r,u,x), rim=wheelW/2
      const normal=(u,x,r)=>unit(s*x,r*cos(u),r*sin(u))
      const treadA=normal(a,.23,1),treadB=normal(b,.23,1)
      const wallA=normal(a,1,.28),wallB=normal(b,1,.28)
      surface(RUBBER)
      face([q(tyreR,-rim),q(tyreR,-rim,b),q(tyreR,.074,b),q(tyreR,.074)],tangent,rubber,
        [normal(a,-.08,1),normal(b,-.08,1),treadB,treadA])
      face([q(tyreR,.074),q(tyreR,.074,b),q(.278,rim,b),q(.278,rim)],side,black,[treadA,treadB,wallB,wallA])
      face([q(.278,rim),q(.278,rim,b),q(.203,rim,b),q(.203,rim)],side,rubber,
        [wallA,wallB,normal(b,1,-.28),normal(a,1,-.28)])
      surface(METAL)
      face([q(.203,rim),q(.203,rim,b),q(.186,rim+.006,b),q(.186,rim+.006)],side,silver,
        [wallA,wallB,normal(b,1,-.56),normal(a,1,-.56)])
      face([q(0,rim),q(.186,rim+.006),q(.186,rim+.006,b)],side,trim)
      if(i%(sectors/6)===0) {
        face([q(.048,.116,a-.29),q(.185,.116,a),q(.185,.116,a+.21),q(.048,.116,a+.43)],side,chrome,
          [normal(a-1,1,.45),normal(a-1,1,.45),normal(a+1,1,.45),normal(a+1,1,.45)])
        face([q(0,.12),q(.067,.12,a),q(.067,.12,a+tau/6)],side,silver)
        if(detailed)face(small.map(([u,v])=>[cx+.122*s,cy+.045*cos(a)+u*.008,cz+.045*sin(a)+v*.008]),side,trim)
      }
    }
  }
  const root=finish(paint,.77,2.52)
  root.userData.pose=(phase,run=0)=>{
    for(const wheel of wheels)wheel.rotation.x=phase
    shell.rotation.x=-.012*run+.0018*sin(phase*.47)
    shell.position.y=.7+.005*run*sin(phase*.38)
  }
  return root
}
