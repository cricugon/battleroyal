import {makePerson} from '../models.js'
import {dress} from './avatarOutfit.js'
import {wearHair} from './avatarHair.js'

// Private style, outside the numeric choices saved in player profiles.
export function makeEchato(){
 const person=makeAvatar({body:0,skin:2,hair:'echato',hairColor:5,outfit:'echato'})
 person.userData.belly=true
 return person
}

// Keep the preview, portraits and remote players on the same animated rig.
export function makeAvatar(avatar,seed=0){
 const model=makePerson(avatar?(avatar.body===0?4:3):seed)
 const removeOutfit=avatar&&dress(model,avatar)
 const removeHair=avatar&&wearHair(model,avatar)
 model.userData.dispose=()=>{
  removeHair?.()
  removeOutfit?.()
  model.children[0].skeleton.dispose()
 }
 return model
}
