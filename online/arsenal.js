import * as T from 'three'
import {finish as surfaceFinish} from '../finish.js'
import {detailed} from '../quality.js'
import {paintWeapon} from './weaponFinish.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// View models are built in the same local coordinates as the glove rig.
// Only the low-detail world props are shared across pickups and characters.
const sets = {
  pistol: {trim: 0xb78249, main:0x445667, pad:0x28323a, end:216},
  smg: {trim:0x5bc5c8, main:0x394550, pad:0x2a3338, end:364},
  rifle: {trim:0xe9a33d, main:0xb68b53, pad:0x5a4d3e, end:596},
  shotgun: {trim:0xf2bc71, main:0x47535f, pad:0x884530, end:735},
  marksman: {trim:0xd9c688, main:0x77865a, pad:0x505c3f, end:703},
  sniper: {trim:0xd87250, main:0x3d576e, pad:0x28323d, end:821}
}
const dark=0x14191f, black=0x242a31, steel=0x66727d, nickel=0x939fa1
const miniCache = new Map()
const basic = detailed?new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.5}):new T.MeshLambertMaterial({vertexColors:true})
const machined = surfaceFinish('metal')
const matte = surfaceFinish('polymer')
const reticle = new T.MeshBasicMaterial({vertexColors:true})
const V=(...xyz)=>new T.Vector3(...xyz)
const sides=[-1,1]

function parts(id, detail, bindSleeve){
  const root=new T.Group()
  const bolt=new T.Group(), mag=new T.Group(), hand=new T.Group()
  if(detail)root.add(bolt,mag,hand)
  const {main,pad,trim,end}=sets[id]
  const bins=new Map()
  let target=root
  function add(geo,c,x,y,z,rot,material=machined){
    let g=detail?target:root,m=detail?material:basic
    if(!bins.has(g))bins.set(g,new Map())
    const group=bins.get(g)
    if(!group.has(m))group.set(m,{p:[],n:[],a:[],idx:[],paint:g!==hand&&m!==reticle?[]:null})
    // Keep hardware and sights unpainted. An explicit [colour,region]
    // can mark some otherwise black parts, such as a scope's outer casing.
    const region=Array.isArray(c)?c[1]:c===main?1:c===pad?2:c===trim?3:0
    const {p,n,a,idx,paint}=group.get(m),base=p.length/3,colour=new T.Color(Array.isArray(c)?c[0]:c)
    if(rot)geo.applyQuaternion(Array.isArray(rot)?new T.Quaternion().setFromEuler(new T.Euler(...rot)):rot)
    let {position:P,normal:N}=geo.attributes
    for(let i=0;i<P.count;i++){
      const h=P.getY(i)+y
      p.push(P.getX(i)+x,h,P.getZ(i)+z)
      n.push(N.getX(i),N.getY(i),N.getZ(i))
      const weight=m===reticle?1:1+.16*Math.tanh(h*.045)+.13*N.getY(i)
      a.push(colour.r*weight,colour.g*weight,colour.b*weight)
      paint?.push(region,Math.round(100*weight))
    }
    if(geo.index)for(const i of geo.index.array)idx.push(i+base)
    else for(let j=0;j<P.count;j++)idx.push(j+base)
    geo.dispose()
  }
  function box(c,x,y,z,w,h,d,r=0,rot=null,m){
    const round=detail?r>.46:detailed&&r>=4
    add(round?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,rot,m)
  }
  function rod(c,A,B,r,s=r,num=12,m){
    const from=V(...A),to=V(...B),dir=to.clone().sub(from)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())
    add(new T.CylinderGeometry(s,r,from.distanceTo(to),detail?num:6),c,...from.lerp(to,.5).toArray(),q,m)
  }
  function barrel(c,y,z,Z,r,s=r,num=16){
    rod(c,[0,y,z],[0,y,Z],r,s,num)
  }
  function finish(){
    for(const [g,materials] of bins)for(const [m,{p,n,a,idx,bands,paint}] of materials){
      const shape=new T.BufferGeometry()
      shape.setAttribute('position',new T.Float32BufferAttribute(p,3))
      shape.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      shape.setAttribute('color',new T.Float32BufferAttribute(a,3))
      if(paint)shape.setAttribute('gunPaint',new T.Uint8BufferAttribute(paint,2))
      if(bands)bindSleeve?.(shape.attributes.color,bands)
      shape.setIndex(idx)
      shape.computeBoundingSphere()
      g.add(new T.Mesh(shape,m))
    }
    return {root,bolt,mag,hand,end,eye:65}
  }
  box(black,0,-70,-11,35,111,53,6,[-.24,0,0],matte)
  box(dark,0,-128,3,41,12,57,3,[-.24,0,0],matte)
  box(black,0,-35,-101,12,40,7,2)
  box(black,0,-52,-76,11,7,57,2)
  if(id==='pistol'){
    box(main,0,12,-95,37,42,216,5)
    box([black,2],0,-13,-98,33,13,195,4)
    if(detailed)for(const s of sides)for(let i=0;i<8;i++)box(steel,s*18.4,11,-7-4*i,1,25,2)
    box(trim,0,35,-7,26,6,13)
    barrel(black,13,-194,-221,10)
    return finish()
  }
  const short=id==='smg', wood=id==='shotgun', zoom=id==='sniper'
  const scoped=zoom||id==='marksman'
  const bodyLength=short?198:wood?222:243
  const forward=short?295:wood?449:scoped?520:435
  const sight=wood?53:short?78:zoom?98:scoped?88:82
  const rear=short?194:wood?225:255
  const port=short?-99:wood?-118:-122
  const handZ=short?-226:wood?-323:scoped?-342:-299
  const ridges=short?3:wood?7:scoped?9:5
  const railStart=short?-163:wood?-222:scoped?-368:-212
  // Different silhouettes are kept in the lower-poly third person versions.
  const length=forward-bodyLength+31
  box(main,0,9,-bodyLength*.5+25,47,61,bodyLength,5)
  box([black,2],0,-12,-bodyLength*.5+25,48,18,bodyLength-4,4,null,matte)
  box(wood?steel:pad,0,14,-(forward+bodyLength-25)/2,wood?29:51,wood?23:55,length,6)
  barrel(dark,15,-forward,-end,zoom?15:11)
  barrel(steel,15,-forward+9,-forward-27,zoom?18:14)
  barrel(black,15,-end+54,-end,wood?13:short?23:17)
  barrel(trim,15,-end+49,-end+43,wood?14:short?24:18)
  if(wood)barrel(dark,-13,-190,-end+91,11)
  if(scoped)barrel(steel,15,-end+10,-end,19)
  box([black,1],0,7,41,38,46,46,7)
  if(short){
    for(let d of [-1,1])rod(steel,[d*13,5,39],[d*13,5,rear],7)
    box([dark,1],0,5,147,36,23,81,4)
  }else if(wood){
    barrel(pad,3,32,115,23,22)
    box(pad,0,-8,158,44,55,147,10,[.077,0,0])
    box(pad,0,-29,192,42,60,74,8,[.236,0,0])
  }else{
    barrel(black,9,37,173,16)
    box(pad,0,1,162,46,53,137,6)
    box([zoom?black:pad,1],0,16,134,48,31,104,8)
    box(pad,0,-32,216,45,75,71,6,[.215,0,0])
  }
  box(dark,0,-20,rear,46,short?83:99,19,6,[-.095,0,0],matte)
  box(trim,0,-14,rear-11,46.6,64,5,1.1,[-.095,0,0])
  if(!wood){
    target=mag
    const width=short?40:71,height=short?183:scoped?90:133
    const body=short?-129:-153
    box([black,2],0,-22-height*.5,body,35,height,width,4,[.075,0,0],matte)
    box(dark,0,-height-21,body-height*.036,38,14,width+3,2,[.075,0,0],matte)
    box(trim,0,-height-11,body-height*.036,37,5,width+2,1,[.075,0,0])
    if(detail||detailed)for(let s of sides){
      for(let j=0;j<4;j++)box(dark,s*17.6,-height*.5-29,body+width*(j-1.5)*.216,1.5,height-27,width*.14,.4,[.075,0,0])
      box(steel,s*17.8,-height*.5-29,body+width*.427,1,height-23,1,.1,[.075,0,0])
    }
    target=root
    box(main,0,-25,body,45,24,width+8,4)
  }else{
    target=bolt
    box(pad,0,-8,-328,52,54,170,11,null,matte)
    if(detail){
      for(let j=0;j<16;j++)box(j%3===0?0x38241e:[0x653324,1],0,-7,-400+j*9.41,52.4,54.8,3,1.3,null,matte)
      for(let s of sides)for(let j=0;j<6;j++)box(0xb76745,26.35*s,-22+j*6,-325,.34,.63,126,0,[(j-3)*.008,0,0])
    }
    target=root
  }
  // Forward hand guard, broad radiused vents, rail grooves, receiver catch,
  // canted charging handle and inset head fasteners.
  if(detailed&&!detail)for(const s of sides){
    box(black,s*23.4,14,port,1.9,24,80)
    box(steel,s*24.5,4,port,1,2,70)
    if(!wood)for(let i=0;i<ridges;i++)box(dark,s*25.6,16,-forward+23+(length-46)*i/(ridges-1),1.2,12,16)
  }
  if(detail){
    for(let s of sides){
      box([black,1],21*s,33,-bodyLength*.5+24,6.8,14,bodyLength-12,1, [0,0,s*.60])
      box(steel,22.55*s,35,-bodyLength*.5+24,.96,.78,bodyLength-13)
      box(dark,s*23.5,14,port,1.9,24,80,1)
      box(steel,s*24.4,2,port,1.2,1.25,74)
      for(let j of [-1,1]){
        const u=port+j*51
        rod(dark,[s*22,9,u],[s*25.4,9,u],5)
        rod(steel,[s*25.4,9,u],[s*26.3,9,u],3.7)
        rod(black,[s*26.4,9,u],[s*26.6,9,u],2.2,2.2,6)
      }
      box(pad,s*23.57,14,-15,2.5,26,52,1.2)
      box(dark,s*24.57,23,-12,.94,2,34)
      rod(dark,[s*24,8,-14],[s*28,8,-14],7)
      rod(steel,[s*28,8,-14],[s*29,8,-14],4.8)
      rod(black,[s*29.1,8,-14],[s*29.1,12,-36],4.9,3.8,9)
      box(trim,s*25.86,17,-28,.76,3,4)
      for(let i=0;i<5;i++){
        box(black,s*18,-58-i*11,-10+i*2.7,2,5,45,.4,[-.24,0,0],matte)
        if(!short&&!wood)box(s>0?main:pad,s*23.4,3,136+i*13,2,30,3,1,[.26,0,0])
        if(wood)box(0x653324,s*22.05,-9+i*3,146,.49,.59,86,0,[.077,0,0])
      }
      if(!wood){
        for(let i=0;i<ridges;i++){
          const z=-forward+23+(length-46)*(i/(ridges-1)),x=s*25.6
          box(dark,x,16,z,1.2,12,16,.47)
          box(steel,x+s*.71,10,z,.32,1,15)
          box(black,x+s*.71,17,z,.32,6,13)
        }
        for(let j=0;j<3;j++)box(trim,s*25.7,-3,-forward+12+j*8,1,11,3,0,[-.28,0,0])
      }
      for(let j=0;j<4;j++)box(dark,15*s,15,-end+8+j*8,5,11,3,.6)
    }
    for(let j=0;j<8;j++){
      if(!short&&!wood){
        box(dark,0,31.7,100+j*11,31,.5,1)
        box(pad,0,27,92+j*4,24,6.5,2,.75,null,matte)
      }else if(wood){
        box(0x5c3023,0,20.2-(j-3)*.338,143+j*5,25,1.8,1,.34,[.077,0,0])
      }else{
        box(steel,0,16.49,118+j*7,23,.46,1)
      }
    }
    if(!short)barrel(dark,8,36,51,24)
    if(!short){
    barrel(steel,8,51,52,22)
    barrel(dark,8,52,56,22)
    barrel(trim,8,56,58,22)
    barrel(black,8,58,79,20)
    barrel(dark,8,79,84,21)
    }
    box(dark,0,39.4,-bodyLength*.5+19,34,4,bodyLength-13,1)
    if(wood){
      for(let i=0;i<5;i++)barrel(i%2?steel:dark,15,-end+43+i*11,-end+46+i*11,13.2)
    }else{
      for(let z=railStart;z<20;z+=10){
        box(black,0,42,z,30,8,6,1)
        box(steel,0,46,z+2,27,.56,.63)
        box(dark,0,46,z-1,27,.56,1.35)
      }
    }
    target=bolt
    if(!wood){
      for(let s of sides){
        box(steel,s*24.35,14,port-9,1.28,16,57,.56)
        box(black,s*24.98,14,port-6,.33,13,35,.12)
        for(let i=0;i<4;i++)box(dark,s*25.12,14,port+16+i*3,.74,12,1.25,0,[-.23,0,0])
      }
      rod(steel,[-26,14,port],[-49,9,port+16],3.4)
      rod(black,[-42,9,port+11],[-56,8,port+18],7.7,8)
      rod(trim,[-52,8.5,port+16],[-54,8.5,port+17],8.3)
    }
    target=root
  }
  function ring(c,h,z,inner,outer,depth){
    const steps=detail?32:8
    add(new T.CylinderGeometry(outer,outer,depth,steps,1,true),c,0,h,z,[Math.PI/2,0,0])
    if(detail){
      const lining=new T.CylinderGeometry(inner,inner,depth,steps,1,true)
      const idx=lining.index.array
      for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]]
      const n=lining.attributes.normal
      for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))
      add(lining,0x1d2125,0,h,z,[Math.PI/2,0,0])
    }
    for(let s of sides)add(new T.RingGeometry(inner,outer,steps),c,0,h,z+s*depth*.5,s===1?null:[Math.PI,0,0])
  }
  // Raised sights and open glass. The actual world remains visible through
  // both ends of each optic in hip-fire and while aiming.
  if(scoped){
    const radius=zoom?32:24,inside=radius-6,near=zoom?40:18,far=zoom?-287:-207
    if(detail)ring([black,1],sight,(near+far)/2,inside,radius,near-far)
    else barrel([black,1],sight,near,far,radius)
    for(let z of [far+30,near-30])ring([dark,1],sight,z,radius-.1,radius+4,58)
    ring(trim,sight,far+50,radius+3,radius+5,4)
    ring(steel,sight,near-13,radius+3,radius+4.8,2)
    for(let z of [-32,far+83]){
      box(dark,0,51,z,34,22,32,2)
      ring(pad,sight,z,radius-.1,radius+4,18)
      if(detail)for(let s of sides){
        box(black,s*(radius+4),sight,z,10,15,20,2)
        rod(steel,[s*(radius+5),sight,z],[s*(radius+10),sight,z],4,4,8)
        rod(dark,[s*(radius+10),sight,z],[s*(radius+10.3),sight,z],2.5,2.5,6)
        rod(black,[s*8,48,z],[s*(radius-4),sight-13,z],7)
      }
    }
    for(let axis of [[0,1],[1,0],[-1,0]]){
      const pt=t=>[axis[0]*t,sight+axis[1]*t,zoom?-112:-93]
      rod(black,pt(radius-5),pt(radius+22),14,15)
      if(!detail)continue
      rod(dark,pt(radius+9),pt(radius+18),17,17)
      rod(trim,pt(radius+4),pt(radius+6),15,15)
      if(detail)for(let i=0;i<9;i++){
        const a=i/9*Math.PI*2
        const p=t=>{let [x,y,z]=pt(t);return [x+axis[1]*Math.cos(a)*17,y+axis[0]*Math.cos(a)*17,z+Math.sin(a)*17]}
        rod(steel,p(radius+12),p(radius+(i===0?17:15)),.54,.54,4)
      }
    }
    if(detail){
      ring([0x151b20,2],sight,near+1,inside-1.5,radius+3,3)
      ring(steel,sight,near+2.6,inside+.45,inside+1.35,.61)
      ring(0x3e555c,sight,near-2,inside-2,inside,1.5)
      for(let i=0;i<7;i++)ring(i===5?trim:0x11151c,sight,near-18-4*i,radius+3.625,radius+5.23,1.66)
      const glass=new T.Mesh(new T.CircleGeometry(inside,36),new T.MeshBasicMaterial({transparent:true,opacity:.118,color:zoom?0x47c7d7:0x95b6c8,depthWrite:false}))
      glass.position.set(0,sight,near-.42)
      root.add(glass)
      for(let s of sides){
        box(black,s*inside*.57,sight,near-12,inside*.85,.79,.64)
        box(black,0,sight+s*inside*.57,near-12,.79,inside*.85,.64)
      }
      rod(0xff754f,[0,sight,near-12],[0,sight,near-11.7],.97,.97,9,reticle)
    }
  }else if(wood){
    box(black,0,38,-332,13,6,602,1)
    barrel(dark,15,-end+18,-end+34,16)
    for(let z of [-238,-314,-449,-545,-end+25])box(black,0,32,z,9,15,14,1)
    box(dark,0,41,-end+25,8,18,15,1.6)
    rod(0xff9653,[0,sight,-end+20],[0,sight,-end+31],2,2,10,reticle)
    box(dark,0,42,-25,26,6,17,1)
    for(let s of sides){
      box(black,s*8,49,-25,8,13,14,1)
      rod(0xe4cc73,[s*8,sight,-26],[s*8,sight,-17],1.195,1.195,8,reticle)
    }
  }else{
    const z=short?-91:-121
    box([dark,1],0,51,z,42,16,74,3)
    if(short){
      for(let s of sides){
        box([black,1],s*19,sight,z,6,42,22,2)
        box(trim,s*19,sight,z+11,3,27,1)
      }
      box([black,1],0,sight+20,z,42,7,22,2)
    }else{
      ring([black,1],sight,z,19,25,48)
      ring([dark,2],sight,z+22,18,27,10)
      ring(trim,sight,z+27,23,24,1)
      ring(dark,sight,z-22,18,27,9)
    }
    if(detail){
      for(let s of sides){
        rod(black,[s*18,53,z+6],[s*25,53,z+6],5,5,8)
        rod(steel,[s*25,53,z+6],[s*25.66,53,z+6],3,3,6)
      }
      box(pad,0,56,z+27,29,8,15,1)
      for(let s of sides)box(s<0?trim:black,s*7,56,z+35,10,3,.74,0,null,reticle)
      const glass=new T.Mesh(short?new T.PlaneGeometry(34,35):new T.CircleGeometry(19,24),
        new T.MeshBasicMaterial({transparent:true,opacity:.14,color:short?0x48dfed:0xfa9a64,depthWrite:false}))
      glass.position.set(0,sight,z)
      root.add(glass)
      rod(short?0x4dffff:0xff6027,[0,sight,z],[0,sight,z+1],1.65,1.65,10,reticle)
    }
  }
  if(detail){
    target=hand
    // Knuckles under the support hand. The palm follows the moving wood
    // fore-end and reaches the magazine during the reload gesture.
    const leather=0x594239, blackGlove=0x292f35, brown=0x76513b
    function oval(c,x,y,z,w,h,d,rot=null){
      add(new T.SphereGeometry(1,10,7).scale(w,h,d),c,x,y,z,rot,matte)
    }
    function limb(c,a,b,width,rear=width){
      rod(c,a,b,width,rear,9,matte)
      oval(c,...a,width,width,width)
      oval(c,...b,rear,rear,rear)
    }
    oval(blackGlove,-43,-35,handZ,32,39,52,[.13,0,-.268])
    oval(brown,-57,-36,handZ+2,22,38,40,[.13,.14,-.38])
    oval(leather,-59,-31,handZ-2,21,34,40,[.13,.14,-.38])
    limb(blackGlove,[-44,-38,handZ+21],[-42,-2,handZ+4],17,15)
    limb(leather,[-42,-2,handZ+4],[-44,12,handZ-20],15,13)
    limb(blackGlove,[-44,12,handZ-20],[-37,9,handZ-53],12.9,11)
    for(let j=0;j<4;j++){
      const z=handZ-30+j*18,y=wood?-46:-25
      limb(leather,[-56,-35,z],[-18,y-8,z],11)
      limb(blackGlove,[-18,y-8,z],[28,y,z],11,10)
      limb(brown,[28,y,z],[35,y+19,z-4],10,9)
      oval(0x8a624b,-66,-44,z,10,11,9)
    }
    const a=V(-62,-55,handZ+33),b=V(-301,-248,handZ+(short?229:333))
    const at=t=>a.clone().lerp(b,t).toArray()
    for(const [color,u,v,r,s] of [[blackGlove,-.02,.16,31,41],[leather,.05,.14,42,43],[brown,.066,.073,43,43]]){
      rod(color,at(u),at(v),r,s,12,matte)
    }
    const cloth=bins.get(hand).get(matte)
    cloth.bands=[]
    for(const [color,u,v,r,s] of [[0x273446,.13,.98,50,73],[0x3e5366,.168,.218,52,53],
      [0x32465a,.238,.295,53,56],[0x263e54,.335,.396,57,59]]){
      const from=cloth.a.length
      rod(color,at(u),at(v),r,s,12,matte)
      cloth.bands.push([from,cloth.a.length,color])
    }
  }
  const asset=finish()
  asset.eye=sight
  asset.handTravel=-handZ-(wood?190:short?129:153)
  return asset
}

export function miniWeapon(id,skinId) {
  const prop=new T.Group()
  if(!Object.hasOwn(sets,id))return prop
  if(!miniCache.has(id)){
    const model=parts(id,false).root
    model.scale.setScalar(.001)
    model.position.set(0,.068,.011)
    miniCache.set(id,model)
  }
  prop.add(miniCache.get(id).clone())
  if(skinId)paintWeapon([prop],id,skinId)
  prop.name='Equipo '+id
  return prop
}
export function equipment(id,bindSleeve){
  return id!=='pistol'&&Object.hasOwn(sets,id)?parts(id,true,bindSleeve):null
}
