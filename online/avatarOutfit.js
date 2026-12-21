import * as T from 'three'
import {hairColors,skinColors} from './avatarCatalog.js'

// Garment prints are projected in the bind pose, before the skeleton moves.
// Each design is shared by both bodies. Front, back and sleeves occupy
// separate columns so a number never runs across the arms or reads backwards.
const cloths=new Map(),cuts=new WeakMap()
const designs=[
 ['#974034','#294666','#dac398'],['#1f5346','#18362f','#e6bc51'],
 ['#ff641c','#313d52','#fff13f'],['#727248','#666340','#c6bd83'],
 ['#273141','#242a37','#f2dc32'],['#2464a7','#215693','#f1b553'],
 ['#c91f32','#18305c','#ffda67'],['#f5f4ea','#18334d','#18334d']
]
export function sleeveColors(outfit){
 const [shirt,,trim]=designs[outfit]
 return [outfit===7?'#56b2df':shirt,trim]
}

function print(outfit,lite){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=lite?512:1024
 const c=canvas.getContext('2d')
 if(lite)c.scale(.5,.5)
 const [shirt,trousers,accent]=designs[outfit],sport=outfit>=6
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function line(x,y,w,h,color,width=2){
  c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)
 }
 function path(color,...xy){
  c.beginPath()
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
  c.closePath();c.fillStyle=color;c.fill()
 }
 function label(text,x,y,w,size,color,edge){
  c.font='900 '+size+'px Arial,sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  if(edge){c.strokeStyle=edge;c.lineWidth=size*.065;c.strokeText(text,x,y,w)}
  c.fillStyle=color;c.fillText(text,x,y,w)
 }
 function snap(x,y,r=4){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle='#0d151def';c.fill()
  rect(x-1,y-2,3,2,'#d7e1d5')
 }
 function pocket(x,y,w,h){
  rect(x+2,y+5,w,h,'#05131c70')
  rect(x,y,w,h,shirt)
  rect(x+w*.38,y,w*.18,h,'#0002')
  line(x+3,y+3,w-6,h-6,'#fff3',1.5)
  path('#0b111864',x,y+3,x+w,y+3,x+w,y+22,x+w*.5,y+32,x,y+22)
  path(shirt,x,y,x+w,y,x+w,y+17,x+w*.5,y+27,x,y+17)
  rect(x,y,w,16,'#fff1');snap(x+w*.5,y+16)
 }
 function stripe(y,h){
  rect(0,y,1024,h,accent)
  rect(0,y+h*.21,1024,h*.58,'#dae5d9')
  rect(0,y+h*.22,1024,2,'#fff')
  rect(0,y+h,1024,2,'#0006')
 }
 function badge(x,y){
  path('#e7c86d',x-24,y-25,x+24,y-25,x+22,y+9,x,y+28,x-22,y+9)
  path('#1a3444',x-20,y-21,x+20,y-21,x+18,y+6,x,y+23,x-18,y+6)
  if(sport){
   rect(x-14,y-14,28,5,accent)
   label('R',x,y+3,28,23,'#fff')
  }else if(outfit===1){
   path(accent,x-15,y-14,x-9,y-14,x+12,y+10,x+10,y+13)
   path(accent,x+15,y-14,x+9,y-14,x-12,y+10,x-10,y+13)
   rect(x-10,y-31,20,5,accent)
  }else label('112',x,y,34,15,'#f8e696')
 }
 rect(0,0,1024,620,shirt)
 rect(0,620,1024,404,trousers)
 rect(896,0,128,1024,shirt)
 if(outfit===3){
  // Repeatable, irregular clusters in four tones, without touching game RNG.
  let seed=131
  function noise(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
  for(let i=0;i<1450;i++){
   const x=noise()*1024,y=noise()*1024,s=8+noise()*31
   const shape=[]
   for(let j=0;j<13;j++){
    const a=6.283*j/13,r=s*(.38+noise())
    shape.push(x+r*Math.cos(a)*1.24,y+r*Math.sin(a)*.78)
   }
   path(['#434b30','#978554','#353327','#5b6741','#a49a71'][i%5],...shape)
  }
 }
 if(sport){
  for(const x of [224,672]){
   for(let i=-2;i<=2;i++)rect(x+94*i-23,0,46,620,outfit===7?'#56b2df':'#8c0c2426')
   for(const side of [-1,1]){
    for(let i=0;i<3;i++)rect(x+side*(143+i*12)-3,0,6,620,accent)
    rect(x+side*145-4,630,9,355,shirt)
   }
  }
  rect(896,0,128,615,outfit===7?'#56b2df':shirt)
  rect(896,332,128,18,accent)
  rect(896,356,128,7,accent)
  const n=outfit===6?'10':'9'
  label('ROBLEDO',672,173,244,48,accent,shirt)
  label(n,672,342,274,282,accent,shirt)
  label(n,224,381,138,122,accent,shirt)
  label(n,132,723,53,40,accent)
  badge(300,234)
  path( accent,121,240,143,224,159,224,137,240)
  rect(0,603,896,10,accent)
  rect(0,793,896,16,accent)
  rect(0,809,896,220,outfit===7?'#f5f4ea':'#c91f32')
  for(const y of [833,847])rect(0,y,896,7,accent)
 }else{
  if(outfit===1){
   rect(0,0,1024,194,trousers)
   rect(0,193,1024,4,accent)
   label('GUARDIA',672,240,240,47,'#f8f2d6')
   label('CIVIL',672,288,165,47,'#f8f2d6')
   badge(302,240)
   rect(100,226,91,26,'#112920')
   label('GUARDIA CIVIL',145,240,82,15,'#f9f4d3')
  }
  if(outfit===2||outfit===4){
   stripe(394,47);stripe(467,47)
   stripe(820,24);stripe(863,24)
   if(outfit===2){
    for(const x of [224,672])for(const side of [-1,1]){
     rect(x+side*115-18,0,36,394,accent)
     rect(x+side*115-11,0,22,394,'#e1e4dc')
    }
    rect(574,191,196,86,trousers)
    label('CONSERVACIÓN',672,214,178,22,'#fff')
    label('CARRETERAS',672,250,178,26,accent)
    rect(260,225,65,28,'#b8212b')
    line(261,226,63,26,'#fff')
    label('N-322',292,240,54,17,'#fff')
   }else{
    rect(0,0,1024,176,'#ac2720')
    label('BOMBEROS',672,239,258,47,'#f8e64a')
    label('ROBLEDO',672,286,165,26,'#eee')
    badge(297,229)
    label('BOMBEROS',145,224,99,19,'#f6df44')
   }
  }
  if(outfit===5){
   rect(0,0,1024,180,'#18355a')
   rect(0,177,1024,9,accent)
   rect(557,198,230,106,'#173454')
   line(562,203,220,96,'#cfdeec')
   label('FONTANERÍA',672,234,201,29,'#fff')
   label('ROBLEDO',672,273,183,34,accent)
   rect(251,211,95,34,'#f7f5de')
   label('ROBLEDO',299,230,87,18,'#193456')
   for(let i=0;i<3;i++)rect(113+i*9,242-i*6,7,46,['#ffab16','#ddd','#ec3c35'][i])
  }
  if(outfit===3){
   for(const x of [104,252]){
    rect(x,224,92,26,'#383d25')
    label(x<200?'ROBLEDO':'EJÉRCITO',x+46,237,85,18,'#dbd4a0')
   }
  }
  if(outfit>0){
   rect(218,0,12,620,'#0c172754')
   rect(221,0,2,620,'#dcd7ad91')
   if(outfit!==3){
    pocket(92,269,102,105)
    pocket(254,269,102,105)
   }
   rect(0,576,896,41,'#28282a')
   for(const x of [132,320,565,755])rect(x,573,16,46,'#12151c')
   rect(199,578,50,37,'#73716a')
   rect(204,583,40,27,'#2b2c2d')
   rect(896,574,128,33,'#161c2db3')
  }else{
   pocket(258,268,98,105)
   for(let y=230;y<575;y+=70)snap(224,y)
  }
  if(outfit===1||outfit===3){
   rect(931,236,58,39,'#b81e30')
   rect(931,246,58,19,'#f9c638')
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.flipY=false
 return tex
}

// The lapels, undershirt and sleeve UVs almost touch. Identify whole islands
// from interior texels to keep the printed designs off neighbouring surfaces.
function panels(g,female){
 const {uv}=g.attributes,idx=g.index.array
 const ids=Uint16Array.from({length:uv.count},(_,i)=>i)
 function find(i){
  while(ids[i]!==i){
   ids[i]=ids[ids[i]]
   i=ids[i]
  }
  return i
 }
 for(let i=0;i<idx.length;i+=3){
  const first=find(idx[i])
  ids[find(idx[i+1])]=first
  ids[find(idx[i+2])]=first
 }
 const parts=new Map()
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i)*1536,v=uv.getY(i)*1024,side=Math.abs(u-512)
  if(u>1024)continue
  if(female&&side<14&&v>473&&v<605)parts.set(find(i),'lining')
  if(side>270&&(female?v>300&&v<490:v>470&&v<845))parts.set(find(i),'arm')
 }
 return i=>parts.get(find(i))
}

// The supplied models have different UV islands for sleeves, hands and
// footwear. Keep all original skinning, normal maps and facial blend weights.
function cut(mesh,female){
 const source=mesh.geometry
 if(cuts.has(source))return cuts.get(source)
 const g=source.clone(),{position,uv}=g.attributes
 const panel=panels(g,female)
 const base=mesh.skeleton.boneInverses[0].elements
 const fabric=[],remove=new Set()
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i)*1536,v=uv.getY(i)*1024
  const x=(position.getX(i)*base[0]+base[12])*1000
  const y=(position.getY(i)*base[5]+base[13])*1000+(female?919:895)
  const z=(position.getZ(i)*base[10]+base[14])*1000
  if(u>1024){
   // The original ponytail also occupies part of the face tile. Drop
   // these triangles, including from the depth and shadow passes.
   if(v>512||female&&u>1270&&v>320&&z< -85&&y>1500)remove.add(i)
   const eyesOrMouth=u<1198&&v>309&&y>(female?1500:1540)
   fabric.push(x,y-(female?1521:1587),z+(female?25:-8),eyesOrMouth?0:-1)
   continue
  }
  const side=Math.abs(u-512)
  const hand=female?side>335&&v<249&&y>600:side>278&&v>853&&y>600
  if(hand){fabric.push(0,0,0,-1);continue}
  if(panel(i)==='lining'){fabric.push(x,y-1521,z+25,-1);continue}
  const pants=female?side>196&&v>549&&v<899:side>220&&v<450
  const arm=panel(i)==='arm'
  const feet=y<(female?344:142)&&!pants
  if(feet){
   // Lower the pronounced heel of the original dress boots. The toe and
   // sole retain ground contact and all ankle skinning remains intact.
   const arch=female?Math.min(y,Math.max(0,164-y))*(1-T.MathUtils.smoothstep(z,-28,70))*.76:0
   if(arch)position.setY(i,position.getY(i)-arch/(base[5]*1000))
   fabric.push(x,y-arch,z,-2)
   continue
  }
  // Preserve the original wrinkles by measuring the local diffuse
  // luminance relative to the midtone of the underlying fabric.
  const scale=pants?(female?7.2:2.55):(female?44:5.4)
  const waist=female?940:1000
  const row=pants?620+Math.max(0,waist-y)*395/waist:(waist+550-y)*620/550
  const col=arm?960+(female?(v-400)*.51:(side-370)*.37):(x+5)*(female?1.16:1)
  fabric.push(col,Math.min(1020,Math.max(3,arm?row*.78:row)),z+(female?23:0),scale)
 }
 if(remove.size){
  const keep=[],idx=g.index.array
  for(let i=0;i<idx.length;i+=3){
   if(remove.has(idx[i])||remove.has(idx[i+1])||remove.has(idx[i+2]))continue
   keep.push(idx[i],idx[i+1],idx[i+2])
  }
  g.setIndex(keep)
 }
 g.setAttribute('cut',new T.Float32BufferAttribute(fabric,4))
 cuts.set(source,g)
 source.addEventListener('dispose',()=>{g.dispose();cuts.delete(source)})
 return g
}

function tailor(shader,uniforms){
 Object.assign(shader.uniforms,uniforms)
 shader.vertexShader='attribute vec4 cut; varying vec4 vCut;\n'+shader.vertexShader.replace(
  '#include <begin_vertex>', '#include <begin_vertex>\n vCut = cut;')
 shader.fragmentShader='varying vec4 vCut; uniform sampler2D uniformMap; uniform vec3 complexion; uniform vec3 roots; uniform float kit; uniform vec3 lining;\n'+
 shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  // Differentiate the continuous projection before switching columns.
  // Otherwise the side seams sample the coarsest mip level.
  vec2 slope=vCut.xy/1024.;
  vec2 cutDx=dFdx(slope),cutDy=dFdy(slope);
  if(vCut.w > 0.1){
   float tone=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*vCut.w;
   float x=vCut.x>800.0?vCut.x:(vCut.z<0.0?672.0-vCut.x:224.0+vCut.x);
   vec3 cloth=textureGrad(uniformMap,vec2(x,vCut.y)/1024.,cutDx,cutDy).rgb;
   float contrast=kit>5.5?.24:.58;
   diffuseColor.rgb=cloth*clamp(1.+contrast*(tone-1.),.44,1.58);
  }else if(vCut.w < -1.5){
   float leather=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   if(kit>5.5){
    vec3 sock=kit<6.5?vec3(.58,.014,.032):vec3(.92,.9,.82);
    vec3 boot=vCut.y<22.?vec3(.86):vec3(.027,.036,.058);
    diffuseColor.rgb=mix(boot,sock,smoothstep(92.,106.,vCut.y))*clamp(.53+leather*11.,.53,1.5);
   }else if(kit>.5)diffuseColor.rgb=vec3(.47,.52,.57)*(leather+.01);
  }else if(vCut.w < -.5){
   vec3 original=diffuseColor.rgb;
   diffuseColor.rgb=original*complexion;
   // Continue a crew-neck undershirt across the neck and lapel UV islands.
   float neckline=vCut.y+113.-.0048*vCut.x*vCut.x;
   if(neckline<1.){
    vec3 crew=lining*(.91+.18*smoothstep(-6.,-5.,neckline));
    diffuseColor.rgb=mix(crew,diffuseColor.rgb,smoothstep(-.4,.4,neckline));
   }
   if(vMapUv.x > .66667 && vMapUv.y < .28){
    float high=smoothstep(100.,120.,vCut.y);
    float temple=smoothstep(.037,.049,abs(vMapUv.x-.833333));
    float hairline=max(1.-smoothstep(-14.,3.,vCut.z),high*temple);
    hairline=max(hairline,smoothstep(141.,155.,vCut.y));
    hairline*=1.-smoothstep(66.,76.,abs(vCut.x))*(1.-high);
    float mask=hairline*(1.-smoothstep(.07,.31,original.r));
    diffuseColor.rgb=mix(diffuseColor.rgb,roots*(.42+original.r*6.),mask);
   }
  }
 `)
}

export function dress(person,avatar){
 const mesh=person.children[0],source=mesh.geometry,base=mesh.material
 const {outfit,body,skin,hairColor}=avatar
 const lite=base.map.image.width<1024,key=outfit+(lite?8:0)
 if(!cloths.has(key))cloths.set(key,{texture:print(outfit,lite),count:0})
 const cloth=cloths.get(key)
 cloth.count++
 const mid=new T.Color(body?'#e1ac8e':'#d99b7c')
 const scale=new T.Color(skinColors[skin]).multiply(new T.Color(1/mid.r,1/mid.g,1/mid.b))
 const under=['#d0cfc4','#163029','#273947','#3c402e','#222734','#112746','#8e1826','#295478']
 const uniforms={
  uniformMap:{value:cloth.texture},complexion:{value:scale},roots:{value:new T.Color(hairColors[hairColor])},
  kit:{value:outfit},lining:{value:new T.Color(under[outfit])}
 }
 const material=base.clone()
 material.onBeforeCompile=shader=>tailor(shader,uniforms)
 material.customProgramCacheKey=()=>'robledoTailor'
 mesh.geometry=cut(mesh,body===1)
 mesh.material=material
 let disposed=false
 return ()=>{
  if(disposed)return
  disposed=true
  mesh.geometry=source
  mesh.material=base
  material.dispose()
  cloth.count--
  if(!cloth.count){
   cloth.texture.dispose()
   cloths.delete(key)
  }
 }
}
