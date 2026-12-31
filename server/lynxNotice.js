import {dayAt} from '../shared/farming.js'

const clock=new Intl.DateTimeFormat('es-ES',{
 timeZone:'Europe/Madrid',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'
})

// El cambio de día renueva ambos cupos, pero no acorta la espera de una
// hora. Mostrar el primer segundo completo en que ya cabe otro intento.
export function lynxNotice(match,p,reason){
 const {now}=match,quota=match.hunting.wild?.lynxQuota
 const retry=Math.ceil((quota?.nextAt??0)/1000)*1000
 const tomorrow=retry>now&&dayAt(retry)>dayAt(now)
 let text
 if(reason==='daily'||reason==='personal'||reason==='hour'){
  const label=reason==='daily'?'Cupo de linces agotado':reason==='personal'?'Ya pusiste cebo de lince hoy':'Cebo de lince'
  const time=reason!=='hour'&&!tomorrow?'mañana a las 00:00':(tomorrow?'mañana ':'')+'a las '+clock.format(retry)
  text=label+' · Prueba '+time+' (Madrid)'
 }else if(reason==='pending')text='Otro cebo ya está atrayendo a un lince. Prueba más tarde.'
 else if(reason==='active')text='Ya hay un lince en la Vega. Espera a que se marche.'
 else text='Busca un claro con sitio para que se acerque el lince.'
 match.notice(p,text,4000)
}
