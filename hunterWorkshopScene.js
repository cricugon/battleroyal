import {Box3,Group,MathUtils,Vector3} from 'three'
import {face,narrow,pulse,shot,stand,talk} from './fiestaMotion.js'
import {transfer,passTrophy} from './hunterGrip.js'
import {trophyModel} from './trophyModel.js'
import {HUNTER,HUNT_DEER} from './shared/huntTutorial.js'
import {taxidermyIntro} from './shared/taxidermyScene.js'
import {huntHouse as portal} from './shared/montero.js'

const {sin,PI,min}=Math,{smoothstep:step}=MathUtils
const stride=k=>sin(PI*k)
const speaking=(row,t,actor)=>row?.[2]===actor?pulse(t-row[0],0,.15,row[3].length/10,row[3].length/10+.25):0

// El escudo y la peana comparten punto de apoyo en la base. Se encaja
// cada modelo en el espacio de las manos sin deformar las proporciones.
export function prepareWorkshop(actors,m,createDoor){
 const sample=m.phase==='taxidermyIntro'
 const trophy=sample?{...HUNT_DEER,mount:'head'}:m.trophy
 const wall=trophy.mount==='head'
 const model=trophyModel(trophy)
 const box=new Box3().setFromObject(model,true),span=box.getSize(new Vector3())
 const height=wall&&trophy.species!=='deer'?.51:.69
 const scale=min(.72/span.x,height/span.y,.42/span.z,.9)
 model.scale.multiplyScalar(scale)
 model.position.y=-box.min.y*scale
 const display=actors.cast.get('trofeo',()=>new Group())
 display.name=sample?'Don Eustaquio':model.name
 display.userData.width=wall?.102:min(.183,span.x*scale*.3)
 display.userData.depth=wall?.022:min(.106,span.z*scale*.28)
 display.userData.wall=wall
 display.add(model)
 actors.display=display
 actors.door=actors.cast.get('portal',createDoor)
}

function introduction(actors,t,row,place){
 const {hunter,player,piece}=actors
 const [,question,answer,choice,decor,coat]=taxidermyIntro
 const nod=pulse(t,answer[0],answer[0]+.65,answer[0]+1.8,answer[0]+2.7)
 const proudly=pulse(t,.47,1.91,answer[0]+1.1,answer[0]+3.3)
 const offer=step(t,choice[0],choice[0]+1.4)
 const glance=pulse(t,decor[0],decor[0]+.54,decor[0]+2,decor[0]+3.6)
 const joke=pulse(t,coat[0]+3.34,coat[0]+4.15,coat[0]+5.5,coat[0]+6.77)
 const yaw=.39-.18*proudly+.08*glance
 place(hunter,-.23,-.83+.14*offer,yaw)
 place(player,.49,.79,PI+.44)
 const b=stand(hunter,t,.23*stride(offer)),you=stand(player,t+.4)
 face(b,t,speaking(row,t,HUNTER),.7+.3*joke)
 b.Head.rotateX(.31*proudly-.24*glance+.11*nod*sin(6*t))
 b.Head.rotateY(.24*proudly*sin(3.2*t)*nod+.1*sin(9*t)*joke)
 talk(you,t,speaking(row,t,'Tú'),{open:piece?0:pulse(t,question[0],question[0]+.9,question[0]+2,question[0]+3)})
 you.Head.rotateX(.18*proudly+.11*glance-.12*joke)
 if(piece)transfer(actors,you,b,.44,-1,0,0)
 passTrophy(actors,b,you,yaw,-1,.024*proudly+.023*nod)
 const p=narrow()
 if(row===question)return shot(portal,1.23+.6*p,1.61,-.58-.7*p,.45,1.49,.78)
 if(row===decor||t>coat[1]-1.82)return shot(portal,-2.62-1.6*p,2.1,2.26+1.6*p,.05,1.12,-.14)
 // Contraplano por encima del pecho, dejando las cuernas a la vista.
 if(row===answer||row===coat||t>1.3&&t<question[0]){
  player.visible=false
  if(piece)piece.visible=false
  return shot(portal,.076+.36*step(t,answer[0],choice[0]),1.51,.64+1.17*p,-.143,1.245,-.51)
 }
 return shot(portal,-1.7-1.5*p,1.75,1.57+1.15*p,.04,1.24,-.18)
}

export function showWorkshop(actors,m,t,row,place){
 const {hunter,player,piece,display,door}=actors
 player.visible=true
 if(piece)piece.visible=true
 if(m.phase==='taxidermyIntro')return introduction(actors,t,row,place)

 // Recibe la pieza en la calle. El cambio de modelo ocurre con la
 // puerta cerrada, incluso si la primera imagen ya es la de la vuelta.
 const forward=step(t,0,.98),back=step(t,1.71,2.71)
 const turn=step(t,2.48,3.54),inside=step(t,3.24,5.08),out=step(t,7.49,9.3)
 const receive=step(t,11.44,12.59),leave=step(t,13.42,14.61)
 const approach=forward-back+receive-leave
 const yaw=.46+(PI-.46)*turn-(PI-.46)*step(t,5.13,7.46)
 const x=.154*forward-.154*inside+.154*out
 const z=-1.17+.54*forward-1.58*inside+1.58*out
 place(hunter,x,z,yaw)
 place(player,.927-.432*approach,.78-.736*approach,PI+.487)
 const b=stand(hunter,t,.72*stride(forward)+.57*stride(turn)+stride(inside)+stride(out))
 const you=stand(player,t+.45,stride(forward)+stride(back)+stride(receive)+stride(leave))
 face(you,t,0,.25+.56*leave)
 you.Head.rotateX(.28*(1-back)+.3*out-.17*step(t,9.14,9.6)+.13*leave)
 you.Head.rotateY(-.38*pulse(t,4.76,5.73,6.63,7.43))
 const inspect=pulse(t,1.28,1.84,2.18,2.8)
 const lift=pulse(t,9.08,9.8,11.26,12.15)
 const delivered=step(t,13.52,14.62)
 talk(b,t,speaking(row,t,HUNTER),{smile:.68,open:.4*delivered})
 b.Spine.rotateX(.129*inspect)
 b.Head.rotateX(.32*inspect+.245*lift+.094*sin(6*t)*delivered)
 door.userData.open(pulse(t,2.98,3.73,5.02,5.49)+pulse(t,7.03,7.65,8.94,9.52))
 hunter.visible=t<4.87||t>=7.8
 piece.visible=t<4.87
 display.visible=t>=7.8
 if(piece.visible)transfer(actors,you,b,yaw,t,inspect,0)
 if(display.visible)passTrophy(actors,b,you,.46,t-12.55,.085*lift)
 const p=narrow()
 if(t<2.6)return shot(portal,-1.39-.89*p,1.69,1.66+.9*p-.64*forward,.28,1.135,-.27)
 if(t<5.53)return shot(portal,-1.22-.92*p,1.56,1.78+.73*p,.03,1.16,-.71-.57*inside)
 if(t<7.36)return shot(portal,-4.52-2*p,3.41,6.56+2*p,-1.7,2.54,-1.24)
 if(t<9.09)return shot(portal,-1.34-p,1.87,1.97+p,.13,1.13,-1.2+.49*out)
 if(t<11.63){
  player.visible=false
  const pan=step(t,9.09,11.63)
  return shot(portal,.35+.56*pan,1.37+.07*pan,.73+.8*p,.244,1.201,-.369)
 }
 if(t<14.21)return shot(portal,-1.14-1.17*p,1.47,1.25+p,.315,1.127,-.231)
 return shot(portal,-.30-1.1*p,1.62,.94+.6*p,.8,1.24,.57)
}
