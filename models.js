import * as THREE from 'three'

// Rigid parts share one skinned mesh and one atlas-free material per actor.
// Geometry is constructed in the bind pose, in metres; the player faces +Z.
const cloth = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.87 })
const paint = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.42, metalness:.1 })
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
const oct=[[-.68,1],[.68,1],[1,.61],[1,-.61],[.68,-1],[-.68,-1],[-1,-.61],[-1,.61]]
const rect=[[-1,1],[1,1],[1,-1],[-1,-1]]
function kit() {
  const pos=[],col=[],nor=[],bones=[],ids=[],weights=[],indices=[]
  let index=0
  function bone(parent,x,y,z) {
    const b=new THREE.Bone()
    b.userData.org=[x,y,z]
    b.position.fromArray(parent?V([x,y,z],parent.userData.org):[x,y,z])
    if(parent) parent.add(b)
    index=b.userData.index=bones.push(b)-1
    return b
  }
  function use(b) {index=b.userData.index}
  function face(points,dir,color) {
    const p0=points[0], a=V(points[1],p0),b=V(points[points.length-1],p0)
    let nx=a[1]*b[2]-a[2]*b[1], ny=a[2]*b[0]-a[0]*b[2], nz=a[0]*b[1]-a[1]*b[0]
    const len=sqrt(nx*nx+ny*ny+nz*nz)
    if(len<1.e-10) return
    const flip=nx*dir[0]+ny*dir[1]+nz*dir[2]<0
    const scale=(flip?-1:1)/len
    nx*=scale; ny*=scale; nz*=scale
    const j=pos.length/3, multi=Array.isArray(color)
    for(let i=0;i<points.length;i++){
      const c=rgb(multi?color[i]:color)
      pos.push(...points[i]); nor.push(nx,ny,nz); col.push(c.r,c.g,c.b)
      ids.push(index,0,0,0); weights.push(1,0,0,0)
      if(i>=2) indices.push(j,j+i-(flip?0:1),j+i-(flip?1:0))
    }
  }
  // [elevation, width, depth, centre X, centre Z, optional layer colour]
  function loft(rows,c,shape=oct) {
    let prev,pc
    rows.forEach(([y,w,d,x=0,z=0,colour=c],i)=>{
      const r=shape.map(([a,b])=>[x+a*w/2,y,z+b*d/2])
      if(!i)face(r,DOWN,colour)
      else for(let j=0;j<shape.length;j++) {
        const k=(j+1)%shape.length
        face([prev[j],prev[k],r[k],r[j]],[shape[j][0]+shape[k][0],0,shape[j][1]+shape[k][1]],[pc,pc,colour,colour])
      }
      if(i===rows.length-1) face(r,Y,colour)
      prev=r; pc=colour
    })
  }
  function box(x,y,z,w,h,d,c){loft([[y-h/2,w,d,x,z],[y+h/2,w,d,x,z]],c,rect)}
  function finish(mat,center,radius) {
    const root=new THREE.Group(),g=new THREE.BufferGeometry()
    for(const [name,data] of Object.entries({position:pos,normal:nor,color:col})) g.setAttribute(name,new THREE.Float32BufferAttribute(data,3))
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
    g.setIndex(indices)
    const mesh=new THREE.SkinnedMesh(g,mat)
    for(const b of bones) if(!b.parent) mesh.add(b)
    mesh.bind(new THREE.Skeleton(bones))
    mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,center,0),radius)
    mesh.castShadow=true; mesh.receiveShadow=true
    root.add(mesh)
    return root
  }
  return {bone,use,face,loft,box,finish}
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
  const {bone,use,face,loft,box,finish}=kit()
  const hips=bone(null,0,.88,0), chest=bone(hips,0,.99,0), head=bone(chest,0,1.485,.012)
  const hipWidth=f?.356:.327, waist=f?.292:.326, shoulder=f?.364:.405
  const jacket=style==='jacket', short=style==='tee'||style==='stripe'||style==='polo'
  const leather=0x493229, dark=0x292321, cuff=tint(shirt,.73), seam=tint(trouser,.67)
  const skinDark=tint(skin,.77), stubble=mix(hair,skin,.18), shoesole=tint(shoe,.58)
  use(hips)
  loft([[.829,hipWidth,.192,0,-.013,seam],[.925,hipWidth+.013,.223,0,-.012],[1.008,waist,.20]],trouser)
  if(style==='polo'||style==='blouse'){
    loft([[.958,waist+.018,.22],[.992,waist+.012,.216]],leather)
    box(0,.977,.111,.056,.031,.011,0xb89461)
  }
  for(const s of signs)box(s*.083,.924,-.122,.095,.073,.012,seam)
  use(chest)
  const hem=(style==='polo'||style==='blouse')?.989:.932
  const upper=[[hem,waist+.044,.242,0,-.004,cuff],[hem+.024,waist+.043,.238],[1.07,waist+.013,.208],[1.265,shoulder-.018,.247,0,.009],[1.37,shoulder+.008,.221],[1.427,shoulder-.027,.19,0,-.008],[1.463,.166,.133,0,.001]]
  loft(upper,shirt)
  loft([[1.419,.143,.117,0,0,skinDark],[1.558,.123,.123,0,.014,skinDark]],skin)
  loft([[1.434,.251,.17],[1.467,.163,.147]],cuff)
  if(style==='stripe') {
    for(let j=0;j<3;j++){
      const y=1.149+j*.084
      const layer=(y)=>[y,THREE.MathUtils.lerp(waist+.013,shoulder-.018,(y-1.07)/.195)+.006,.215+(y-1.07)*.2,0,(y-1.07)*.046]
      loft([layer(y),layer(y+.029)],detail)
    }
  }
  if(jacket||style==='polo'||style==='blouse') {
    const edge=jacket?.063:.043, point=jacket?.043:.013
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
    box(.184,.912,.023,.078,.195,.242,leather)
    box(.227,.952,.023,.015,.096,.244,0x925432)
    box(.237,.92,.026,.008,.024,.035,0xdbbc80)
    face([[-.182,1.415,.093],[-.15,1.415,.103],[-.03,1.286,.145],[-.062,1.286,.145]],Z,leather)
    face([[-.062,1.286,.145],[-.03,1.286,.145],[.194,.982,.148],[.162,.982,.147]],Z,leather)
  } else if(acc==='pack'){
    loft([[.998,.269,.132,0,-.15],[1.04,.337,.155,0,-.154],[1.342,.301,.148,0,-.16],[1.386,.236,.127,0,-.146]],0x94714a)
    box(0,1.123,-.241,.244,.124,.05,0x6e4a32)
    for(const s of signs)loft([[1.106,.037,.021,s*.144,.099],[1.274,.042,.022,s*.146,.122],[1.43,.04,.055,s*.117,.083]],0x745637)
  }
  use(head)
  const beard=acc==='beard', bald=acc==='glasses', bun=acc==='bun', hairShadow=tint(hair,.66)
  // Chin, cheekbones, brow and temples. A small protruding nose catches side light.
  loft([[1.492,.093,.119,0,.042,beard?stubble:skinDark],[1.524,.144,.171,0,.032,beard?stubble:skin],[1.58,.184,.198,0,.022],[1.641,.186,.205,0,.016],[1.706,.165,.172,0,.011],[1.732,.108,.13,0,.009]],skin)
  loft([[1.565,.025,.02,0,.123,skinDark],[1.577,.037,.043,0,.125],[1.62,.02,.018,0,.118]],skin)
  box(0,1.542,.12,.051,.007,.006,beard?0x4f3026:f?0xa64e42:0x995843)
  if(beard) box(0,1.553,.122,.071,.013,.008,stubble)
  const glasses=bald||acc==='sunglasses'
  for(const s of signs){
    loft([[1.565,.019,.019,s*.094,.005,skinDark],[1.614,.031,.043,s*.092,0],[1.622,.019,.031,s*.09,0]],skin)
    if(f) box(s*.099,1.563,.01,.014,.022,.015,0xf6c776)
    box(s*.039,1.607,.121,.016,.014,.01,dark)
    box(s*.039,1.631,.121,.044,.008,.008,hairShadow)
    if(glasses){
      box(s*.045,1.605,.127,.072,.041,.008,dark)
      box(s*.045,1.605,.132,.063,.032,.006,bald?0x856958:0x32424a)
      box(s*.087,1.615,.066,.01,.01,.125,dark)
    }
    if(!bald) loft([[1.59,.015,.025,s*.091,.041],[1.666,.039,.127,s*.083,.006],[1.697,.036,.13,s*.077,0]],hairShadow)
  }
  if(glasses) box(0,1.614,.132,.027,.009,.008,dark)
  if(!bald&&acc!=='cap') {
    loft([[1.651,.196,.222,0,.011,hairShadow],[1.718,.208,.214,-.005,.011],[1.757,.133,.148,-.014,.016,tint(hair,1.4)]],hair)
    face([[-.088,1.637,.084],[-.041,1.637,.129],[.045,1.689,.137],[-.07,1.7,.117]],Z,hair)
  }
  if(f&&!bun){
    loft([[acc==='bob'?1.489:1.395,.223,.126,0,-.061,hairShadow],[1.588,.205,.135,0,-.065],[1.681,.194,.134,0,-.037]],hair)
  } else {
    loft([[1.553,.155,.066,0,-.044,hairShadow],[1.638,.201,.092,0,-.046],[1.68,.189,.104,0,-.038]],hair)
  }
  if(bun)loft([[1.628,.077,.068,0,-.09],[1.69,.13,.11,0,-.104],[1.742,.074,.071,0,-.098]],hair)
  if(acc==='cap'){
    loft([[1.652,.228,.252,0,.007],[1.723,.214,.22,0,.003],[1.77,.112,.12]],detail)
    loft([[1.651,.202,.16,0,.11],[1.662,.185,.154,0,.108]],tint(detail,.69))
  }
  const arms=[],legs=[]
  for(const s of signs) {
    const x=(shoulder/2+.011)*s, ex=x+s*.038
    const arm=bone(chest,x,1.364,-.016)
    loft([[1.057,.092,.107,ex,0,short?skinDark:cuff],[1.185,.106,.112,ex,-.008],[1.297,.111,.12,x+s*.006,-.013]],short?skin:shirt)
    loft([[1.164,.121,.129,ex,-.006,cuff],[1.191,.125,.139,ex,-.009],[1.351,.145,.164,x,-.011],[1.414,.11,.119,x-s*.015,-.012],[1.428,.079,.095,x-s*.031,-.01]],shirt)
    const fore=bone(arm,ex,1.081,0)
    arms.push({s,arm,fore})
    loft([[.831,.062,.066,ex,.024],[1.01,.087,.096,ex,0],[1.098,.089,.095,ex,0]],jacket?shirt:skin)
    if(jacket||style==='blouse'){
      const y=jacket?.833:.982
      loft([[y,.088,.096,ex,.013,cuff],[y+.044,.096,.105,ex,.011],[1.101,.103,.119,ex,0]],shirt)
    }
    loft([[.728,.044,.059,ex,.043,skinDark],[.761,.068,.084,ex,.034],[.827,.073,.08,ex,.028],[.853,.055,.061,ex,.022]],skin)
    box(ex-s*.024,.79,.069,.024,.052,.03,skinDark)
    const tx=s*.092
    const thigh=bone(hips,tx,.88,0)
    loft([[.44,.119,.133,tx,.006,seam],[.489,.13,.137,tx,.004],[.77,f?.15:.159,.194,tx,0],[.846,.158,.194,tx-s*.009,-.007],[.92,.133,.154,tx-s*.012,-.007,seam]],trouser)
    const calf=bone(thigh,tx,.475,0)
    loft([[.112,.106,.131,tx,-.005,seam],[.147,.111,.137,tx,-.003],[.333,.122,.148,tx,-.014],[.468,.12,.136,tx,.002],[.503,.111,.124,tx,0]],trouser)
    const foot=bone(calf,tx,.104,0)
    legs.push({s,thigh,calf,foot})
    loft([[.003,.125,.278,tx,.052,shoesole],[.031,.127,.277,tx,.052],[.066,.12,.266,tx,.05],[.117,.106,.166,tx,.001],[.143,.106,.129,tx,-.009]],shoe)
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
export function makeCar(seed=0) {
  const {bone,use,face,loft,box,finish}=kit()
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
  function width(z){return .864-.59*max(0,Math.abs(z)-(endZ-.154))}
  function roofX(z){return .802-.59*max(0,Math.abs(z)-(endZ-.154))}
  const sections=[-endZ,.0,endZ]
  for(const s of signs) sections.push(s*(endZ-.154),s*(endZ-.29))
  for(const s of signs)for(const d of [-.372,-.355,-.292,-.161,0,.161,.292,.355,.372])sections.push(s*wheelbase+d)
  sections.sort((a,b)=>a-b)
  const arch=z=>{
    const d=Math.abs(Math.abs(z)-wheelbase)
    return d<.358?.308+sqrt(.36*.36-d*d):.194+yShift
  }
  box(0,.224,0,1.294,.126,2*endZ-.212,black)
  for(let i=1;i<sections.length;i++) {
    const z0=sections[i-1],z1=sections[i],s0=shoulder(z0),s1=shoulder(z1),a0=arch(z0),a1=arch(z1)
    const w0=width(z0),w1=width(z1)
    face([[-roofX(z0),s0,z0],[roofX(z0),s0,z0],[roofX(z1),s1,z1],[-roofX(z1),s1,z1]],Y,body)
    for(const s of signs) {
      const out=[s,0,0]
      function strip(h0,h1,b0,b1,x0,x1,c){
        face([[s*(w0+x0),h0,z0],[s*(w1+x0),h1,z1],[s*(w1+x1),b1,z1],[s*(w0+x1),b0,z0]],out,c)
      }
      strip(a0,a1,a0+.04,a1+.04,-.028,.002,suv?trim:shadow)
      strip(a0+.04,a1+.04,s0-.097,s1-.097,.002,0,[shadow,shadow,body,body])
      strip(s0-.097,s1-.097,s0-.069,s1-.069,0,-.007,bright)
      strip(s0-.069,s1-.069,s0,s1,-.007,-.062,body)
      if(a0>.2||a1>.2){
        face([[.63*s,a0,z0],[s*(w0-.028),a0,z0],[s*(w1-.028),a1,z1],[.63*s,a1,z1]],DOWN,black)
      }
    }
  }
  // Passenger compartment. Glass vertices fade from a dark sill to a reflected sky.
  const low=0x1d313e, high=0x607e8e, sky=0x9bb7c0
  const cap=height-.048, topX=.674
  const point=(s,z,h)=>[s*(.802-h*(.802-topX)),shoulder(z)*(1-h)+cap*h,z]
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
    face([x,y,g1,g0],dir,black);face([y,z,g2,g1],dir,black)
    face([z,w,g3,g2],dir,black);face([w,x,g0,g3],dir,black)
    face([g0,g1,g2,g3],dir,[low,low,topColour,high])
  }
  for(const s of signs) {
    const z=s>0?front:rear,zt=s>0?frontTop:rearTop
    pane(point(-1,z,0),point(1,z,0),point(1,zt,1),point(-1,zt,1),[0,1,s],body,s>0?sky:high,.051,.051)
    const side=[s,0,0], p=(z,h)=>point(s,z,h)
    pane(p(rear,0),p(-.321,0),p(-.321,1),p(rearTop,1),side,body,high,wagon?.142:.187,.026)
    pane(p(-.321,0),p(front,0),p(frontTop,1),p(-.321,1),side,body,sky,.026,.072)
    const rail=(z,t)=>{const a=p(z,t);a[0]+=s*.006;return a}
    face([rail(-.376,.064),rail(-.271,.064),rail(-.274,.906),rail(-.37,.906)],side,black)
    face([rail(rear,0),rail(front,0),rail(front,.041),rail(rear,.041)],side,black)
    // Door gaps, belt line, door handles, mirror shell and rear-view glass.
    const edge=(z,y)=>[s*.869,y,z]
    for(const d of [-1.156,-.317,.919]){
      const e=d<-.5?-.749:d>.6?.809:d+.022
      face([edge(d,shoulder(d)-.088),edge(d+.009,shoulder(d)-.088),edge(e+.009,.283),edge(e,.283)],side,groove)
    }
    for(const d of [-.958,-.139]){
      box(s*.87,shoulder(d)-.136,d,.027,.039,.159,groove)
      box(s*.886,shoulder(d)-.127,d,.021,.029,.145,suv?black:bright)
    }
    box(s*.86,.286+yShift,0,.03,.046,1.672,suv?trim:shadow)
    box(s*.865,.436+yShift,.007,.018,.021,1.713,wagon?chrome:shadow)
    box(s*.842,.946+yShift,.852,.139,.058,.081,black)
    loft([[.917+yShift,.122,.121,s*.908,.841,trim],[.974+yShift,.187,.134,s*.909,.837],[1.028+yShift,.133,.107,s*.911,.827]],body)
    box(s*.919,.97+yShift,.775,.121,.072,.013,sky)
    face([p(rearTop,1),p(frontTop,1),[s*.59,height,frontTop-.045],[s*.59,height,rearTop+.041]],Y,bright)
    if(wagon||suv){
      box(s*.546,height+.051,(frontTop+rearTop)/2,.038,.045,frontTop-rearTop-.276,trim)
      for(const z of [rearTop+.212,frontTop-.212])box(s*.546,height+.018,z,.041,.046,.128,trim)
    }
  }
  face([[-.59,height,rearTop+.041],[.59,height,rearTop+.041],[.59,height,frontTop-.045],[-.59,height,frontTop-.045]],Y,body)
  for(const s of signs){
    const t=s>0?frontTop:rearTop
    face([[-topX,cap,t],[topX,cap,t],[.59,height,t-s*.043],[-.59,height,t-s*.043]],Y,bright)
    // Curved fascia and inset bumper between the side panels.
    const d=endZ*s,b=shoulder(d),w=width(d),out=[0,0,s]
    face([[-w+.028,.194+yShift,d],[w-.028,.194+yShift,d],[w,b-.097,d],[-w,b-.097,d]],out,[shadow,shadow,body,body])
    face([[-w,b-.097,d],[w,b-.097,d],[w-.062,b,d],[-w+.062,b,d]],out,body)
    box(0,.253+yShift,d,1.494,.084,.066,suv?black:shadow)
    box(0,.426+yShift,d,1.532,.078,.073,body)
    box(0,.325+yShift,d,1.144,.103,.071,trim)
    for(const q of signs) {
      const y=s===1?.653:.766
      box(q*.563,y+yShift,d,.358,.152,.04,s===1?black:red)
      box(q*.548,y+.009+yShift,d+s*.019,.295,.101,.027,s===1?0xe5e7d9:0xe32d26)
      box(q*.454,y+yShift,d+s*.034,.062,.074,.019,s===1?0xfff8d7:0xf8ddd0)
      box(q*.695,y+yShift,d+s*.037,.047,.09,.019,0xf1953a)
      const flank=(t,off)=>[q*(width(t)+.005),y+yShift+off,t]
      face([flank(d,-.052),flank(d-.154*s,-.039),flank(d-.154*s,.017),flank(d,.068)],[q,0,0],s===1?0xf9ce88:red)
      box(q*.56,.336+yShift,d+s*.032,.093,.051,.031,s===1?chrome:0xd43a2d)
    }
    if(s===1){
      box(0,.643+yShift,d,.824,.169,.054,black)
      for(const dy of [-.044,0,.044])box(0,.638+yShift+dy,d+.029,.775,.012,.014,dy?trim:chrome)
      box(0,.35+yShift,d,.964,.109,.063,black)
    }else{
      box(0,.719+yShift,d,.731,.022,.041,chrome)
      box(0,.884+yShift,d,.231,.024,.021,red)
      box(.495,.19+yShift,d,.104,.057,.068,trim)
      box(.495,.19+yShift,d-.038,.077,.038,.018,black)
    }
    box(0,.648+yShift,d+s*.037,.096,.073,.021,chrome)
    box(0,.648+yShift,d+s*.049,.055,.043,.01,trim)
    // EU plates. Small glyph-like marks at road scale.
    const py=(s===1?.47:.541)+yShift
    box(0,py,d+s*.04,.491,.134,.034,black)
    box(0,py,d+s*.061,.464,.11,.015,0xeeeede)
    box(-s*.205,py,d+s*.073,.045,.112,.01,0x1c548c)
    for(let i=0;i<7;i++){
      const tx=s*(-.142+.049*i+(i>3?.031:0))
      box(tx,py,d+s*.073,.022,.067,.007,trim)
      box(tx+s*.009,py+((n+i)%3-1)*.025,d+s*.075,.019,.016,.006,trim)
    }
  }
  // Wheel wells hide the axle, each tyre spins about its own local X.
  const wheels=[]
  for(const s of signs) for(const t of signs) {
    use(shell)
    const cx=s*center, cy=tyreR, cz=t*wheelbase
    const radial=(r,a,x)=>[cx+x*s,cy+r*cos(a),cz+r*sin(a)]
    for(let i=0;i<12;i++){
      const a=i/12*tau,b=(i+1)/12*tau
      if(cos(a)<-.51||cos(b)<-.51) continue
      face([[s*.625,cy,cz],radial(.358,a,-.131),radial(.358,b,-.131)],[s,0,0],black)
    }
    const rot=bone(null,cx,cy,cz)
    wheels.push(rot)
    for(let i=0;i<18;i++) {
      const a=i/18*tau,b=(i+1)/18*tau, side=[s,0,0], tangent=[0,cos((a+b)/2),sin((a+b)/2)]
      const q=(r,x,u=a)=>radial(r,u,x), rim=wheelW/2
      face([q(tyreR,-rim),q(tyreR,-rim,b),q(tyreR,.074,b),q(tyreR,.074)],tangent,rubber)
      face([q(tyreR,.074),q(tyreR,.074,b),q(.278,rim,b),q(.278,rim)],side,black)
      face([q(.278,rim),q(.278,rim,b),q(.203,rim,b),q(.203,rim)],side,rubber)
      face([q(.203,rim),q(.203,rim,b),q(.186,rim+.006,b),q(.186,rim+.006)],side,silver)
      face([q(0,rim),q(.186,rim+.006),q(.186,rim+.006,b)],side,trim)
      if(i%3===0) {
        face([q(.048,.116,a-.29),q(.185,.116,a),q(.185,.116,a+.21),q(.048,.116,a+.43)],side,chrome)
        face([q(0,.12),q(.067,.12,a),q(.067,.12,a+tau/6)],side,silver)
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
