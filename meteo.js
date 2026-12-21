const paths={
 sun:'<circle cx="12" cy="12" r="4.65"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.2 2.2m11.2 11.2 2.2 2.2M4.2 19.8l2.2-2.2M17.6 6.4l2.2-2.2"/>',
 cloud:'<path d="M7.5 18.5h10.3a4.65 4.65 0 0 0 .4-9.28A6.6 6.6 0 0 0 5.4 10.1a4.32 4.32 0 0 0 2.1 8.4Z"/>',
 rain:'<path d="M5 14.5a4.2 4.2 0 0 1 .55-8.3 6.1 6.1 0 0 1 11.82.28A4.2 4.2 0 0 1 19 14.5M9 13l-2 5m7-5-3 9m7-5-1.42 4"/>',
 breeze:'<path d="M2 8h10a3 3 0 1 0-3-3M2 12h17a2.8 2.8 0 1 0-2.8-2.8M4 16h10a3 3 0 1 1-3 3"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+paths[k]+'</svg>'
export function weatherDisplay(clock,solo){
 const badge=document.createElement(solo?'button':'div')
 badge.setAttribute('aria-label',solo?'Cambiar el tiempo (T)':'Tiempo en la sala')
 badge.id='conditions'
 badge.innerHTML='<span></span><b></b><i></i>'+icon('breeze')+'<strong></strong>'+(solo?'<kbd>T</kbd>':'')
 const symbol=badge.firstChild,label=badge.children[1],speed=badge.children[4]
 document.getElementById('hud').append(badge)
 let chooser
 if(solo){
  badge.title='Cambiar el tiempo (T)'
  badge.onclick=()=>clock.next()
  const wrap=document.createElement('label')
  wrap.className='weatherChoice'
  wrap.innerHTML='<span>Tiempo &nbsp;<kbd>T</kbd></span><select id="weatherChoice"><option value="auto">Automático</option><option value="sol">Soleado</option><option value="nubes">Nublado</option><option value="lluvia">Lluvia</option></select>'
  document.getElementById('keylist').after(wrap)
  chooser=wrap.lastChild
  chooser.value=clock.mode
  chooser.onchange=()=>clock.select(chooser.value)
 }
 let last=-Infinity,previous,kind,title,wind
 return w=>{
  const now=performance.now()
  if(now-last<420&&previous===clock.mode)return
  last=now;previous=clock.mode
  if(chooser&&chooser.value!==clock.mode)chooser.value=clock.mode
  const k=w.rain>.06?'rain':w.cloud>.29?'cloud':'sun'
  if(k!==kind){
   badge.dataset.kind=kind=k
   symbol.innerHTML=icon(k)
  }
  const kmh=Math.round(w.wind*3.6)
  if(title===w.label&&wind===kmh)return
  if(title!==w.label)label.textContent=title=w.label
  if(wind!==kmh){
   wind=kmh
   speed.textContent=kmh+' km/h'
  }
  badge.setAttribute('aria-label',title+', viento de '+kmh+' km/h'+(solo?'. Cambiar el tiempo con T':'. Tiempo en la sala'))
 }
}
