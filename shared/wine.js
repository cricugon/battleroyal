import {barLocal,insideBar,bartenderName} from './barNuevo.js'
export {TITLE,REWARD} from './wineInfo.js'

// Última casa a mano izquierda al subir Cubillico, frente al portal de la parcela 299.
export const START={x:234.50447,z:-820.79257,y:48.8322,yaw:-.70797317545}
export const START_RADIUS=1.42
const onFoot=p=>!p.dead&&!p.vehicle&&!p.vault&&!p.jump&&!p.vy&&!p.tunnel&&p.deck==null&&!p.crossing
export const atHome=p=>onFoot(p)&&Math.hypot(p.x-START.x,p.z-START.z)<=START_RADIUS&&Math.abs(p.y-START.y)<.65
export function atBartender(p){
 if(!onFoot(p)||!insideBar(p))return false
 const {x,z}=barLocal(p)
 return x<=.56&&x>=-.94&&Math.abs(z+3.55)<=1.06
}

const me='Tú',e='Echato',a=bartenderName,s='Tendero',t='Estanquero'
function scene(...rows){
 let end=0
 return rows.map(([speaker,text,role,pause=2.5])=>{
  const start=end
  end+=text.length/10+pause
  return {speaker,text,start,end,...(role&&{role})}
 })
}
export const dialogue={
 intro:scene(
  [e,'¡Chss! ¡Tú! Ven p’acá, que llevo tres días en la puerta a ver si pasa uno que me haga un favor.'],
  [me,'¿Qué te hace falta, Echato?'],
  [e,'Que me subas una arroba de vino. Y del bueno, ¿eh? Que a mí no me sirve cualquier vino.'],
  [me,'¿Y en tres días no te ha dado tiempo a bajar tú?'],
  [e,'¡Ajuajuajua! ¿Yo? Si a mí no me gusta andar por ahí dando vueltas por el pueblo.'],
  [e,'Es la gente muy desagradable. Me ven doblar la esquina y en vez de dar los buenos días, ¡a correr!'],
  [me,'Prueba a dejar el fusil en casa.'],
  [e,'¡Y tú prueba en el Estanco y en el Súper M, que se me va a enfriar la comida!']
 ),
 estanco:scene(
  [t,'Pasa, hombre. Arrima esa caja con el pie, que si no, no cabemos. ¿Qué te pongo?'],
  [me,'¿Me vendes una arroba de vino, por favor?'],
  [t,'¿Una… arroba? Ay, muchacho. Ya sé yo a qué puerta de Cubillico va a parar eso.'],
  [me,'Pero si no te he dicho para quién es.'],
  [t,'Tampoco hace falta. Lo siento de veras, pero para Echato no te la puedo vender.'],
  [t,'Y si te pregunta, dile que he salido a por cambio, ¿me haces el favor?']
 ),
 super:scene(
  [me,'Buenas. Quería una arroba de vino.'],
  [s,'¿Una arroba? ¡Me cago en la leche! ¿Te ha mandao Echato?'],
  [me,'¿Cómo lo has sabido?'],
  [s,'Porque el resto del pueblo me lo pide por botellas, calamidad.'],
  [s,'¿Y voy a darle yo una arroba pa que luego vaya por ahí pegando tiros? ¡Una mierda!'],
  [s,'Llévale una de agua. Y que se lave, ya que la tiene abierta.']
 ),
 panorama:scene(
  ['','',null,4],
  ['Guardia moreno','¡Anda, si es el de la pickup!','guard'],
  ['Guardia pelirrojo','¿Hoy cuántos trae en la caja?','red'],
  ['Guardia moreno','¡A mí no me mire, que yo me vuelvo andando!','guard']
 ),
 housing:scene(
  [me,'Buenas, ¿me puedes poner una arroba de vino?'],
  [a,'¡Hombre! Ya tenía yo ganas de verte por aquí. A ver si tú me sacas de dudas.'],
  [a,'El de la casa de la Virgen de Cortes, el del sombrero… ¿Es verdad que vende pisos?'],
  [a,'¿Cuánto pide por guardarte uno?']
 ),
 housingWrong:scene(
  [a,'¿Doscientas? Eso no me cuadra. Otra cosa he oído yo aquí esta mañana.'],
  [a,'Haz memoria, hombre. Por reservarte el piso, ¿cuántas monedas te pidió?']
 ),
 mini:scene(
  [me,'Cien monedas por la reserva. El ático se lo queda él.'],
  [a,'Claro, claro. ¡Qué pájaro! Lo que va a ganar ese hombre sin poner un ladrillo…'],
  [me,'Bueno, pues si me pones el vino…'],
  [a,'¡Calla! ¿Y la que se lio con la mini de Joaquín?'],
  [a,'Dicen que el Caballista mandó a uno a cogerla sin permiso ninguno. ¿Tú sabes quién fue?']
 ),
 miniWrong:scene(
  [a,'¿Que no sabes nada? Pues tuvo que ser un forastero recién llegao.'],
  [a,'Aquí todo el mundo sabe de quién es la mini. Anda, mírame a la cara. ¿Quién se la llevó?']
 ),
 fair:scene(
  [me,'Fui yo. A mí me dijo que se la prestaban.'],
  [a,'¡Claro, si ya lo sabía yo! Desde esa ventana te vi cargar la paja.'],
  [me,'Pues ya está aclarado. ¿Me das la arroba?'],
  [a,'Si lo que te iba a decir yo… ¡La que liaron el alcalde y el alguacil en el ferial!'],
  [a,'Se inflaron bien y luego, subidos al escenario, ¡cante que te crió! ¿Los viste tú?']
 ),
 fairWrong:scene(
  [a,'¿Pero estás seguro de que era el alcalde? Me extraña a mí. Si Fabio ya no bebe, que está mayor.'],
  [a,'A ver, ¿quién estaba al micrófono con el alguacil?']
 ),
 serve:scene(
  [me,'El del jersey verde era el teniente de alcalde. Fabio estaba abajo.'],
  [a,'¡El teniente! Ahora sí. Si es que me lo contaron desde aquella mesa y con la tele puesta…'],
  [me,'Por favor, dame ya el vino, que tengo prisa.'],
  [a,'Claro, hombre, aquí tienes la arroba. Ten cuidado con el fondo de la caja.'],
  [a,'Y tú no te preocupes, que luego me paga Echato.']
 ),
 outro:scene(
  [me,'Aquí tienes la arroba. Dice el tabernero que ya le pagarás.'],
  [e,'¡Ajuajuajua! ¡Este sí es buen vino! Trae p’acá la caja, que la voy a meter en casa.'],
  [me,'Pues ya puedes comer.'],
  [e,'¡Si me he comío hasta el pan de mañana! Toma, veinte monedas por el viaje.'],
  [e,'Gracias, zagal. ¡Ajuajuajua! Y dile al tabernero que en cinco minutos estoy en la calle.']
 )
}
export const isFilm=phase=>Object.hasOwn(dialogue,phase)
export const duration=phase=>isFilm(phase)?Math.round(dialogue[phase].at(-1).end*1000):0

// En Individual se conoce la oferta de oídas. El Inversor y las
// recompensas en monedas pertenecen a la sala pública.
const soloLines={
 housingWrong:[null,'En la plaza dicen que por cien te lo guarda. ¿Cuánto has oído tú?'],
 mini:['Dicen que cien monedas. Y el ático, para él.'],
 outro:[null,null,null,
  '¡Si me he comío hasta el pan de mañana! Anda, que te has portao.',
  'Gracias, zagal. ¡Ajuajuajua! Hoy de aquí no me mueve ni el alcalde.']
}
export function lineAt(m,age){
 const lines=dialogue[m.phase]
 const line=lines?.find(row=>age<row.end)
 if(!line)return
 if(m.phase==='housingWrong'&&m.index===2&&line.start===0){
  return {...line,text:m.individual?'¿Que no sabes nada? ¡Si lo cuentan hasta en la cola del pan!':
   '¿Que no sabes nada? Anda, si te ha visto medio pueblo en la obra.'}
 }
 const text=m.individual&&soloLines[m.phase]?.[lines.indexOf(line)]
 return text?{...line,text}:line
}

export const questions=[
 '¿Cuánto pide el del sombrero por reservarte un piso?',
 '¿Quién se llevó la mini de Joaquín?',
 '¿Viste al alcalde y al alguacil cantando en la feria?'
]
export const answers=[
 ['Pide 100 monedas.','Pide 200 monedas.','No sé nada.'],
 ['Fui yo.','No sé nada.'],
 ['No era el alcalde, era el teniente.','Sí, sí, ¡menudas risas!']
]
const progress=['mini','fair','serve'],repeat=['housingWrong','miniWrong','fairWrong']
export function response(quiz,index){
 if(!Number.isInteger(quiz)||!Number.isInteger(index)||!answers[quiz]?.[index])return null
 return index===0?progress[quiz]:repeat[quiz]
}
