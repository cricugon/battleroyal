import {ITEMS,EYE_HEIGHT} from './shared/catalog.js'
import {recoilOffset} from './shared/ballistics.js'
import {updatePlants,cullPlants} from './foliage.js'
import {underfoot} from './underpass.js';
import * as T from 'three';
import {ground,roads,blocked} from './world.js'
import {terrain} from './land.js'
import {updateFlags,buildings} from './buildings.js'
import {scenery} from './scenery.js'
import {barInterior} from './barNuevoInterior.js'
import {cull,meshes} from './geometry.js'
import {createSky} from './atmosphere.js'
import {createWeather} from './weather.js'
import {updateWeatherAudio} from './sound.js'
import {createRain} from './rain.js'
import {wetStreets} from './pavement.js'
import {weatherDisplay} from './meteo.js'
import {makeWeapon} from './sidearm.js'
import {graphics,detailed,softwareRendering,adaptiveResolution} from './quality.js'
import {touchDevice} from './touchDevice.js'
import {daylight,townFinishes} from './daylight.js'
import {contactPass} from './contact.js'
import {createNavaView} from './nava.js'
import {createMarketVendors} from './streetMarketVendors.js'
export function start(createTraffic,solo=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.065,2500);
 const soft=softwareRendering()
 const antialias=detailed
 const powerPreference=touchDevice()&&graphics.limit===2?'low-power':'high-performance'
 const renderer=new T.WebGLRenderer({antialias,alpha:false,canvas:document.querySelector('#game'),powerPreference})
 renderer.autoClear=false;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 const composite=contactPass(renderer,camera,antialias)
 const fps=document.createElement('span')
 fps.id='fpsDisplay'
 document.getElementById('hud').append(fps)
 let ratio=1,frames=0,measureTime=0,sample
 const viewport=new T.Vector2()
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  const width=Math.max(innerWidth,innerHeight)
  const base=Math.min(window.devicePixelRatio,2,1920/width)
  const scale=base*graphics.resolution*.01*ratio
  renderer.getSize(viewport)
  if(viewport.x!==innerWidth||viewport.y!==innerHeight||renderer.getPixelRatio()!==scale)
   renderer.setDrawingBufferSize(innerWidth,innerHeight,scale)
 }
 window.addEventListener('resize',resize)
 const light=new T.DirectionalLight(0xfff0d7,2.77)
 Object.assign(light.shadow.camera,{top:30,bottom:-30,left:-30,right:30,near:.5,far:206});light.shadow.bias=-.0002;light.shadow.normalBias=.023;light.shadow.camera.updateProjectionMatrix();
 const ambient=new T.HemisphereLight(0xd7e9ff,0xffe6d5,1.39)
 scene.add(ambient,light,light.target)
 if(detailed)townFinishes()
 const floor=terrain(scene,detailed);buildings(scene);scenery(scene);
 const updateBar=barInterior(scene,renderer,camera,!solo&&!!createTraffic)
 const renderNava=createNavaView(scene)
 const renderMarket=createMarketVendors(scene)
 let spawn={x:-41.39,z:-875.52,yaw:-.056,pitch:.077}
 let player={...spawn,weapon:solo?'pistol':null}
 const traffic=createTraffic?.({scene,roads,ground,blocked,spawn})
 const weapon=makeWeapon()
 const weather=createWeather(solo,new URLSearchParams(location.search).get('clima'))
 const report=weatherDisplay(weather,solo)
 const atmosphere=createSky(scene,light,ambient,weapon)
 const environment=detailed?daylight(renderer,scene,weapon):null
 const rain=createRain(scene,soft)
 const wet=wetStreets(scene,renderer,floor,soft)
 
 let lx,lz,stamp=0,loading=true,culledX,culledZ,culledDistance
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.info.autoReset=false
 function applyGraphics(){
  ratio=1
  sample=adaptiveResolution()
  fps.hidden=!graphics.fps
  frames=0;measureTime=0
  resize()
  const size=Math.min([0,1024,2048,4096][graphics.shadows],renderer.capabilities.maxTextureSize)
  if(light.shadow.map&&light.shadow.map.width!==size){
   light.shadow.map.dispose()
   light.shadow.map=null
  }
  light.castShadow=renderer.shadowMap.enabled=size>0
  // Fine trim still receives shadows. Only Ultra casts individual shadows
  // from every roof tile and narrow piece of joinery.
  for(const mesh of meshes)mesh.castShadow=mesh.userData.k!=='churchGlow'&&(mesh.userData.detail!==1||graphics.shadows===3)
  light.shadow.mapSize.set(size||1,size||1)
  light.shadow.normalBias=size>1024?.018:.034
  renderer.shadowMap.needsUpdate=true
  lx=undefined
 }
 applyGraphics()
 function adapt(dt){
  if(!graphics.dynamic)return
  const next=sample(dt,graphics.limit)
  if(next!==ratio){ratio=next;resize()}
 }
 function render(dt=0,phase=0,walk=0,kick=0,reload=0,aim=0,sprint=0,eye=EYE_HEIGHT,holstered=false,view=player,vaultPose=null){
 let {x,z,yaw,pitch}=view;
 let roll=view.roll||0,plant=0,lean=0,focusEave=0
 if(vaultPose){
  const t=vaultPose.progress,step=T.MathUtils.smoothstep
  if(vaultPose.correos){
   // Mirar al alero durante el agarre y recoger las piernas al subir.
   // En vertical hay que separar un poco la cabeza para ver ambos guantes.
   focusEave=step(t,0,.2)-step(t,.58,.96)
   const pull=step(t,.29,.63)-step(t,.73,.99)
   eye-=.56*pull
   lean=focusEave*(.075+T.MathUtils.clamp(.438/camera.aspect-.475,0,.36))
   roll=-.029*focusEave+.051*pull
  }else if(vaultPose.grille){
   // Mirar primero el travesaño, luego el alero. Al cambiar de mano
   // echamos el torso atrás para ver los dos apoyos a la vez.
   const hold=step(t,0,.16)-step(t,.69,.97)
   const shift=step(t,.32,.45)-step(t,.45,.57)
   const pull=step(t,.42,.67)-step(t,.76,.98)
   const glance=.53-.49*step(t,.13,.38)+.39*step(t,.38,.53)-.91*step(t,.53,.73)-.057*shift
   pitch=T.MathUtils.lerp(pitch,glance,hold)
   eye-=.06*shift+.57*pull
   const portrait=T.MathUtils.clamp(.445/camera.aspect-.475,0,.4)
   lean=hold*(.063+portrait)+.105*shift
   roll=-.025*hold+.068*shift-.017*pull
  }else{
   // Tuck the legs as the feet clear the wall. Blend the dip, glance and
   // weight transfer out before returning control of the view to the player.
   const bend=step(t,0,.20)-step(t,.46,.91)
   plant=step(t,0,.23)-step(t,.30,.68)
   const release=step(t,.35,.59)-step(t,.59,.91)
   eye-=.63*bend+.046*(step(t,.78,.9)-step(t,.9,1))
   pitch+=T.MathUtils.clamp(-.46-pitch,-.68,.45)*plant*.88
   roll=-.058*plant+.038*release
   lean=plant*.075
  }
  const lower=step(t,0,.16)-step(t,.75,1)
  aim*=1-lower;sprint*=1-lower;walk*=1-lower
 }
 // Keep head movement subtle, especially through a magnified sight.
 // Replay poses already contain world height, including jumps and the tunnel.
 let y=(view===player?underfoot(player,x,z):view.y)+eye+walk*Math.sin(phase*2)*.012*(1-aim)
 if(lean){
  // Bend a little further for low rails and rock back inside the body
  // radius, leaving the palms anchored on the original contact line.
  y-=plant*T.MathUtils.clamp(y-vaultPose.top-.39,0,.17)
  x-=vaultPose.nx*lean;z-=vaultPose.nz*lean
  vaultPose={...vaultPose,distance:vaultPose.distance+lean}
  if(focusEave){
   const glance=Math.atan2(vaultPose.top+.04-y,Math.max(.4,vaultPose.distance))+.21
   pitch=T.MathUtils.lerp(pitch,T.MathUtils.clamp(glance,-.47,.69),focusEave)
  }
 }
 // The server adds this same offset to the player's input angles. Keep
 // those angles untouched so each movement packet applies it only once.
 if(!holstered&&!vaultPose&&view.recoil&&view.recoil.weapon===view.weapon){
  const offset=recoilOffset(view.recoil,view.recoilTime??performance.now())
  yaw+=offset.yaw
  pitch+=offset.pitch
 }
 camera.rotation.set(pitch,yaw,roll,'YXZ');camera.position.set(x,y,z);
 renderNava(player,camera.position)
 const prepareBar=updateBar(camera.position,dt,player,view.corderoParty)
 const climate=weather.read()
 const direct=atmosphere(climate,camera)
 environment?.(climate,direct)
 report(climate)
 updatePlants(climate)
 updateFlags(climate,dt,view)
 updateWeatherAudio(climate,view)
 let zoom=1+aim*((ITEMS[view.weapon]?.zoom||1)-1)
 let f=view.fov??360/Math.PI*Math.atan(Math.tan((64+3*sprint)*Math.PI/360)/zoom);if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
 const now=performance.now()
 renderMarket(camera.position,now,player.marketTalking?player.marketBeat:null)
 const u=Math.round(x),v=Math.round(z),w=Math.round(y)
 // Keep static shadows fixed in world space while walking. Refresh moving
 // casters independently, at a lower rate on the inexpensive preset.
 const sunlit=direct>.05
 // Fade out the last map as the sun disappears. Do not recenter and
 // redraw it at every 8 m crossing in the middle of a downpour.
 light.shadow.intensity*=T.MathUtils.smoothstep(direct,.05,.14)
 if(lx===undefined||(sunlit&&Math.hypot(u-lx,v-lz)>8)){
  lx=u;lz=v
  light.position.set(u-31,w+62,v+55);light.target.position.set(u,w,v)
  renderer.shadowMap.needsUpdate=true
 }
 if(graphics.shadows&&sunlit&&now-stamp>(soft?600:[0,115,48,25][graphics.shadows]))
  renderer.shadowMap.needsUpdate=true
 if(renderer.shadowMap.needsUpdate)stamp=now
 if(graphics.fps){
  if(!measureTime){measureTime=now;frames=0}
  frames++
  if(now-measureTime>750){
   const {width,height}=renderer.domElement
   fps.textContent=Math.round(1000*frames/(now-measureTime))+' FPS · '+width+' × '+height
   frames=0;measureTime=now
  }
 }
 // La visibilidad por distancia no cambia al girar la cámara o apuntar.
 // Three sigue comprobando el campo de visión en cada fotograma.
 if(x!==culledX||z!==culledZ||graphics.distance!==culledDistance){
  cull(x,z,graphics.distance*.01);cullPlants(x,z,soft||graphics.distance<=70)
  culledX=x;culledZ=z;culledDistance=graphics.distance
 }
 renderer.info.reset()
 wet(climate,camera,view,direct)
 const density=Math.min(1,graphics.distance*.008)
 rain(climate,camera,view,dt,density*density*ratio,loading)
 if(loading){
  // Upload nearby geometry and textures behind us while the loading screen
  // is up. Keep distance culling, and only relax the frustum on this draw.
  const warm=[]
  scene.traverseVisible(obj=>{
   if(obj.isMesh&&obj.frustumCulled){obj.frustumCulled=false;warm.push(obj)}
  })
  try{composite(scene,graphics.contact,prepareBar)}
  finally{for(const mesh of warm)mesh.frustumCulled=true}
  loading=false
 }else composite(scene,graphics.contact,prepareBar)
 if(!holstered||vaultPose||view.smoke){
 if(!holstered)weapon.setWeapon(view.weapon||'fists',view.weaponSkin)
 weapon.update(dt,camera.aspect,phase,walk,kick,reload,aim,sprint,vaultPose,camera,holstered,view.melee,view.smoke)
 renderer.clearDepth();renderer.render(weapon.scene,weapon.camera)}
 }
 return {weather,weapon,meshes,soft,resize,render,renderer,camera,player,traffic,spawn,scene,floor,adapt,applyGraphics}
}
