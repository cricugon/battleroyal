// Los diálogos pueden abrirse encima de la guía, la pausa u otro diálogo.
// La cola y los resultados siguen siendo interactivos sin personaje activo.
export function menuPanel(mode){
 const dialog=document.querySelector('dialog[open]')
 if(dialog)return document.activeElement?.closest('dialog[open]')||dialog
 if(mode==='home')return document.querySelector('#guide:not([hidden])')||document.getElementById('home')
 if(mode==='initial')return document.getElementById('hud')
 if(mode==='blocked')return document.querySelector('#duelQueue:not([hidden]),#duelResult:not([hidden]),#lost:not([hidden])')
  ||document.querySelector('.loading #cancel')?.parentElement
 if(mode==='pause'||mode==='menu')return document.querySelector('#modal:not([hidden]) > .panel:not([hidden]),#bag:not([hidden])')
}

const back={guide:'guideClose',duelQueue:'duelLeave',duelResult:'duelHome',lost:'return',loader:'cancel'}
export function goBack(root,action){
 if(root.matches('dialog')){
  const inner=root.querySelector('.histBack:not([hidden]),#endPreview:not([hidden]),#shopAgain')
  // Respetar el veto de una compra o guardado en curso y la vuelta del perfil.
  if(inner)inner.click()
  else if(root.requestClose)root.requestClose()
  else if(root.dispatchEvent(new Event('cancel',{cancelable:true})))root.close()
 }else if(back[root.id]){
  if(action==='cancel')root.querySelector('#'+back[root.id]).click()
 }else return false
 return true
}

function choices(root){
 return [...root.querySelectorAll('button:enabled,input:enabled,select:enabled,a[href]')].filter(el=>{
  if(!el.getClientRects().length||el.closest('[inert],[hidden]'))return false
  const style=getComputedStyle(el)
  return style.visibility==='visible'&&style.pointerEvents!=='none'
 })
}

function focus(el){
 if(!el)return
 el.focus({preventScroll:true})
 el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}

export function startMenu(root){
 if(root.contains(document.activeElement))return
 // Al esperar jugadores o cargar el mapa no seleccionar «Salir» por defecto.
 if(root.id==='loader')return
 if(root.id==='duelQueue')return focus(root.querySelector('#duelStart:enabled:not([hidden])')||root.querySelector('#duelList'))
 if(root.id==='home')return focus(root.querySelector('#connect:enabled'))
 if(root.id==='hud')return focus(root.querySelector('#begin'))
 focus(root.querySelector('#resume')||choices(root)[0])
}

function adjust(el,step){
 const before=el.value
 if(el.type==='range'){
  if(step>0)el.stepUp()
  else el.stepDown()
 }else{
  const options=[...el.options].filter(o=>!o.disabled&&!o.hidden)
  const i=options.indexOf(el.selectedOptions[0])
  if(!options.length)return
  const next=i<0?(step>0?0:options.length-1):(i+step+options.length)%options.length
  el.selectedIndex=options[next].index
 }
 if(el.value===before)return
 el.dispatchEvent(new Event('input',{bubbles:true}))
 el.dispatchEvent(new Event('change',{bubbles:true}))
}

export function navigate(root,action){
 const items=choices(root)
 if(!items.length)return
 const el=root.ownerDocument.activeElement,i=items.indexOf(el)
 const horizontal=action==='west'||action==='east'
 const step=action==='up'||action==='west'?-1:1
 if(i<0){
  if(action!=='accept')return focus(step>0?items[0]:items.at(-1))
  // Si el menú se abrió con ratón o teclado puede no haber foco previo.
  const primary=items.find(item=>['duelStart','resume','begin'].includes(item.id))
  if(primary)return primary.click()
  if(root.id!=='duelQueue')focus(items[0])
  return
 }
 if(horizontal&&el.matches('select,input[type=range]'))return adjust(el,step)
 if(action==='accept'){
  if(el.matches('select'))return adjust(el,1)
  return el.click()
 }
 // Conserva el orden de tabulación en las filas. En cuadrículas se puede
 // avanzar una fila de golpe sin recorrer todas las skins una a una.
 if(!horizontal&&el.parentElement.matches('.skinGrid,[data-field],#weaponList,#destinations')){
  const y=el.offsetTop
  for(let j=i+step;items[j]?.parentElement===el.parentElement;j+=step){
   if(items[j].offsetTop!==y&&items[j].offsetLeft===el.offsetLeft)return focus(items[j])
  }
 }
 focus(items[(i+step+items.length)%items.length])
}

export function scrollMenu(root,amount){
 if(!amount||root.classList.contains('targeting'))return
 const list=root.querySelector('.xpList,.histScroll,#duelList,#duelRanking,#guide .panel,.padBody,.avScroll,.bg-scroll,#playerProfile')
 const scroll=list?.clientHeight&&list.scrollHeight>list.clientHeight?list:root
 scroll.scrollTop+=amount
}
