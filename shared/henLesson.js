import {script,woodAside} from './woodLesson.js'
import {frontage,vegaEntry} from './vega.js'
import {COOP} from './coop.js'

export const TITLE='La cuenta de la vieja'
export const CHORE_MS=3500
// Claro junto a la primera valla, fuera de las huertas que se venden.
export const DEMO={x:frontage-4.5,y:0,z:vegaEntry.z+.4,yaw:0}
export const GOAL={x:DEMO.x,y:0,z:DEMO.z+COOP.gate+.99}
export const hasHenRequirements=p=>!!(p.woodDone&&p.vegaOwned?.length)
export const canLearn=p=>hasHenRequirements(p)&&!p.hensDone
export const scenes={
 intro:script([
  ['Axel','¡Chis, chis! A ver, tú que ya tienes huerta. ¿Cuántos bolsillos me cuentas en el chaleco?'],
  ['Tú','Cuatro. ¿Me vas a vender el chaleco?'],
  ['Axel','Ayer metí un huevo en cada uno. Luego me abracé al tronco pa subir aquí. ¿Cuántos saqué?'],
  ['Tú','¿Cuatro?'],
  ['Axel','Dos. Los otros dos los sacó mi padre con un estropajo.'],
  ['Axel','Anda, llévame a la Vega en el Ribera. Te voy a enseñar a criar gallinas.']
 ]),
 lesson:script([
  ['Axel','Mira, este gallinero es de prueba. Te dejo cuatro gallinas y el pienso pa que aprendas.'],
  ['Tú','¿Y yo puedo poner uno así en mi huerta?'],
  ['Axel','Claro. Al nivel doce, en la mesa de trabajo. Te hacen falta cuarenta maderas.'],
  ['Axel','Aquí fuera escarban, ahí dentro ponen. La colorá se mete la primera y luego ni pone ni deja poner.'],
  ['Axel','Echa el pienso en el comedero. Una ración al día por gallina. A dos monedas en Súper M o el estanco.']
 ]),
 water:script([
  ['Axel','¿Ves la colorá? ¡Mírale las patas! Con lo bien que tiene la tierra y va y se lava en el bebedero.'],
  ['Axel','Ponles agua limpia. Es gratis. El día que falte agua o pienso, ni huevos ni gallinaza.'],
  ['Axel','Y ven a diario, que si las dejas cuatro días enteros seguidos sin cuidar se te mueren.']
 ]),
 eggs:script([
  ['Axel','¡Ya están los cuatro! A huevo por gallina al día. Entra y recógelos del nido, despacico.'],
  ['Tú','¿En el bolsillo?'],
  ['Axel','¡En la cesta, hombre! En las tiendas te dan de cinco a diez monedas por cada uno.']
 ]),
 made:script([
  ['Tú','Oye, y lo que van dejando por ahí… ¿también lo echo a la cesta?'],
  ['Axel','¡Eso es gallinaza! Se te guarda sola pa abonar en la Nava. Cada gallina da pa dos décimas de hectárea al día.'],
  ['Tú','Así que con veinte gallinas…'],
  ['Axel','¡Cuatro hectáreas! Y veinte son las que caben aquí. Ahora llévame al parque, que lo de hoy era de prueba.']
 ]),
 outro:script([
  ['Tú','A ver si me entero. Yo te vendo los pájaros…'],
  ['Axel','Y yo te vendo las gallinas. A mil monedas cada una. Pon tu gallinero y ven a verme aquí, al árbol.'],
  ['Tú','¿Y los cuatro huevos de la prueba?'],
  ['Axel','Los he traído en la cesta. Cuéntalos.'],
  ['Tú','Uno, dos, tres… Axel, ¿qué te chorrea del bolsillo?'],
  ['Axel','…El cuarto.']
 ])
}
export const filmMs=phase=>phase==='task'?CHORE_MS:Math.round((scenes[phase]?.at(-1)?.[1]??0)*1000)
const road={
 travel:script([
  ['Axel','Tira por Huertas y tuerce a la derecha antes del cementerio.'],
  ['Tú','¿Llegaste a hacerle el leñero a tu padre?'],
  ['Axel','Le enseñé el tuyo. Dice que ese le vale.'],
  ['Tú','¡Ni se te ocurra!']
 ]),
 drive:script([
  ['Axel','¡Aquí mismo, a la izquierda! Deja el coche en el camino.']
 ]),
 return:script([
  ['Axel','Una vez le puse un huevo de madera a la colorá pa que supiera dónde poner.'],
  ['Tú','¿Y aprendió?'],
  ['Axel','Ella sí. Mi padre, cuando fue a hacerse una tortilla, casi rompe el plato.']
 ]),
 home:script([
  ['Axel','Déjame junto al parque, donde cogimos el Ribera. Y despacico en los baches, que llevo la cesta.']
 ])
}
export const henAside=(m,now,p)=>woodAside(m,now,p,road)
