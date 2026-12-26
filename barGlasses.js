import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {boardDrinks,boardSips,sipMs} from './shared/boardTable.js'
import {glassGlove,guardSleeve} from './firstPersonGloves.js'

const {smoothstep}=T.MathUtils
const height=item=>item==='cubata'?.155:.103
const x=-.337,z=.424

// Ejes del tapete desde la silla. El vaso y la muñeca siguen la misma
// trayectoria, incluso si se juega una carta durante el trago.
export function sipPose(drink,now){
 const t=drink.sipAt==null||now==null?1:Math.max(0,(now-drink.sipAt)/sipMs)
 const phase=Math.min(t,1-t),h=height(drink.item)
 const grip=smoothstep(phase,0,.1),lift=smoothstep(phase,.1,.42)
 const tilt=smoothstep(phase,.28,.48)*(.65+.13*(boardSips-drink.sips))
 return {grip,lift,tilt,h,across:x-(x+.026)*lift,depth:z+(.64-z)*lift-h*Math.sin(tilt),
  y:.003+(.522-h*Math.cos(tilt))*lift,level:(drink.sips+1-smoothstep(t,.43,.58))/boardSips}
}

// El cubata lleva vaso de tubo y una rodaja de limón. Cada modelo se
// fabrica al pedirlo por primera vez y comparte las mallas entre sillas.
function glass(item){
 const tall=item==='cubata',h=height(item),r=tall?.035:.042
 const group=new T.Group(),cup=new T.Group()
 group.name=boardDrinks[item].name
 cup.name='Vaso'
 group.add(cup)
 function part(parent,geometry,color,y,options={}){
  const mesh=new T.Mesh(geometry,new T.MeshPhongMaterial({color,...options}))
  mesh.position.y=y
  parent.add(mesh)
  return mesh
 }
 const disk=(r,h)=>new T.CylinderGeometry(r,r,h,28)
 const ring=r=>new T.TorusGeometry(r,.0016,6,28).rotateX(Math.PI/2)
 part(group,disk(.054,.003),0xf3e7c4,.0015)
 part(group,ring(.049),0x952518,.003)
 part(cup,disk(r,.009),0xaccbd2,.0045)
 part(cup,ring(r),0xe5f9fa,h)
 part(cup,new T.CylinderGeometry(r,r,h,28,1,true),0xd9f4ff,h/2,
  {transparent:true,opacity:.2,depthWrite:false,shininess:85,side:T.DoubleSide})
 const liquid=part(cup,disk(r-.002,1).translate(0,.5,0),tall?0x652707:0xd68116,.009)
 liquid.name='Bebida'
 const ice=part(cup,mergeGeometries([
  new T.BoxGeometry(.022,.023,.022).rotateZ(.27).rotateY(.29).translate(-.013,.002,.003),
  new T.BoxGeometry(.023,.021,.022).rotateX(.37).rotateY(-.51).translate(.012,0,-.006)
 ]),0xdaefff,0,{transparent:true,opacity:.76,shininess:95})
 ice.name='Hielo'
 if(tall){
  const lemon=disk(.022,.006).rotateX(Math.PI/2).rotateY(.3)
  part(cup,lemon,0xffc42d,h-.006).position.x=-r
  part(cup,lemon.clone().scale(.84,.84,1.3),0xffed93,h-.006).position.x=-r
 }
 return group
}

function firstPerson(){
 const hand=glassGlove(),arm=guardSleeve(),root=new T.Group()
 const elbow=new T.Vector3(),back=new T.Vector3(0,0,1)
 root.scale.setScalar(.001)
 root.add(hand,arm)
 return {root,pose({grip,tilt,h,across,depth,y}){
  const hide=1-grip
  hand.rotation.x=tilt
  hand.position.set(0,h*460,0).applyQuaternion(hand.quaternion)
  hand.position.x+=(across-x)*1000-330*hide
  hand.position.y+=y*1000
  hand.position.z+=(depth-z)*1000+230*hide
  arm.position.set(-44,0,59).applyQuaternion(hand.quaternion).add(hand.position)
  elbow.set(-300-x*1000,72,820-z*1000).sub(arm.position)
  arm.scale.z=elbow.length()/440
  arm.quaternion.setFromUnitVectors(back,elbow.normalize())
 }}
}

export function createBoardGlasses(table,at){
 const models=new Map(),placed=[]
 let sleeve
 return (seats,now,local)=>{
  if(sleeve)sleeve.root.visible=false
  for(let i=0;i<4;i++){
   const drink=seats?.[i]?.drink
   if(placed[i]?.item!==drink?.item){
    placed[i]?.group.removeFromParent()
    placed[i]=null
    if(!drink)continue
    if(!models.has(drink.item))models.set(drink.item,glass(drink.item))
    const group=models.get(drink.item).clone(),pos=at(i,x,z)
    group.rotation.y=pos.yaw
    group.position.set(pos.x,0,pos.z)
    table.add(group)
    placed[i]={item:drink.item,group,cup:group.getObjectByName('Vaso'),liquid:group.getObjectByName('Bebida'),ice:group.getObjectByName('Hielo')}
   }
   if(!drink)continue
   const {cup,liquid,ice}=placed[i],pose=sipPose(drink,now)
   cup.position.set(pose.across-x,pose.y,pose.depth-z)
   cup.rotation.x=pose.tilt
   liquid.scale.y=(pose.h-.027)*pose.level
   liquid.visible=pose.level>0
   ice.position.y=.009+Math.max(.014,liquid.scale.y)
   if(i===local&&pose.grip){
    sleeve??=firstPerson()
    if(sleeve.root.parent!==placed[i].group)placed[i].group.add(sleeve.root)
    sleeve.root.visible=true
    sleeve.pose(pose)
   }
  }
 }
}
