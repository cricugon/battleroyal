import * as T from 'three'
import {ground} from './world.js'
import {makePerson} from './models.js'
import {DURATIONS,FIRE,WOOD} from './shared/cordero.js'
import {setAt,stand,shot,pulse,narrow,reach} from './fiestaMotion.js'
import {attach,baseGroup,carrier,carry,hold,shadow,pickupDeck} from './corderoModel.js'
import {skillet,panBoard} from './corderoMeal.js'
import {cookingFire,cookingTools,woodPile} from './corderoStove.js'

const {sin,cos,hypot,PI}=Math
const {smoothstep:step,lerp:mix}=T.MathUtils
const phases=[...Object.keys(DURATIONS),'deliver']
const up=new T.Vector3(0,1,0),point=new T.Vector3(),vec=new T.Vector3()
const anchor=(parent,model,x,y,z,yaw=0)=>{
 if(model.parent!==parent)parent.add(model)
 model.visible=true
 return setAt(model,x,y,z,yaw)
}
function pose(parent,base,actor,t,z,posture,tilt,speed=0){
 parent.localToWorld(point.set(0,0,z))
 point.y=ground(point.x,point.z)
 parent.worldToLocal(point)
 anchor(parent,actor,point.x,point.y,point.z)
 // Los pies se apoyan en la calle incluso si la caja de la pickup está inclinada.
 actor.quaternion.copy(parent.quaternion).invert()
 actor.rotateY(base.yaw||0)
 const joints=stand(actor,t,speed,posture)
 joints.Spine.rotateX(tilt)
 joints.Head.rotateX(.41-.33*tilt)
 return joints
}
function logsAction(root,base,actor,logs,t,u,pick){
 const grab=step(u,.13,.43),lift=step(u,.42,.89)
 const raised=pick?lift:1-grab
 const b=pose(root,base,actor,t,-.51-.18*raised,.91-.89*raised,.059+.31*(1-raised))
 const x=.011*sin(8*t)
 anchor(root,logs,x,mix(pick?.231:.083,.867,raised),mix(0,-.243,raised))
 logs.scale.setScalar(pick?1:1-step(u,.49,.79))
 for(const s of [-1,1])hold(b,s,logs,.266*s,.025,0,pick?grab:1-step(u,.49,.87))
 return shot(base,1.18+.45*narrow(),1.08+.54*raised,1.25+.23*u,.03,.62+.42*raised,-.25)
}
function collectPan(root,base,actor,pan,t,u,loading){
 const lifted=step(u,.25,.72),slide=step(u,.588,.829)
 const release=loading?step(u,.735,.969):0
 const z=loading?-3.56+1.08*step(u,0,.608)-.43*release:-.62-.18*lifted
 const h=loading?.856+.527*step(u,.07,.422)-.113*step(u,.67,.769):mix(.412,.835,lifted)
 const b=pose(root,base,actor,t,z,loading?0:.89*(1-lifted),loading?.08+.27*(slide-release):.37-.29*lifted,
  loading?sin(PI*step(u,0,.6))+.41*sin(PI*release):.25*sin(PI*lifted))
 anchor(root,pan,0,h,loading?mix(z+.486+.044*step(u,.18,.51),-1.34,slide):mix(0,z+.41,lifted))
 const push=loading?step(u,.53,.73):0
 // Retira las manos por encima del portón antes de bajarlas.
 const k=loading?1-step(u,.855,.997):step(u,0,.26)
 for(const s of [-1,1])hold(b,s,pan,(.472-.24*push)*s,.158-.038*push+.072*release,-.34*push-.84*release,k)
 if(loading)return shot(base,1.97+.74*narrow(),1.71+.61*u,-2.31+.34*u,0,1.04+.18*u,-2.61+.56*u)
 return shot(base,-1.15-.41*narrow(),1.03+.49*lifted,1.08+.42*lifted,0,.663+.37*lifted,-.22)
}
function stir(prop,b,u,second){
 const k=step(u,.14,.83)
 const a=PI*(.29+(second?-1:1)*2.12*k)
 const r=.226+.039*sin(2*a)
 const dip=pulse(u,0,.18,.81,.99)
 prop.position.set(r*cos(a),.857-.34*dip,r*sin(a))
 vec.set(-.091+.13*cos(a),1.37-.24*dip,-.367+.103*sin(a)).sub(prop.position)
 prop.quaternion.setFromUnitVectors(up,vec.normalize())
 hold(b,-1,prop,0,.753,0)
 hold(b,1,prop,0,.592,0)
}
function sprinkle(prop,drops,u,phase){
 const salt=phase==='salt',meat=phase==='meat'
 for(const [i,p] of drops.entries()){
  const f=(u-.257-i*.033)/.19
  p.visible=f<1&&(!salt||f>0)
  if(!p.visible)continue
  const a=i*2.4,r=.059+.19*Math.sqrt(i/13)
  point.set(0,salt?.168:.096,0).applyQuaternion(prop.quaternion).add(prop.position)
  if(f<=0){
   point.set(.062*cos(a),.051+.012*sin(i*7),.056*sin(a)).applyQuaternion(prop.quaternion).add(prop.position)
  }else{
   point.x=mix(point.x,r*cos(a),f)
   point.z=mix(point.z,r*sin(a),f)
   point.y=mix(point.y,salt?.54:meat?.482:.445,f*f)
  }
  p.position.copy(point)
  p.rotation.set(8*f,3*i,4*f)
 }
}
function pour(kit,prop,b,phase,t,u){
 const strike=phase==='fire',salt=phase==='salt',oil=phase==='oil'
 const tip=pulse(u,.055,.27,.68,.93)
 const shake=tip*sin(31*t)
 const x=oil?-.26+.088*cos(9*u):salt?-.12+.143*sin(12*u):-.219+.044*sin(t*5)
 const y=oil?.892:salt?.919+.042*shake:.832+.027*shake
 prop.position.set(x,y+.195*(1-tip),-.19-(1-tip)*.178)
 prop.rotation.set(.49*tip,0,tip*(salt?-2.41:oil?-1.98:-1.505)-.149*shake,'ZXY')
 if(strike){
  const reach=pulse(u,.15,.44,.68,.95)
  prop.position.set(-.239,.722-.434*reach,-.413)
  prop.rotation.set(2.06,0,.3)
  kit.match.visible=u>.12&&u<.79
  kit.match.position.set(0,.236,0).applyQuaternion(prop.quaternion).add(prop.position)
  kit.match.scale.setScalar(1+.23*sin(t*39))
 }else if(oil){
  kit.oil.visible=u>.199&&u<.736
  point.set(0,.324,0).applyQuaternion(prop.quaternion).add(prop.position)
  kit.oil.position.set(point.x,.436,point.z)
  kit.oil.scale.y=Math.max(.001,point.y-.436)
 }else sprinkle(prop,kit.pieces[phase],u,phase)
 hold(b,-1,prop,0,strike?.032:salt?.051:oil?.093:0,0)
 if(salt||strike)reach(b,1,.27,-.32,.26)
 else hold(b,1,prop,oil?0:.073,oil?.213:.048,oil?.015:.07,.94)
}
function pourWine(root,actor,kit,t,u){
 const bottle=kit.wine(),stream=kit.stream
 bottle.visible=true
 const tip=pulse(u,.25,.46,.74,.96),pour=pulse(u,.396,.46,.74,.805)
 const x=-.081-.195*tip+.054*pour*sin(17*u)
 bottle.position.set(x,.865+.124*tip+.028*sin(PI*u),-.301+.137*tip)
 bottle.rotation.set(.16*tip,0,-.045-2.116*tip,'ZXY')
 const b=pose(root,FIRE,actor,t,-.718,.36,.19+.084*tip)
 hold(b,-1,bottle,-.022,.033,-.033)
 hold(b,1,bottle,.014,.261,.019-.026*tip)
 b.L_Hand.rotateX(.28*(1-tip))
 b.L_Hand.rotateZ(.42*(1-tip))
 stream.visible=pour>0
 if(stream.visible){
  stream.position.set(0,.356,0).applyQuaternion(bottle.quaternion).add(bottle.position)
  stream.scale.set(.47+.53*pour,(stream.position.y-.512)/.3,.28+.72*pour)
 }
 // Mostrar la etiqueta de frente antes de seguir la caída del vino.
 const portrait=narrow()
 if(u<.258){
  const d=.342+.055*portrait-.028*step(u,0,.258),y=bottle.position.y+.171
  return shot(FIRE,x-.012+.024*step(u,0,.258),y+.009,bottle.position.z+d,x,y,bottle.position.z)
 }
 const wide=1-pulse(u,.26,.43,.77,1)
 const d=.833+.421*portrait+.422*wide
 const a=.31+.55*u
 return shot(FIRE,sin(a)*d,1.176+.279*wide,cos(a)*d,
  -.053,.723+.08*wide,-.145)
}
function lightFire(root,actor,kit,pan,t,u){
 const grasp=step(u,.53,.683),place=step(u,.681,.955)
 const turn=grasp-place
 const x=.208*turn,z=-.786
 const b=pose(root,FIRE,actor,t,z,.94-.15*place,.289+.18*turn)
 actor.position.x=x
 actor.rotation.y=1.36*turn
 if(u<.61){
  kit.props.fire.visible=true
  pour(kit,kit.props.fire,b,'fire',t,Math.min(1,u/.62))
 }
 anchor(root,pan,.783*(1-place),mix(.047,.412,place)+.294*sin(PI*place),-.661*(1-place),PI/2*(1-place))
 for(const s of [-1,1])hold(b,s,pan,.474*s,.16,0,grasp-step(u,.951,1))
 const move=step(u,.487,.67),wide=1-pulse(u,.019,.212,.426,.618)
 if(u<.521)return shot(FIRE,-.703-.612*wide-.23*narrow(),.264+.66*wide,.499+.21*u,
  -.137,.25+.29*wide,-.21)
 return shot(FIRE,1.56+.62*narrow(),1.15+.32*move,.83+.27*move,.29-.28*place,.476+.15*place,-.32)
}
function cookingAction(root,actor,kit,pan,phase,t,u){
 if(phase==='fire')return lightFire(root,actor,kit,pan,t,u)
 const stirrer=phase.startsWith('stir')
 const reverse=phase==='stir2'||phase==='stir4'
 const prop=kit.props[phase]
 const b=pose(root,FIRE,actor,t,-.718,stirrer?.24:.61,
  .213+(stirrer?.061*cos(6.28*u):.07*sin(PI*u)))
 prop.visible=true
 if(stirrer)stir(prop,b,u,reverse)
 else pour(kit,prop,b,phase,t,u)
 const portrait=narrow(),wide=stirrer?1-step(u,.08,.54):1-pulse(u,.03,.32,.72,.99)
 const side=phase==='meat'||reverse||phase==='salt'?1:-1
 if(phase==='stir3'||phase==='stir4'){
  const d=.719+.51*wide+.55*portrait
  return shot(FIRE,side*d*sin(1.31-.74*u),1.576+.26*wide,d*cos(1.31-.74*u),
   0,.569+.26*wide,-.069-.16*wide)
 }
 const a=side*(.56+.51*u)
 const d=(stirrer?1.27:.924)+.67*wide+portrait*.41
 return shot(FIRE,sin(a)*d,1.389+.396*wide+.11*sin(PI*u),cos(a)*d,
  -.032,(stirrer?.843:.68)+.25*wide,-.104-.176*wide)
}

export function createCorderoCook(scene,driverModel){
 const root=attach(scene,baseGroup('Comida popular de San Antonio'))
 const hearth=attach(root,baseGroup('Hoguera'),FIRE.x,FIRE.y,FIRE.z)
 const stack=attach(root,baseGroup('Leñera'),WOOD.x,WOOD.y,WOOD.z)
 const truck=attach(root,baseGroup('Carga de la sartén')),board=panBoard()
 truck.add(board)
 const hands=carrier(root),pan=skillet(),logs=woodPile(true)
 attach(stack,woodPile())
 shadow(stack,.55,.49)
 const stove=cookingFire(hearth),kit=cookingTools(hearth)
 let actor
 function hide(){root.visible=false}
 hide()
 function update({mission:m,player:p,car,now}){
  hide()
  if(!m||!phases.includes(m.phase))return
  const {phase}=m,t=(now-m.started)/1000
  const action=m.actionAt!=null,u=action?T.MathUtils.clamp((now-m.actionAt)/DURATIONS[phase],0,1):0
  board.visible=phase==='carryPan'&&action
  const near=hypot(p.x-FIRE.x,p.z-FIRE.z)<106
  if(!near&&!action&&phase!=='carryPan'&&phase!=='logs')return
  root.visible=true
  if(actor)actor.visible=false
  if(action&&!actor){
   actor=driverModel?.()??makePerson(4)
   actor.userData.dispose??=()=>actor.children[0].skeleton.dispose()
   shadow(actor,.38,.31)
  }
  hands.visible=pan.visible=logs.visible=false
  hearth.visible=stack.visible=near||action
  kit.reset()
  const at=(key,start=.27,end=.86)=>phases.indexOf(phase)>phases.indexOf(key)?1:phase===key?step(u,start,end):0
  const first=at('stir1'),second=at('stir2'),third=at('stir3'),fourth=at('stir4')
  const roast=.17*at('meat')+.15*at('salt')+.17*(first+second+third+fourth)
  const wine=at('wine',.405,.78)*(1-.42*third)*(1-fourth)
  stove.animate(t,at('logs',.44,.78),at('fire',.26,.495),at('garlic')>0&&phase!=='carryPan'&&phase!=='deliver')
  if(phase==='wood'&&!action)anchor(stack,logs,0,.231,0)
  pan.userData.pose(t,{oilLevel:at('oil',.203,.737),cloves:at('garlic',.424,.858),
   chunks:at('meat',.435,.86),season:at('salt',.43,.88),roast,wine,spin:1.55*(second-first+fourth-third)})
  if(phase==='wood'||phase==='logs'||phase==='fire')anchor(hearth,pan,.783,.047,-.661,PI/2)
  else if(phase!=='carryPan'&&phase!=='deliver')anchor(hearth,pan,0,.412,0)
  if(action){
   if(phase==='wood')return logsAction(stack,WOOD,actor,logs,t,u,true)
   if(phase==='logs')return logsAction(hearth,FIRE,actor,logs,t,u,false)
   if(phase==='wine')return pourWine(hearth,actor,kit,t,u)
   if(phase==='pan')return collectPan(hearth,FIRE,actor,pan,t,u,false)
   if(phase==='carryPan'&&car){
    pickupDeck(truck,car,ground)
    return collectPan(truck,car,actor,pan,t,u,true)
   }
   if(kit.props[phase])return cookingAction(hearth,actor,kit,pan,phase,t,u)
  }
  if(phase==='carryPan'||phase==='logs'){
   const cooking=phase==='carryPan'
   hands.visible=true
   carry(hands,p,t,cooking?.482:.242,cooking?.437:.45,cooking?.817:.601)
   if(cooking)anchor(hands,pan,0,-.159,0)
   else anchor(hands,logs,0,-.024,0)
  }
 }
 function dispose(){
  actor?.userData.dispose()
  actor=null
  pan.userData.dispose()
  kit.dispose()
  stove.dispose()
  root.removeFromParent()
 }
 return {update,hide,dispose}
}
