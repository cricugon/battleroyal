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
import {graphics,detailed,softwareRendering} from './quality.js'
import {daylight,townFinishes} from './daylight.js'
import {contactPass} from './contact.js'
export function start(createTraffic,solo=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.065,2500);
 const soft=softwareRendering()
 const antialias=detailed
 const renderer=new T.WebGLRenderer({antialias,alpha:false,canvas:document.querySelector('#game'),powerPreference:'high-performance'})
 renderer.autoClear=false;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 const composite=contactPass(renderer,camera,antialias)
 const fps=document.createElement('span')
 fps.id='fpsDisplay'
 document.getElementById('hud').append(fps)
 let ratio=1,frames=0,measureTime=0
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const width=Math.max(innerWidth,innerHeight)
  const base=Math.min(window.devicePixelRatio,2,1920/width)
  renderer.setPixelRatio(base*graphics.resolution*.01*ratio)
  renderer.setSize(innerWidth,innerHeight,false)
 }
 window.addEventListener('resize',resize)
 const light=new T.DirectionalLight(0xfff0d7,2.77)
 Object.assign(light.shadow.camera,{top:30,bottom:-30,left:-30,right:30,near:.5,far:206});light.shadow.bias=-.0002;light.shadow.normalBias=.023;light.shadow.camera.updateProjectionMatrix();
 const ambient=new T.HemisphereLight(0xd7e9ff,0xffe6d5,1.39)
 scene.add(ambient,light,light.target)
 if(detailed)townFinishes()
 const floor=terrain(scene,detailed);buildings(scene);scenery(scene);
 let spawn={x:-41.39,z:-875.52,yaw:-.056,pitch:.077}
 let player={...spawn,weapon:solo?'pistol':null}
 const traffic=createTraffic({scene,roads,ground,blocked,spawn})
 const weapon=makeWeapon()
 const weather=createWeather(solo,new URLSearchParams(location.search).get('clima'))
 const report=weatherDisplay(weather,solo)
 const atmosphere=createSky(scene,light,ambient,weapon)
 const environment=detailed?daylight(renderer,scene,weapon):null
 const rain=createRain(scene,soft)
 const wet=wetStreets(scene,renderer,floor,soft)
 
 let lx=9000,lz=0,stamp=0;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.info.autoReset=false
 function applyGraphics(){
  ratio=1
  fps.hidden=!graphics.fps
  frames=0;measureTime=0
  resize()
  const size=Math.min([0,1024,2048,4096][graphics.shadows],renderer.capabilities.maxTextureSize)
  if(light.shadow.map&&light.shadow.map.width!==size){
   light.shadow.map.dispose()
   light.shadow.map=null
  }
  light.castShadow=renderer.shadowMap.enabled=size>0
  light.shadow.mapSize.set(size||1,size||1)
  light.shadow.normalBias=size>1024?.018:.034
  renderer.shadowMap.needsUpdate=true
  lx=9000
 }
 applyGraphics()
 function adapt(avg){
  if(!graphics.dynamic)return
  const next=avg>.039?Math.max(.55,ratio-(avg>.095?.18:.08)):
    avg<(graphics.limit===2?.035:.022)?Math.min(1,ratio+.05):ratio
  if(Math.abs(ratio-next)>.01){ratio=next;resize()}
 }
 function render(dt=0,phase=0,walk=0,kick=0,reload=0,aim=0,sprint=0,eye=1.69,holstered=false){
 let {x,z,yaw,pitch}=player;
 let y=underfoot(player,x,z)+eye;
 camera.rotation.set(pitch+kick*.042,yaw,0,'YXZ');camera.position.set(x,y,z);
 const climate=weather.read()
 const direct=atmosphere(climate,camera)
 environment?.(climate,direct)
 report(climate)
 updatePlants(climate)
 updateFlags(climate,dt,player)
 updateWeatherAudio(climate,player)
 let zoom=1+aim*((ITEMS[player.weapon]?.zoom||1)-1)
 let f=360/Math.PI*Math.atan(Math.tan((64+3*sprint)*Math.PI/360)/zoom);if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
 const now=performance.now()
 const u=Math.round(x),v=Math.round(z),w=Math.round(y)
 // Keep static shadows fixed in world space while walking. Refresh moving
 // casters independently, at a lower rate on the inexpensive preset.
 if(Math.hypot(u-lx,v-lz)>8){
  lx=u;lz=v
  light.position.set(u-31,w+62,v+55);light.target.position.set(u,w,v)
  renderer.shadowMap.needsUpdate=true
 }
 if(graphics.shadows&&now-stamp>(soft?600:[0,115,48,25][graphics.shadows])){
  stamp=now;renderer.shadowMap.needsUpdate=true
 }
 if(graphics.fps){
  if(!measureTime){measureTime=now;frames=0}
  frames++
  if(now-measureTime>750){
   const {width,height}=renderer.domElement
   fps.textContent=Math.round(1000*frames/(now-measureTime))+' FPS · '+width+' × '+height
   frames=0;measureTime=now
  }
 }
 cull(x,z,graphics.distance*.01);cullPlants(x,z,soft||graphics.distance<=70)
 wet(climate,camera,player,direct)
 rain(climate,camera,player,dt)
 renderer.info.reset();composite(scene,graphics.contact)
 if(!holstered){
 weapon.setWeapon(player.weapon)
 weapon.update(dt,camera.aspect,phase,walk,kick,reload,aim,sprint)
 renderer.clearDepth();renderer.render(weapon.scene,weapon.camera)}
 }
 return {weather,weapon,meshes,soft,resize,render,renderer,camera,player,traffic,spawn,scene,floor,adapt,applyGraphics}
}
