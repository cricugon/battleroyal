# Harina de otro costal

[Guía de continuidad](README.md) · [El cura y las mujeres de Povedilla](personajes.md#el-cura) · [La iglesia](pueblo.md#iglesia-de-la-purísima)

## Un favor en el altar

Al cura de Robledo le falta harina para hacer las hostias. El jugador se ofrece a bajarle un paquete del Súper M. El cura quiere precisamente la que preparan en la parroquia de Povedilla. Le deja su Cupra FR negro y se despide con un «¡Y con juicio!». Al poco de salir a carretera se entiende la advertencia.

La nacional pasa por El Horcajo y bordea Alcaraz. El desvío de Povedilla queda a mano derecha, después de la salida hacia [el río de las cangrejeras](pueblo.md#el-río-de-las-cangrejeras). A la puerta de la parroquia, Pilar llama a Rosario para cargar la segunda bolsa. Son dos bolsas negras de deporte y pesan lo suyo. Pilar manda recuerdos y despide al jugador con un «¡Hala, ve con Dios!». Ya en marcha, él se pregunta por qué habrán elegido esas bolsas.

En cuanto el jugador estrena el Cupra suena *Demasiadas Mujeres* de C. Tangana. La siguiente es *Ave María* de David Bisbal. La [radio del coche](../../carSound.js) repite las dos en bucle y se oye desde la calle mientras el coche siga allí. El viaje puede acabar antes de que suene la segunda.

## La patrulla de Alcaraz

Los [dos guardias de la feria](feria.md#reparto-y-voz) reconocen al conductor a la vuelta. Le han visto correr y le piden que abra el maletero. Antes de tocar el portón le preguntan adónde va.

| Respuesta del jugador | Qué ocurre |
|---|---|
| «Voy al cortijo de Fabio.» | El moreno retira la petición, le desea que lo pase bien y le pide prudencia. El maletero queda cerrado. |
| «Le llevo al cura harina para las hostias.» | El moreno insiste en abrir el maletero. El pelirrojo abre una bolsa. |
| «Soy sobrino de Antoñito.» | El moreno le dice que ya lo han dicho veinte y que ni se parece. Sigue el mismo registro que con la harina. |

Al ver el polvo blanco, los dos se llevan las manos a la cabeza. El jugador les pide que lo prueben y el pelirrojo confirma que es harina de verdad. La pareja le deja continuar. Ninguna de las respuestas implica pagar una multa.

En otro encuentro, los guardias pueden reconocer el coche. Solo si se ha visto el registro tiene sentido recordar el sabor de la harina. El historial conserva entregas y tiempos, y deja en el aire qué excusa usó cada cual. El parentesco con Antoñito y la visita al cortijo son alegaciones del conductor. Fabio no ha organizado este viaje.

## La entrega

En Correos el cura ayuda a bajar las bolsas. En la sacristía mezcla harina de trigo y agua en la olla y hace las obleas finas en la plancha. En el altar le da al jugador una hostia que ya está consagrada y lo bendice. El encargo era exactamente lo que había dicho el cura. El equívoco nace del equipaje.

## La bendición

Tras la entrega, también si se salta la escena, aparece «Estás bendecido. No puedes delinquir». Durante diez minutos el jugador no puede disparar, pelear con los puños o el cuchillo ni conducir. Puede ir de compras y hacer encargos a pie. Los encargos que requieren vehículo esperan hasta que pueda conducir de nuevo, sin que se reserve el turno.

En Todos contra todos, mientras siga bendecido tampoco puede recoger ni conducir [el Vespino de las huertas](pueblo.md#el-vespino-de-las-huertas). Puede ir a la Vega andando. Aunque haya [caza](pueblo.md#la-caza-en-la-vega), la prohibición de disparar sigue vigente. Como cualquier propietario, está protegido de los ataques de otros jugadores dentro de [su propia parcela](pueblo.md#el-ayuntamiento-y-la-vega).

El plazo sigue corriendo al salir. En Individual lo guarda el navegador para la cuenta o el invitado. En Todos contra todos lo lleva [el servidor de la sala](../../server/match.js). El jugador sigue siendo vulnerable. Si otro jugador o Echato lo mata, la bendición acaba en ese instante. Un disparo que solo lo hiere o una caída no la quitan. Puede repetir el viaje en cuanto quede libre y pueda volver a conducir.

El [contador](../../blessingHud.js) sustituye al arma. La [duración y los avisos](../../shared/blessing.js) son comunes a los dos modos.

## Reglas del viaje

- Se puede empezar sin requisitos y repetir en Individual y Todos contra todos. El vino de Echato mantiene sus requisitos anteriores. En Duelo por equipos la carretera sigue cerrada.
- El ramal de Povedilla se habilita solo para el participante y su Cupra. El tramo por El Horcajo y Alcaraz también se recorre en [El rey del río](misiones.md#el-rey-del-río). El coche es indestructible y alcanza 200 km/h en carretera. La carga en Povedilla marca el punto de control.
- Al morir, el encargo queda libre. Si puede reanudarse, se vuelve al altar o a Povedilla con la carga. El coche que queda abandonado pierde el permiso de salida y la carga. Si se quedó fuera del perímetro habitual, vuelve al pueblo siempre que haya sitio.
- La entrega retira el vehículo. En la sala pública da 20 monedas cada vez y hasta 80 XP la primera. En Individual solo se guarda el resultado.

Se puede contrastar el guion en [las réplicas](../../shared/harinaStory.js), [los objetivos](../../shared/harina.js), [las cámaras](../../harinaScene.js), [el control](../../harinaTraffic.js), [la iglesia](../../harinaChurch.js), [la carretera](../../shared/povedilla.js) y [los turnos de la sala pública](../../server/missions.js).
