# Modos de juego

Aplica cada cambio a Individual, Todos contra todos y Duelo por equipos siempre que sea compatible, salvo que el usuario indique lo contrario. Comprueba los controles de teclado y los táctiles cuando corresponda.

Al terminar cada cambio, haz commit de los archivos correspondientes, sube el commit al repositorio Git remoto y comprueba que la rama remota se haya actualizado.

# Misiones

- Salvo indicación contraria, añade cada misión a Individual y Todos contra todos. El jugador puede repetirla tantas veces como quiera.
- Marca el inicio en el mapa y en el mundo con un halo de luz circular. Al entrar, ofrece una acción para confirmar sin interrumpir el juego. El jugador puede atravesar el halo y seguir de largo.
- Si el jugador muere, incluso a manos de otro jugador, reinicia la misión desde el último punto de control o desde el principio si no hay ninguno.
- Retira los vehículos especiales de la misión al terminarla. Si el jugador muere durante la misión en el servidor, deja el vehículo disponible para cualquiera durante dos minutos.
- Durante las cinemáticas, protege al jugador de todos los ataques y muéstralo semitransparente a los demás. Los diálogos se leen sin voz y aparecen progresivamente en varias líneas.
- Muestra en pantalla la instrucción correspondiente a cada acción de la misión.
- Al terminar, muestra los logros, las monedas y demás recompensas obtenidas y el tiempo empleado. Devuelve al jugador al mundo abierto.
