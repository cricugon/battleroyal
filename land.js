import lots from './geo/lots.json'
import walks from './geo/sidewalks.json'
import surfaces from './geo/roadSurface.json'

import {grassMap,gravelMap,sandMap,cracked} from './surfaces.js'
import {schoolMask} from './schoolGround.js'
import {sportsCut} from './sportsGround.js'
import {stairCut} from './shared/tunnel.js'
import {libraryMask} from './libraryGround.js'
import {terrainY,meshHeight,reliefCell} from './world.js'
import {tarmac,cobbles} from './surfaces.js'
import * as T from 'three';
import fields from './terrain/fields.jpg'
import {ground,roads,grounds,trees,squares,houses,clamp,prng,dist} from './world.js'
import {canvas,texture,grain} from './geometry.js'
// PI-07.1 separates the paved right-of-way from unsealed approaches.
// Fill each material at once so the joins between survey polygons disappear.
function streetSurfaces(g,asphalt,dirt){
 for(const [type,ink] of [['asphalt',asphalt],['dirt',dirt]]){
  g.beginPath()
  for(const s of surfaces)if(s.type===type){
   g.moveTo(...s.pts[0])
   for(let j=1;j<s.pts.length;j++)g.lineTo(...s.pts[j])
   g.closePath()
  }
  g.fillStyle=ink
  g.fill()
 }
}
function scape(g,w,h){
 let s=w/1070;g.fillStyle='black';g.fillRect(0,0,w,h);g.translate(w*.5,h*.5);g.scale(s,s);g.translate(10,935)
 function path(pts,width,c){
 g.beginPath();for(let [x,z] of pts)g.lineTo(x,z)
 if(width){g.lineJoin=g.lineCap='round';g.lineWidth=width;g.strokeStyle=c;g.stroke()}
 else {g.fillStyle=c;g.fill()}
 }
 for(let a of grounds){
 if(a.type==='residential')path(a.pts,0,'#000070')
 if((a.type==='park'&&a!==grounds[23])||a.type==='grassland')path(a.pts,0,'#00ff13')
 if(a.type==='swimming'||a.type==='swimming_pool')path(a.pts,0,'#00fffe')
 }
 let wide=t=>t==='track'?3.24:t==='trunk'?8.9:t==='residential'?2.74:2.1
 for(let r of roads)path(r.pts,wide(r.type)+.734,r.type==='track'?'#000091':'#8a0011')
 for(let r of roads)path(r.pts,wide(r.type),r.type==='track'?'#0000bb':r.type==='trunk'?'#8f0000':'#b80000')
 streetSurfaces(g,'#b80000','#000070')
 for(const r of roads)if(r.type==='trunk')path(r.pts,8.9,'#8f0000')
 // In the avenue the carriageway runs right up to the narrow tiled kerbs.
 path([[42.41,-1128.02],[50.49,-1110],[57.54,-1093.61],[62.6,-1081.63],[71.91,-1060.86],[73.11,-1056.61],[74.13,-1043.24],[83.62,-1044.47],[91.11,-1051.32],[84.9,-1058.22],[82.73,-1058.19],[71.28,-1084.48],[66.96,-1091.94],[48.79,-1132.674]],0,'#b80000')
 path([[81.65,-1047.58],[107.25,-1070.63],[112.75,-1072.37]],6.81,'#b80000')
 path([[93.96,-1130],[95.23,-1122.67],[106.84,-1089.84],[112.75,-1072.37]],6.42,'#ba0000')
 for(let [x,z,X,Z,width] of walks){
  let l=Math.hypot(X-x,Z-z),dx=(X-x)/l,dz=(Z-z)/l
  let d=width+.45
  path([[x,z],[X,Z],[X-dz*d,Z+dx*d],[x-dz*d,z+dx*d]],0,'#b80000')
 }
 path([[97.79,-827.82],[104.86,-828.4],[107.24,-812.93],[109.19,-811.48],[109.31,-808.19],[113.67,-795.072],[99.52,-794.74],[98.627,-817.58]],0,'#b80000')
 path([[85,-841],[91,-845],[99,-842],[98,-832],[91,-831],[87,-835]],0,'#bf0000')
 path([[91.81,-835.46],[94.39,-844.74],[97.65,-844.15],[95.09,-834.12]],0,'#ff0000')
 for(let q of squares){path(q.pts,0,'#ff0000');path(q.pts,1,'#ff0000')}
 for(let [idx,a] of houses.entries()){
 if(idx>=379&&idx<=385)continue
 for(let i=0;i<2;i++)path([...a.pts,a.pts[0]],i?.48:1.55,i?'#00000066':'#00000021')
 path(a.pts,0,'#000000bb')
 }
}
function parcels(g,w,h){
 let s=w/1070;g.fillStyle='black';g.fillRect(0,0,w,h);g.translate(w*.5,h*.5);g.scale(s,s);g.translate(10,935)
 function path(pts){g.beginPath();for(let [x,z] of pts)g.lineTo(x,z)}
 const inks={grass:'#ff0000',gravel:'#00ff00',dirt:'#0000ff',concrete:'#ffff00'}
 for(let q of lots){path(q.pts);g.fillStyle=inks[q.type];g.fill()}
 // Bare ground and gravel on the approaches to the community sports grounds
 path([[-180,-1055],[-194,-1073],[-179,-1101],[-163,-1105],[-154,-1087],[-136,-1085],[-133,-1076],[-160,-1067]])
 g.fillStyle=inks.dirt;g.fill()
 for(let q of roads){
  path(q.pts);g.lineCap='round';g.lineJoin='round'
  g.strokeStyle=q.type==='track'?inks.gravel:'#000000'
  g.lineWidth=q.type==='trunk'?8.41:q.type==='track'?2.774:q.type==='residential'?3.06:1.885
  g.stroke()
 }
 streetSurfaces(g,'#000000',inks.gravel)
 path(roads[47].pts)
 g.lineWidth=3.45;g.strokeStyle=inks.gravel;g.stroke()
}
const noise=texture(canvas(256,256,(g,w,h)=>grain(g,w,h,152,125)),true,false)
export function terrain(scene){
 let mat=new T.MeshLambertMaterial({color:0xffffff});
 const mask=texture(canvas(3072,3072,scape),false,false);

 const lotsMap=texture(canvas(3072,3072,parcels),false,false);
 const sat=new T.TextureLoader().load(fields);sat.colorSpace=T.SRGBColorSpace;sat.anisotropy=2;
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{mask:{value:mask},sat:{value:sat},noiseTex:{value:noise},tarmac:{value:tarmac},cobbles:{value:cobbles},parcels:{value:lotsMap},dryMap:{value:cracked},sandMap:{value:sandMap},grassMap:{value:grassMap},gravelMap:{value:gravelMap}})
  sh.vertexShader='varying vec2 worldXZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldXZ=position.xz;')
  sh.fragmentShader='varying vec2 worldXZ; uniform sampler2D mask, noiseTex, tarmac, cobbles, sat, parcels, dryMap, sandMap, gravelMap, grassMap;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
  vec2 p=worldXZ;
  ${sportsCut}
  if (p.y < -1057. && p.x>45. && p.x<109. && distance(p,cameraPosition.xz)<102.){
  ${schoolMask}
  ${libraryMask}
  }
  vec2 offset=p-vec2(-68.59,-985.895);
  vec2 lane=mat2(.83265,-.5538,.5538,.83265)*offset;
  if(abs(lane.y)<2.69&&abs(lane.x)>5.665&&lane.x> -15.95&&lane.x<18.93)discard;
  ${stairCut}
  vec2 mapuv=(p-vec2(-10.,-935.))*vec2(1.,-1.)/1070.+.5;
  float fade=1.-smoothstep(.475,.499,max(abs(mapuv.x-.5),abs(mapuv.y-.5)));
  vec3 roadway=texture2D(mask,mapuv).rgb*fade;
  float small=texture2D(noiseTex,p*.0063).r-.5;
  float mid=texture2D(noiseTex,p*.047).r-.5;
  float large=texture2D(noiseTex,p*.244).r-.5;
  float speck=texture2D(noiseTex,p*.789).r-.5;
  vec3 field=texture2D(sat,(p-vec2(-2100.,1180.))*vec2(1.,-1.)/4400.).rgb;
  vec3 base=mix(field*vec3(1.16,1.24,.89), vec3(.32,.288,.128),.29);
  base=mix(base,vec3(.373,.305,.217),roadway.b);
  vec2 st=(mat2(.895,-.446,.446,.895)*p)/4.3;
  float brickP=texture2D(cobbles,st*1.72).r;
  vec3 pave=vec3(.45,.412,.362)*clamp(1.0+(brickP-.42)*2.65,.45,1.38);
  base=mix(base,pave*.98,smoothstep(.72,.93,roadway.b));
  vec3 asp=mix(vec3(.205,.198,.189),vec3(.336,.32,.298),smoothstep(.48,.72,roadway.r));
  asp*=clamp(1.+(texture2D(tarmac,p*.112).r-.46)*2.1,.38,1.45);
  base=mix(base,asp,smoothstep(.136,.51,roadway.r));
  base=mix(base,pave,smoothstep(.82,.996,roadway.r));
  base=mix(base,mix(vec3(.185,.312,.067),vec3(.045,.5,.61),roadway.b),roadway.g);
  vec3 lot=texture2D(parcels,mapuv).rgb*fade;
  float concrete=min(lot.r,lot.g);
  vec3 sandy=texture2D(sandMap,p*.217).rgb*vec3(.692,.743,.637);
  vec3 growth=texture2D(grassMap,p*.201).rgb*vec3(.716,1.091,1.00);
  vec3 barren=texture2D(dryMap,p*.193).rgb*vec3(.752,.625,.483);
  vec3 gritty=texture2D(gravelMap,p*.181).rgb*vec3(.82,.907,1.076);
  vec3 dry=mix(barren,sandy,.65+.21*small);
  vec3 scrub=mix(dry,growth,smoothstep(.33,.56,.47+mid*.64+small*.88));
  base=mix(base,scrub,.367*(1.-smoothstep(.07,.53,roadway.r+roadway.g)));
  base=mix(base,scrub,lot.r-concrete);
  base=mix(base,gritty,lot.g-concrete);
  base=mix(base,dry,lot.b);
  base=mix(base,vec3(.428,.391,.339)*clamp(1.+(texture2D(tarmac,p*.21).r-.46)*1.17,.54,1.32),concrete);
  float occlamp=clamp(roadway.r+roadway.b,0.,1.);
  float varr=1.+small*.26+mid*.28+large*.33+speck*.38;
  diffuseColor.rgb=base*max(.44,varr)*(1.-.24*(1.-occlamp)*fade);
  `)
 }
 let sequence=[];
 for(let d=-2200;d<=2200;){sequence.push(d);d+=d < -600||d>=600?80:d < -360||d>=360?15:5}
 const n=sequence.length;
 let pos=[]
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
 let x=sequence[i]+50,z=sequence[j]-950;pos.push(x,terrainY(x,z)-.022,z)
 }
 let terrain=new T.Group();
 for(let j=0;j<n-1;j+=24)for(let i=0;i<n-1;i+=24){
 let ix=[],vs=[],ids=new Map()
 const id=(x,z)=>{
  const key=x*10000+z
  if(!ids.has(key)){
   ids.set(key,vs.length/3)
   vs.push(x,meshHeight(x,z)-.022,z)
  }
  return ids.get(key)
 }
 for(let b=j;b<Math.min(n,j+25);b++)for(let a=i;a<Math.min(i+25,n);a++){
 const k=(b*n+a)*3
 ids.set(pos[k]*10000+pos[k+2],vs.length/3)
 vs.push(pos[k],pos[k+1],pos[k+2])
 }
 const w=Math.min(n-i,25)
 for(let b=j+1;b<Math.min(n,j+25);b++)for(let a=i+1;a<Math.min(i+25,n);a++){
  const o=(b-j)*w+a-i,k=(o-w-1)*3
  if(!reliefCell(vs[k],vs[k+2],id,ix))ix.push(o-w-1,o-1,o,o-w-1,o,o-w)
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ix);g.computeVertexNormals()
 let mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;terrain.add(mesh)
 }
 scene.add(terrain);return terrain
}
