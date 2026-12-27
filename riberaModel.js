import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {machineParts} from './machineParts.js'
import {makeInvestor} from './online/avatarModel.js'
import {sitFiestaActor} from './fiestaActors.js'

// Sobre la carrocería familiar. +Z hacia el capó, +X hacia el conductor.
// La baca y su carga siguen la suspensión incluso con el modelo lejano.
const cream=0xffedc2,ink=0x172b32
const {PI}=Math
function rack(granate){
 const {part,rod,box,join}=machineParts()
 const chrome=granate?0xe2bb7b:0xc6ceca,amber=granate?0xd4a451:0xf5a234
 box(cream,0,1.36,-.964,1.29,.146,1.96,.07)
 for(const s of [-1,1]){
  // Vierteaguas y molduras laterales.
  rod(chrome,.65*s,1.323,-1.82,.65*s,1.323,-.12,.012)
  box(cream,.879*s,.455,0,.018,.054,1.67)
  box(amber,.878*s,.405,0,.018,.016,1.68)
  for(const z of [-1.57,-.345]){
   box(ink,.55*s,1.44,z,.105,.098,.16,.022)
   rod(chrome,.59*s,1.49,z,.59*s,1.594,z,.015)
  }
  rod(chrome,.59*s,1.594,-1.57,.59*s,1.594,-.345,.016)
 }
 for(const z of [-1.57,-.345])box(ink,0,1.494,z,1.245,.04,.06,.015)
 for(let i=-3;i<=3;i++)box(granate?0x74422d:0xa06136,i*.157,1.526,-.96,.136,.026,1.51)

 box(ink,0,.699,-2.066,.524,.116,.026,.009)
 box(ink,0,.493,2.035,.52,.112,.021,.008)

 // Nevera de hielo con tapa, cierres y cincha. Al lado, la bolsa de pesca.
 box(granate?0x243849:0xc33823,.234,1.666,-1.292,.476,.26,.59,.041)
 box(cream,.234,1.807,-1.292,.497,.069,.616,.026)
 for(const s of [-1,1]){
  box(chrome,.234+s*.133,1.761,-1.593,.055,.086,.016,.005)
  box(ink,.234+s*.133,1.755,-1.603,.032,.034,.01)
  box(ink,.234+s*.245,1.729,-1.292,.04,.043,.19)
 }
 box(ink,.234,1.847,-1.292,.051,.016,.634)
 for(const z of [-1.604,-.98])box(ink,.234,1.673,z,.051,.35,.017)
 box(granate?0xab6033:0x687343,.239,1.66,-.631,.472,.258,.64,.113)
 for(const z of [-.815,-.453]){
  box(granate?0x4c291e:0x393e2a,.239,1.664,z,.48,.266,.054,.024)
  box(amber,.478,1.657,z,.017,.068,.071)
 }
 if(granate){
  for(const z of [-.747,-.521])box(chrome,.239,1.801,z,.035,.057,.032,.009)
  box(0x4c291e,.239,1.832,-.634,.045,.042,.267,.015)
 }

 // Dos cañas, con el corcho y los carretes hacia el portón.
 for(const x of [-.432,-.181]){
  rod(0xcb9153,x,1.571,-1.92,x,1.571,-1.33,.031,10)
  rod(ink,x,1.571,-1.945,x,1.571,-1.897,.034)
  rod(ink,x,1.571,-1.33,x,1.571,-.11,.018)
  rod(ink,x,1.571,-.11,x,1.571,1.32,.011)
  for(const z of [-1.31,-.34,.42,1.05,1.29]){
   rod(amber,x,1.571,z-.035,x,1.571,z,.019)
   part(new T.TorusGeometry(.025,.005,4,10),chrome,x,1.606,z)
  }
  rod(ink,x,1.57,-1.681,x,1.68,-1.697,.019)
  rod(ink,x,1.68,-1.77,x,1.68,-1.65,.062,12)
  rod(amber,x,1.68,-1.66,x,1.68,-1.591,.049,12)
  rod(chrome,x,1.68,-1.71,x-.085,1.723,-1.71,.011)
  rod(ink,x-.085,1.723,-1.71,x-.085,1.723,-1.768,.017)
  for(const z of [-1.48,-.38])box(amber,x,1.561,z,.088,.093,.052,.022)
 }
 return new T.Mesh(join(),new T.MeshStandardMaterial({vertexColors:true,metalness:.18,roughness:.48}))
}

function badges(granate){
 const canvas=document.createElement('canvas')
 canvas.width=512
 canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#ffedc2'
 ctx.beginPath()
 ctx.ellipse(256,94,248,87,0,0,PI*2)
 ctx.fill()
 ctx.strokeStyle=granate?'#721b32':'#123c3c'
 ctx.lineWidth=7
 ctx.stroke()
 ctx.fillStyle=ctx.strokeStyle
 ctx.textAlign='center'
 ctx.font='italic 900 91px Arial'
 ctx.fillText('Ribera',249,granate?101:114)
 if(granate){
  ctx.font='bold 39px Arial'
  ctx.fillText('GRANATE',256,148)
 }else{
  ctx.fillStyle='#ec8027'
  ctx.fillRect(141,130,220,8)
 }
 ctx.fillStyle='#fff9eb'
 ctx.fillRect(0,188,512,68)
 ctx.fillStyle='#163343'
 ctx.font='bold 66px monospace'
 ctx.fillText(granate?'RR · IM 31':'RR · RIBERA',256,245)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const pieces=[]
 for(const s of [-1,1]){
  const side=new T.PlaneGeometry(.535,.193).rotateY(s*PI/2).rotateZ(-s*.064)
  const plate=new T.PlaneGeometry(.494,.094).rotateY(s<0?PI:0)
  for(let i=0;i<4;i++){
   const a=side.attributes.uv,b=plate.attributes.uv
   a.setY(i,1-(1-a.getY(i))*.72)
   b.setY(i,b.getY(i)*.26)
  }
  pieces.push(side.translate(s*.889,.615,.14),plate.translate(0,s<0?.699:.493,s<0?-2.082:2.048))
 }
 return new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({map,alphaTest:.5}))
}

// Cada versión comparte sus dos geometrías y su atlas desde el primer viaje.
function edition(granate){
 let gear,labels
 return {
  paint:granate?0x801c3a:0x107868,
  equip(shell){
   shell.name=granate?'Ribera Granate':'Ribera'
   gear??=rack(granate)
   labels??=badges(granate)
   const kit=gear.clone(),trim=labels.clone()
   kit.castShadow=kit.receiveShadow=true
   kit.position.y=trim.position.y=-shell.position.y
   shell.add(kit,trim)
  }
 }
}
export const ribera=edition(false),riberaGranate=edition(true)

export const investorPassenger={
 create(){
  const man=makeInvestor()
  man.scale.multiplyScalar(.8)
  return man
 },
 pose(man,t){
  sitFiestaActor(man,t)
  const b=man.userData.joints
  b.Spine.rotateX(-.14)
  b.Head.rotateY(.22+.24*Math.sin(.82*t))
  // Apoyar los pies por delante del asiento, bajo la guantera.
  for(const side of ['L_','R_']){
   b[side+'Thigh'].rotateX(-.23)
   b[side+'Calf'].rotation.x=.9
   b[side+'Foot'].rotation.x=.56
  }
 }
}
