import {hash} from './appearance.js'
import {encodeAvatar} from '../shared/avatar.js'

// Cards are also used before the 3D game is loaded. Render a custom thumbnail
// lazily, and don't overwrite a different profile selected in the meantime.
export function portrait(el,player){
 const avatar=player.avatar,code=encodeAvatar(avatar)
 const key=code?'look'+code:'resident'+player.id
 if(el.dataset.look===key)return
 el.dataset.look=key
 const n=code?(avatar.body?3:4):Math.abs(hash(player.id)|0)%12
 el.style.backgroundImage=el.style.backgroundSize=''
 el.style.backgroundPosition=(n%4)*100/3+'% '+Math.floor(n/4)*50+'%'
 if(code)import('./avatarView.js').then(view=>view.thumbnail(avatar,code)).then(url=>{
  if(el.dataset.look!==key)return
  el.style.backgroundImage='url("'+url+'")'
  el.style.backgroundSize='contain'
  el.style.backgroundPosition='center'
 }).catch(()=>{if(el.dataset.look===key)delete el.dataset.look})
}
