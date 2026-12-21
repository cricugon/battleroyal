import {makePerson} from '../models.js'
import {dress} from './avatarOutfit.js'
import {wearHair} from './avatarHair.js'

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
