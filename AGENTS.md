# Modos de juego

Aplica cada cambio a Individual, Todos contra todos y Duelo por equipos siempre que sea compatible, salvo que el usuario indique lo contrario. Comprueba los controles de teclado y los táctiles cuando corresponda.

Al terminar cada cambio, haz commit de los archivos correspondientes, súbelo a `origin/main` y comprueba que la rama remota coincide con el commit local. Ese envío inicia el despliegue automático en Render. En el mismo turno, sigue el [despliegue](DEPLOY_RENDER.md) hasta comprobar que la nueva versión está publicada y que `/health` responde correctamente. Si el usuario pide trabajar solo en local, espera su aviso para publicar.

# Continuidad narrativa

- Antes de crear o modificar una misión, un personaje, una escena o un diálogo, lee el [índice de continuidad](docs/continuidad/README.md) y las fichas relacionadas. Comprueba quién conoce a quién, qué ha visto cada uno y qué puede haber elegido el jugador.
- En el mismo cambio, actualiza el índice y las fichas afectadas de `docs/continuidad/`. Incluye a los personajes nuevos aunque solo aparezcan por teléfono o de oídas. Anota carácter, aspecto, forma de hablar, relaciones, lugares, historia, variantes, consecuencias y cabos sueltos. Enlaza las fuentes del juego. Si un personaje vuelve, amplía su ficha y enlaza las apariciones en ambas direcciones.
- Distingue lo que ocurre de lo que cuenta un vecino, lo que depende de cada partida y lo que solo es una idea. Si se corrige un dato, actualiza también las referencias antiguas. Si se usa un borrador, pásalo a los guiños estrenados e indica dónde aparece. No guardes fotos, datos privados ni rutas personales en la guía.
- Al añadir una misión o personaje, busca un guiño que encaje en las tiendas, las charlas de viaje u otra escena. Comprueba que se entiende aunque se juegue en otro orden y evita desvelar finales. Si depende de una decisión, comprueba el estado real de ese jugador antes de mostrarlo.
- Antes del commit, contrasta los nombres, las ramas y las consecuencias con el juego, comprueba los enlaces y añade los Markdown actualizados al mismo commit que el cambio narrativo.

# Misiones

- Salvo indicación contraria, añade cada misión a Individual y Todos contra todos. El jugador puede repetirla tantas veces como quiera.
- Las misiones solo otorgan monedas y experiencia en Todos contra todos. En Individual no concedas esos premios, ni en la cuenta ni en el navegador. Completar una misión en Individual nunca consume el premio de la primera victoria en Todos contra todos.
- Marca el inicio en el mapa y en el mundo con un halo de luz circular. Al entrar, ofrece una acción para confirmar sin interrumpir el juego. El jugador puede atravesar el halo y seguir de largo.
- Si el jugador muere, incluso a manos de otro jugador, reinicia la misión desde el último punto de control o desde el principio si no hay ninguno.
- Retira los vehículos especiales de la misión al terminarla. Si el jugador muere durante la misión en el servidor, deja el vehículo disponible para cualquiera durante dos minutos.
- Durante las cinemáticas, protege al jugador de todos los ataques y muéstralo semitransparente a los demás.
- Muestra los diálogos sin voz, poco a poco y en varias líneas. Usa un ritmo pausado, de unas 10 letras por segundo, y deja cada frase completa al menos dos segundos en pantalla antes de pasar a la siguiente. Sincroniza los gestos y la cámara con el texto.
- Ofrece un botón visible para saltar cada cinemática desde el comienzo, con acceso por teclado, mando y pantalla táctil. Al saltarla, continúa desde el mismo punto que al verla entera, con los mismos objetivos y recompensas.
- Muestra en pantalla la instrucción correspondiente a cada acción de la misión.
- Al terminar, muestra los logros y el tiempo empleado. En Todos contra todos muestra también las monedas y la experiencia obtenidas. Devuelve al jugador al mundo abierto.
- Incluye cada nueva misión en la sección Misiones de la ficha del jugador. Separa los resultados por modo y conserva el número de veces completada, el récord personal, las fechas y los últimos tiempos.
- Al crear una misión, revisa si algún personaje, objeto o suceso da pie a un guiño gracioso o interesante del tendero de Súper M. Si encaja, añade la frase a los saludos, ofrecimientos o despedidas de `storeDialogue.js`, con su tono de pueblo y sin desvelar el desenlace.
