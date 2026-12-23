import * as T from 'three'
import {clamp,prng} from './world.js'
import {billboards,plumeMaterial} from './plumes.js'
import {detailed} from './quality.js'

const {min,sin,cos,exp,PI}=Math

// Only replace the wreck's material. The two vehicle LODs share glass,
// paint palettes and geometry with cars that are still on the road.
function burntMetal(){
 const m=new T.MeshStandardMaterial({roughness:.89,metalness:.27,vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=shader=>{
  const varyings='varying vec3 chassis; varying float swatch;\n'
  shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   chassis=position;
   swatch=floor(uv.x*32.);
   float hood=smoothstep(.72,1.63,position.z)*smoothstep(.48,.84,position.y);
   transformed.y+=hood*(.19*sin(position.z*9.+position.x*2.)-.08);
   transformed.z-=hood*.12;
   transformed.y-=smoothstep(1.05,1.56,position.y)*(.18+.05*position.x);`)
  shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float flakes=sin(31.*chassis.z+sin(37.*chassis.x))*sin(47.*chassis.y+4.*sin(12.*chassis.z));
   float ash=.5+.3*sin(7.*chassis.y+sin(4.*chassis.z+chassis.x))+.2*flakes;
   vec3 tint=mix(vec3(.029,.026,.023),vec3(.145,.116,.094),ash);
   if(swatch>12.5&&swatch<13.5)tint=vec3(.016,.021,.022);
   if(swatch>1.5&&swatch<3.5)tint*=.3;
   diffuseColor.rgb*=tint*(1.-.62*smoothstep(.65,1.7,chassis.z));`)
 }
 return m
}

// A short pressure wave, fires rising through the roof and cooling sparks.
// Coordinates are fixed at impact, independent of parking and respawning.
function burst(add,{x,y,z,t,seed}){
 for(let j=0;j<7;j++){
  const theta=seed+j*2.4,rise=.5+.5*sin(theta*17),age=t*(.84+.37*rise)
  const spread=1.48*(1-exp(-age*8)),heat=clamp(1-age*1.52),ash=.043+.045*age
  add(x+cos(theta)*spread+.5*age,y+.83+age*(1.9+2.6*rise),z+sin(theta)*spread,
   .42+spread*1.7+age,ash+5*heat**2,ash*.94+1.52*heat**3,ash*.9+.16*heat**7,
   clamp(1.53-age),theta+age*.64,1.16,1,heat*.22)
  if(t<.74){
   const radius=3.1*(1-exp(-5*t))
   add(x+cos(theta)*radius,y+.26+t*.32,z+sin(theta)*radius,
    1+radius,.39,.29,.21,.56*(1-t/.74),0,.28,1,0)
  }
 }
 if(t<1.23)for(let j=0;j<(detailed?30:16);j++){
  const angle=seed+2.4*j,u=.5+.5*cos(j*4.77),length=(3+8*u)*t/(1+t)
  const lift=2.7+6*sin(8.7*j)**2,h=.91+lift*t-8*t*t
  if(h>0)add(x+cos(angle)*length,y+h,z+sin(angle)*length,.45+.6*u,5,.9,.09,
   1-.8*t,Math.atan2(lift-16*t,cos(angle)*5),.17,0,.92)
 }
 add(x,y+1.58,z,10+10*t,4,.83,.08,1-4*t,0,.86,0,.61)
}

export function carEffects(scene,ground){
 const original=new Map(),hood=new T.Vector3(),smoke=[],blasts=[],random=prng(4785)
 let layer,ash
 function activate(){
  if(!layer){
   layer=billboards(plumeMaterial(),1200)
   layer.mesh.name='Humo y fuego de vehículos'
   layer.mesh.renderOrder=3
   layer.mesh.raycast=()=>{}
   scene.add(layer.mesh)
  }
  return layer
 }
 function explode({x,y,z,yaw}){
  if(!Number.isFinite(x+z))return
  blasts.push({x,y:Number.isFinite(y)?y:ground(x,z),z,t:0,seed:yaw||0})
 }
 function reset(){
  for(const [mesh,material] of original)if(mesh.material===ash)mesh.material=material
  original.clear()
  blasts.length=smoke.length=0
  if(layer){
   layer.mesh.visible=false
   layer.mesh.geometry.instanceCount=0
  }
 }
 function apply(a,car,dt){
  const mesh=a.group.children[0]
  if(mesh&&car.destroyed){
   ash??=burntMetal()
   // pose() may switch geometry and materials when the camera moves.
   if(mesh.material!==ash){original.set(mesh,mesh.material);mesh.material=ash}
  }else if(mesh&&original.has(mesh)){
   if(mesh.material===ash)mesh.material=original.get(mesh)
   original.delete(mesh)
  }
  const health=car.destroyed?0:car.integrity??100
  if(!a.group.visible||health>=80){
   a.smokeTime=null
   return
  }
  const wear=clamp(1-health/80),fire=car.destroyed?1:clamp(1-health/25)*.47
  if(a.mini)hood.set(0,1.27,-1.15)
  else hood.set(0,.84,1.43)
  hood.applyQuaternion(a.group.quaternion).add(a.group.position)
  const period=(detailed?.12:.17)/(1+wear*1.75)
  // Leave puffs behind in world space with a fraction of the car's
  // momentum. Pre-fill a short trail on first sight or reconnection.
  a.smokeTime=(a.smokeTime??-period*3)-min(.2,dt)
  while(a.smokeTime<=0){
   const drift=(a.speed||0)*.26
   smoke.push({x:hood.x+(random()-.5)*.51,y:hood.y,z:hood.z+(random()-.5)*.33,
    vx:sin(a.yaw)*drift,vz:cos(a.yaw)*drift,t:-a.smokeTime,spin:random()*PI*2,
    wear,fire,life:(.87+wear*.98)*(.75+.4*random())})
   a.smokeTime+=period
  }
 }
 function draw(p,dt){
  if(!smoke.length&&!blasts.length){
   if(layer)layer.mesh.visible=false
   return
  }
  const {mesh,add,flush}=activate()
  mesh.geometry.instanceCount=0
  // Older puffs at the top of the column, darker new ones near the engine.
  let count=0
  for(const q of smoke){
   const {x,y,z,spin,life,t,wear,fire}=q
   if(t>=life)continue
   const f=t/life,r=.27+.55*wear+t*(.64+.57*wear)
   const travel=(1-exp(-2.2*t))*.45
   const X=x+travel*q.vx+t*(.54+.35*sin(spin)),Z=z+travel*q.vz+t*.46*cos(spin)
   const Y=y+t*(1.2+1.05*wear+.33*sin(spin))+t*t*.31
   const grey=.019+.39*(1-wear)**3+.14*f
   add(X,Y,Z,r,grey,grey*.97,grey*.97,(.23+.46*wear)*(1-f)**1.4,spin+t*.5,1.18,1,0)
   if(fire&&t<.42){
    const hot=1-t/.42
    add(X,Y+.13,Z,.41+fire*hot,3.8*hot,.58*hot**2,.019,fire*hot,spin*.17,1.38+.45*sin(spin),1,.31)
   }
   q.t+=dt
   smoke[count++]=q
  }
  smoke.length=count
  count=0
  for(const e of blasts){
   if(e.t>=1.9)continue
   if((e.x-p.x)**2+(e.z-p.z)**2<220**2)burst(add,e)
   e.t+=dt
   blasts[count++]=e
  }
  blasts.length=count
  flush()
 }
 return {apply,draw,reset,explode}
}
