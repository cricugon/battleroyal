# Historias y decisiones de las misiones

[Índice y premios](README.md#encargos) · [Personajes](personajes.md) · [La feria](feria.md) · [El pueblo](pueblo.md)

## La primera siega

**El encargo.** Según [el alguacil](personajes.md#el-alguacil), el alcalde se ha empeñado en que el nuevo aprenda. El encargado de mantenimiento piensa que el campo está perfecto precisamente porque no deja que lo toque cualquiera. Mientras lo dice, la cámara enseña las calvas amarillas. Esa imagen anterior a la siega es la prueba que tiene el jugador cuando le echan la culpa al final.

1. En el campo de fútbol junto a la charca, frente a la piscina, el alguacil saluda, presume y señala la máquina. La presentación dura 34 segundos. Entre el segundo 3,6 y el 10 la cámara pasa del círculo central al área y muestra las manchas delante de la portería nordeste.
2. Aparece el cortacésped. Al subir suena *Baila Conmigo* de Dayvi, Víctor Cárdenas y Kelly Ruiz. La siega se mide por superficie nueva. Pasar una y otra vez por el mismo sitio no llena la cesta.
3. Al cubrir 208 de las 416 zonas, se para la recogida. El jugador vacía la cesta junto a la portería suroeste, la del parque, y vuelve a segar lo que falta. Las manchas del barrido y la descarga están en extremos distintos.
4. Al completar el campo se retira la máquina. El alguacil dedica los 14 segundos finales a encontrar calvas «que antes no estaban» y aconsejar otro oficio. El juego reconoce el trabajo y permite repetir. El tiempo de esta misión sin límite incluye la charla final.

**Lo que queda.** Se ha segado el campo. La responsabilidad de las calvas sigue en disputa. En Súper M hay una oferta de abono de broma. En la feria el propio alguacil se atribuye el riego. Ninguna de las dos alusiones necesita que el jugador haya segado antes.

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

Fuentes en [las dos conversaciones en la puerta](../../forageScene.js), [el teléfono y la emboscada](../../forageCall.js), [la carga y el daño](../../shared/forage.js), [los caminos](../../shared/forageAmbushSites.js) y [la puesta en escena de Javier](../../javier.js).

## Tu primera ¿vivienda?

**La visita.** En Todos contra todos se salta al patio de Mayor 31, en el cruce con Correos y Cubillico. La casa del mural de la Virgen de Cortes es la del [Inversor Misterioso](personajes.md#el-inversor-misterioso). La obra contigua es Cubillico 3. El jardín de césped artificial, las tres palmeras y la fuente de piedra forman parte permanente del mapa.

El Inversor dice que lleva tiempo observando al jugador y le perdona la entrada. Le manda subir por la escalera de la obra. Desde la última planta se ve un barrido silencioso de 4,8 segundos desde la torre de la iglesia hacia la plaza. Hay que volver al patio para oír la oferta. El Inversor solo aparece en escena y nadie puede dispararle. Al jugador sí pueden atacarlo durante la subida, la bajada y la elección.

**La cuenta de las viviendas.** Son **nueve** en total. El Inversor se reserva el ático. Las otras ocho son bajo A y B, primero A y B, segundo A y B y tercero A y B. El servidor sortea una al iniciar cada intento, con posibilidad de repetir. La mantiene en el diálogo, la elección y el resultado. No hay letra C ni un cupo común de ocho compradores para toda la sala.

| Situación de la cuenta | Cómo reconocerla | Qué se puede recordar en una secuela |
|---|---|---|
| Sin completar | No consta reserva ni final de esta misión. El panel indica `pending`. | Puede haber visitado el patio. Una visita interrumpida no acredita una decisión. |
| Oferta rechazada | Hay finales registrados sin reserva. El panel indica `declined`. | No se ha cobrado nada. El Inversor deja la puerta abierta y en la próxima visita puede ofrecer otro piso. |
| Reserva confirmada | El servidor guarda `housingReservation` con `flat` y `at`. El panel indica `paid`. | Se han descontado 100 monedas. Se puede mencionar el piso de esa cuenta y la promesa de aviso. No se puede repetir la misión. |

La opción de pagar queda visible y bloqueada sin saldo. El cobro se confirma al finalizar la conversación de aceptación. Ambos desenlaces completan la misión y optan a la experiencia de la primera vez. **Para retomar esta historia, comprueba la reserva**, aunque el historial diga que el jugador completó la visita varias veces. El piso ofrecido en una visita anterior puede ser distinto del reservado.

**Promesa abierta.** «Vete tranquilo, que ya te llamaré cuando tu piso esté listo». No hay fecha de entrega. Una futura llamada debe distinguir al que espera noticias del que se fue sin pagar. El comentario del metro de Súper M y la historia del señor con sombrero que cuenta Santi en la pickup pueden salir antes de la visita.

Fuentes en [los pisos y el texto](../../shared/housing.js), [la cámara](../../housingScene.js), [la elección](../../housingView.js), [la misión en el servidor](../../server/housingMission.js), [el cobro](../../server/publicRewards.js) y [los estados del panel](../../server/panelStats.js).

## Que no pare la feria

[La ficha de la feria](feria.md) reúne la avería del trío, las historias de la pickup, las dos salidas del control y el concierto. Para un guiño posterior importa distinguir **el pago de la multa**, que puede producirse antes de fracasar, de **la entrega**, que se puede completar gratis. El recibo del control es independiente de la reserva de la vivienda.

## No sirve cualquier vino

**Cubillico · Solo Todos contra todos · Una entrega por cuenta.** La última puerta a la izquierda al subir es la de [Echato](personajes.md#echato). Su marca aparece después de completar La primera siega, Cuatro alpacas, Tu primera ¿vivienda? y Que no pare la feria en la sala pública. Rechazar la reserva también cuenta. Mientras alguien hace el recado, Echato se queda en casa y desaparece del radar.

Dice que lleva tres días esperando a quien le suba una arroba. Le preguntas por qué no baja él. Se queja de que todos corren al verlo y le sugieres dejarse el fusil en casa.

En las [dos tiendas](comercios.md) basta decir «una arroba» para que sepan a quién va destinada. Puedes empezar por cualquiera. El Estanquero se excusa y pide que digas que ha salido a por cambio. El Tendero de Súper M se niega a darle vino a quien anda pegando tiros y propone que le lleves agua para lavarse. Tras la segunda negativa piensas «¿Y si miro en el Bar Nuevo?» sin dejar de andar. La cuenta conserva el acceso desde entonces. Al retomar el encargo con el bar ya abierto, se va directo allí tras hablar con Echato.

Al entrar, un barrido presenta la sala. Puedes moverte hasta la barra, pero solo sales cuando [Antonio](comercios.md#antonio-del-bar-nuevo) acaba su interrogatorio y te da la caja. Cada evasiva le da pie a insistir. Saltar sus parlamentos deja las preguntas pendientes.

| Lo que quiere saber | Qué le cuenta el jugador | Hasta dónde llega la historia |
|---|---|---|
| ¿Cuánto pide el hombre de la Virgen de Cortes? | Cien monedas por la reserva. Se queda el ático. | Si dices doscientas ha oído otra cifra. Si dices que nada sabes, medio pueblo te vio en la obra. El [Inversor](personajes.md#el-inversor-misterioso) puede seguir sin cobrar. |
| ¿Quién se llevó la mini de Joaquín? | «Fui yo». El [Caballista](personajes.md#el-caballista) dijo que se la prestaban. | Antonio apunta a un forastero si callas y luego dice que te vio cargar la paja. El supuesto robo sigue siendo un rumor. |
| ¿Cantó el alcalde con el alguacil? | El del jersey verde era el teniente de alcalde. Fabio estaba abajo. | Si le sigues la corriente dice que le extraña porque Fabio ya no bebe. Confundió lo que le contaron desde una mesa con la tele puesta. Véase [la feria](feria.md#qué-se-cuenta-por-el-pueblo). |

Al cuarto intento de pedir el vino, Antonio lo deja a cuenta de Echato. Este recoge la caja, la pasa al interior y paga **20 monedas** al recadero. La cuenta registra la entrega y cierra la misión. Echato vuelve a armarla cinco minutos después, salvo que esté atendiendo otro recado. Aún no se le ha visto saldar la cuenta del bar.

Fuentes en [diálogos y respuestas](../../shared/wine.js), [cámaras](../../wineScene.js), [caja y puerta](../../wineProps.js), [acciones](../../wineView.js), [turno de Echato](../../server/wineMission.js), [requisitos](../../server/wineProgress.js) y [premios](../../server/publicRewards.js).

## Qué sobrevive a cada intento

- En la sala pública cada encargo admite un participante a la vez. Al morir, queda libre. Se intenta reiniciar al reaparecer si nadie se ha adelantado, hay sitio y aún queda tiempo. En los encargos con plazo, morir no regala otros diez minutos.
- La máquina abandonada tras una baja queda a disposición de cualquiera durante dos minutos en el servidor. La pickup destruida tiene su propia reposición. Al entregar se retira el vehículo del encargo. Desatascarlo conserva carga, desgaste y reloj.
- La ficha de jugador separa los modos y conserva totales y récords aunque falten entradas antiguas. Los últimos tiempos cubren hasta 32 resultados. Un récord no acredita qué escena se vio, qué chiste salió o por dónde se condujo.
- Se puede saltar una escena. Las instrucciones posteriores deben bastar por sí solas. Si el remate de un diálogo es imprescindible para jugar, convierte la parte necesaria en objetivo visible.

Consulta [los turnos y vehículos](../../server/missions.js), [la recuperación](../../shared/missionRecovery.js), [Individual](../../solo/main.js), [el historial](../../missionHistory.js) y [los resultados locales](../../solo/missionStats.js).
