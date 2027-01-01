# Historias y decisiones de las misiones

[Índice y premios](README.md#encargos) · [Personajes](personajes.md) · [La feria](feria.md) · [El pueblo](pueblo.md)

## La primera siega

**El encargo.** Según [el alguacil](personajes.md#el-alguacil), el alcalde se ha empeñado en que el nuevo aprenda. El encargado de mantenimiento piensa que el campo está perfecto precisamente porque no deja que lo toque cualquiera. Mientras lo dice, la cámara enseña las calvas amarillas. Esa imagen anterior a la siega es la prueba que tiene el jugador cuando le echan la culpa al final.

1. En el campo de fútbol junto a la charca, frente a la piscina, el alguacil saluda, presume y señala la máquina. La presentación dura 34 segundos. Entre el segundo 3,6 y el 10 la cámara pasa del círculo central al área y muestra las manchas delante de la portería nordeste.
2. Aparece el cortacésped. Al subir suena *Baila Conmigo* de Dayvi, Víctor Cárdenas y Kelly Ruiz. La siega se mide por superficie nueva. Pasar una y otra vez por el mismo sitio no llena la cesta.
3. Al cubrir 208 de las 416 zonas, se para la recogida. El jugador vacía la cesta junto a la portería suroeste, la del parque, y vuelve a segar lo que falta. Las manchas del barrido y la descarga están en extremos distintos.
4. Al completar el campo se retira la máquina. El alguacil dedica los 14 segundos finales a encontrar calvas «que antes no estaban» y aconsejar otro oficio. El juego reconoce el trabajo y permite repetir. El tiempo de esta misión sin límite incluye la charla final.

**Lo que queda.** Se ha segado el campo. La responsabilidad de las calvas sigue en disputa. En Súper M hay una oferta de abono de broma. En la feria el propio alguacil se atribuye el riego. Ninguna de las dos alusiones necesita que el jugador haya segado antes. La siega sí es requisito para [el encargo de Echato](#no-sirve-cualquier-vino) en ambos modos.

Fuentes en [el diálogo y el plano de trabajo](../../missionView.js), [la escena](../../mowingScene.js), [la siega](../../shared/mowing.js) y [el terreno](../../sports.js).

## Cuatro alpacas

**El encargo.** En los 35 segundos de presentación, [el Caballista](personajes.md#el-caballista) da por hecho que [Joaquín](personajes.md#joaquín) le presta la mini y que en la era de abajo siempre hay paja. Del pago no dice ni palabra. Esa conversación se la guarda para la vuelta.

| Momento | Qué ocurre | Qué sabe el jugador |
|---|---|---|
| Puerta de las cuadras, camino alto | Los caballos están sin forraje. El Caballista dice que tiene que irse a Sevilla. | Solo ha oído su versión. |
| Era del Calvario | Se recoge la mini con pala. Suena *Rise Up · Radio Edit*. Al arrancar aparece el primer comentario de **Tú**. | La máquina está donde dijo. La duda sobre el préstamo aparece antes de la llamada. |
| Era junto a la N-322, frente a Bar Nuevo | A 65 m de la era se activa la llamada de [Javier](personajes.md#javier). Suena el móvil, contestas «¿Sí?», él amenaza con la recortada y cuelga. Se cargan las cuatro alpacas juntas. | Javier sabe que conduces la mini. No explica cómo se ha enterado ni qué tiene que ver él con la máquina. |
| Vuelta con la pala llena | En el primer paso que se cruce, Calvario o camino de Bolea, aparece Javier. Grita «Ven para acá, cabrón, que vas a catar la mini esta». Dispara y se esconde. Tú te acuerdas del Caballista. | Es una única emboscada posible por intento. Haber entregado la paja no dice por qué camino volviste. |
| Puerta de las cuadras | Se descarga, desaparece la mini y el Caballista reaparece. Promete pases para el callejón de los toros de Albacete. Tras 2,4 segundos de silencio, ofrece dinero. | La paja se entrega. Nadie explica qué ocurre después con la mini ni muestra esos pases. |

**Ritmo y riesgo.** La conversación telefónica y la emboscada transcurren mientras conduces. Una baja interrumpe los textos. La ráfaga de Javier puede quitar ocho puntos por disparo, hasta 24 en total, sin gastar chaleco ni bajar de un punto de vida. Otros peligros sí pueden matar. El encuentro no crea un rival al que haya que abatir para seguir.

**Reloj.** Los diez minutos empiezan al aceptar. La primera subida libera la mini para otros conductores en la sala pública. Solo cuenta la entrega del participante con su máquina. Descargar a tiempo detiene el reloj antes de la despedida de 23 segundos. Los pases no son un objeto del inventario.

**Desde el bar.** En [No sirve cualquier vino](#no-sirve-cualquier-vino), el Tabernero asegura que vio al jugador cargar la paja desde la ventana. El jugador admite que conducía. El permiso de Joaquín sigue sin aclararse.

Fuentes en [las dos conversaciones en la puerta](../../forageScene.js), [el teléfono y la emboscada](../../forageCall.js), [la carga y el daño](../../shared/forage.js), [los caminos](../../shared/forageAmbushSites.js) y [la puesta en escena de Javier](../../javier.js).

## Tu primera ¿vivienda?

**La visita.** En Todos contra todos se salta al patio de Mayor 31, en el cruce con Correos y Cubillico. La casa del mural de la Virgen de Cortes es la del [Inversor Misterioso](personajes.md#el-inversor-misterioso). La obra contigua es Cubillico 3. El jardín de césped artificial, las tres palmeras y la fuente de piedra forman parte permanente del mapa.

El Inversor dice que lleva tiempo observando al jugador y le perdona la entrada. Le manda subir por la escalera de la obra. Desde la última planta se ve un barrido silencioso de 4,8 segundos desde la torre de la iglesia hacia la plaza. Hay que volver al patio para oír la oferta. En esta visita el Inversor solo aparece en escena y nadie puede dispararle. Al jugador sí pueden atacarlo durante la subida, la bajada y la elección.

**La cuenta de las viviendas.** Son **nueve** en total. El Inversor se reserva el ático. Las otras ocho son bajo A y B, primero A y B, segundo A y B y tercero A y B. El servidor sortea una al iniciar cada intento, con posibilidad de repetir. La mantiene en el diálogo, la elección y el resultado. No hay letra C ni un cupo común de ocho compradores para toda la sala.

| Situación de la cuenta | Cómo reconocerla | Qué se puede recordar en una secuela |
|---|---|---|
| Sin completar | No consta reserva ni final de esta misión. El panel indica `pending`. | Puede haber visitado el patio. Una visita interrumpida no acredita una decisión. |
| Oferta rechazada | Hay finales registrados sin reserva. El panel indica `declined`. | No se ha cobrado nada. El Inversor deja la puerta abierta y en la próxima visita puede ofrecer otro piso. |
| Reserva confirmada | El servidor guarda `housingReservation` con `flat` y `at`. El panel indica `paid`. | Se han descontado 100 monedas. Se puede mencionar el piso de esa cuenta y la promesa de aviso. No se puede repetir la misión. |

La opción de pagar queda visible y bloqueada sin saldo. El cobro se confirma al finalizar la conversación de aceptación. Ambos desenlaces completan la misión y optan a la experiencia de la primera vez. **Para retomar esta historia, comprueba la reserva**, aunque el historial diga que el jugador completó la visita varias veces. El piso ofrecido en una visita anterior puede ser distinto del reservado.

**Promesa abierta.** «Vete tranquilo, que ya te llamaré cuando tu piso esté listo». No hay fecha de entrega. Una futura llamada debe distinguir al que espera noticias del que se fue sin pagar. El comentario del metro de Súper M y la historia del señor con sombrero que cuenta Santi en la pickup pueden salir antes de la visita. En [A peso de oro](#a-peso-de-oro) vuelve a hablar de las llaves solo con quien pagó.

**En la barra.** En [No sirve cualquier vino](#no-sirve-cualquier-vino) se habla del precio de la reserva. En Todos contra todos el jugador ha oído la oferta, pero puede haberla rechazado. En Individual el precio corre de boca en boca. Se puede conocer al Inversor [pescando](#el-negocio-del-sedal) aunque en ese modo no se ofrezca la visita a la obra.

Fuentes en [los pisos y el texto](../../shared/housing.js), [la cámara](../../housingScene.js), [la elección](../../housingView.js), [la misión en el servidor](../../server/housingMission.js), [el cobro](../../server/publicRewards.js) y [los estados del panel](../../server/panelStats.js).

## A peso de oro

**El reencuentro.** En Todos contra todos, 24 horas reales después del pago en [Tu primera ¿vivienda?](#tu-primera-vivienda), vuelve a aparecer el halo en el patio de Mayor 31. Los dos encargos comparten el turno del patio. El [Inversor Misterioso](personajes.md#el-inversor-misterioso) saluda a [Tú](personajes.md#tú) con el piso concreto de la reserva. «¿Ya tiene las llaves?» Son las del coche. Acaba de llegarle un «adorno» que pesa «un poco».

**El porte.** Presta el Ribera granate de [El negocio del sedal](#el-negocio-del-sedal), esta vez sin copiloto ni equipo de pesca. No presupone haber ido al Arquillo. Fuera de [Súper M](comercios.md#qué-se-ha-contado-ya-en-la-tienda), en Huertas 16, el Tendero maldice al jugador y al del sombrero. Entre los dos meten en el maletero una esfinge egipcia de oro de casi medio coche de largo. El Tendero le manda recado al «faraón». A la vuelta, el Inversor ayuda a descargar junto a la fuente de Correos y da las gracias al verla entre las palmeras del patio.

**Lo que se discute.** El jugador no ha visto avanzar la obra y sospecha que pagó la esfinge. El Inversor sostiene que mostrar el ático terminado le permitirá vender los demás pisos y financiar la obra. Pide **otras 1.000 monedas**. El ático sigue reservado para él. Ni el destino del dinero ni esas ventas están demostrados.

| Decisión | Qué queda en la cuenta | Qué puede recordar el jugador |
|---|---|---|
| No pagar | Se registra la entrega sin gasto. Se puede repetir enseguida, también si falta saldo. | Le sugiere vender la esfinge. El Inversor le pide que se lo piense. |
| Pagar | Se descuentan 1.000 al terminar la conversación y queda `sphinxPaid`. El encargo se cierra. | El Inversor promete llevarle las llaves de casa en persona. Sigue sin dar fecha. |

Ambos finales conservan intacta la reserva original y cuentan para la experiencia de la primera vez. Para aludir al segundo pago hay que comprobar `sphinxPaid`. Ver la esfinge o tener un tiempo registrado no acredita el pago. No se requieren estas 1.000 monedas para el vino, la caza ni la pesca.

Fuentes en [el plazo y las paradas](../../shared/sphinx.js), [los diálogos](../../shared/sphinxDialogue.js), [la puesta en escena](../../sphinxScene.js), [la esfinge](../../sphinxModel.js), [el Ribera](../../riberaModel.js), [el turno y los dos finales](../../server/sphinxMission.js), [el cobro](../../server/publicRewards.js) y [la ficha](../../missionHistory.js). La [guía](../../missionGuide.js) permite consultar el encargo de la esfinge antes de reservar. Si ya hay reserva y sigue corriendo el plazo, muestra el día y la hora a partir de los que puedes volver.

## Que no pare la feria

[La ficha de la feria](feria.md) reúne la avería del trío, las historias de la pickup, las dos salidas del control y el concierto. Para un guiño posterior importa distinguir **el pago de la multa**, que puede producirse antes de fracasar, de **la entrega**, que se puede completar gratis. El recibo del control es independiente de la reserva de la vivienda.

## No sirve cualquier vino

**Cubillico · Individual y Todos contra todos · Una entrega por modo.** La última puerta a la izquierda al subir es la de [Echato](personajes.md#echato). La marca aparece al terminar los encargos previos del mismo modo, en cualquier orden.

| Modo | Qué debe constar | Qué puede saber el jugador |
|---|---|---|
| Individual | [La primera siega](#la-primera-siega), [Cuatro alpacas](#cuatro-alpacas) y [Que no pare la feria](feria.md) en el historial local del navegador, separado por cuenta o invitado. | Conoce la mini y la feria de primera mano. El precio de la reserva es un rumor del pueblo. Echato solo aparece en las escenas del portal. |
| Todos contra todos | Esas tres y [Tu primera ¿vivienda?](#tu-primera-vivienda) en la cuenta de la sala pública. Cuentan ambos finales del Inversor. | Ha escuchado la oferta en el patio. Para afirmar que pagó hay que comprobar la reserva. Mientras dura el recado, Echato deja de patrullar y desaparece del radar de toda la sala. |

Echato dice que lleva tres días esperando a quien le suba una arroba. Le preguntas por qué no baja él. Se queja de que todos corren al verlo y le sugieres dejarse el fusil en casa.

En las [dos tiendas](comercios.md) basta decir «una arroba» para que sepan a quién va destinada. Puedes empezar por cualquiera. El Estanquero se excusa y pide que digas que ha salido a por cambio. El Tendero de Súper M se niega a darle vino a quien anda pegando tiros y propone que le lleves agua para lavarse. Tras la segunda negativa piensas «¿Y si miro en el Bar Nuevo?» sin dejar de andar.

**El paso es temporal.** Las dos negativas permiten entrar al bar durante ese intento. Si se pierde el intento antes de entregar la caja, el permiso caduca. Se puede reintentar desde la conversación en Cubillico. Hay que volver a los dos mostradores, incluso si el Tabernero ya había servido el vino.

**Si se corta la conexión en Todos contra todos**, la sala mantiene el turno hasta 25 segundos. Se conservan las negativas recibidas, el pase si ya se concedió y el punto de la conversación. La escena espera al jugador y el tiempo del encargo sigue corriendo. Si se reinicia el servidor, se puede recuperar el último avance reciente mientras el turno siga libre. Morir, abandonar o agotar la reserva invalida el intento. Solo cuenta la entrega confirmada.

Al entrar, un barrido presenta la sala. Después la cámara sigue por turnos a [los dos guardias de la feria](feria.md#los-guardias-en-el-bar-nuevo). El moreno te reconoce por la pickup, el pelirrojo pregunta por los pasajeros y el moreno avisa de que se vuelve andando. La broma encaja con las dos salidas del control.

Al terminar la escena puedes sentarte a [pedir algo en la mesa](comercios.md#la-mesa-de-las-tres-sillas). En Todos contra todos también puedes [echar una partida](comercios.md#la-mesa-de-juegos). Para salir tienes que pasar por la barra, contestar al [Tabernero](comercios.md#tabernero-del-bar-nuevo) y recoger la caja. Cada evasiva le da pie a insistir. Saltar sus parlamentos deja las preguntas pendientes.

| Lo que quiere saber | Qué le cuenta el jugador | Hasta dónde llega la historia |
|---|---|---|
| ¿Cuánto pide el hombre de la Virgen de Cortes? | Cien monedas por la reserva. El ático se lo queda él. | Si respondes doscientas, el Tabernero insiste en que ha oído otra cifra. Si dices que no sabes nada, en Individual te recuerda que lo cuentan hasta en la cola del pan. En Todos contra todos insiste en que te vieron en la obra. El [Inversor](personajes.md#el-inversor-misterioso) puede seguir sin cobrar. |
| ¿Quién se llevó la mini de Joaquín? | «Fui yo». El [Caballista](personajes.md#el-caballista) dijo que se la prestaban. | Si callas, el Tabernero apunta a un forastero y luego dice que te vio cargar la paja. El supuesto robo sigue siendo un rumor. |
| ¿Cantó el alcalde con el alguacil? | El del jersey verde era el teniente de alcalde. Fabio estaba abajo. | Si le sigues la corriente dice que le extraña porque Fabio ya no bebe. Confundió lo que le contaron desde una mesa con la tele puesta. Véase [la feria](feria.md#qué-se-cuenta-por-el-pueblo). |

A la cuarta petición, el Tabernero te da el vino y lo apunta a la cuenta de Echato. En la caja se lee «Vino Tio Boquije» y, debajo, «Finca Fuente Miranda». Echato la recoge en el portal y la pasa al interior. **Al completar la entrega queda abierto el bar y se cierra la misión en ese modo.** Aún no se ha visto a Echato saldar la cuenta del bar.

- En **Individual** queda registrado el tiempo local. No hay monedas, experiencia ni promesa de salir a patrullar. El jugador conserva la oportunidad de hacer el encargo en la sala pública.
- En **Todos contra todos** Echato paga **20 monedas** y el jugador recibe hasta **80 XP**. Echato anuncia que en cinco minutos estará en la calle y vuelve a patrullar pasado ese descanso si está libre.

Para recuperar el desenlace en otra historia, comprueba los finales de `wine` en ese modo. Puede haber un permiso temporal en curso o una fecha antigua en `barUnlockedAt` sin que se haya entregado la caja.

Fuentes en [diálogos y respuestas](../../shared/wine.js), [pasos y acceso temporal](../../shared/wineRun.js), [cámaras](../../wineScene.js), [caja y puerta](../../wineProps.js), [acciones](../../wineView.js), [Individual](../../solo/main.js), [registro local](../../solo/missionStats.js), [turno de Echato](../../server/wineMission.js), [recuperación del encargo](../../server/wineRecovery.js), [requisitos de la sala](../../server/wineProgress.js) y [premios](../../server/publicRewards.js).

## Un cordero para San Antonio

Tras entregar el vino y salvar la feria en ese modo, vuelve a buscar a Fabio junto a la pista. La pickup lleva una oveja al parque. Allí [Fabio se lleva la oveja](san-antonio.md#fabio-recoge-la-oveja) y el jugador prepara la sartén con vino Tío Boquije. El regreso por Huertas implica una multa a nombre del alcalde. Si sigues hasta la nacional, la entrega queda libre de multa. El viaje acaba con la charanga en el Bar Nuevo.

Consulta [la historia del pastor, las rutas de vuelta y el reparto de la fiesta](san-antonio.md). El jugador puede repetir el encargo y tomar otra ruta. La multa de esta comida es independiente del pago o del rodeo de la feria.

## Harina de otro costal

El cura de la Purísima presta su Cupra para recoger dos bolsas de harina. Al cargarlas en Povedilla se guarda el punto de control. [Las tres respuestas a la patrulla de Alcaraz](harina.md#la-patrulla-de-alcaraz) cambian el registro. Las tres permiten entregar el encargo en Correos, sin multa. La misión está disponible desde el principio del juego. Se puede repetir cuando termine [la bendición del cura](harina.md#la-bendición).

## Doce puntas

**Requisitos.** Solo en Todos contra todos. Para iniciar el tutorial, [el historial de la sala pública](../../server/wineProgress.js) debe acreditar al menos un final de cada uno de los siete encargos previos. Cuentan [La primera siega](#la-primera-siega), [Cuatro alpacas](#cuatro-alpacas), [Tu primera ¿vivienda?](#tu-primera-vivienda), [Que no pare la feria](feria.md), [No sirve cualquier vino](#no-sirve-cualquier-vino), [Un cordero para San Antonio](san-antonio.md) y [Harina de otro costal](harina.md). Valen ambas respuestas al Inversor. La pesca es independiente. La marca aparece al completar la última que falte. Si fue la de la harina, la [bendición](harina.md#la-bendición) aún impide salir en el Montero.

**Inicio.** Se puede ir sin tener parcela. En el [portal de Huertas](pueblo.md#la-casa-del-cazador), a pie de calle junto a la escalera exterior, [el Cazador](personajes.md#el-cazador) propone abatir el ciervo al que lleva tres madrugadas siguiendo. Él se queda la pieza. En la escena le da las llaves al jugador, abre la puerta del copiloto y entra. Solo puede salir una pareja a la vez. Durante este trayecto el Cazador ocupa la plaza de la derecha. Si el [Montero](pueblo.md#la-caza-en-la-vega) está en uso, lejos de su plaza o con carga, [se reserva otro para el encargo](../../server/huntMission.js). El coche y las piezas de quien salió a cazar por libre quedan donde estaban. Solo hay que esperar si el propio Cazador ya está enseñando a otro vecino.

**En la Vega.** Por el ramal del cementerio, un barrido de las huertas descubre el claro de la primera senda. Hay seis puntas por asta. La reserva ocupa uno de los dos turnos habituales de ciervos y jabalíes. Las piezas atraídas por [cebos de otros jugadores](pueblo.md#la-caza-en-la-vega) quedan al margen. El puesto del encargo sigue en el suelo. Los buitres respetan el ciervo del encargo. El jugador conduce un poco más, frena, baja y se agacha en el puesto. El Cazador le presta siempre su escopeta y los cartuchos para el tiro. Al dejar el puesto, el jugador recupera su equipo y conserva su munición. Un fallo o un susto hacen que huya. Si escapa, se repite desde el puesto, igual que si se deja el cuerpo cinco minutos. Morir libera el turno. El Montero del encargo queda dos minutos a disposición de cualquiera y se intenta volver al portal al reaparecer. Si hace falta se reserva otro.

**Regreso.** El jugador recoge el ciervo entero y lo mete en el maletero. Vuelve por la entrada de la Vega y aparca junto a la casa. El Cazador baja, saca la pieza y se la lleva dentro. Acaba de bautizarla don Eustaquio. En la [despedida](../../shared/huntTutorial.js) explica que el dueño cobra el 30 % si un ciervo o un jabalí cae en una huerta ajena. Don Eustaquio cayó en la senda y es un encargo sin venta. Hablando de ciervos y jabalíes, explica que solo él los compra enteros, qué partes pierden más valor y que [Súper M y el estanco](comercios.md#la-compra-de-caza) solo los aceptan despellejados y troceados. La caza menor se vende entera en los tres sitios. El jugador puede saltar las tres escenas. El resto de los comentarios se oye en forma de texto mientras conduce o se acerca al animal.

**Cuenta.** La [entrega del ciervo](../../server/publicRewards.js) se registra una sola vez por cuenta. Da hasta 80 XP, habilita el Montero y la venta de caza legal y abre [Ni un tiro más](#ni-un-tiro-más) en el mismo portal. El Cazador se queda el ciervo sin pagar monedas. Si el jugador muere o abandona antes de terminar, puede volver a intentarlo. Las cuentas antiguas conservan los permisos, las partidas registradas y sus tiempos, aunque les falte alguno de los siete requisitos. El Montero público permanece en el mundo después de entregar. Si se usó uno adicional, se retira al terminar o abandonar el encargo. La misión no forma parte de los requisitos de Echato.

Fuentes en el [guion](../../shared/huntTutorial.js), los [planos](../../huntScene.js), las [indicaciones](../../huntMissionView.js) y la [reserva y reintentos del servidor](../../server/huntMission.js).

## Ni un tiro más

**En la puerta de Huertas.** Basta con que conste una entrega de [Doce puntas](#doce-puntas) en Todos contra todos, incluso en cuentas anteriores a los siete requisitos. [El Cazador](personajes.md#el-cazador) recuerda la senda de don Eustaquio. El jugador pregunta si hay otro de doce puntas. El vecino ha visto un jabalí y quiere enseñar qué pasa después de la caza. Presta las llaves y sube de copiloto. Se mantienen los turnos, la sustitución del [Montero](pueblo.md#la-caza-en-la-vega) y el reintento tras una baja del primer viaje. Al regresar se abre [A la espera](#a-la-espera). El Cazador da por terminada la segunda salida.

**La espera.** En la primera senda, el Cazador señala la tierra removida. El único blanco del encargo es el jabalí. El jugador se agacha en el puesto y usa la escopeta prestada. Si el jabalí se escapa, se repite desde el puesto. Al abatirlo recupera su equipo y deja la pieza allí. Durante 90 segundos de juego se puede mirar alrededor y moverse. El vecino habla de los buitres, de los picotazos y del inconveniente de que te pique la nariz con los prismáticos puestos. Nadie puede aprovechar el jabalí. Si el jugador se ha apartado, debe volver a agacharse en el puesto.

**Lo que ven.** En [la escena del escondite](../../poachingScene.js) bajan tres buitres a comer. Entre las carrascas asoman las orejas de un lince. El Cazador pide silencio. Ninguno de los dos dispara a esos animales. Ante la pregunta de si se venden, explica que cazarlos es ilegal, que [la patrulla](feria.md#la-patrulla-en-huertas) decomisa la pieza y que la multa de 200 monedas se cobra aunque deje una deuda. Esta observación está reservada a la pareja. No depende de la fauna que encuentren otros vecinos, ni crea piezas para vender.

**De vuelta en Robledo.** Regresan en el Montero sin carga. Frente al cuartel el Cazador señala que desde la ventana se ve su puerta. Advierte del riesgo al intentar vender, da los [precios de las piezas intactas](comercios.md#la-compra-de-caza) y sugiere que quizá pueda echar una mano. Deja la decisión al jugador. La conversación no implica que haya vendido nada ni que haya aceptado una oferta.

**Cuenta y variantes.** El reloj de la espera empieza al caer el jabalí. Cada una de las cuatro escenas se puede saltar sin cambiar el resultado. Una baja durante la espera devuelve al inicio de este encargo. Cancelarlo deja la segunda lección pendiente si aún no constaba una entrega. Tras volver a casa y confirmar el final se pueden recoger, descargar y ofrecer buitres y linces. Antes se pueden abatir en la caza libre. Se completa una vez por cuenta y concede hasta 80 XP, sin monedas. Los tiempos de las antiguas repeticiones se conservan.

Fuentes en el [guion](../../shared/poaching.js), [el viaje](../../huntScene.js), [las indicaciones y los comentarios de la espera](../../huntMissionView.js), [el servidor](../../server/huntMission.js), [la recogida](../../server/hunting.js) y [la cuenta](../../server/publicRewards.js).

## A la espera

**Inicio y préstamo.** Solo en Todos contra todos. Tras [Ni un tiro más](#ni-un-tiro-más), el [Cazador](personajes.md#el-cazador) espera en el mismo halo. Basta con los dos encargos de caza terminados. Se puede llegar sin conocer a Axel. Según cuenta, a don Eustaquio le gustaban tanto las manzanas que le dejó el árbol pelado y la escalera puesta. El viaje vuelve a hacerse en el [Montero](pueblo.md#la-caza-en-la-vega), con el vecino de copiloto. Si falta el todoterreno público se presta otro. En el camino puede bromear con que los guardias querrán parte de la fruta.

**En el claro.** Tras la vista de la [primera torreta](../../shared/huntTowers.js) se aparca al pie de la senda. El vecino espera junto al claro, donde el jugador abre [la mochila](../../online/bag.js) y pulsa «Poner» en la bolsa prestada. El jugador se agacha y deja las manzanas. El Cazador explica que el maíz atrae al jabalí. El [guiño de las manzanas cuadradas](comercios.md#la-compra-de-caza) se entiende con independencia de este viaje.

**En la T1.** El jugador sube por la escalera de la caseta. El Cazador señala el claro y pide silencio. La espera dura un minuto de juego en la plataforma y se pausa si se baja. En la [escena](../../ambushScene.js) se acerca un ciervo, come y el vecino pierde la cuenta al mirar la cornamenta. Explica la ventaja del cebo y de esperar en alto. El animal pertenece a la escena, nadie dispara ni obtiene una pieza. El jugador vuelve al coche y conduce hasta la casa.

**Regreso y consecuencias.** El Cazador indica dónde comprar los [dos cebos](comercios.md#la-compra-de-caza) y cómo hacer el del lince con las plumas de dos aves enjauladas. Recuerda que hay cupo y multa. Que el jugador pregunte por el lince no significa que haya cazado o vendido uno. La [mesa de Axel](pueblo.md#las-choperas-y-la-mesa-de-trabajo) y el nivel 15 son requisitos para fabricar el reclamo, independientes de este viaje. Al despedirse, el vecino dice que va a por la escalera que dejó en el manzano.

**Cuenta y variantes.** Se puede saltar cada una de las cinco escenas con el mismo resultado. Una baja devuelve al portal y deja el coche disponible dos minutos. Al cancelar se retira el préstamo. Las manzanas nunca alteran el inventario real. El [servidor](../../server/huntMission.js) valida el claro, la subida y la espera. La [cuenta](../../server/publicRewards.js) registra un único final, hasta 80 XP y ninguna moneda. El jugador ya puede comprar los cebos. Tras las tres salidas desaparece el halo de misión. Siguen disponibles la venta de piezas y el aviso de ubicación del Montero.

**Después de las tres salidas.** En la siguiente visita a Huertas, el Cazador enseña la cabeza de don Eustaquio y vuelve a contar las puntas de seis en seis. [La presentación](../../shared/taxidermyScene.js) se puede ver o saltar una vez por cuenta. A partir de ahí el jugador elige entre la venta y [el taller de taxidermia](comercios.md#el-taller-del-cazador). Es un servicio sin misión ni premio adicional. No se presupone que el jugador posea una cabaña.

Fuentes en el [guion](../../shared/ambush.js), [el viaje](../../huntScene.js), [las indicaciones y los comentarios](../../huntMissionView.js) y la [ficha de misiones](../../missionHistory.js).

## El negocio del sedal

**La charca.** El [Inversor Misterioso](personajes.md#el-inversor-misterioso) puede ser el primer vecino que conozca el jugador. En [el parque de Angelón](pueblo.md#la-charca-y-el-arquillo), frente a la piscina, le presta la caña y le da cebo para toda la lección, incluidos los tres lances del Arquillo. Con miga de pan, un tirón al hundirse el corcho y cinco vueltas de carrete sale una carpa. Si se suelta hay que volver a cebar. El pez vuelve al agua. El Inversor asegura haber pescado esa misma carpa por la mañana.

**El Ribera granate.** Tras devolver la carpa, el jugador conduce hacia Albacete por la [N-322](../../MAPA.md#laguna-del-arquillo) con el Inversor de copiloto. Saltar la invitación deja el mismo coche a la salida del parque. Es un [familiar de techo crema](../../riberaModel.js) con detalles dorados, dos cañas y una nevera azul en la baca. La matrícula «RR · IM 31» alude a la casa de Mayor. El [Ribera verde de Axel](#el-rey-del-río) tiene otra matrícula y lleva una nevera roja. En [A peso de oro](#a-peso-de-oro) se presta el mismo coche para otro porte, sin la carga de pesca.

**La guantera.** Al subir por primera vez suena [«Ella y Yo»](../../sound.js), de Aventura y Don Omar. La [charla de carretera](../../shared/fishing.js) va de los planos de Brasil a los pisos de Manaos con vistas al Amazonas y al [crío pelirrojo](personajes.md#el-inversor-misterioso) que quiso pagar la entrada con cangrejos. Si el alumno se apea, la radio sigue y la charla se pausa. Se reanuda al volver al volante. Según lo que tarde en llegar, el jugador puede perderse el remate.

**El barco con motor.** Pasada la Venta Bonanza, hay que llegar al desvío de la laguna conduciendo el Ribera de ese intento. Se retira el coche. La escena abre con un [barrido de la laguna](../../fishingScene.js). Después se ve a los dos juntos en el hidropedal. [La canción continúa por donde iba](../../carSound.js). Los «dos cilindros» son las piernas del Inversor. Mientras pedalea hacia delante, presume de [su solar a orillas del Amazonas](personajes.md#el-inversor-misterioso). Tú preguntas por la piscina de la azotea. Según él, el río se adelantó y acabó alquilando barcas. En el puesto del interior, tres lances sin picada agotan la paciencia del vecino. «Nada. Hoy no firman ni los peces.» De vuelta explica el acceso por la nacional.

**Junto a Mayor 31.** El Inversor recupera su caña y explica dónde conseguir [equipo propio](comercios.md#el-equipo-de-pesca) y [vender el pescado](comercios.md#la-compra-de-pescado). La despedida consulta la [reserva del piso](#tu-primera-vivienda) al empezar. Si consta el pago, promete que las obras avanzarán pronto y asegura que allí no sube el río. Tú le pides que te guarde una barca por si acaso. Sin reserva, insiste en que se acaban los pisos y Tú te preguntas si vas a ser el que pique. Esta réplica sirve para quien rechazó la oferta y para quien nunca estuvo en la obra. La pesca no compra ni reserva nada.

**Después de la lección.** Una vez por modo, sin plazo. Se desbloquean la laguna y el equipo de pesca en Súper M y el estanco. El jugador necesita una caña y un cebo por lance para pescar por su cuenta. En la pesca libre de ambos modos, el jugador [puede hacer sitio](../../shared/fishSpace.js) para un pez que no quepa en su mochila. Individual guarda el resultado local y permite soltar capturas. En Todos contra todos, el primer final da hasta 80 XP. El dinero viene de los peces que el jugador venda después. En el mismo punto de la charca aparece [El rey del río](#el-rey-del-río). El [Tendero ofrece pan para las carpas](comercios.md#qué-se-ha-contado-ya-en-la-tienda) incluso si todavía no has ido al parque.

**Quién va en la barca.** Durante la lección viajan el Inversor y su alumno. La opción de [pescar con otro jugador](pueblo.md#la-charca-y-el-arquillo) aparece en las visitas libres de Todos contra todos, cuando ambos han terminado el encargo. En Individual el jugador vuelve solo al Arquillo.

**Cada intento.** La [bendición del cura](harina.md#la-bendición) impide empezar hasta que el jugador pueda conducir. El coche queda reservado para su alumno y [resiste golpes y disparos](../../shared/carDamage.js). En Todos contra todos pueden matar al conductor durante el trayecto. Al morir se vuelve a la charca para empezar de nuevo y el coche anterior queda libre dos minutos en la sala pública. Abandonar durante el viaje retira el vehículo. El acceso por libre se consigue al terminar la despedida.

Fuentes en [el diálogo y la pesca](../../shared/fishing.js), [las cámaras](../../fishingScene.js), [la caña y los hidropedales](../../fishingModels.js), [los avisos](../../fishingView.js), [las plazas y la conducción](../../shared/driving.js), [el servidor](../../server/fishing.js), [Individual](../../solo/main.js) y [la mochila de práctica](../../solo/fishBag.js).

## El rey del río

**La llamada.** Tras [El negocio del sedal](#el-negocio-del-sedal), el mismo halo de la charca de Angelón da paso a un «¡Chis, chis!» desde detrás de un árbol. [Axel](personajes.md#axel) quiere enseñarte a pescar de verdad. Según él, las carpas no valen ni el pan que comen. Tú sacas a relucir los negocios del [Inversor en Brasil](personajes.md#el-inversor-misterioso). El niño te contesta con una pregunta sobre cangrejos. La réplica se entiende aunque se haya llegado al Arquillo antes de oír la oferta del pelirrojo. No hace falta haber visitado la obra ni haber ido a Povedilla.

**La salida de Villanueva.** El jugador conduce el [Ribera](../../riberaModel.js), un familiar verde prestado e indestructible con Axel de copiloto. Se reconoce por el techo crema, las dos cañas y la nevera roja en la baca. La primera vez que subes al Ribera en cada intento empieza a sonar [«El Hombre y la Tierra»](../../sound.js). Por el camino Axel habla de lo que le dijo a su padre, de los chopos y de la intención del Inversor de comprar el Amazonas. Según el niño, su maestra le dijo que el río no se vende. Se pasa por El Horcajo y Alcaraz y se gira a la derecha antes del cruce de Povedilla. Al aparcar hay que bajar y reunirse con Axel en el primer puesto del [riachuelo](pueblo.md#el-río-de-las-cangrejeras).

**Las dos redes.** Axel enseña el embudo, sujeta hígado de cerdo en el centro y deja la cuerda en la orilla. Durante los 25 segundos de espera, el jugador puede moverse mientras Axel repite un dicho de su padre y cuenta lo del zorro. Cuando tiembla la cuerda, el jugador vuelve al puesto para ver al niño levantar la red llena. Axel le presta la otra red y el cebo. En el puesto contiguo, Tú pones el hígado, dejas la trampa en el agua y eliges cuándo tirar a partir de los 20 segundos. Cuanto más esperes, más historias oirás de Axel. Pasado el minuto pide que la saques o tendrás que ponerles literas.

**Lo que queda.** El alumno se lleva solo la captura de su red, entre 5 y 20 cangrejos. Axel cuenta que [Súper M y el estanco](comercios.md#las-cangrejeras-y-el-hígado) pagan dos monedas por cangrejo y pide que nadie se entere del sitio. El [Tendero bromea con el hígado](comercios.md#qué-se-ha-contado-ya-en-la-tienda) incluso antes de la primera visita. Al terminar se retira el Ribera. Se abren el viaje por libre y el equipo de cangrejos para ese modo.

**Reglas.** `crayfish` se completa una vez en Individual y otra en Todos contra todos. No hay plazo. Si el intento queda a medias se puede volver a empezar. Al terminar se cierra el halo del paseo y aparece [el de la segunda lección de Axel](#más-vale-pájaro-en-mano) en ese modo. Se conservan el equipo, el [historial](../../README.md#historial-de-misiones) y las [salidas por libre](../../README.md#pescar-cangrejos-en-el-río). En la sala pública, Axel enseña a una persona por turno y completar la misión da hasta 80 XP. Las monedas se consiguen al vender. En Individual el equipo de práctica es gratuito y no se cobra por las capturas.

Fuentes en [la lección, las charlas y la pesca](../../shared/crayfish.js), [las escenas](../../crayfishScene.js), [las indicaciones en pantalla](../../crayfishView.js), [el coche y los turnos](../../server/missions.js), [las salidas por libre](../../server/riverTrip.js) y [las recompensas](../../server/publicRewards.js).

## Más vale pájaro en mano

**La llamada desde arriba.** Tras [El rey del río](#el-rey-del-río) en ese mismo modo, [Axel](personajes.md#axel) vuelve a llamar a escondidas, ahora desde [una rama del parque de Angelón](pueblo.md#el-árbol-de-axel). Tú lo reconoces. El crío dice que tiene localizados a [los vecinos que crían palomos](personajes.md#los-criadores-de-palomos). «Los palomos se cambian de tejado.» El viaje al río ya ocurrió, pero el niño no da por hecho que oyeras todas las charlas del trayecto o de la espera.

**La lección.** Presta una jaula y un palo con cebo. El jugador va a pie al punto marcado junto a la charca. Axel llama liga al pegamento que brilla en el palo. El alumno coloca el palo, espera de 20 a 60 segundos y recoge un jilguero rojo mediano. Mientras el jugador espera o se mueve libremente, Axel vigila a unos pasos del palo y señala al pájaro cuando se posa. Saltar la escena de colocación conserva la espera y la llegada del jilguero. La opción de [soltar aves](../../README.md#soltar-pájaros) solo aparece al jugar por libre. Para terminar la lección hay que entregar el jilguero. De vuelta al árbol, Axel se queda el ejemplar y explica [las jaulas y las entregas](comercios.md#las-jaulas-y-el-cebo-de-liga). El jilguero se anota como tutorial en [Capturas](../../captureHistory.js) y el préstamo termina sin gastar material propio.

**Después.** `birds` se completa una vez por modo. Si el jugador abandona antes de entregar el jilguero, puede volver a intentarlo. Tras completar la lección, Axel se queda en la rama y solo ofrece la entrega cuando el jugador lleva un pájaro enjaulado. En Todos contra todos, la lección da hasta 80 XP y ninguna moneda. En Individual solo se practica en el parque. Terminar allí conserva el premio de la sala pública. La [ficha de Misiones](../../missionHistory.js) conserva los tiempos, fechas, récord y repeticiones de quienes ya la habían completado varias veces.

**Las entregas.** Al recibir una captura libre, Axel elige una de las frases correspondientes a la especie. No todos los jugadores habrán oído las mismas. En la sala pública anuncia el importe y devuelve la jaula. Al terminar la lección explica que [compra hasta nueve aves por cuenta en 60 minutos](comercios.md#las-jaulas-y-el-cebo-de-liga). El jilguero de práctica queda fuera del cupo. En Individual te devuelve la jaula vacía y te anima a seguir capturando aves por tu cuenta. Las entregas quedan fuera de los tiempos de la lección.

Fuentes en [los diálogos y sus variantes](../../shared/birdDialogue.js), [las posiciones del claro y el árbol](../../shared/birdSite.js), [las escenas](../../birdScene.js), [los modelos](../../birdModels.js), [la lección y sus fases](../../shared/birds.js), [las acciones del jugador](../../birdView.js), [el registro de Individual](../../solo/missionStats.js), [las entregas de práctica](../../solo/birds.js), [el registro público](../../server/publicRewards.js) y [los turnos y capturas de la sala pública](../../server/birds.js).

## Más madera

**`wood` · Solo Todos contra todos · Una vez por cuenta, sin plazo.** Tras [Más vale pájaro en mano](#más-vale-pájaro-en-mano) en la sala pública, [Axel](personajes.md#axel) llama desde el suelo junto a [su árbol](pueblo.md#el-árbol-de-axel). Si llevas aves enjauladas, primero atiende las ventas. Cuando se agota el cupo, puedes empezar el encargo sin vaciar las jaulas. Hace falta poder conducir. Puedes salir sin tener huerta.

**El encargo.** Según el niño, a su padre le hace falta un leñero. Conduces el Ribera verde de [El rey del río](#el-rey-del-río), con Axel de copiloto. Esta vez vas por Huertas hacia el cementerio y giras a la derecha para entrar en la [Vega del Cubillo](../../MAPA.md#la-vega-del-cubillo). La ruta señala una chopera según la madera que queda. Puedes parar en cualquiera de las cuatro. Deja el coche en el camino, baja y acércate a la entrada.

**La prueba.** Axel te presta su hacha. En la [entrega](../../woodView.js), los dos os acercáis con guantes de trabajo. Axel sujeta el mango con la izquierda hasta que tú agarras la empuñadura con la derecha. Pide veinte golpes válidos en esta salida. Cada chopo cae al décimo golpe y cada jugador recibe una unidad de leña por golpe propio. Si talas tú solo dos chopos intactos, ya tienes las veinte.

**Si falta leña en la chopera elegida.** La [misión](../../server/woodLesson.js) compara la leña que queda allí con los golpes que te faltan para llegar a veinte. Si no alcanza, aparecen dos chopos intactos solo para ti, incluso si es otro jugador quien se lleva la leña durante la prueba. Los demás siguen viendo [los árboles de la sala en su etapa de crecimiento](pueblo.md#las-choperas-y-la-mesa-de-trabajo).

**El regalo.** Al completar la prueba, Axel te regala la [mesa de trabajo](pueblo.md#las-choperas-y-la-mesa-de-trabajo). Ábrela en el inventario y usa la leña que has cortado para fabricar un leñero. Te lo quedas tú. La lección permite fabricar ese primer leñero a cualquier nivel. Por libre, con la mesa puedes hacer el cobertizo, desde el nivel 7 más leñeros y el armero, y desde el 15 la cabaña. Estas [recetas](../../shared/furniture.js) dependen de la partida. Axel habla de herramientas, pero la [mesa](../../shared/woodStore.js) de momento solo permite fabricar muebles.

**El regreso.** Vuelve en el Ribera al aparcamiento de Angelón. Según dure el trayecto, Axel puede contar que le pidieron cuatro palos y volvió con cuatro jaulas, o cómo acabó un tronco en la plaza. Al aparcar, Tú preguntas por el leñero de su padre. «Ese lo voy a hacer yo. Ahora que sé que las medidas están bien…» Cuando le preguntas cómo volver a por leña por tu cuenta, Axel te recuerda que tienes que comprarte un hacha y te dice el precio y las dos tiendas. El [Tendero dice que le guarda palos de polos](comercios.md#qué-se-ha-contado-ya-en-la-tienda). El juego deja pendiente si el niño llega a fabricar ese segundo leñero.

**Si la salida queda a medias.** Puedes volver al árbol para intentarlo de nuevo. La cuenta conserva la leña que te queda, la mesa si ya la recibiste y los muebles que hayas fabricado. El hacha prestada solo se puede usar durante la prueba. Si mueres, se intenta reiniciar desde el parque. En cada intento toca cortar otras veinte unidades.

**Al terminar.** El tiempo se mide hasta aparcar de vuelta. Tras la despedida se retira el Ribera, se registra el resultado y se cierra el encargo para esa cuenta. Concede hasta 80 XP y ninguna moneda. Axel se lleva su hacha, vuelve a la rama y sigue [comprando aves](comercios.md#las-jaulas-y-el-cebo-de-liga). Con una huerta en propiedad se abre [La cuenta de la vieja](#la-cuenta-de-la-vieja). Para talar por libre ya puede [comprar su propia herramienta](comercios.md#el-hacha-para-la-chopera) en Súper M o en el Estanco. El hacha cuesta 25 monedas y la motosierra, 1.500. Puede elegir cualquiera de las dos aunque Axel solo le enseñó a usar el hacha.

Fuentes en [las conversaciones de Axel](../../shared/woodLesson.js), [la entrega del hacha, las escenas y las indicaciones](../../woodView.js), [el recorrido y las fases](../../server/woodLesson.js), [los golpes y la mesa](../../server/poplarBank.js), [la fabricación](../../server/woodStore.js), [los premios](../../server/publicRewards.js) y [la ficha de misiones](../../missionHistory.js).

## La cuenta de la vieja

**Al pie del árbol.** En Todos contra todos, después de [Más madera](#más-madera) y con una huerta propia en la Vega, vuelve a [Axel](personajes.md#axel). Si hay pájaros para vender y queda cupo, se venden antes de iniciar la lección. Se puede aprender antes de alcanzar el nivel 12. El niño convierte los cuatro bolsillos del chaleco en un problema de cuentas. Según él, solo dos de los cuatro huevos sobrevivieron a la subida al árbol.

**De camino.** Tú conduces el Ribera verde. En el trayecto puede salir el leñero de su padre. Axel asegura que le enseñó el tuyo y que al hombre le vale. Tu «¡Ni se te ocurra!» deja claro que no se lo has dado.

**En la Vega.** Deja el coche en el camino y ve a la cancela del [gallinero de prácticas](pueblo.md#las-choperas-y-la-mesa-de-trabajo). Solo lo ve quien está aprendiendo. Axel presta cuatro gallinas y el pienso, explica la mesa, el nivel y las 40 maderas. Tú repartes las raciones, renuevas el agua del bebedero y entras a por los huevos. Cuando Axel la señala, la colorá salta al bebedero, chapotea y vuelve a tierra. Al terminar el jugador bromea con echar a la cesta también lo que dejan en el suelo. Axel hace las cuentas del abono de la Nava.

**Regreso.** Al volver a subir al Ribera se retira la práctica. Si da tiempo, Axel cuenta lo del huevo de madera y la tortilla de su padre. Aparca en Angelón. El niño explica que te compra los pájaros y [te vende las gallinas](comercios.md#las-gallinas-de-axel) a mil monedas cada una. La cesta contiene tres huevos. El cuarto chorrea del bolsillo.

**Resultado.** No se cobra el material ni se guardan las aves, el abono o los huevos de prueba. Se retira el coche al terminar. Al completarla se cierra para esa cuenta, da hasta 80 XP sin monedas y habilita la cría en gallineros propios. Axel sigue comerciando en el árbol. Si se abandona antes del final, se puede volver a intentar. Morir durante el trayecto reinicia la lección y deja el coche abandonado dos minutos. Saltar las escenas conserva las mismas tareas.

Fuentes en [diálogos y apartes](../../shared/henLesson.js), [escenas](../../henLessonView.js), [gestos de las faenas](../../henChores.js), [viaje y reintentos](../../server/woodLesson.js), [mostrador de Axel](../../henShop.js), [registro](../../server/publicRewards.js) y [ficha de tiempos](../../missionHistory.js).

## Por el surco

**Inicio.** En Individual y Todos contra todos, tras conocer la Vega en ese modo, baja por el callejón del 21 de Cubillico. [Jules](personajes.md#jules) espera junto a la valla que da al monte, en la [explanada de la maquinaria](pueblo.md#la-nava). La primera visita abre la conversación. En la sala pública también sirven una huerta o haber terminado Más madera o Doce puntas. No exige comprar nada.

1. Jules se mete con las idas y venidas del jugador y dice que los hortelanos no sacan un duro. Al preguntarle qué plantaría él, propone cereal y le deja conducir el tractor. [Su hijo Cristóbal](personajes.md#cristóbal) los sigue en minimoto desde el pueblo. Al oír la moto, el jugador pregunta por ella y [Jules reconoce al niño por su nombre](../../shared/jules.js).
2. El jugador sale por el callejón, busca Huertas y gira a la derecha en el camino del cementerio. Con el tractor de Jules entra en la Nava y frena en la primera finca a mano izquierda. Es la de prácticas, separada de las veinte en venta.
3. Mientras Jules habla de la dureza de la tierra, el niño pasa al fondo en la minimoto. «¡Nene, no escarbes ahí, hombre!». El jugador pregunta el precio. En el siguiente cruce el pequeño ya va en el tractor. «¡Neeeene! ¡No claves los araos ahí, hombre! ¿No ves que no vas por el surco?».
4. El jugador inicia tres demostraciones. Jules abre el surco, carga cebada en la sembradora y reparte purín de cerdo. Explica las alternativas de trigo y avena, la gallinaza y la necesidad de volver a labrar entre cultivos. La lección no consume semillas del jugador ni le adjudica la tierra.
5. Al despedirse, [Jules](../../shared/jules.js) explica las rutas y la protección de la parcela y de [las naves de Josua](#a-todo-cerdo). Recupera el tractor del viaje. Al preguntarle el jugador con qué va a labrar, describe el Sierra, el Vega con radio y el Nava automático de [su tienda](comercios.md#la-tienda-de-jules). Explica los aperos, el precio de semilla y abono por superficie, los plazos y cómo seguir las flechas. Sin abonar se reduce a la mitad el margen antes de jornales. El jugador pregunta si puede faltar a la siega. Jules se ofrece a conducir el Sierra o el Vega por labor y advierte de lo que quedará si hace todo el trabajo. También recoge el grano, recompra tractores a mitad de precio y admite anuncios a precio libre en su tablón. Termina con la broma de regalar la minimoto si el jugador consigue que el nene se baje.
6. El jugador queda a pie en la Nava. La compra es opcional. En la sala pública, completar la lección habilita la tienda en el mismo sitio donde empieza el viaje. En Individual desaparece el marcador de la lección y se puede visitar la Nava por libre.

**Encuentro independiente.** [Cristóbal](personajes.md#cristóbal) tiene [su taller de Vespino](comercios.md#el-taller-de-cristóbal) en la misma explanada. Puede atender al jugador antes o después de esta misión si tiene moto y huerta. La charla del taller se guarda por separado. Su participación en el viaje es la misma aunque el jugador no tenga huerta.

**Variantes.** Se completa una vez por modo. Saltar una escena deja el mismo objetivo. Las escenas protegen al jugador. La baja reinicia el viaje y en el servidor deja disponible la máquina anterior dos minutos. Se puede reintentar hasta terminar. Se conservan los tiempos anteriores de cada jugador. Antes de prestar el tractor, Jules comprueba si el viaje ya figura en [la cuenta](../../server/publicRewards.js) o en [el perfil de Individual](../../solo/missionStats.js), según el modo. En Individual se guarda el tiempo local sin premios. En Todos contra todos se reciben 20 monedas y hasta 80 XP. El [guiño de la escoba](comercios.md#qué-se-ha-contado-ya-en-la-tienda) funciona antes y después.

Fuentes en [guion y tiempos](../../shared/jules.js), [escenas](../../julesScene.js), [labores](../../julesField.js), [cliente](../../julesView.js), [Individual](../../solo/main.js), [servidor](../../server/navaLesson.js), [premios](../../server/publicRewards.js) y [ficha de tiempos](../../missionHistory.js).

## A todo cerdo

**`pigs` · Solo Todos contra todos · Sin límite de tiempo.** Se necesita al menos una parcela de secano en propiedad para empezar y comprar. Tras [Por el surco](#por-el-surco), el vecino ya ha manejado la cuba prestada y puede producir su propio purín sin haber comprado un tractor. [Josua](personajes.md#josua) lo recibe al entrar a pie en [las naves de la Nava](pueblo.md#las-naves-de-josua).

1. El [diálogo inicial](../../shared/josua.js) arranca con la broma de las patatas. Josua señala sus tres gorrinos y pone el pienso, el agua y los útiles.
2. En su corral de prácticas se encadenan cuatro [acciones del jugador](../../pigTools.js). Echa pienso con el cubo, saca el estiércol con la pala, cepilla el barro y llena el bebedero. La práctica no entrega animales ni abono.
3. Al volver, [Josua](../../josuaView.js) bromea con soltar el cubo, explica la producción y el riesgo de abandono y ofrece [un corral propio](comercios.md#los-gorrinos-de-josua). Saltar cualquiera de las dos charlas lleva al mismo objetivo. Las cuatro faenas se hacen una por una.
4. Si el jugador elige «Ahora no», queda libre para intentarlo de nuevo. Si le falta dinero o ya hay veinte dueños se conserva el saldo. Solo la compra de 3.000 monedas [registra la misión](../../server/publicRewards.js) y da hasta 80 XP. No hay premio en monedas. El corral empieza vacío y los animales se compran aparte. La [ficha del jugador](../../missionHistory.js) conserva su número, fecha y tiempo.

Cada jugador hace [su lección](../../server/pigLesson.js) por separado. Una baja fuera de la zona segura reinicia la lección si el jugador sigue cumpliendo los requisitos. Tras la compra ya no hay lección, incluso si se venden las parcelas o mueren todos los animales. El [guiño del cubo](comercios.md#qué-se-ha-contado-ya-en-la-tienda) se entiende sin conocer la oferta.

## A ras de suelo

**`kart` · Solo Todos contra todos · 10 minutos.** Entra a pie en el [taller García González](pueblo.md#el-cubillo-y-el-circuito) de El Cubillo. Se puede empezar sin huerta ni misión previa. El [Mecánico](personajes.md#el-mecánico) atiende a un piloto por turno. La bendición del cura impide conducir y empezar la prueba mientras dure.

1. El Mecánico señala el kart, cuenta sus tres noches de trabajo y dibuja en el aire [la vuelta por el pueblo](../../MAPA.md#circuito-urbano). Te explica que se sigue por Huertas hasta Barcelona y se pasa por la derecha de la rotonda de la plaza antes de salir por Zapateros. Tú te imaginas dentro de la fuente. Él escucha y sonríe. El Tendero ya tiene [una toalla a mano](comercios.md#qué-se-ha-contado-ya-en-la-tienda).
2. Pruebas el kart de serie entre conos, en la explanada. Son dos vueltas seguidas. Restablecer te lleva a la salida de la prueba con las dos vueltas por hacer. Si abandonas, mueres o agotas el tiempo, se libera el turno y puedes volver a intentarlo en el taller.
3. Al volver al taller el Mecánico te regala el kart. Advierte que se queda para el circuito y ofrece alargar el desarrollo a costa de la subida de Mayor. No se elige pieza ni se paga en esta escena.

La cuenta conserva el resultado y la experiencia, sin premio en monedas. Una vez completada, la misión se cierra. El Mecánico ofrece el [taller de mejoras](../../kartGarage.js). El historial de la misión mide el encargo entero. Las contrarrelojes por el pueblo tienen [sus propios registros](../../server/kart.js), con el montaje usado. El kart también da acceso directo a [Carrera](../../README.md#carrera-de-karts). No hay que marcar un tiempo antes de competir.

Fuentes en [los diálogos](../../shared/kartLesson.js), [las escenas del taller](../../kartQuest.js), [el turno y los controles de paso](../../server/kartLesson.js), [las piezas](../../shared/kartParts.js), [los premios](../../server/publicRewards.js) y [la ficha de misiones](../../missionHistory.js).

## De piedra y madera

**`builder` · Solo Todos contra todos · Sin límite de tiempo.** En el [alto de la Bolea](pueblo.md#el-ayuntamiento-y-la-vega), la marca señala la entrada del solar propio. Cuenta tanto la compra municipal como la de segunda mano. No se requiere haber visitado al Inversor ni tener huerta. Pasar por el halo sin confirmar deja la visita pendiente.

1. El [Albañil y el Peón](personajes.md#el-albañil-y-el-peón) han descargado una puerta de muestra junto al furgón blanco. El primero pregunta dónde dejarla. [Tú](personajes.md#tú) quieres conocer el precio del resto. Para empezar hacen falta 10.000 monedas, 400 de madera y 500 de piedra. Se admite madera de la mochila, los almacenes propios de la Vega y el remolque de leña cercano.
2. El Peón señala dónde conseguir el [pico](comercios.md#el-pico-de-cantera). El Albañil explica la ruta. En un corte a la [cantera](pueblo.md#la-cantera-de-el-horcajo), el Peón pica la roca y el remolquillo se llena. Cuando preguntas por los viajes, el Albañil te aclara que la piedra se guarda sola. Es una demostración privada. Ni el pico ni la carga pasan al jugador, que permanece en su solar.
3. En la Bolea te explican las [diez etapas](../../shared/homes.js), los balcones, el sótano, el garaje, las plantas y los muebles. El precio acumulado de las obras es de 200.000 monedas. Pides que dejen la puerta donde está. El Peón le recuerda al Albañil que le había dicho que se esperase a bajarla.

**Consecuencias.** Una sola escena protegida. Verla o saltarla abre el [menú de casa](../../server/homes.js), registra el tiempo y concede hasta 80 XP, sin monedas ni cobros. El furgón es de la cuadrilla y se retira al cerrar la escena. El jugador puede volver tras un corte antes de terminar. Si se vende el solar durante la visita, la entrega exige que el jugador aún figure como titular. El progreso confirmado se conserva al vender y no se repite al comprar otro. El [chiste del Tendero](comercios.md#qué-se-ha-contado-ya-en-la-tienda) funciona en cualquier orden.

Fuentes en [el guion](../../shared/builder.js), [la escena](../../builderView.js), [la misión](../../server/builderLesson.js), [la comprobación del solar y los premios](../../server/publicRewards.js), [el historial](../../missionHistory.js) y [la guía](../../missionGuide.js).

## Qué sobrevive a cada intento

- En la sala pública, los encargos con turno admiten un participante a la vez. Al morir, quedan libres. Se intenta reiniciar al reaparecer si nadie se ha adelantado, hay sitio y aún queda tiempo. En los encargos con plazo, morir no regala otros diez minutos. El río y las aves tienen turnos independientes con Axel. La pesca con el Inversor, [Más madera](#más-madera), [Por el surco](#por-el-surco) y [A todo cerdo](#a-todo-cerdo) llevan el progreso de cada alumno por separado.
- La máquina abandonada tras una baja queda a disposición de cualquiera durante dos minutos en el servidor. La pickup destruida tiene su propia reposición. Al entregar se retira el vehículo del encargo salvo el Montero público del Cazador. El de sustitución se retira. Desatascarlo conserva carga, desgaste y reloj.
- La ficha de jugador separa los modos y conserva totales y récords aunque falten entradas antiguas. Los últimos tiempos cubren hasta 32 resultados. Un récord no acredita qué escena se vio, qué chiste salió o por dónde se condujo.
- Se puede saltar una escena. Las instrucciones posteriores deben bastar por sí solas. Si el remate de un diálogo es imprescindible para jugar, convierte la parte necesaria en objetivo visible.

Consulta [los turnos y vehículos](../../server/missions.js), [la recuperación](../../shared/missionRecovery.js), [Individual](../../solo/main.js), [el historial](../../missionHistory.js) y [los resultados locales](../../solo/missionStats.js).
