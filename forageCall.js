// El reloj de la partida manda. Al morir o cancelar no queda ningún
// temporizador que pueda reproducir frases o tonos del intento anterior.
const aside='No sé yo si esta mini se la prestaban...'
const threat='¿Va bien la mini, artista? Cuando te coja con la recortada te voy a expabilar.'
const shout='Ven para acá, cabrón, que vas a catar la mini esta.'
const reply='Me cago en el caballista.'
const melody=['low','high','low','high',null,null,'low','high','low','high']
export function drivingDialogue(m,now){
 if(m?.kind!=='forage'||(m.phase!=='load'&&m.phase!=='return'))return
 if(m.ambushAt!=null){
  const t=now-m.ambushAt
  if(t<450)return
  if(t<7800)return {speaker:'Javier',text:shout,age:t-450}
  if(t<12600)return {speaker:'Tú',text:reply,age:t-7800}
  return
 }
 const age=now-m.drivingAt
 if(age>=0&&age<6500)return {speaker:'Tú',text:aside,age}
 if(m.callAt==null)return
 const t=now-Math.max(m.callAt,m.drivingAt==null?0:m.drivingAt+6500)
 if(t<0)return
 if(t<2200){
  const beat=Math.floor(t/190)
  return {speaker:'Javier',text:'Llamada entrante…',phone:true,cue:melody[beat],beat}
 }
 if(t<4900)return {speaker:'Tú',text:'¿Sí?',phone:true,age:t-2200,cue:'answer'}
 if(t<15200)return {speaker:'Javier',text:threat,phone:true,age:t-4900}
 if(t<16600)return {speaker:'Javier',text:'Llamada finalizada',phone:true,cue:'hangup'}
}
