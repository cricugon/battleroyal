// El catálogo conserva al propietario real. El arrendatario es quien
// trabaja la tierra, y sólo la compra consume el cupo de propiedad.
export const canFarmVega=(p,id)=>!!(p.vegaRented?.includes(id)||p.vegaOwned?.includes(id)&&!p.vegaLeased?.includes(id))

export function rentChanged(a,b){
 return a?.id!==b?.id||a?.percent!==b?.percent||a?.daily!==b?.daily||a?.tenant!==b?.tenant||a?.mine!==b?.mine||
  a?.nextAt!==b?.nextAt||a?.missed!==b?.missed||a?.compensation!==b?.compensation
}
export function rentLabel(r){
 return !r?'':r.mine?'Tu rento':r.tenant?'En rento':'A rento'
}
export function rentLegend(rents={}){
 const entries=Object.values(rents)
 return 'A rento '+entries.filter(r=>!r.tenant).length+' · Alquilas '+entries.filter(r=>r.mine).length
}
export function rentSuccess({action,plot}){
 return ({
  list:plot+' anunciada a rento. Retira el anuncio si quieres cambiar el precio o volver a cultivar.',
  withdraw:'Anuncio retirado. Ya puedes trabajar en '+plot+'.',
  take:'Ya puedes cultivar '+plot+'. Consulta tu contrato en el tablón.',
  cancel:'Rento cancelado. Recuperas '+plot+' con sus cultivos.',
  leave:'Has dejado el rento de '+plot+'. El dueño recupera la parcela y los cultivos.'
 })[action]
}

function rentEditor({actions,button,status,label,submit,maxDaily}){
 const hint='Al publicar se pausan las labores. Elige comisión, fijo diario o ambos. El fijo admite hasta '+maxDaily+' monedas, el precio municipal.'
 actions.innerHTML=`<label>Comisión (%)<input data-percent inputmode="numeric" placeholder="0–100" maxlength="3" autocomplete="off"></label>
  <label>Monedas / día<input data-daily inputmode="numeric" placeholder="0–${maxDaily}" maxlength="7" autocomplete="off"></label>
  <button data-rent-keys aria-expanded="false">Teclado</button>
  <div class="vgKeys" hidden>${[1,2,3,4,5,6,7,8,9,0,'⌫','Borrar'].map(key=>`<button>${key}</button>`).join('')}</div>`
 const get=s=>actions.querySelector(s)
 const pct=get('[data-percent]'),fee=get('[data-daily]'),toggle=get('[data-rent-keys]'),keys=get('.vgKeys')
 let target=pct
 function choose(input){
  target=input
  for(const field of [pct,fee])field.classList.toggle('rtTarget',field===input&&!keys.hidden)
 }
 function editing(){
  status(hint)
  actions.scrollIntoView({block:'nearest'})
 }
 for(const b of keys.children)b.onclick=()=>{
  const key=b.textContent
  target.value=key==='Borrar'?'':key==='⌫'?target.value.slice(0,-1):(target.value+key).slice(0,target.maxLength)
  editing()
 }
 toggle.onclick=()=>{
  keys.hidden=!keys.hidden
  toggle.setAttribute('aria-expanded',String(!keys.hidden))
  choose(target)
  if(!keys.hidden)keys.firstElementChild.focus()
  actions.scrollIntoView({block:'nearest'})
 }
 const publish=button('publishRent','Publicar rento',()=>{
  const percent=Number(pct.value),daily=Number(fee.value)
  if(!/^\d*$/.test(pct.value)||percent>100)return status('Escribe una comisión entera entre 0 y 100 %.',true)
  if(!/^\d*$/.test(fee.value)||daily>maxDaily)return status('El fijo diario admite de 0 a '+maxDaily+' monedas enteras en esta parcela.',true)
  if(!percent&&!daily)return status('Indica una comisión, una cuota diaria o ambas.',true)
  submit('list',{percent,daily})
 },true)
 for(const input of [pct,fee]){
  input.onfocus=()=>choose(input)
  input.oninput=editing
  input.onkeydown=e=>{
   if(e.key==='Enter'&&!e.repeat){
    if(input===pct)fee.select()
    else publish.click()
   }
  }
 }
 if(label?.('accept'))toggle.click()
 else pct.select()
 return hint
}

export function rentActions({data,plot,maxDaily,mode,actions,button,status,label,money,save,select,refresh}){
 const r=data.rents?.[plot],own=data.owned.includes(plot)
 const submit=(action,params)=>save({type:'rent',plot,action,...(r&&{listing:r.id}),...params})
 const back=()=>button('rentBack','Volver',()=>select()).focus()
 actions.classList.add('rtActions')
 if(!r){
  const hint=rentEditor({actions,button,status,label,submit,maxDaily})
  button('rentBack','Volver',()=>select())
  return hint
 }
 const box=document.createElement('div')
 box.className='rtTerms'
 actions.append(box)
 const title=document.createElement('strong')
 title.textContent=r.mine?'Tu rento':r.tenant?'Cultiva · '+r.tenant:'A rento'
 box.append(title)
 const line=text=>{
  const line=document.createElement('div')
  line.textContent=text
  box.append(line)
 }
 line(r.percent+' % de las ventas · '+(r.daily?money(r.daily)+' cada 24 h':'Sin cuota fija'))
 if(r.tenant&&!own&&!r.mine)return 'Esta parcela ya está alquilada.'
 if(r.tenant){
  if(r.daily&&r.nextAt)line('Próxima cuota · '+new Date(r.nextAt).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'}))
  if(r.missed){
   line('Primer descubierto. Otro seguido anula el rento.')
   box.lastElementChild.className='rtWarning'
  }
  if(own){
   const cost=r.compensation
   if(!Number.isSafeInteger(cost))return 'Vuelve a consultar la indemnización en el tablón.'
   const short=cost>0&&cost>data.coins
   line('Indemnización actual · '+money(cost))
   if(mode==='endRent'){
    back()
    button('confirmRent',cost?'Pagar '+money(cost)+' y cancelar':'Confirmar cancelación',()=>submit('cancel',{compensation:cost}),true).disabled=short
    return 'Recuperarás los cultivos. Se paga la semilla y la parte ya crecida de la cosecha. Si sube el importe, tendrás que volver a confirmar.'
   }
   button('refreshRent','Actualizar',refresh)
   button('cancelRent','Cancelar rento',()=>select('endRent')).disabled=short
   return short?'Te faltan '+money(cost-data.coins)+' para indemnizar a quien cultiva.':'Para recuperar la parcela debes abonar al arrendatario la semilla y la parte ya crecida de la cosecha.'
  }
  if(mode==='leaveRent'){
   back()
   button('confirmRent','Dejar y ceder cultivos',()=>submit('leave'),true)
   return 'El dueño se queda los cultivos sin indemnizarte. Conservas lo que ya está en tu inventario.'
  }
  button('leaveRent','Dejar rento',()=>select('leaveRent'))
  return 'Puedes cultivar y vender. Si dejas el rento, pierdes lo que quede en la tierra.'
 }
 if(own){
  if(mode==='withdrawRent'){
   back()
   button('confirmRent','Confirmar retirada',()=>submit('withdraw'),true)
   return '¿Retirar el anuncio de '+plot+'? Conservarás la propiedad.'
  }
  button('withdrawRent','Retirar rento',()=>select('withdrawRent'))
  return 'Retira el anuncio para cambiar las condiciones, poner en venta o volver a cultivar.'
 }
 if(mode==='takeRent'){
  back()
  button('confirmRent','Confirmar rento',()=>submit('take'),true)
  return r.daily?'Primera cuota en 24 h, incluso sin conexión. El primer descubierto deja saldo negativo. El segundo seguido cancela el rento y el dueño recupera los cultivos.':'Al vender se descuenta la comisión del dueño. Si dejas el rento, el dueño recupera lo que quede en la tierra.'
 }
 button('takeRent','Tomar a rento',()=>select('takeRent'),true)
 return 'Alquila para cultivar sin límite de parcelas. El rento no cuenta como compra.'
}
