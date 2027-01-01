import {tools,crops,ready,needed,dayAt,waterUntil,advanceFarm} from './shared/farming.js'
import {aimedCell,gestureMs} from './shared/vegaAim.js'
import {plotLimit} from './shared/vega.js'
import {furniture,furnitureAt,ARMORY_KG,SHED_KG} from './shared/woodStore.js'
import {axeOffer,chainsawOffer} from './shared/farmStock.js'
import {HITS_PER_TREE} from './shared/poplar.js'
import {woodRate} from './shared/woodSale.js'
import {furniturePrice} from './shared/furniture.js'
import {truckCapacity} from './shared/woodTruck.js'
import {rentGuide} from './fieldGuide.js'

const icons={hoe:'⛏️',shovel:'🪏',sickle:'🌾',can:'💧',beans:'🫘',lettuce:'🥬',cucumber:'🥒',potato:'🥔',zucchini:'🌿',tomato:'🍅',melon:'🍈',watermelon:'🍉'}

const pad=n=>String(n).padStart(2,'0')
const time=ms=>{
 const seconds=Math.ceil(ms/1000)
 return pad(Math.floor(seconds/60))+':'+pad(seconds%60)
}
export function manual(){
 return `<article class="vgManual" tabindex="0">
 <h3>De la plaza al río</h3>
 <p>En la bajada al cementerio toma el ramal derecho de Huertas. Desde Robledo, las huertas V01 a V20 quedan a la izquierda, junto al río. Desde el otro extremo puedes viajar a El Cubillo. En la entrada de Robledo puedes volver al pueblo o ir a la Nava si ya la has desbloqueado.</p>
 <p>En Todos contra todos, <b>estás a salvo de otros jugadores dentro de una parcela tuya o que llevas a rento</b>. Los visitantes pueden cruzar la cancela a pie, pero siguen expuestos. Los disparos no dañan los cultivos. Mientras haya rento, solo el inquilino puede trabajar las casillas y manejar las regueras.</p>
 <p>Busca los carteles de <b>Senda alta</b> a la derecha del camino. Sigue las marcas blancas y amarillas a pie, en coche o en Vespino. Arriba puedes salir de la pista, conducir entre las carrascas y bajar por otra senda.</p>
 ${rentGuide('vega')}
 <h3>Leña y remolque</h3>
 <p>Axel te presta su hacha en <b>Más madera</b>. Cuando termines la misión, puedes comprar un <b>hacha</b> por ${axeOffer.price} monedas o una <b>motosierra</b> por ${chainsawOffer.price} en Súper M o el estanco, en <b>Huerta → Herramientas</b>. Puedes comprar la motosierra directamente, incluso sin huerta.</p>
 <p>La primera herramienta se equipa sola. Si tienes las dos, elige una en <b>Inventario → Suministros</b>. Queda equipada hasta que la cambies.</p>
 <p>Puedes entrar en las cuatro choperas con el coche y el remolque. Aparca entre las filas y baja para talar. Los chopos entre huertas dan <b>${HITS_PER_TREE} troncos</b> cada uno. Los árboles de las sendas dan <b>de 5 a ${HITS_PER_TREE}</b> según su tamaño. Acércate a pie y mira al tronco para ver cuánta leña queda.</p>
 <p>Con el hacha, pulsa <b>Cortar leña</b> una vez por golpe. Cada golpe da un tronco y los cortes se conservan. Con la motosierra, pulsa <b>Talar</b> para llevarte toda la leña que quede. Necesitas <b>1 kg libre</b> en la mochila por tronco.</p>
 <p>El árbol empieza a crecer de nuevo cuando cae. Del tocón salen brotes a las 6 horas. A las 12 horas verás un árbol joven y a las 18 uno mediano. A las <b>24 horas</b> vuelve a tener su tamaño original y puedes talarlo otra vez.</p>
 <p>El <b>alguacil</b> compra leña a <b>${woodRate}</b>. Busca su porche de ladrillo en la calle Bolea, cerca de Milagros, donde suele aparcar el coche rojo. Habla con él en la cancela y elige cuántos troncos de la mochila quieres vender o entrégale toda la carga del remolque.</p>
 <p>Pídele el <b>4×4 con remolque</b>. Admite ${truckCapacity} troncos. A pie, junto al carro, pulsa <b>Mover leña</b>. Si te atascas, frena y pulsa <b>Restablecer 4×4</b> (K). Mantendrás la carga. Para venderla, lleva el carro de vuelta al alguacil.</p>
 <h3>Construir y amueblar</h3>
 <p>En el inventario abre la <b>Mesa de trabajo</b> de Axel (T). En su lección puedes fabricar tu primer leñero a cualquier nivel. El <b>cobertizo</b> también está disponible desde que tienes la mesa. Cuesta ${furniture.shed.cost} de leña, ocupa 3 × 6 casillas y guarda hasta ${SHED_KG} kg entre leña, semillas, cosecha, capturas y suministros.</p>
 <p>Desde el <b>nivel ${furniture.rack.level}</b> puedes fabricar más leñeros por ${furniture.rack.cost} de leña cada uno. Ocupan una casilla y admiten toda la leña que quieras.</p>
 <p>Las armas y la munición solo se guardan en el <b>armero</b>. Se fabrica desde el nivel ${furniture.armory.level}, cuesta ${furniture.armory.cost} de leña, ocupa una casilla y admite hasta ${ARMORY_KG} kg. Búscalo en el plano por el candado. Si tenías munición en el cobertizo, puedes sacarla y llevarla al armero.</p>
 <p>En el <b>nivel ${furniture.cabin.level}</b> se desbloquea la <b>cabaña</b> de madera. Necesitas ${furniture.cabin.cost} de leña y ${furniture.cabin.cols} × ${furniture.cabin.rows} casillas libres. La flecha del plano señala la puerta. Entra y sal a pie por esa puerta.</p>
 <p>En el <b>nivel ${furniture.bed.level}</b> puedes fabricar una cama de pino por ${furniture.bed.cost} de leña y un sofá por ${furniture.sofa.cost}. La cama, el sofá, la mesa, la estantería y la vitrina se pueden colocar en la cabaña o en tu casa de la Bolea. Visita el solar, completa la lección del albañil y pulsa <b>Mi casa → Decorar y visitar</b>.</p>
 <p><b>Mercadillo de Mayor, 8.</b> Bajo el toldo azul puedes comprar cualquier mueble sin mesa ni nivel. El Mueblista cobra el triple de lo que paga el alguacil por la madera. El gallinero vale ${furniturePrice('coop')} monedas. Compara los anuncios de vecinos o hazles una oferta. Si aún no tienes mesa, abre <b>Inventario → Mis muebles</b> para colocarlos. Para vender, elige una pieza guardada y pulsa <b>Poner en venta</b>. Responde a las ofertas en <b>Mis ventas</b>.</p>
 <p><b>Decorar cabaña.</b> Elige uno de los seis escudos de pared para colgar una cabeza. Para los seis huecos del suelo, puedes comprar muebles a cualquier nivel o fabricarlos desde el nivel ${furniture.table.level}. Una estantería (${furniture.shelf.cost} de leña) admite una pieza de caza menor. La mesa rústica (${furniture.table.cost}) y la vitrina (${furniture.showcase.cost}) admiten cualquier figura en peana. Puedes mover cada mueble con su trofeo o devolver la pieza a <b>Mis trofeos</b>.</p>
 <p>En la mesa pulsa <b>Colocar</b> o entra en <b>Mis huertas</b> desde cualquier lugar a pie. Elige la huerta y toca una casilla del plano. El mueble ocupa desde esa esquina hacia la derecha y hacia abajo. Puedes ampliar el plano, ajustar con las flechas y pulsar <b>Girar</b> (R) para orientar cualquier mueble en pasos de 90°. Confirma cuando la zona marcada esté libre.</p>
 <p>Toca un mueble colocado y elige <b>Mover o girar</b>. Se conserva todo lo que contiene. Para guardarlo en el inventario y poder colocarlo en otra huerta, primero vacíalo.</p>
 <p>Solo tú puedes abrir tus almacenes. Guarda los aperos y acércate al leñero, al armero o al cobertizo para <b>Abrir</b> (E). Elige <b>Guardar</b> o <b>Sacar</b> y la cantidad.</p>
 <h3>Expositor de pájaros</h3>
 <p>Tras <b>Más vale pájaro en mano</b> con Axel, compra jaulas y cebo de liga en las tiendas. En un claro de la Vega, coloca un palo a pie. Cada palo gasta una porción y reserva una de tus tres posibles jaulas. Cuando pique un pájaro, al cabo de 20 a 60 segundos, pulsa <b>Guardar en jaula</b> o <b>Soltar</b>. Si mueres, conservas las aves enjauladas. Axel compra hasta nueve por hora en el parque de Angelón.</p>
 <p>Desde el <b>nivel ${furniture.aviary.level}</b>, usa ${furniture.aviary.cost} de leña en la mesa de Axel. Coloca el tejadillo en una casilla y elige su orientación con <b>Girar</b> (R). Tiene tres jaulas. Quien se acerque podrá ver y oír cantar a tus pájaros.</p>
 <p>Acércate y pulsa <b>Abrir</b> (E). Con <b>Exponer</b> dejas un pájaro y liberas tu jaula de mano. Con <b>Recuperar</b> vuelve a una jaula libre, sin cambiar de valor. Cada palo de liga reserva una jaula. Solo tú puedes trasladar las aves. Puedes mover el expositor lleno, pero debes vaciarlo antes de guardarlo.</p>
 <h3>Gallinas en la huerta</h3>
 <p>En el <b>nivel ${furniture.coop.level}</b> puedes fabricar un <b>gallinero</b> con ${furniture.coop.cost} de leña. Ocupa ${furniture.coop.cols} × ${furniture.coop.rows} casillas. Para usarlo, completa <b>La cuenta de la vieja</b> con Axel. Te espera en su árbol tras Más madera si tienes huerta. La práctica incluye gallinero y pienso.</p>
 <p>Axel te vende hasta 20 gallinas por gallinero a 1.000 monedas cada una. En Súper M o el estanco, abre <b>Huerta → Gallinas</b> para comprar pienso y vender huevos.</p>
 <p>Entra por la cancela que marca la flecha. Cada día echa una ración por gallina en el comedero de la izquierda (2 monedas) y renueva el agua a la derecha (gratis). Pulsa <b>E</b> o toca cada acción. Entra en la caseta y recoge los huevos del nido.</p>
 <p>Con ambos cuidados, cada gallina pone un huevo de 5 a 10 monedas y te da gallinaza para 0,2 ha en la Nava. Si te falta un cuidado, ese día no produce. Tras cuatro días completos seguidos sin atenderla muere. Puedes mover el gallinero con gallinas y huevos. Para guardarlo tiene que estar vacío.</p>
 <h3>Caza en la Vega</h3>
 <p>Puedes disparar desde el principio. Para recoger, despiezar, cargar y vender caza legal, completa <b>Doce puntas</b> en la casa frente al cuartel, en la esquina de Huertas con Correos y Federico García Lorca. Puedes completar esta misión una sola vez por cuenta, tras los siete encargos previos de Todos contra todos. Con el Inversor cuenta cualquier respuesta.</p>
 <p><b>Esperas en las torretas T1–T5.</b> Busca las casetas de madera en la Senda alta. Sube a pie por la escalera y dispara por una ventana. Las paredes y el tejado frenan las balas.</p>
 <p>Tras <b>Ni un tiro más</b>, vuelve al portal del Cazador para empezar <b>A la espera</b>. Pulsa <b>Poner</b> en la bolsa de manzanas que te presta y espera un minuto en la T1. Al regresar se desbloquean los cebos en Súper M y el estanco.</p>
 <p>El maíz para jabalíes y las manzanas para ciervos cuestan <b>15 monedas</b> por cebo. En un claro de la Vega, a pie, abre <b>Inventario → Poner</b>. Cada cebo atrae una pieza adicional en <b>1–2 minutos</b>. La brújula indica el rumbo y el tiempo. Puedes tener una espera activa.</p>
 <p>En piezas normales, el cebo mejora tus opciones de conseguir un animal grande con buen trofeo. Para mejorarlas aún más, sube a una torreta a <b>80 m o menos</b> antes de que el animal empiece a acercarse. Deja el cebo a unos 20 m de la ventana para tenerlo a la vista.</p>
 <p><b>Ejemplares especiales.</b> Cada cebo de manzanas o maíz tiene un <b>10 %</b> de probabilidad de atraer uno, con o sin torreta. Verás un ciervo de <b>24 puntas</b> o un jabalí con <b>colmillos de talla 8</b>. Los dos son más grandes de lo habitual. Enteros e intactos valen <b>1.000 monedas</b> antes del reparto del coto.</p>
 <p><b>Taxidermia.</b> Tras las tres salidas con el Cazador, habla con él en Huertas. Lleva una presa entera en brazos o elige una de caza menor en la mochila. Puedes venderla o pagar 5 monedas más el 10 % de su valor por una cabeza o el 15 % por una figura entera. Ciervo y jabalí van a la pared. El lince admite los dos montajes. El resto va en peana. Conserva los encargos en <b>Mis trofeos</b> hasta tener cabaña.</p>
 <p><b>Reclamo de lince.</b> Completa <b>A la espera</b> y alcanza el <b>nivel 15</b>. Con un gorrión y una perdiz enjaulados, fabrica el cebo en la mesa de Axel. Conservas las dos aves. Puedes poner un reclamo al día. Si se agota tu cupo o el de la Vega, pulsa <b>Poner</b> para ver cuándo puedes volver a intentarlo, en hora de Madrid. El cebo sigue en tu mochila.</p>
 <p>Acércate despacio. El ruido espanta a los animales. Los ciervos saltan las vallas y los jabalíes pasan por debajo. Un tiro en la cabeza conserva el valor de la pieza. Una pieza sin recoger dura hasta <b>cinco minutos</b>. Si la dejas más de <b>90 segundos</b>, pueden bajar dos o tres buitres. El primer picotazo la estropea y al poco desaparece. Al disparar espantas a toda la bandada.</p>
 <p><b>Coto de caza.</b> Si un ciervo o un jabalí cae en una huerta ajena, quien era dueño en ese momento cobra el <b>30 % de cada venta</b>, redondeado a la moneda más cercana. El reparto se mantiene aunque muevas la pieza o cambie de manos la huerta. Al vender la pieza entera o por lotes ves lo que te queda. Si cayó en tu huerta, en una sin dueño o en el camino, cobras todo.</p>
 <p>Si la huerta era tuya cuando cayó el animal, cobras tu parte aunque estés desconectado. Al entrar al servidor verás cuánto has cobrado desde el último aviso.</p>
 <p>Usa <b>Recoger</b> para llevar la pieza en brazos. Junto a un turismo vacío o a tu Vespino, podrás cargarla o descargarla (E). Para soltarla pulsa H. Para trocear un ciervo o un jabalí, pulsa <b>Despiece</b> (R) y quédate quieto hasta guardar la carne, la piel y los colmillos o cuernas que tenga. En móvil usa los botones en pantalla.</p>
 <p>Solo el <b>Cazador</b> compra ciervos y jabalíes enteros. Llévaselos en brazos a su puerta. Los normales valen entre <b>20 y 200 monedas</b>. En <b>Súper M y el estanco</b> puedes vender el despiece. Si mueres, los lotes caen al suelo con los demás objetos de la mochila.</p>
 <p><b>Caza menor.</b> Perdices, palomas torcaces y conejos van enteros a la mochila con <b>Guardar en la mochila</b> (E). Cada pieza ocupa su peso y vale de <b>10 a 30 monedas</b>. Apunta a la cabeza para conservarla intacta. Véndelas sin límite en las dos tiendas o con las manos libres en casa del Cazador (R).</p>
 <p><b>Caza ilegal.</b> Tras Doce puntas, vuelve a la misma puerta y completa <b>Ni un tiro más</b>. Hasta que regreses con el Cazador puedes abatir buitres y linces, pero no recogerlos, descargarlos ni venderlos. Solo el Cazador acepta buitres y linces. Valen hasta <b>400 y 600 monedas</b>, respectivamente. No se pueden despiezar. Al intentar venderlos hay un <b>30 %</b> de probabilidades de que los guardias se queden la pieza y te multen con <b>200 monedas</b>, aunque te quedes en números rojos.</p>
 <p>Entre los tres compradores puedes vender <b>hasta tres animales distintos en 60 minutos</b> contando ciervos, jabalíes, buitres y linces. Cada animal deja de contar una hora después de la primera venta, aunque vendas más lotes suyos mientras tanto. Si llegas al límite, conservas lo que no has podido vender y puedes seguir cazando.</p>
 <p>En el <b>Montero</b> caben tres piezas. Es irrompible y vuelve a casa del Cazador tras media hora sin uso. Si está en uso, acércate a su aparcamiento para saber por dónde anda. El Cazador consigue otro si hace falta en cualquiera de sus tres encargos. En los demás vehículos cabe una pieza. Otros jugadores pueden llevarse tu coche y los cazadores pueden descargarlo. Del Vespino solo puede quitarte la pieza el cazador que te mató, con la moto parada. Al volver a subirte queda protegida.</p>
 <h3>Comprar y vender huertas</h3>
 <p>En <b>Todos contra todos</b> puedes tener hasta <b>${plotLimit} huertas en propiedad</b>, además de las que alquiles. Entra en el despacho de la derecha del Ayuntamiento y abre el tablón del fondo. Elige en el plano una huerta libre o en venta y confirma el precio. Las choperas quedan fuera de la venta.</p>
 <p>Elige una huerta tuya y pulsa <b>Poner en venta</b>. Escribe el precio en monedas enteras, desde <b>1 moneda</b>, y pulsa <b>Publicar anuncio</b>. Puedes cambiar el precio o retirar el anuncio en el mismo tablón. Hasta que alguien la compre, sigue siendo tuya y cuenta para el límite.</p>
 <p>Al venderla, cobras automáticamente aunque estés desconectado. El comprador recibe la tierra labrada, los cultivos y las regueras. Si hay una compuerta abierta, se cierra. Cada uno conserva sus aperos, semillas y frutos recogidos.</p>
 <p>Compra los aperos y semillas en la sección <b>Huerta</b> de Súper M o el Estanco. En la bajada al cementerio sigue el ramal derecho de Huertas y pulsa <b>Ir a la Vega</b>.</p>
 <h3>Tu Vespino de los años 70</h3>
 <p>Cuando compras tu primera huerta te regalan un Vespino rojo, azul o negro. Solo hay uno por cuenta y te lo quedas aunque vendas todas tus huertas. Solo tú puedes conducirlo y no se rompe.</p>
 <p>Busca la <b>P</b> en el mapa, acércate a pie y pulsa <b>Recoger mi Vespino</b>. Puedes recuperarlo en cualquiera de los once aparcamientos, aunque lo dejaras lejos o te desconectaras.</p>
 <ul><li>Huertas, frente al cuartel.</li><li>Mayor con Zapateros, en la placeta de tierra.</li><li>N-322, junto a la farmacia.</li><li>N-322, debajo del parque de la biblioteca.</li></ul>
 <p>Fuera de Robledo hay aparcamientos en los dos extremos del camino de la Vega y de la Nava. En El Cubillo los encontrarás junto al acceso de la Vega y en las dos salidas de la N-322.</p>
 <p>En el desvío puedes viajar a pie, en moto o con un coche del pueblo. Desde la entrada puedes ir a tu cancela. Para volver con el vehículo, conduce hasta el cartel de Robledo o tu puerta y elige <b>Volver a Robledo</b>. Dentro de la huerta se trabaja a pie.</p>
 <h3>Una casilla cada vez</h3>
 <p>Al cruzar tu cancela, pulsa <b>Sacar aperos</b> con E, el botón de interacción del mando o la pantalla táctil. Mira al suelo. El contorno marca la casilla que vas a trabajar. Acércate a cada mata a pie. Elige un útil con <b>1 a 7</b>, la rueda o los botones de pantalla. Usa <b>E</b>, clic o el botón de acción. Cambia de semilla con <b>R</b> o pulsando su nombre. Con mando usa los botones de cambio de arma, recarga para las semillas y el gatillo para trabajar.</p>
 <p>Pulsa <b>H</b>, el control de guardar el arma o la cruz para guardar los aperos. Para volver a sacarlos usa la interacción dentro de tu huerta. Desde la pausa puedes consultar este manual en <b>Huertas</b>.</p>
 <div class="vgTools">${Object.entries(tools).map(([id,t])=>`<div><b>${icons[id]} ${t.name} · ${t.price}</b><br>${t.info}</div>`).join('')}</div>
 <p>Labra, elige una semilla y siembra. Riega ese mismo día. Cada medianoche en la España peninsular las matas regadas avanzan un día. Sin agua no avanzan y tras tres días completos seguidos sin riego se pierden. La lluvia del juego no sustituye al riego. Usa la azada para limpiar una mata seca.</p>
 <p>Apunta a una mata para ver su progreso y si está lista para cosechar. Sigue regándola si vas a tardar en recogerla. Usa la hoz casilla a casilla y vende los frutos en cualquiera de las dos tiendas. El porcentaje de rento solo se descuenta de los frutos cultivados en esa parcela.</p>
 <p>Para liberar una casilla antes de tiempo, usa la <b>hoz</b> y pulsa <b>Arrancar</b>. Confirma sobre la misma mata o aparta la mira para cancelar. Pierdes la planta y sus próximos cortes, sin recibir frutos ni recuperar la semilla. La casilla queda libre para volver a labrar.</p>
 <h3>Calendario y precios en monedas</h3>
 <div class="vgTable"><table><thead><tr><th>Cultivo</th><th>Semilla</th><th>Días</th><th>Cortes</th><th>Rebrote</th><th>Frutos / corte</th><th>Venta / ud.</th><th>Total</th></tr></thead><tbody>
 ${Object.entries(crops).map(([id,t])=>`<tr><td>${icons[id]} ${t.name}</td><td>${t.price}</td><td>${t.days}</td><td>${t.harvests}</td><td>${t.regrow?t.regrow+' días':'—'}</td><td>${t.yield}</td><td>${t.sell}</td><td>${t.sell*t.yield*t.harvests}</td></tr>`).join('')}</tbody></table></div>
 <p>El total es la venta de todas las cosechas de una semilla. Cada rebrote necesita los días de riego indicados.</p>
 <h3>Cómo hacer una reguera</h3>
 <p>Con la pala cava una línea desde la primera columna junto al río. Puede doblar en ángulo recto. Deja espacio entre canales, sin bifurcaciones ni circuitos cerrados. No puedes plantar en el cauce. Con <b>Tapar</b> recuperas cada casilla.</p>
 <p>Selecciona la <b>compuerta</b> y usa la boca que toca el río para abrirla o cerrarla. Cada 30 segundos avanza una casilla y riega las matas pegadas a sus lados, sin diagonales. Una reguera de 30 casillas tarda 15 minutos. El agua avanza aunque te vayas y se cierra al final. Puedes cerrarla antes a mano, se conserva lo ya regado.</p>
 <p>Solo puedes abrir una reguera a la vez entre todas tus huertas. Hay tres turnos compartidos. Si están ocupados puedes regar a mano. Para cultivar y gestionar rentos, juega en Todos contra todos.</p>
 </article>`
}

function describe(cell,today){
 if(!cell)return 'Tierra sin labrar'
 if(cell.type==='soil')return 'Lista para sembrar'
 if(cell.type==='ditch')return 'Reguera'
 if(cell.type==='dry')return 'Mata seca · Usa la azada'
 const spec=crops[cell.crop]
 return spec.name+' · '+(ready(cell)?'Lista para cosechar':cell.growth+'/'+needed(cell)+' días')+
  (spec.harvests>1?' · Corte '+(cell.harvests+1)+'/'+spec.harvests:'')+
  (cell.watered===today?' · Regada hoy':' · Necesita agua')
}

// El jugador sigue en movimiento. Solo los útiles y la lectura de la
// casilla ocupan el HUD. La malla, los cultivos y las manos están en la escena.
const actions={
 till:['Labrar','M4 20 17 4M11 4Q17 5 21 10L18 14 12 9','hoe'],
 sow:['Sembrar','M12 21V10C12 6 8 4 3 4Q3 12 12 12M12 15Q12 7 21 7 21 15 12 15M5 21H19'],
 water:['Regar','M7 10H19V20H7ZM7 13 2 7 3 6 7 9M9 10V7a4 4 0 0 1 8 0v3M19 11q6 3 0 6','can'],
 harvest:['Cosechar','M4 21 12 13M10 15C21 19 25 4 13 2Q20 9 10 12ZM9 13 12 16','sickle'],
 dig:['Cavar','M18 7 21 4 18 1 15 4 16 6ZM17 6 9 14M3 16 8 11 13 16 8 21 3 21Z','shovel'],
 fill:['Tapar','M2 19H22L15 12 11 14 8 11ZM12 3V10M9 7 12 10 15 7','shovel'],
 open:['Compuerta','M4 2V13M20 2V13M4 5H20V11H4ZM2 17Q5 14 9 17T16 17T22 17M2 21Q5 18 9 21T16 21T22 21']
}
const tasks=Object.keys(actions),seeds=Object.keys(crops)
const immature=cell=>cell?.type==='crop'&&!ready(cell)
const setText=(el,str)=>{if(el.textContent!==str)el.textContent=str}
export function fieldView(p,plot,data,{request,now,changed,zone,hands,touch,stop,label}){
 let {farm,inventory,active}=data
 const plotLabel=plot.id+(data.rent?' · Rento '+data.rent.percent+' %':'')
 let action='till',crop=seeds.find(key=>inventory.seeds[key])||seeds[0]
 let index=null,busy=false,gesture,removal,noticeUntil=0,nextTick=0
 const root=document.createElement('div')
 root.id='vgWork'
 root.innerHTML=`<div class="vgSpot"><div></div><small></small></div>
 <div class="vgBelt">
 <div class="vgSeed"><button data-seed>Semillas</button><span></span></div>
 <div class="vgSlots">${tasks.map((key,i)=>`<button data-task="${key}" aria-label="${actions[key][0]}" title="${actions[key][0]}">
 <svg viewBox="0 0 24 24"><path d="${actions[key][1]}"/></svg><i>${i+1}</i></button>`).join('')}
 <button data-stow aria-label="Guardar aperos" title="Guardar aperos">✕<i>H</i></button></div>
 <button data-use></button></div><div class="vgDot"></div>`
 document.getElementById('hud').append(root)
 document.body.classList.add('vgWorking')
 const el=s=>root.querySelector(s),info=el('.vgSpot div'),hint=el('.vgSpot small')
 const use=el('[data-use]'),seed=el('[data-seed]'),flow=el('.vgSeed span')
 const buttons=Array.from(root.querySelectorAll('[data-task]'))
 function notice(text,err=false){
  noticeUntil=performance.now()+(err?3000:1450)
  hint.classList.toggle('vgProblem',err)
  setText(hint,text)
 }
 function pick(key){
  removal=null
  action=key
  for(const b of buttons){
   const task=b.dataset.task,tool=actions[task][2]
   b.setAttribute('aria-pressed',String(task===key))
   b.classList.toggle('vgMissing',!!tool&&!inventory.tools[tool])
  }
  seed.hidden=action!=='sow'
  noticeUntil=0
 }
 const next=(items,key,step)=>items[(items.indexOf(key)+items.length+step)%items.length]
 function changeSeed(){
  if(action==='sow')crop=next(seeds,crop,1)
  pick('sow')
 }
 function cycle(step){pick(next(tasks,action,step))}
 for(const b of buttons)b.onclick=()=>pick(b.dataset.task)
 seed.onclick=changeSeed
 el('[data-stow]').onclick=stop
 const jobAt=i=>action==='open'&&farm.water?.path[0]===i?'close':action
 function confirming(i,frame){
  return removal?.index===i&&removal.rev===farm.rev&&frame-removal.start<6000
 }
 async function work(){
  if(busy||gesture)return
  const i=aimedCell(p,plot)
  if(i==null)return notice('Acércate y mira hacia el suelo.',true)
  if(furnitureAt(plot,farm,i))return notice('Guarda los aperos para abrir el mueble.',true)
  const job=jobAt(i),tool=actions[action][2],before=farm.cells[i]
  if(tool&&!inventory.tools[tool])return notice('Compra '+tools[tool].name.toLowerCase()+' en las tiendas por '+tools[tool].price+' monedas.',true)
  if(job==='sow'&&!inventory.seeds[crop])return notice('Sin semillas de '+crops[crop].name.toLowerCase()+'. Elige otra o compra en el pueblo.',true)
  const start=performance.now(),uproot=job==='harvest'&&immature(before)
  if(uproot){
   if(!confirming(i,start)){
    removal={index:i,rev:farm.rev,start}
    noticeUntil=0
    return
   }
   // Un doble clic involuntario no debe arrancar una mata.
   if(start-removal.start<350)return
  }
  removal=null
  const move={job,i,start,duration:gestureMs(job)}
  busy=true
  gesture=move
  try{
   const r=await request({type:'field',plot:plot.id,action:uproot?'uproot':job,index:i,crop,rev:farm.rev})
   if(!root.isConnected)return
   if(!r.error){
    const delay=move.start+move.duration*.55-performance.now()
    if(delay>0)await new Promise(resolve=>setTimeout(resolve,delay))
    if(!root.isConnected)return
    zone.impact(plot,i,job)
   }else gesture=null
   if(r.farm)farm=r.farm
   else if(r.rev!=null){
    if(r.cell)farm.cells[i]=r.cell
    else delete farm.cells[i]
    farm.rev=r.rev
   }
   if(r.inventory){
    inventory=r.inventory;active=r.active
    changed(farm);nextTick=0
   }
   if(r.error)return notice(r.error,true)
   notice(uproot?'Mata arrancada · Casilla libre':job==='harvest'?'Has recogido '+crops[before.crop].name.toLowerCase()+' × '+crops[before.crop].yield:
    ({open:'Agua en marcha · 30 s por casilla',close:'Reguera cerrada',till:'Tierra labrada',sow:'Semilla plantada · Riega hoy',water:'Regada por hoy',dig:'Reguera excavada',fill:'Cauce tapado'})[job])
  }catch{notice('No se pudo confirmar. Guarda los aperos y revisa la huerta.',true)}
  finally{busy=false}
 }
 use.onclick=work
 pick(action)
 function update(enabled){
  const t=now(),frame=performance.now()
  if(t>=nextTick){
   nextTick=t+1000
   if((farm.water||dayAt(t)!==farm.day)&&advanceFarm(plot,farm,t))changed(farm)
   setText(flow,farm.water?'Riego '+farm.water.cursor+'/'+farm.water.path.length+' · '+time(Math.max(0,waterUntil(farm)-t)):
    active?.until>t?'Riego en '+active.plot+' · '+time(active.until-t):'')
  }
  let phase=gesture?(frame-gesture.start)/gesture.duration:0
  if(phase>=1){gesture=null;phase=0}
  root.hidden=!enabled
  index=enabled?(gesture?.i??aimedCell(p,plot)):null
  if(index==null)zone.aim(null)
  else zone.aim(plot,index)
  const job=jobAt(index),tool=actions[action][2]
  const uproot=job==='harvest'&&index!=null&&immature(farm.cells[index])
  if(removal&&(!uproot||!confirming(index,frame)))removal=null
  hands(enabled?(gesture?.job??(tool&&!inventory.tools[tool]?'inspect':job)):null,phase,frame/1000,plot,index)
  if(!enabled)return
  const key=label('pickup')||(touch?'':'E'),reload=label('reload')||(touch?'':'R')
  setText(seed,(reload?reload+' · ':'')+crops[crop].name+' × '+(inventory.seeds[crop]||0)+'  ›')
  const piece=index==null?null:furnitureAt(plot,farm,index)
  setText(info,removal?crops[farm.cells[index].crop].name+' · ¿Arrancar sin cosechar?':
   plotLabel+'  ·  '+(index==null?'Mira el suelo de cerca':piece?furniture[piece.kind].name:describe(farm.cells[index],farm.day)))
  if(removal){
   hint.classList.add('vgProblem')
   setText(hint,'Perderás el cultivo. Aparta la mira para cancelar.')
  }else if(frame>=noticeUntil){
   hint.classList.remove('vgProblem')
   setText(hint,piece?'Guarda los aperos para abrir el mueble.':tool&&!inventory.tools[tool]?'Falta '+tools[tool].name.toLowerCase()+' · '+tools[tool].price+' monedas':
    action==='open'?'Usa la boca de la reguera junto al río':index==null?'Apunta a una casilla de tu huerta':
    'Fila '+(1+Math.floor(index/plot.cols))+' · Columna '+(1+index%plot.cols)+(index%plot.cols===0?' · Río':''))
  }
  use.classList.toggle('vgConfirm',!!removal)
  setText(use,(key?key+' · ':'')+(removal?'Confirmar':uproot?'Arrancar':job==='open'?'Abrir reguera':job==='close'?'Cerrar reguera':actions[job][0]))
  use.disabled=index==null||!!piece||busy||!!gesture||!!removal&&frame-removal.start<350
  root.classList.toggle('vgTarget',index!=null)
 }
 function control(k){
  if(/^Digit[1-7]$/.test(k))pick(tasks[Number(k.at(-1))-1])
  else if(k==='KeyR'||k==='reload')changeSeed()
  else if(k==='KeyH'||k==='holster')stop()
  else if(k==='prev'||k==='next')cycle(k==='next'?1:-1)
  else if(k==='fire'||k==='KeyE'||k==='pickup'||k==='car')work()
  else return false
  return true
 }
 return {update,control,dispose(){
  root.remove()
  document.body.classList.remove('vgWorking')
  zone.aim(null)
  hands(null,0,0)
 }}
}
