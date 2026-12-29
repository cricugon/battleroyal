import {describe as birdLabel} from './shared/birds.js'

// La confirmación queda al otro lado de la fila para que un doble
// toque no suelte al ave por accidente, incluso si la lista se desplaza.
export function birdRelease(row,bird,release,reason=''){
 row.dataset.birdId=bird.id
 const ask=document.createElement('button'),check=document.createElement('div')
 ask.type='button'
 ask.className='bg-btn'
 check.className='bg-bird-check'
 check.innerHTML='<button type="button" class="bg-btn bg-gold" data-bird-release="confirmar">Confirmar</button><span>¿Soltar el ave? La jaula queda libre. El cebo ya se ha gastado.</span>'
 const yes=check.querySelector('button')
 const name=birdLabel(bird)
 yes.setAttribute('aria-label','Confirmar que quieres soltar el ave · '+name)
 function show(open){
  check.hidden=!open
  ask.dataset.birdRelease=open?'cancelar':'soltar'
  ask.textContent=open?'Cancelar':'Soltar'
  ask.setAttribute('aria-expanded',String(open))
  ask.setAttribute('aria-label',(open?'Cancelar · ':'Soltar ')+name)
 }
 show(false)
 ask.disabled=!!reason
 ask.onclick=()=>{
  if(check.hidden)row.parentElement.querySelector('[data-bird-release="cancelar"]')?.click()
  show(check.hidden)
  ask.focus({preventScroll:true})
  row.scrollIntoView({block:'nearest'})
 }
 yes.onclick=()=>{
  if(check.hidden||ask.disabled)return
  show(false)
  release()
 }
 row.append(ask,check)
}
