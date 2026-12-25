# Un cordero para San Antonio

[Índice](README.md) · [Misiones](misiones.md#un-cordero-para-san-antonio) · [El reparto de la feria](feria.md#reparto-y-voz) · [El Bar Nuevo](comercios.md#tabernero-del-bar-nuevo)

**El favor de Fabio.** Junto a los árboles entre la pista y el parque, el alcalde pregunta si te acuerdas del lío de los músicos. «¿Otra vez tiraos en la Venta?». Esta vez falta carne para la comida popular. Fabio asegura que hay varios pastores y que alguno te prestará un cordero. El jugador ya se huele el problema. «¿Prestao? ¿Y luego qué le devuelvo?».

Para que salga el círculo hay que haber terminado [Que no pare la feria](feria.md) y [No sirve cualquier vino](misiones.md#no-sirve-cualquier-vino) en ese modo. Fabio puede dar por hecho que se recogió al grupo. Desconoce si en aquel viaje hubo pago, rodeo o intentos fallidos. El permiso provisional para entrar en el bar durante el encargo de Echato no cuenta.

## El pastor y el rebaño

La pickup espera en el Camino de Viveros. El radar guía por Correos y Huertas hasta la izquierda del camino, pasado el cementerio según se sale del pueblo. Hay doce ovejas, [un pastor con cayado](personajes.md#el-pastor) y un perro. El pastor vigila, el perro está alerta a su lado y el jugador se lleva **una oveja viva**. Nadie da permiso en escena.

- La pickup ha de quedar a 42 m o menos del centro del rebaño. Agacharse antes de acercarse y escoger una de las de fuera permite salir sin alertar a nadie. El perro detecta de pie a 7,5 m y agachado a 3,15 m. El pastor mira en una dirección y distingue al jugador hasta 15 m de pie y 3,5 m agachado.
- Si el perro ataca, hay 5 s para abatirlo. Muerde una vez y puede quitar hasta 15 puntos de vida. Si sigue vivo al agotarse el plazo, el intento acaba sin premio.
- Si el pastor ve al jugador o este mata al perro, hay 10 s desde la primera alarma para coger una oveja y salir del radio de 13 m con ella. Se puede escapar a pie o en la pickup. Matar al perro después de que te vea el pastor no reinicia ese reloj. Al pastor se le lee mientras sigues jugando. Levanta el cayado y amenaza con partirte el palo en las costillas.

El jugador lleva la oveja en brazos y la sube por detrás a la caja. Viaja a la vista y baja de un salto en el parque. La carne entra en escena ya troceada. Queda sin aclarar de dónde sale ni qué fue de la oveja. Tampoco se sabe si ese pastor conoce personalmente a Fabio.

## Dos vueltas y una cuenta

| Camino desde el rebaño | Qué ven y qué pueden recordar los personajes |
|---|---|
| De vuelta por Huertas hacia el cuartel | El guardia moreno reconoce al de la pickup. El pelirrojo cuenta un pasajero de cuatro patas sin cinturón y pregunta si también viene a cantar. El jugador dice que lo manda el alcalde. La pareja pone la multa a nombre de Fabio y deja pasar la pickup. |
| Seguir camino arriba y bajar al pueblo por la N-322 | La pareja no interviene. Nadie habla de una denuncia al llegar al bar. |

El control está entre el cementerio y el pueblo. En [la feria](feria.md#el-control-del-cementerio) la emboscada del desvío queda en el otro extremo, tras la curva del portón rojo. Son dos encuentros distintos. Los guardias de San Antonio nunca exigen dinero en carretera ni llevan al conductor al calabozo.

## La sartén y la charanga

En la pista se recoge la leña y se lleva a la hoguera. Cada gesto tiene una acción y un plano. Prender el fuego, echar aceite, dorar ajos, añadir carne, salar, remover dos veces y recoger la sartén. La pickup vuelve a llevar carga, esta vez sobre una tabla. La entrega se hace **en la explanada del Bar Nuevo**. El [Tendero de Súper M](comercios.md#qué-se-ha-contado-ya-en-la-tienda) ofrece ajos para la sartén de Fabio. Es un chiste que se entiende antes de conocer al alcalde.

Fabio felicita al jugador. Sin multa ofrece la primera tapa. Con multa protesta porque ni ha salido de la pista. En Todos contra todos avisa de que descuenta diez del premio. En Individual le toca pagarla a él. El alcalde aparece entre el público con el jugador. El **teniente de alcalde**, con jersey verde, y el **alguacil**, de marrón, se suben a bailar cada uno a una mesa. En el ferial cantaban a los micros. Aquí manda la charanga.

La **charanga de San Antonio** son seis músicos sin nombre con polos azules. Dos trombones de varas, dos trompetas, caja y bombo. Tocan *La Amapola en Robledo*. Los vecinos brindan, dan palmas y bailan. El salón, los músicos y las mesas de esa fiesta se ven durante el desenlace del participante. Las partidas y los pedidos de los demás siguen su curso. La grabación dura 89,234 s. El plano final aguanta hasta los 90 s o hasta pulsar Saltar.

## Qué se guarda

Misión repetible, sin límite general de tiempo. Un participante a la vez en Todos contra todos. La pickup queda reservada al participante. Tras una baja se libera vacía durante dos minutos y se intenta reiniciar el encargo al reaparecer. Si falla la huida, se puede volver al círculo. La fiesta se puede saltar sin alterar el tiempo registrado, que acaba al entregar la sartén.

En **Todos contra todos** se suman 20 monedas, o 10 con multa, y hasta 80 XP la primera vez. La multa no toca el saldo previo. El recibo público guarda `fined` por entrega. En **Individual** se guardan tiempos sin premio ni gasto. Un récord local no dice nada sobre la ruta, el pastor ni el perro. En Duelo por equipos no hay encargo.

## Fuentes

- [Diálogos](../../shared/corderoStory.js), [reglas y puntos del mapa](../../shared/cordero.js), [instrucciones y gritos](../../corderoView.js) y [rutas del radar y del mapa](../../corderoRoutes.js).
- [Pastor](../../corderoField.js), [animales](../../corderoAnimals.js), [gestos de cocina](../../corderoCook.js), [fuego](../../corderoStove.js), [sartén](../../corderoMeal.js) y [cargas](../../carView.js).
- [Planos y control](../../corderoScene.js), [salón](../../corderoParty.js), [músicos](../../corderoBand.js) y [audio](../../sound.js).
- [Individual](../../solo/main.js), [servidor](../../server/missions.js), [premios](../../server/publicRewards.js), [historial](../../missionHistory.js) y [pruebas de ambas rutas](../../test/corderoServer.test.js).
