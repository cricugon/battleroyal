# Las voces de los mostradores

[Índice](README.md) · [Personajes](personajes.md) · [Misiones](misiones.md) · [Feria](feria.md)

En Súper M te conocen hasta la abuela. En el Estanco te han visto venir desde la esquina. Los dos te tratan como a un vecino, incluso en la primera visita. **El Tendero se mete contigo. El Estanquero se ríe de su propio desorden.**

## El Tendero de Súper M

**Calle Huertas, 16.** Corpulento, pelo oscuro muy corto, cejas marcadas, barba ligera en las mejillas y algo más tupida bajo la barbilla. Lleva un mandil azul con la M amarilla. Se inclina hacia el cliente, lo sigue con la mirada y mueve las manos al hablar.

Desde la puerta automática se ve la mesa de caja a la izquierda y la vitrina de carne y embutido a la derecha. Hay una balanza en la unión. A la izquierda de la entrada están la fruta y una puerta cerrada. Detrás de la caja hay ferretería. A la derecha se abren los pasillos repletos de género, las neveras y los arcones.

**Cómo escribirlo.** Entra al trapo antes de que le pidas nada. Te llama «artista», «figura» o «calamidad». Da por hecho que vienes de levantarte, que debes algo o que tu familia compra mejor que tú. Su mejor remate consiste en echarte y darte un motivo para volver. Reserva la salida de tono para alguna despedida.

> ¡Yee, bribón! ¿Qué se te ha perdío?
>
> ¿Te pongo un par de ensaimadas para tu abuela? Dile que he echao de más.
>
> ¡Anda, vete a la mierda! Y vuelve luego, que llega el pan.

### Qué se ha contado ya en la tienda

| Hilo | Lo que ya suelta el Tendero | Hasta dónde llega la broma |
|---|---|---|
| Echato | Ofrece una ristra de ajos por si aparece de noche y avisa de la esquina. | Los ajos no protegen de Echato. |
| La primera siega | Ofrece abono para tapar las calvas del campo. | Ya se ven al llegar. Deja que el Alguacil discuta de quién es la culpa. |
| Cuatro alpacas | Un candado para la mini porque alguien ha preguntado por ella. Una cuerda que el Caballista le paga «en pases». | No identifica a quien preguntó. No hay constancia de que nadie haya recibido los pases. |
| Tu primera ¿vivienda? | Ofrece un metro para «el piso ese que te han vendío». | Es un chisme. La reserva es opcional, cuesta 100 monedas y no equivale a recibir las llaves. |
| Que no pare la feria | Dos cinchas para los altavoces de la pickup. Confunde las cuerdas de guitarra con las de tender. | Funciona aunque aún no hayas conocido a los músicos. No cuenta qué ocurre en carretera. |
| Vida de pueblo | El whisky del cuñao, los envases sin devolver, el banco de la plaza, las migas y el pan. | Ni las deudas ni los parentescos de la broma forman parte de la ficha del jugador. |
| Puntería y maña | Pilas para el mando, alambre para el tractor del abuelo, una bombilla por si se te enciende. | Puede pinchar al jugador por su torpeza sin saber nada de sus estadísticas. |

## El Estanquero

**Calle Mayor, 9, junto a Caracol.** Alto, delgado, pelo blanco de largo medio y barba de dos días. Chaqueta de punto verde oscuro, camisa cruda y bolígrafo en el bolsillo. Atiende a la derecha. El mostrador de madera y cristal gira en L frente a la puerta.

Aquí hay poca luz y se pasa de lado. A la izquierda caben las neveras, los comestibles y la puerta privada. Detrás del mostrador hay tabaco, una puerta con cristal traslúcido y dos pasillos estrechos de ferretería, fuera del alcance del cliente. Los precios van a mano.

**Cómo escribirlo.** Primero te hace sitio. Luego te orienta con el cristal, un cajón o su letra a lápiz. Al despedirse da recuerdos o avisa de los coches que bajan. El humor sale de lo que tiene delante. No le pases los insultos del otro mostrador.

> Cuidado con las cajas, que aquí andamos justicos de sitio.
>
> Tengo de todo. Lo difícil es acordarme de en qué cajón.
>
> Hasta luego. Da recuerdos por casa.

## Lo que sí se compra

- **En ambos** hay munición, curas, blindaje y kit integral. Pagan una moneda por dos lotes del mismo producto ordinario de la mochila. No recompran especiales ni mejoras.
- **Súper M** vende cargadores ampliados y miras. Por tres monedas ofrece cinco segundos de inmunidad.
- **El Estanco** vende recarga rápida y empuñadura estable. El cigarrillo cuesta una moneda y el puro dos. Ambos quitan diez de vida y conceden cinco o diez segundos de inmunidad, respectivamente, al acabar de fumar.

En Todos contra todos son zonas seguras compartidas, con un turno por mostrador. En Individual solo se compran mejoras permanentes con cuenta y conexión. En Duelo por equipos ambos locales están cerrados. Los productos que aparecen en una ocurrencia o en una balda no se añaden al catálogo por eso.

## Cómo añadir una frase

1. Revisa la ficha de la misión y esta tabla. Elige un detalle que el vecino pueda haber visto u oído sin conocer las decisiones del jugador.
2. En [storeDialogue.js](../../storeDialogue.js) usa `lines` para el Tendero o `estanquero` para el Estanquero. Añade al final del grupo para conservar los índices que ya recuerda cada navegador.
3. El saludo `hello` aparece al entrar, aunque haya cola. Al conseguir turno se juntan saludo y oferta `offer`. La despedida `bye` puede salir sin haber comprado nada. Lee la frase junto a varias elegidas al azar. Ninguna debe necesitar una réplica concreta.
4. Cada tienda y cada grupo agotan su repertorio antes de repetir. La memoria se guarda por cuenta o invitado en el dispositivo y se comparte entre modos. **Las frases no consultan el historial de misiones.** Una alusión a una elección concreta requiere comprobarla en el juego o reescribirla como rumor.
5. Actualiza esta tabla al estrenar el guiño, retíralo de los borradores y comprueba la rotación con `node --test test/storeDialogue.test.js`.

## Borradores sin estrenar

Estas frases son propuestas y no aparecen en el juego.

- **Tendero · oferta** «¿Te echo una bolsa de semillas pa las calvas? Dile al Alguacil que son pa tu casa.»
- **Tendero · oferta** «¿Te echo unos tapones pa los oídos? Como tenga que cantar Fabio, cierro antes.»
- **Estanquero · despedida** «Si pasas por la obra, mira a ver si desde arriba se ve dónde he dejao el lápiz.»

## Fuentes

Consulta [el diálogo y su rotación](../../storeDialogue.js), [la atención al cliente](../../storeView.js) y [los turnos](../../server/storeCounter.js). Contrasta precios y efectos en [la tienda](../../shared/store.js) y [el inventario](../../shared/catalog.js). Para montar un plano, revisa [Súper M](../../superDecor.js), [el Estanco](../../estancoDecor.js), [el vestuario](../../online/avatarOutfit.js) y [el pelo](../../online/avatarHair.js).
