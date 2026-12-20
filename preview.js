import {ITEMS} from './shared/catalog.js'
import {updatePlants,cullPlants} from './foliage.js'
import {underfoot} from './underpass.js';
import * as T from 'three';
import {ground,roads,blocked} from './world.js'
import {terrain} from './land.js'
import {updateFlags,buildings} from './buildings.js'
import {scenery} from './scenery.js'
import {cull,meshes} from './geometry.js'
import {createSky} from './atmosphere.js'
import {createWeather} from './weather.js'
import {updateWeatherAudio} from './sound.js'
import {createRain} from './rain.js'
import {wetStreets} from './pavement.js'
import {weatherDisplay} from './meteo.js'
import {makeWeapon} from './sidearm.js'
export function start(createTraffic,solo=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.065,2500);
 // Software renderers spend most of their time resolving multisampling.
 const probe=document.createElement('canvas').getContext('webgl2')
 const ext=probe?.getExtension('WEBGL_debug_renderer_info')
 const soft=!!(ext&&/swiftshader|llvmpipe/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
 probe?.getExtension('WEBGL_lose_context')?.loseContext()
 const renderer=new T.WebGLRenderer({antialias:!soft,alpha:false,canvas:document.querySelector('#game'),powerPreference:'high-performance'})
 renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 let ratio=soft?Math.min(1,835/Math.max(innerWidth,innerHeight)):1
 function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5,1600/Math.max(innerWidth,innerHeight))*ratio);renderer.setSize(innerWidth,innerHeight,false)}
 resize();window.addEventListener('resize',resize)
 const light=new T.DirectionalLight(0xfff0d7,2.77);light.castShadow=true;let sz=soft?1024:2048;light.shadow.mapSize.set(sz,sz);
 Object.assign(light.shadow.camera,{top:30,bottom:-30,left:-30,right:30,near:.5,far:206});light.shadow.bias=-.0002;light.shadow.normalBias=.023;light.shadow.camera.updateProjectionMatrix();
 const ambient=new T.HemisphereLight(0xd7e9ff,0xffe6d5,1.39)
 scene.add(ambient,light,light.target)
 const floor=terrain(scene);buildings(scene);scenery(scene);
 let spawn={x:-41.39,z:-875.52,yaw:-.056,pitch:.077}
 let player={...spawn,weapon:solo?'pistol':null}
 const traffic=createTraffic({scene,roads,ground,blocked,spawn})
 const weapon=makeWeapon()
 const weather=createWeather(solo,new URLSearchParams(location.search).get('clima'))
 const report=weatherDisplay(weather,solo)
 const atmosphere=createSky(scene,light,ambient,weapon)
 const rain=createRain(scene,soft)
 const wet=wetStreets(scene,renderer,floor,soft)
 
 let firstActive=false;
 let lx=9000,lz=0,stamp=0;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.info.autoReset=false
 function render(dt=0,phase=0,walk=0,kick=0,reload=0,aim=0,sprint=0,eye=1.69,holstered=false){
 let {x,z,yaw,pitch}=player;
 let y=underfoot(player,x,z)+eye;
 camera.rotation.set(pitch+kick*.042,yaw,0,'YXZ');camera.position.set(x,y,z);
 const climate=weather.read()
 const direct=atmosphere(climate,camera)
 report(climate)
 updatePlants(climate)
 updateFlags(climate,dt,player)
 updateWeatherAudio(climate,player)
 let zoom=1+aim*((ITEMS[player.weapon]?.zoom||1)-1)
 let f=360/Math.PI*Math.atan(Math.tan((64+3*sprint)*Math.PI/360)/zoom);if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
 let u=Math.round(x),v=Math.round(z),w=Math.round(y);if(Math.hypot(u-lx,v-lz)>8||(!soft&&performance.now()-stamp>54)){
 lx=u;lz=v;stamp=performance.now();light.position.set(u-31,w+62,v+55);light.target.position.set(u,w,v);renderer.shadowMap.needsUpdate=true
 }
 if(soft&&dt>0&&!firstActive){
 firstActive=true
 for(const a of traffic.agents)a.group.traverse(o=>o.castShadow=false)
 renderer.shadowMap.needsUpdate=true
 ratio=Math.min(1,835/Math.max(innerWidth,innerHeight));resize()
 }
 cull(x,z);cullPlants(x,z,soft)
 if(soft)for(const m of meshes){
 let {center:p,radius:r,detail:d}=m.userData
 if(Math.hypot(x-p.x,z-p.z)>[49,28,28,240,73,125][d]+r*.74)m.visible=false
 }
 wet(climate,camera,player,direct)
 rain(climate,camera,player,dt)
 renderer.info.reset();renderer.clear();renderer.render(scene,camera)
 if(!holstered){
 weapon.setWeapon(player.weapon)
 weapon.update(dt,camera.aspect,phase,walk,kick,reload,aim,sprint)
 renderer.clearDepth();renderer.render(weapon.scene,weapon.camera)}
 }
 return {weather,weapon,meshes,soft,resize,render,renderer,camera,player,traffic,spawn,scene,floor,adapt(q){if(Math.abs(ratio-q)>.035){ratio=q;resize()}}}
}
