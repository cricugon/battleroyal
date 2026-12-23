import * as T from 'three'
import {closedHand,guardSleeve} from './firstPersonGloves.js'
import {finish} from './finish.js'

// One material and one mesh. Both views use the same local grip, with the
// centre of the handle at the origin and the point 218 mm above it.
let blade
export function knifeModel(){
  if(blade)return blade.clone()
  const positions=[],colors=[]
  function face(a,b,c,d,hex){
    const color=new T.Color(hex)
    positions.push(...a,...b,...c)
    if(d)positions.push(...a,...c,...d)
    for(let i=0;i<(d?6:3);i++)colors.push(color.r,color.g,color.b)
  }
  // Successive cross-sections define the spine, the dark flat and the
  // two widths of the polished cutting edge, narrowing into a drop point.
  let prev
  for(const [y,edge,spine,w] of [[56,-16,16,3.8],[73,-16,16,3.8],[77,-19,16,3.7],
    [153,-19,16,3.7],[180,-17.5,15,2.96],[193,-14,12,2.34],[207,-7.5,7,1.35],[218,2,2.1,.04]]){
    const points=[]
    for(const s of [-1,1]){
      const flank=[[0,y,edge],[s*w*.38,y,edge+(spine-edge)*.078],
        [s*w,y,edge+(spine-edge)*.43],[s*w,y,spine-(spine-edge)*.155],[s*w*.54,y,spine]]
      if(s>0)flank.reverse().pop()
      points.push(...flank)
    }
    if(prev){
      const tint=[0xf7fbff,0xd1dde7,0x707e87,0x909da8,0xbec5ce,0x909da8,0x707e87,0xd1dde7,0xf7fbff]
      for(let j=0;j<points.length;j++){
        const k=(j+1)%points.length
        face(prev[j],prev[k],points[k],points[j],tint[j])
      }
    }
    prev=points
  }
  function grip(y,a,b,x,z,color){
    const count=12
    const point=(i,h)=>[Math.cos(i)*x,h,Math.sin(i)*z]
    for(let j=0;j<count;j++){
      const l=j*2*Math.PI/count,r=(j+1)*2*Math.PI/count
      face(point(l,y+a),point(l,y+b),point(r,y+b),point(r,y+a),color)
      face(point(l,y+b),[0,y+b,0],point(r,y+b),null,color)
      face(point(r,y+a),[0,y+a,0],point(l,y+a),null,color)
    }
  }
  grip(0,-62,56,12,16,0x272d34)
  for(let i=-5;i<=5;i++)grip(9*i,-2.8,2.8,13.4,17.4,0x45484b)
  for(const s of [-1,1]){
    grip(51*s,-1.7,1.7,14,18.3,0xe29b45)
    grip(56*s,-3.3,3.3,16,s>0?33:20,0x434c58)
    grip(60*s,-1,1,13,16.3,0x242931)
    // Narrow fuller with a bright lip on either face of the steel.
    const x=s*3.76
    for(const [a,b,tint] of [[2,6,0x283342],[6,6.8,0xa7b0bb]]){
      const pts=[[x,84+a,a],[x,84+b,b],[x,152-b,b],[x,152-a,a]]
      if(s>0)pts.reverse()
      face(...pts,tint)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  blade=new T.Mesh(geometry,finish('metal'))
  blade.name='knife'
  return blade.clone()
}

// Age is measured from the recorded start of the swing. The same pose can
// be sampled in slow motion or after a skipped frame in the death replay.
const ease=T.MathUtils.smoothstep,back=new T.Vector3(0,0,1)
export function meleePhase(weapon,action){
  const age=action?.weapon===weapon?action.age:0,blade=weapon==='knife',kill=blade&&action?.kill
  const withdraw=kill ? .47 : .19,recover=kill ? .78 : blade ? .48 : .35
  const wind=ease(age,0,.053)-ease(age,.053,.13)
  const reach=ease(age,.044,.16)-ease(age,withdraw,kill ? .81 : blade ? .54 : .43)
  const twist=kill?ease(age,.16,.38)-ease(age,.48,.8):0
  const release=ease(age,withdraw,recover)-ease(age,recover,kill?1:blade ? .65 : .5)
  return {wind,reach,twist,release}
}

export function meleeHands(bindSleeve){
  const root=new T.Group(),elbow=new T.Vector3()
  const fist=closedHand(),sleeve=guardSleeve(bindSleeve)
  const left=fist.clone(),otherSleeve=sleeve.clone()
  left.scale.x=otherSleeve.scale.x=-1
  root.add(left,fist,sleeve,otherSleeve)
  let grip
  function pose(id,action,t,aspect,phase,walk,sprint){
    const blade=id==='knife'
    if(blade&&!grip){
      grip=closedHand(true)
      const knife=knifeModel()
      knife.position.z=-57
      grip.add(knife)
      root.add(grip)
    }
    if(grip)grip.visible=blade
    fist.visible=!blade
    const {wind,reach,twist,release}=meleePhase(id,action)
    const span=Math.min(1,aspect*.87),drop=(1-ease(aspect,.58,1.24))*64
    const upright=(1-span)*(1-reach)
    const swing=walk*(1-reach)*Math.sin(phase)
    for(let side=-1;side<=1;side+=2){
      const hand=side<0?left:blade?grip:fist,arm=side<0?otherSleeve:sleeve
      const hit=side===(blade||!action?.left?1:-1)
      const holding=blade&&side===1,stab=holding?reach:0
      const jab=hit&&!blade?reach:0,guard=hit?0:reach
      const extend=stab+jab,load=hit?wind:0,settle=hit?release:0
      const bob=(1-extend)*(Math.cos(t*2.7+side)*2+Math.cos(phase*2)*walk*6-drop)
      const x=span*((holding?185:176+side*11)+side*swing*14+load*34+settle*20-guard*18)
      const y=(holding?-92:-118-side*8)+bob-27*sprint+side*swing*12-18*load-18*settle+28*guard
      const z=-343+side*26+side*swing*28+load*32-guard*(blade&&action?.kill?170:26)
      hand.position.set(side*(x*(1-extend)+jab*30+stab*105+twist*12),
        y*(1-extend)-jab*33-stab*43-twist*9,z*(1-extend)-jab*552-stab*524)
      hand.rotation.set(holding?-.58-stab*.54+load*.28+settle*.18:.34-.04*side*(1-jab)+.13*load,
        side*(holding ? .45-.18*stab-.47*upright : .21+.1*jab)+.045*swing,
        side*(holding ? .17+.06*stab+.21*settle-.19*upright : .05+.19*side*(1-jab)+1.34*jab+.18*guard),'YXZ')
      if(holding)hand.rotateY(.76*twist)
      // The wrist follows the blow. The elbow trails below the frame,
      // keeping the cuff attached at every angle and aspect ratio.
      arm.position.copy(hand.position)
      elbow.set(side*246,-315+extend*35,-65).sub(hand.position)
      arm.scale.z=Math.max(.78,elbow.length()/440)
      arm.quaternion.setFromUnitVectors(back,elbow.normalize())
      arm.rotateZ(hand.rotation.z*.56)
    }
  }
  return {root,pose}
}
