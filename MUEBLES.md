# Muebles de la Vega

Al añadir un mueble o cambiar un requisito, usa [el catálogo compartido](shared/furniture.js) como fuente de los niveles, costes y dimensiones. La [guía del jugador](README.md#fabricar-muebles) recoge las recetas vigentes.

## Comprobaciones para cada mueble

1. **Receta.** Conserva un identificador estable y define `name`, `level`, `cost`, `cols` y `rows`. El nivel 1 significa que basta con tener la mesa de Axel. El [inventario de madera](shared/woodStore.js) inicializa a cero las piezas nuevas en partidas antiguas.
2. **Progreso.** Comprueba el nivel en la [lista general](online/progress.js) junto a armas y accesorios, en el filtro **Muebles** y en el [resumen de subida de nivel](online/experience.js). [Los desbloqueos](shared/levels.js) se generan desde el catálogo. Se desbloquea la receta y se sigue pagando la madera al fabricar.
3. **Servidor.** [Al fabricar](server/woodStore.js), comprueba la mesa, la experiencia guardada, la madera y la revisión en la misma operación. Mantén utilizables los muebles anteriores. La única excepción de nivel es el primer leñero durante la fase de fabricación de [Más madera](server/woodLesson.js). Prueba que esta excepción nunca permita otra receta.
4. **Inventario y mesa.** Revisa [la mochila](online/bag.js), [la ficha de fabricación](online/wood.js) y [su ilustración](online/woodArt.js). Muestra el nivel necesario, la madera, las casillas, el uso y las unidades disponibles. Bloquear la fabricación debe dejar accesible la colocación de las unidades que ya tenga el jugador.
5. **Plano y mundo.** Revisa [selección y huella](shared/woodStore.js), [controles del plano](online/woodLayout.js), [plano e interacciones cercanas](online/woodPlan.js), [modelo 3D](woodFurniture.js) y [vista de la huerta](vegaView.js). Comprueba lindes, solapamientos, orientación, traslado con contenido, recogida en vacío y uso por el dueño. Si se puede entrar, indica la puerta en el plano y comprueba las colisiones para los visitantes. Si lleva tejado, inclúyelo en la [superficie de lluvia](rain.js).
6. **Guías y pruebas.** Actualiza [el manual del juego](vegaField.js), [el mapa](MAPA.md#la-vega-del-cubillo), el README y las [fichas afectadas](docs/continuidad/README.md). Cubre el nivel anterior y el mínimo, madera insuficiente, persistencia y controles de teclado y táctiles. Revisa las pruebas de [niveles](test/levels.test.js), [mesa](test/woodClient.test.js), [servidor](test/woodStore.test.js) y [partida compartida](test/superIntegration.test.js). Ejecuta `npm.cmd test` con una base de pruebas local.

## Ampliaciones de la cabaña

La [cabaña](cabinModel.js) tiene un espacio diáfano y la puerta en el centro de la fachada sur. El [modelo de colisión](shared/cabin.js) usa como origen el centro de las 25 casillas. La sala comparte la posición del edificio con los visitantes. El interior todavía no admite objetos.

Cuando se añadan muebles interiores, guarda sus posiciones relativas a ese origen. El traslado dentro de una huerta conserva los datos de la pieza y mueve su espacio privado en `woodStorage.<parcela>.<casilla>`. Si se usa ese espacio, incluye los objetos interiores en la comprobación de ocupación antes de permitir que se guarde la cabaña. Comparte únicamente la información visual necesaria, conserva los permisos de acceso y comprueba que la puerta siga siendo transitable con cada ampliación.
