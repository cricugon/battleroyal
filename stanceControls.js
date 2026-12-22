// Los botones reflejan la postura aceptada, incluso tras reaparecer,
// cambiar de vehículo o volver a conectar una partida.
export function stanceControls(change){
 const crouch=document.getElementById('crouch'),prone=document.getElementById('prone')
 crouch.onclick=()=>change('crouch')
 prone.onclick=()=>change('prone')
 return (stance='stand')=>{
  if(document.body.dataset.stance===stance)return
  document.body.dataset.stance=stance
  crouch.setAttribute('aria-pressed',String(stance==='crouch'))
  prone.setAttribute('aria-pressed',String(stance==='prone'))
 }
}
