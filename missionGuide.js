import {TITLE as fishingTitle} from './shared/fishing.js'
import {kartTitle} from './shared/kartLesson.js'
import {TITLE as netTitle} from './shared/crayfish.js'
import {TITLE as birdTitle} from './shared/birds.js'
import {TITLE as henTitle} from './shared/henLesson.js'
import {TITLE as builderTitle} from './shared/builder.js'
import {TITLE as woodTitle} from './shared/woodLesson.js'
import {TITLE as pigTitle} from './shared/josua.js'
import {TITLE as navaTitle} from './shared/jules.js'
import {readSoloNava,soloVegaVisited,readSoloBirds,readSoloCrayfish,readSoloFishing,readSoloMowing,
 readSoloForage,readSoloFiesta,readSoloWine,readSoloHarina,readSoloCordero} from './solo/missionStats.js'
import {TITLE as fairTitle,REWARD as fiestaReward,PRICE as fine} from './shared/fiesta.js'
import {TITLE as flourTitle,REWARD as flourReward} from './shared/harinaStory.js'
import {TITLE as huntTitle} from './shared/huntTutorial.js'
import {TITLE as poachingTitle} from './shared/poaching.js'
import {TITLE as ambushTitle} from './shared/ambush.js'
import {CRAYFISH_PRICE,LYNX_BAIT_LEVEL} from './shared/catalog.js'
import {TITLE as corderoTitle} from './shared/corderoStory.js'
import {TITLE as housingTitle,PRICE} from './shared/housing.js'
import {TITLE as sphinxTitle,PRICE as sphinxPrice} from './shared/sphinx.js'
import {TITLE as wineTitle,REWARD as wineReward} from './shared/wineInfo.js'
import {BIRDS_PER_HOUR} from './shared/birdSales.js'
import {HEN_PRICE} from './shared/henCare.js'
import {PEN_PRICE,PIG_PRICE,PIG_LIMIT} from './shared/pigCare.js'
import {furniture} from './shared/furniture.js'
import {canRepeatMission,priorMissions,MISSION_XP} from './shared/missionRules.js'

const amount=n=>n.toLocaleString('es-ES',{useGrouping:'always'})
const atAxel='Si llevas pájaros y te queda cupo de venta, Axel te los compra primero.'
const hunter='Huertas · Frente al cuartel'
const tree='Árbol de Axel · Parque de Angelón (18)'
const pond='Charca del parque de Angelón (18)'
const investor='Patio de Mayor 31'
const firstJobs='Cuenta para «'+wineTitle+'»'
const hunting='Cuenta para «'+huntTitle+'».'

// El orden de lectura de la guía no determina los requisitos de una misión.
export const missionGuide={
 mowing:{
  name:'La primera siega',place:'Campo de fútbol (16)',local:readSoloMowing,drive:true,
  task:'Habla con el alguacil junto a la charca y corta el césped del campo.',
  reward:'6 monedas por siega',unlock:firstJobs+' y «'+huntTitle+'».',solo:firstJobs+'.'
 },
 forage:{
  name:'Cuatro alpacas',place:'Cuadras de caballos (21)',local:readSoloForage,drive:true,
  task:'El Caballista te da 10 minutos para recoger la mini en el Calvario y traer la paja de la era frente al Bar Nuevo.',
  reward:10,unlock:firstJobs+' y «'+huntTitle+'».',solo:firstJobs+'.'
 },
 fiesta:{
  name:fairTitle,place:'Casetas del ferial (17)',local:readSoloFiesta,drive:true,
  task:'Recoge a los tres músicos en la Venta Bonanza (24) y vuelve con Fabio en 10 minutos. Si te detienen, no completas la entrega. Pagar '+fine+' monedas es opcional.',
  reward:fiestaReward,unlock:firstJobs+', «'+corderoTitle+'» y «'+huntTitle+'».',
  solo:firstJobs+' y «'+corderoTitle+'».'
 },
 housing:{
  name:housingTitle,place:investor,
  task:'Salta al patio del mural de la Virgen de Cortes, en el cruce de Mayor, Correos y Cubillico. Habla con el Inversor Misterioso.',
  unlock:'Rechazar gratis o reservar por '+PRICE+' monedas cuenta para «'+wineTitle+'» y «'+huntTitle+'». Solo la reserva abre «'+sphinxTitle+'» tras 24 horas reales.',
  again:'Puedes volver hasta reservar.'
 },
 wine:{
  name:wineTitle,place:'Calle Cubillico',local:readSoloWine,
  task:'Sube a la última casa de la izquierda y lleva una arroba de vino a Echato.',
  note:'La visita al Inversor cuenta aunque rechaces el piso.',
  reward:wineReward,unlock:'Abres para siempre el Bar Nuevo y sus mesas de juego. Al fondo está el tablón de ventas de jugadores. Habilitas «'+corderoTitle+'». '+hunting,
  solo:'Abres para siempre el Bar Nuevo en este navegador y habilitas «'+corderoTitle+'».'
 },
 cordero:{
  name:corderoTitle,place:'Pista polideportiva · Junto a la piscina',local:readSoloCordero,drive:true,
  task:'Busca a Fabio entre los árboles de la pista. Consigue la carne para la comida de San Antonio.',
  reward:'20 monedas por entrega o 10 si multan a Fabio',unlock:hunting,
  solo:'Puedes volver a ayudar a Fabio y mejorar tu tiempo.'
 },
 harina:{
  name:flourTitle,place:'Altar de la Purísima',local:readSoloHarina,drive:true,
  task:'El cura te presta su Cupra para traer harina de la parroquia de Povedilla. Las tres respuestas a la patrulla sirven.',
  reward:flourReward,unlock:'Recibes una bendición de 10 minutos que impide conducir y atacar. '+hunting,
  solo:'Recibes una bendición de 10 minutos que impide conducir y atacar.',
  again:'Puedes repetir al perder la bendición.'
 },
 hunt:{
  name:huntTitle,place:hunter,drive:true,
  task:'Acércate con las manos libres. El Cazador te presta la escopeta y te lleva a la Vega.',
  note:'Para el piso vale cualquier respuesta. La esfinge no hace falta.',
  unlock:'Puedes usar el Montero, recoger, transportar y vender caza legal y despiezar ciervos y jabalíes. Abres «'+poachingTitle+'».'
 },
 poaching:{
  name:poachingTitle,place:hunter,drive:true,
  task:'Vuelve sin presa en brazos y acompaña al Cazador para observar buitres y linces.',
  unlock:'Puedes recoger, transportar y vender esas dos especies al Cazador. Cada venta tiene un 30 % de riesgo de decomiso y multa de 200 monedas. Abres «'+ambushTitle+'».'
 },
 ambush:{
  name:ambushTitle,place:hunter,drive:true,
  task:'Vuelve sin presa en brazos. Aprende a cebar y espera en la torreta T1. El Cazador pone el cebo.',
  unlock:'Puedes comprar cebos de ciervo y jabalí por 15 monedas en ambas tiendas. Desde el nivel '+LYNX_BAIT_LEVEL+', fabrica un cebo de lince al día en la mesa de Axel con un gorrión y una perdiz enjaulados. En tu próxima visita, el Cazador te ofrece taxidermia.'
 },
 fishing:{
  name:fishingTitle,place:pond,local:readSoloFishing,drive:true,
  task:'El Inversor te lleva al Arquillo y te presta el equipo. Puedes ir sin reservar un piso.',
  unlock:'Pesca libre en el Arquillo, hidropedales para uno o dos, caña y cebos en las tiendas y venta de pescado entero. Abres «'+netTitle+'».',
  solo:'Desbloqueas el Arquillo, el hidropedal, el equipo de práctica gratuito y «'+netTitle+'».'
 },
 crayfish:{
  name:netTitle,place:pond,local:readSoloCrayfish,drive:true,
  task:'Lleva a Axel en el Ribera hacia el río por el desvío de Villanueva de la Fuente.',
  unlock:'Conservas tu captura. Abres el río, las cangrejeras, el hígado como cebo y la venta de cangrejos a '+CRAYFISH_PRICE+' monedas cada uno. Abres «'+birdTitle+'».',
  solo:'Conservas tu captura y desbloqueas el río, las cangrejeras, el cebo y «'+birdTitle+'».'
 },
 birds:{
  name:birdTitle,place:tree,local:readSoloBirds,
  task:'Axel te presta el material para tu primera captura y se queda el pájaro de la lección.',
  unlock:'Compra jaulas y cebo de liga en ambas tiendas. Captura en el parque y la Vega. Axel paga de 30 a 900 monedas por ave, hasta '+BIRDS_PER_HOUR+' cada 60 minutos. Puedes vender desde el inventario y comprar en el tablón del Bar Nuevo si ya tienes acceso al bar. Abres «'+woodTitle+'».',
  solo:'Practica en el parque con jaulas y cebo gratuitos y entrégale las capturas a Axel.'
 },
 wood:{
  name:woodTitle,place:tree,drive:true,
  task:'Lleva a Axel a la chopera de la Vega y fabrica un leñero. Puedes hacerlo sin huerta ni nivel mínimo.',
  note:atAxel,
  unlock:'Conservas el leñero y la mesa de trabajo para fabricar muebles. Puedes comprar el hacha o la motosierra en Súper M y el estanco y talar por libre. Con huerta propia se abre «'+henTitle+'».'
 },
 hens:{
  name:henTitle,place:tree,drive:true,condition:'garden',
  task:'Lleva a Axel a la Vega y practica los cuidados en un gallinero de prueba. Para la lección no necesitas gallinero ni nivel mínimo.',
  note:atAxel,
  unlock:'Puedes criar gallinas, vender huevos y obtener gallinaza. Para comprárselas a Axel por '+amount(HEN_PRICE)+' monedas cada una, coloca un gallinero en tu huerta. Se fabrica desde el nivel '+furniture.coop.level+' con '+furniture.coop.cost+' de leña.'
 },
 builder:{
  name:builderTitle,place:'Entrada de tu solar · Alto de la Bolea',condition:'plot',
  task:'Habla con el albañil en el círculo de luz. Su peón te enseñará a picar piedra en la cantera del camino de Alcaraz, antes del Horcajo.',
  unlock:'Abre el menú de tu casa en la entrada o dentro para construir, ampliar y amueblar. El pico se vende en Súper M y el estanco. El remolque guarda la piedra directamente en tu inventario, sin límite.'
 },
 nava:{
  name:navaTitle,place:'Explanada del 21 de Cubillico',local:readSoloNava,drive:true,condition:'knowsVega',
  task:'Baja por el callejón y busca a Jules junto a la valla. Te enseñará a cultivar cereal en la Nava.',
  reward:20,unlock:'Abres la Nava, la tienda y el tablón de Jules, los tractores y aperos y la compraventa de secano. Puedes tener dos parcelas. Con una ya puedes iniciar «'+pigTitle+'».',
  solo:'Puedes viajar a la Nava desde el camino del cementerio o la Vega y recorrer los secanos.'
 },
 pigs:{
  name:pigTitle,place:'Naves de Josua · Final de la Nava',condition:'field',
  task:'Entra a pie y practica las cuatro faenas con Josua. Para completar la misión, acepta un corral libre por '+amount(PEN_PRICE)+' monedas.',
  unlock:'Obtienes tu corral, puedes criar hasta '+PIG_LIMIT+' cerdos y conseguir purín para abonar. Cada cerdo se compra aparte por '+PIG_PRICE+' monedas.',
  again:'Si rechazas la oferta, puedes volver. Solo cuenta al comprar el corral.'
 },
 kart:{
  name:kartTitle,place:'El Cubillo · Taller García González',drive:true,
  task:'Ve desde la Vega o por la N-322 pasada la Venta Bonanza. Busca al mecánico en la nave blanca y azul y completa dos vueltas en 10 minutos.',
  unlock:'Recibes tu kart. Accedes al taller, las mejoras, el modo Circuito de contrarreloj y las carreras multijugador.'
 },
 sphinx:{
  name:sphinxTitle,place:investor,condition:'sphinxReady',drive:true,
  task:'Vuelve al patio del Inversor, lleva el Ribera granate a Súper M y sube la esfinge a su casa.',
  unlock:'Conservas tu reserva tanto si rechazas como si aportas '+amount(sphinxPrice)+' monedas para el ático. Las dos respuestas cuentan. No abre otra misión.',
  again:'Puedes repetir hasta pagar la aportación.'
 }
}

const conditions={
 plot:'Compra un solar de la Bolea en el tablón de Secretaría del Ayuntamiento.',
 garden:'Ten al menos una huerta de la Vega en propiedad.',
 field:'Ten al menos una parcela de secano en la Nava. Puedes comprarla tras «'+navaTitle+'».',
 knowsVega:'Visita la Vega por el camino del cementerio. No necesitas comprar tierra.',
 sphinxReady:'Reserva un piso por '+PRICE+' monedas en «'+housingTitle+'» y espera 24 horas reales desde el pago.'
}
const moment=new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeStyle:'short'})

export function guideRows({local=false,account,missions,access={}}={}){
 const entries=Object.entries(missionGuide).filter(([,m])=>!local||m.local)
 if(local){
  missions=Object.fromEntries(entries.map(([id,m])=>[id,m.local(account)]))
  access={knowsVega:soloVegaVisited(account)||missions.nava.runs>0}
 }
 const known=!!missions
 return entries.map(([id,m])=>{
  const stats=missions?.[id]??{runs:0,recent:[]}
  const done=stats.runs>0
  const required=priorMissions(id,local).map(kind=>({
   kind,name:missionGuide[kind].name,met:known?missions[kind]?.runs>0:null
  }))
  const condition=m.condition
  if(condition){
   let name=conditions[condition]
   if(id==='nava'&&!local)name+=' También cuenta tener huerta, haber hecho «'+woodTitle+'» o «'+huntTitle+'».'
   if(id==='sphinx'&&access.sphinxAt&&!access.sphinxReady&&!access.sphinxPaid){
    name+=' Disponible el '+moment.format(access.sphinxAt)+'.'
   }
   required.push({name,met:known?!!access[condition]:null})
  }
  const paid=(id==='housing'||id==='sphinx')&&
   ((id==='housing'?access.reserved:access.sphinxPaid)??!!stats.recent?.some(r=>r.paid))
  const repeatable=canRepeatMission(id)&&!paid
  const pending=required.some(r=>r.met===false)
  const state=!known?(m.local?'Ambos modos':'Solo Todos contra todos'):
   paid?(id==='housing'?'Piso reservado':'Pago confirmado'):
   done?(repeatable?'Completada · Repetible':'Completada'):pending?'Bloqueada':'Desbloqueada'
  const coins=typeof m.reward==='number'?m.reward+' monedas'+(canRepeatMission(id)?' por entrega':''):m.reward||'Sin premio en monedas'
  const prize=local?'Sin monedas ni experiencia.':coins+' · Hasta '+MISSION_XP+' XP la primera vez.'
  return {id,name:m.name,place:m.place,task:m.task,required,state,done,stats,paid,
   driving:!!m.drive,note:local?'':m.note,unlock:local?m.solo:m.unlock,prize,
   repeat:paid?'Encargo cerrado.':m.again||(repeatable?'Repetible.':m.local?'Una vez por modo.':'Una vez por cuenta.')}
 })
}
