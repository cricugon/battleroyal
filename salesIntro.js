import {barTables,boardX,barWindows} from './shared/barNuevo.js'
import {salesBoardX} from './shared/salesBoard.js'
import {paintSalesBoard} from './salesBoardArt.js'
import {cageIcon} from './birdIcon.js'

// Plano a escala del salón, sin cargar la escena 3D del pueblo en la portada.
function floorPlan(){
 const x=u=>173+40*u,y=z=>354+40*z,board=x(salesBoardX)
 const path='M173 355 L179 241 Q179 230 190 230 H296 Q307 230 307 219 V77'
 const table=(u,z,green)=>`<g transform="translate(${x(u)} ${y(z)})">
   <g fill="#a16b46" stroke="#432e24" stroke-width="2">
    <rect x="-41" y="-10" width="18" height="20" rx="4"/><rect x="23" y="-10" width="18" height="20" rx="4"/>
    ${green?'<rect x="-10" y="-41" width="20" height="18" rx="4"/>':''}
    ${green||z===barTables[0]?'<rect x="-10" y="23" width="20" height="18" rx="4"/>':''}
   </g>
   <rect x="-23" y="-20" width="46" height="46" rx="4" fill="#28171160"/>
   <rect x="-22" y="-22" width="44" height="44" rx="4" fill="${green?'#296357':'#b2784d'}" stroke="#63371e" stroke-width="3"/>
   ${green?'<g fill="#fff1d2"><rect x="-9" y="-7" width="10" height="15" transform="rotate(-16)"/><rect x="3" y="-9" width="10" height="15" transform="rotate(18)"/></g>':
    '<circle r="11" fill="#faf2db"/><circle r="7" stroke="#c1b494" fill="#dfceac"/><circle cx="13" cy="-12" r="4" fill="#efb240"/>'}
  </g>`
 return `<svg class="si-plan" viewBox="0 0 466 400" aria-hidden="true" stroke="none">
  <defs>
   <pattern id="siTiles" width="32" height="32" patternUnits="userSpaceOnUse">
    <rect width="32" height="32" fill="#c59c77"/><path d="M0 0h16v16H0zM16 16h16v16H16z" fill="#ad7e5d"/>
   </pattern>
  </defs>
  <path d="M141 348H27V54H439V348H205L205 355H141Z" fill="url(#siTiles)"/>
  <path d="M141 348H27V54H439V348H205" stroke="#f4d0a6" stroke-width="8"/>
  ${barWindows.map(u=>`<path d="M${x(u)-30} 348h60" stroke="#a2cacf" stroke-width="6"/>`).join('')}
  <rect x="31" y="80" width="100" height="236" fill="#76442b"/>
  <path d="M38 94H118V303H38" stroke="#472c20" stroke-width="27"/>
  <path d="M38 94H118V303H38" stroke="#dab78b" stroke-width="18"/>
  <text transform="translate(82 203) rotate(-90)" text-anchor="middle" fill="#ffdeb4" letter-spacing="3">BARRA</text>
  ${barTables.map(z=>table(1.86,z,false)+table(boardX,z,true)).join('')}
  <path d="M211 58H283M343 58H403" stroke="#563725" stroke-width="8"/>
  <rect x="413" y="130" width="21" height="41" rx="2" fill="#547577"/>
  <circle cx="419" cy="76" r="12" fill="#25483c" stroke="#482820" stroke-width="4"/>
  <path d="M413 76h12m-6 -6v12" stroke="#f2bc8c" stroke-width="3"/>
  <path d="${path}" stroke="#493124" stroke-width="12"/>
  <path d="${path}" stroke="#ffedc3" stroke-width="3" stroke-dasharray="3 9"/>
  <path d="${path}" class="si-trail" pathLength="1" stroke="#ffcf43" stroke-width="7"/>
  <circle cx="173" cy="347" r="14" fill="#1c3439" stroke="#ffdf8c" stroke-width="3"/>
  <path d="M166 350l7 -8 7 8" stroke="#ffdf8c" stroke-width="4"/>
  <text x="173" y="389" text-anchor="middle" fill="#fff1d1">Entrada</text>
  <g transform="translate(${board} 55)" class="si-pin">
   <rect x="-25" y="-6" width="50" height="16" rx="2" stroke="#523218" stroke-width="4" fill="#ffcb49"/>
   <path d="M-50 -49H50V-17H8L0 -9L-8 -17H-50Z" fill="#ffcb49"/>
   <text y="-25" text-anchor="middle" fill="#152227">Tablón</text>
  </g>
 </svg>`
}

export function showSalesIntro(onClose){
 const dialog=document.createElement('dialog')
 dialog.id='salesIntro'
 dialog.setAttribute('aria-labelledby','si-title')
 dialog.innerHTML=`
  <header><span>${cageIcon} Todos contra todos</span><button type="button" class="si-skip">Saltar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 9 7-9 7zm13 0v14"/></svg></button></header>
  <div class="si-content">
   <div class="si-view" aria-hidden="true">
    ${floorPlan()}
    <canvas hidden width="960" height="720"></canvas>
   </div>
   <section aria-live="polite">
    <h2 id="si-title">Tablón de ventas</h2>
    <div class="si-page">
     <p>Compra pájaros a otros jugadores en el <strong>Bar Nuevo</strong>, junto a la N-322.</p>
     <p>Ve al fondo entre las dos filas de mesas. Junto a los abrigos, pulsa <kbd>E</kbd> o toca <strong>Tablón de ventas</strong>.</p>
     <p>Con una <strong>jaula libre</strong>, paga el precio del anuncio o haz una oferta más baja.</p>
     <p class="si-note">Completa <strong>«No sirve cualquier vino»</strong> para que el bar esté siempre abierto.</p>
    </div>
    <div class="si-page" hidden>
     <p>Desbloquea las jaulas en <strong>«Más vale pájaro en mano»</strong> con Axel.</p>
     <p>En <strong>Inventario</strong>, elige la jaula, pulsa <strong>Poner en venta</strong> y fija un precio. La jaula queda libre.</p>
     <p>En <strong>Inventario → Mis ventas</strong> puedes aceptar o rechazar ofertas y retirar anuncios desde cualquier lugar.</p>
     <p class="si-note">Necesitas una <strong>jaula libre</strong> para recibir un pájaro o recuperarlo al retirar el anuncio.</p>
    </div>
   </section>
  </div>
  <footer>
   <span class="si-step">1 / 2</span>
   <button type="button" class="si-back" hidden>Atrás</button>
   <button type="button" class="primary" autofocus>Continuar</button>
  </footer>`
 const plan=dialog.querySelector('.si-plan'),board=dialog.querySelector('canvas')
 const [first,second]=dialog.querySelectorAll('.si-page')
 const next=dialog.querySelector('.primary'),back=dialog.querySelector('.si-back')
 paintSalesBoard(board.getContext('2d'))
 function page(sell){
  first.hidden=sell
  plan.toggleAttribute('hidden',sell)
  board.hidden=second.hidden=back.hidden=!sell
  dialog.querySelector('h2').textContent=sell?'Vender un pájaro':'Tablón de ventas'
  dialog.querySelector('.si-step').textContent=sell?'2 / 2':'1 / 2'
  dialog.querySelector('.si-content').scrollTop=0
  next.textContent=sell?'Entendido':'Continuar'
  next.focus({preventScroll:true})
 }
 dialog.querySelector('.si-skip').onclick=()=>dialog.close()
 next.onclick=()=>first.hidden?dialog.close():page(true)
 back.onclick=()=>page(false)
 dialog.onkeydown=dialog.onkeyup=e=>e.stopPropagation()
 dialog.onclose=()=>{dialog.remove();onClose?.()}
 document.body.append(dialog)
 dialog.showModal()
}
