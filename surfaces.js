import * as T from 'three'
import {materials,addTex,texture,canvas,grain,tint} from './geometry.js'
import {prng} from './world.js'
import {detailed} from './quality.js'
import asphaltN from './textures/relief/asphalt_04-normal.jpg'
import plasterN from './textures/relief/white_stucco_02-normal.jpg'
import plasterARM from './textures/relief/white_stucco_02-arm.jpg'
import wornN from './textures/relief/white_rough_plaster-normal.jpg'
import wornARM from './textures/relief/white_rough_plaster-arm.jpg'
import rockN from './textures/relief/rock_wall_11-normal.jpg'
import rockARM from './textures/relief/rock_wall_11-arm.jpg'
import stoneN from './textures/relief/rustic_stone_wall_02-normal.jpg'
import stoneARM from './textures/relief/rustic_stone_wall_02-arm.jpg'
import brickN from './textures/relief/brown_brick_02-normal.jpg'
import brickARM from './textures/relief/brown_brick_02-arm.jpg'
import timberN from './textures/relief/wooden_gate-normal.jpg'
import timberARM from './textures/relief/wooden_gate-arm.jpg'
import tileN from './textures/relief/clay_roof_tiles_02-normal.jpg'
import tileARM from './textures/relief/clay_roof_tiles_02-arm.jpg'
import plaster from './textures/white_stucco_02.jpg'
import worn from './textures/white_rough_plaster.jpg'
import stone from './textures/rustic_stone_wall_02.jpg'
import rock from './textures/rock_wall_11.jpg'
import brick from './textures/brown_brick_02.jpg'
import timber from './textures/wooden_gate.jpg'
import terracotta from './textures/clay_roof_tiles_02.jpg'
import asphalt from './textures/asphalt_04.jpg'
import pavers from './textures/concrete_pavers_02.jpg'
import weeds from './textures/sparse_grass-s.jpg'
import roadGravel from './textures/gravel_road-s.jpg'
import sandy from './textures/gravelly_sand-s.jpg'
import dry from './textures/dry_ground_01-s.jpg'
const r=prng(1152), loader=new T.TextureLoader()
const queue=[]
function surface(source,fallback){
 let complete,fail;queue.push(new Promise((a,b)=>{complete=a;fail=b}))
 const tex=loader.load(source,complete,null,err=>{
  if(!fallback)return fail(err)
  // A stale deployment cache should never leave a player on the loader.
  tex.image=canvas(2,2,g=>{g.fillStyle=fallback;g.fillRect(0,0,2,2)})
  tex.needsUpdate=true
  complete(tex)
 })
 tex.anisotropy=detailed&&!fallback?8:4;tex.wrapS=tex.wrapT=T.RepeatWrapping
 return tex
}
export const tarmac=surface(asphalt), cobbles=surface(pavers)
export const asphaltNormal=detailed?surface(asphaltN,'#8080ff'):null
export const grassMap=surface(weeds), gravelMap=surface(roadGravel), sandMap=surface(sandy), cracked=surface(dry)
export const ready=()=>Promise.all(queue)
// Tangent-space OpenGL normals and occlusion/roughness/metalness from
// the same scans as the color maps. These are linear data, not sRGB.
const relief={
 plaster:[plasterN,plasterARM,.66,.97],old:[wornN,wornARM,.89,1.39],
 rock:[rockN,rockARM,1.07,1.04],stone:[stoneN,stoneARM,1.12,1.1],
 wood:[timberN,timberARM,.86,1.46],brick:[brickN,brickARM,1.2,1.12],
 tile:[tileN,tileARM,.87,.91]
}
const coatings=[]
// The lower road needs its own triangles where the terrain is cut away.
// Reuse the carriageway textures, including its normal map at high detail.
const lane={vertexColors:true,side:T.DoubleSide,map:tarmac}
materials.lane=detailed?new T.MeshStandardMaterial({...lane,normalMap:asphaltNormal,roughness:.94}):new T.MeshLambertMaterial(lane)
if(detailed)coatings.push([materials.lane,.94])
// Tileable variation in the plaster and mortar. This layer is projected
// in metres, so the stains span individual repeats of the masonry scan.
function ageMap(){
 const random=prng(10851),n=256
 const bytes=new Uint8Array(n*n)
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(random()*256)
 const tex=new T.DataTexture(bytes,n,n,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
const stains=detailed?ageMap():null
function weathering(shader){
 shader.uniforms.patina={value:stains}
 const attr='varying vec3 facadePoint;\n'
 shader.vertexShader=attr+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  facadePoint=position;
 `)
 shader.fragmentShader=attr+'uniform sampler2D patina;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  // Orient streaks down the wall even where facade UVs are mirrored.
  vec2 wall=vec2(dot(facadePoint.xz,vec2(.73,.92)),facadePoint.y);
  vec2 ph=wall/256.;
  float stain=texture2D(patina,ph*.82).r-.5;
  float drip=texture2D(patina,ph*vec2(16.3,1.8)).r-.5;
  float fleck=texture2D(patina,ph*68.).r-.5;
  float dust=clamp(.24*stain+.13*drip+.11*fleck,-.15,.22);
  diffuseColor.rgb*=1.-dust*vec3(.76,.97,1.16);
 `)
}
export function dampMaterials(wet){
 for(const [m,dry] of coatings)m.roughness=dry*(1-.38*wet)
}
function bind(name,source,formula){
 const t=surface(source)
 const opts={vertexColors:true,side:T.DoubleSide,map:t}
 const [normal,arm,strength,roughness]=relief[name]
 if(detailed){
  const packed=surface(arm,'#ffde00')
  Object.assign(opts,{normalMap:surface(normal,'#8080ff'),normalScale:new T.Vector2(strength,strength),
   roughness,roughnessMap:packed,aoMap:packed,aoMapIntensity:.91})
 }
 const m=materials[name]=detailed?new T.MeshStandardMaterial(opts):new T.MeshLambertMaterial(opts)
 if(detailed)coatings.push([m,roughness])
 m.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
  vec3 c=texture2D(map,vMapUv).rgb;
  float lum=dot(c,vec3(.3,.57,.13));
  diffuseColor.rgb*=${formula};`)
  if(detailed&&name!=='wood'&&name!=='tile')weathering(sh)
 }
 m.customProgramCacheKey=()=>name+'-surface'
}
bind('plaster',plaster,'vec3(clamp(1.02+(lum-.75)*1.46,.46,1.22))')
bind('old',worn,'mix(c*1.35,vec3(lum*1.29),.43)')
bind('rock',rock,'c*vec3(1.32,1.46,1.52)*max(.31,1.+(lum-.704)*1.51)')
bind('stone',stone,'mix(c*vec3(1.63,1.8,1.99),vec3(lum*1.76),.47)*max(.35,1.+(lum-.52)*1.56)')
bind('brick',brick,'c*vec3(1.29,1.35,1.4)*max(.41,1.+(lum-.65)*1.7)')
bind('wood',timber,'mix(c*vec3(3.75,5.15,7.13),vec3(4.79*lum),.52)')
bind('tile',terracotta,'mix(c*vec3(1.52,2.77,4.87),vec3(2.26*lum),.7)*clamp(1.+(lum-.43)*.83,.5,1.31)')
function pavingTile(g,w,h,worn=false){
 grain(g,w,h,37,202)
 const random=worn?prng(742):r
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const i=row*64,j=col*64
  g.fillStyle=(row+col)%2?'rgba(147,62,54,'+(random()*.12+.65)+')':'rgba(255,244,218,'+(.35+random()*.4)+')';g.fillRect(i,j,64,64)
  if(worn){g.fillStyle='rgba(171,145,124,'+(.42+random()*.29)+')';g.fillRect(i,j,64,64)}
  g.fillStyle='#6457534d'
  for(let n=0;n<12;n++){g.fillRect(i+2+n*5,j,1.21,64);g.fillRect(i,j+2+n*5,64,1.21)}
  g.strokeStyle='#594a4488';g.strokeRect(i,j,64,64)
 }
}
addTex('curb',512,512,pavingTile)
addTex('greyPavers',256,256,(g,w,h)=>{
 grain(g,w,h,34,187)
 const random=prng(110)
 for(let row=0;row<16;row++)for(let x=(row%2-1)*16;x<w;x+=32){
  g.fillStyle='rgba(75,73,71,'+random()*.23+')'
  g.fillRect(x,row*16,32,16)
  g.strokeStyle='#514e49ad';g.strokeRect(x,row*16,32,16)
  g.strokeStyle='#fff5e672';g.strokeRect(x+1,row*16+1,30,14)
 }
})
addTex('worn',512,512,(g,w,h)=>pavingTile(g,w,h,true))
addTex('pattern',512,512,(g,w,h)=>{
 grain(g,w,h,49,225)
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 let a=i*64,b=j*64;g.strokeStyle='#76605e';g.lineWidth=2;g.strokeRect(a,b,64,64)
 for(let x=0;x<26;x++){
 let X=a+r()*64,Y=b+r()*64;g.fillStyle=['#a3856f99','#704b3f99','#faf2d699'][x%3]
 g.beginPath();g.ellipse(X,Y,7*r(),4*r(),r()*Math.PI,0,Math.PI*2);g.fill()
 }}
})
addTex('lightBrick',512,512,(g,w,h)=>{
 grain(g,w,h,24,235)
 for(let i=0;i<21;i++)for(let j=-1;j<7;j++){
 let a=(j+i%2*.5)*512/7,b=i*512/21
 g.fillStyle='rgba(103,59,46,'+(.04+r()*.18)+')';g.fillRect(a,b,512/7,512/21)
 g.strokeStyle='#716451af';g.lineWidth=1.84;g.strokeRect(a,b,512/7,512/21)
 }
})
addTex('shutter',128,512,(g,w,h)=>{
 grain(g,w,h,18,236)
 for(let j=0;j<32;j++){
 let y=j*16;g.fillStyle='#412a1f96';g.fillRect(0,y,128,2);g.fillStyle='#ffffeb';g.fillRect(0,y+3,128,1)
 g.fillStyle='#33271a8a';for(let i=1;i<128;i+=8)g.fillRect(i,y,4,2)
 }
 let s=g.createLinearGradient(0,0,w,0);s.addColorStop(0,'#0006');s.addColorStop(.09,'#0000');s.addColorStop(.89,'#0000');s.addColorStop(1,'#0006')
 g.fillStyle=s;g.fillRect(0,0,w,h)
})
addTex('glass',256,384,(g,w,h)=>{
 let s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#617888');s.addColorStop(.45,'#49555b');s.addColorStop(.63,'#313437');s.addColorStop(1,'#1b1b1b')
 g.fillStyle=s;g.fillRect(0,0,w,h)
 g.fillStyle='#2224279d';g.beginPath();g.moveTo(0,h);g.lineTo(0,169);g.lineTo(50,129);g.lineTo(140,126);g.lineTo(153,168);g.lineTo(256,165);g.lineTo(w,h);g.fill()
 for(let n=0;n<6;n++){g.fillStyle='#151a1c94';g.fillRect(n*50,187,26,38)}
 for(let j=0;j<64;j++){
 let k=j/63;g.fillStyle='rgba(201,184,158,'+(Math.max(0,Math.abs(k-.5)-.28)*(.45+r()))+')'
 g.fillRect(j*4,0,4,h)
 }
 g.strokeStyle='#101116';g.lineWidth=12;g.strokeRect(0,0,w,h)
})
addTex('sewer',256,256,(g,w,h)=>{
 grain(g,w,h,56,131);g.translate(128,128)
 for(let [rad,width,col] of [[126,6,'#42392e'],[111,7,'#373434'],[105,3,'#b7b0a7'],[88,2,'#32291e'],[42,3,'#382f26']]){
 g.strokeStyle=col;g.lineWidth=width;g.beginPath();g.arc(0,0,rad,0,Math.PI*2);g.stroke()}
 for(let j=0;j<46;j++){g.rotate(Math.PI*2/46);g.fillStyle='#272525';g.fillRect(-2,45,5,39);g.fillStyle='#cec1b2';g.fillRect(-3,45,1.5,39)}
 g.fillStyle='#211c17';g.textAlign='center';g.font='bold 14px Arial';g.fillText('AGUA',0,4)
})
// Darken the edges of recesses and the bottoms of walls using per-vertex shading.
export const shade=(c,values)=>({corners:values.map(t=>tint(c,t))})
