# Robledo Royale

Para escribir nuevas historias, consulta la [guía de continuidad de Robledo](docs/continuidad/README.md). Reúne las voces de los personajes, los encargos, las decisiones del jugador y los chascarrillos que ya circulan por el pueblo. Contiene desenlaces.

## Desplegar en Render + MongoDB Atlas

El proyecto incluye `render.yaml` para ejecutar el servidor Node en Render y desplegar automáticamente los cambios de GitHub. Sigue la [guía de despliegue](DEPLOY_RENDER.md) para conectar el repositorio y configurar MongoDB Atlas.

Juego 3D de navegador con una sala pública y duelos privados de hasta 24 jugadores por partida. La partida compartida sigue en marcha al abrir los menús. El modo individual es independiente y se puede descargar desde su menú.

En la portada, **Recorrer Robledo** abre el plano de calles. Permite saltar al modo individual y contrastar el mismo lugar con Street View. La [guía del mapa](MAPA.md) explica la cobertura y los puntos pendientes de confirmar.

## Arranque rápido con Docker

Descomprime el ZIP en una carpeta y abre una terminal en la carpeta que contiene `compose.yaml`. Con Docker y el complemento Docker Compose instalados, ejecuta

```sh
docker compose up --build -d
docker compose ps
```

La primera compilación descarga las imágenes y los paquetes de npm. Cuando ambos servicios estén en estado `healthy`, abre [http://localhost:3000](http://localhost:3000) en el equipo servidor.

Para jugar en la misma red, cada invitado abre la dirección IP privada del equipo servidor con el puerto 3000 en su navegador. Por ejemplo, si el equipo tiene la IP 192.168.1.50, la dirección es `http://192.168.1.50:3000`. Autoriza el tráfico TCP de ese puerto en la red local de confianza. Cada jugador debe pulsar **Crear cuenta** y elegir un nombre diferente. Una misma cuenta solo puede ocupar una plaza. Usa contraseñas exclusivas del juego.

- El archivo `.env` es opcional. Para cambiar el puerto, copia `.env.example` a `.env`, cambia `PORT` y vuelve a ejecutar el comando de inicio.
- Para ver el diagnóstico del servicio, abre `/health` o usa `docker compose logs -f app`. En `/api/status`, `players` cuenta a quienes juegan en la sala pública y `waiting` a quienes esperan el próximo duelo.
- Para detenerlo usa `docker compose down`. Las cuentas y las estadísticas se conservan en el volumen de MongoDB. Evita la opción `-v` si quieres conservar los datos.
- La aplicación usa Node.js 22. MongoDB 8 está en una red interna de Docker, sin puerto publicado en el equipo. El servidor no necesita claves de Google ni acceso a servicios cartográficos en ejecución.

## Arranque directo con Node.js

Tras clonar el repositorio, con Node.js 22 o superior y MongoDB local en el puerto 27017, ejecuta en la carpeta del juego

```sh
npm ci --include=dev
npm run build
npm start
```

Si usas un ZIP que ya incluye la compilación en `dist` y `public`, basta con `npm ci --omit=dev` y `npm start`.

Si usas otra base de datos, define `MONGODB_URI` en el entorno del proceso. Por defecto es `mongodb://127.0.0.1:27017/robledo`. También puedes definir `MONGODB_DB` para cambiar el nombre de la base, `PORT` para el puerto HTTP y `HOST` para la dirección de escucha. El inicio directo con npm lee las variables del sistema. Con un archivo .env ya preparado puedes ejecutar `node --env-file=.env dist/server.mjs`.

## Acceso desde Internet

La configuración de inicio está pensada para una red de confianza. En HTTP las credenciales se transmiten sin cifrado. Para jugar por Internet, instala el servidor en un equipo accesible para todos y usa HTTPS y un proxy inverso. Sirve la página, /api/ y /socket.io/ bajo el mismo origen. El proxy debe reenviar las cabeceras Host, X-Forwarded-Proto y X-Forwarded-For, permitir la actualización a WebSocket y mantener un tiempo de espera superior a 30 segundos. Mantén el sondeo HTTP disponible como alternativa.

En una instalación con un solo proxy de confianza, limita el acceso a la aplicación a ese proxy, por ejemplo publicando en Compose `127.0.0.1:3000:3000` si el proxy corre en el mismo equipo. Configura `PUBLIC_ORIGIN=https://juego.ejemplo.es` con tu dominio real, `COOKIE_SECURE=1` y `TRUST_PROXY=1`. No expongas MongoDB a Internet. Para una base externa, usa autenticación y permisos restringidos a la base del juego. Protege las credenciales y haz copias del volumen. El registro del juego está abierto a quien pueda llegar a la web.

Las contraseñas se derivan con scrypt y una sal única. Las sesiones usan una cookie HttpOnly de siete días y el servidor solo guarda la huella de cada token. Hay límites de solicitudes e intentos de acceso. Para un grupo de más de 18 jugadores que se registran desde una misma IP en menos de un minuto, respeta la espera que indique la aplicación.

## Reinicios y cambios de modo

La primera vez que entres con tu cuenta en la portada del servidor verás una explicación de los [avisos de reinicio](AVISO_REINICIO.md). Pulsa **Entendido** para continuar. Cuando aparezca la banda superior, espera a que vuelva el servidor antes de empezar otra misión. Una actualización puede interrumpir una misión en curso. Los resultados ya guardados, el saldo y el progreso de la cuenta se mantienen.

En **Todos contra todos** puedes volver al punto donde estabas incluso después de un reinicio. Si el sitio está ocupado o no es accesible, el juego busca un punto libre cerca. Los vehículos compartidos quedan disponibles y los viajes de misión tienen sus propias reglas. Si has muerto, reapareces de la forma habitual.

### Vehículos después de un reinicio

Si ibas conduciendo, vuelves a pie junto al vehículo parado. La partida conserva el lugar, la orientación, los daños y la carga. Tu Vespino y el todoterreno con remolque siguen siendo de uso personal. El Montero y los turismos siguen disponibles para otros jugadores, con sus piezas de caza en el maletero.

El tiempo de devolución **sigue corriendo durante el reinicio**. Si al Montero le quedaban cinco minutos de los treinta y el reinicio dura uno, le quedan cuatro. Un turismo abandonado vuelve a los dos minutos. Si el plazo ya se cumplió, busca el vehículo en su plaza habitual. Si la plaza está ocupada, espera a que se despeje. La carga viaja con el vehículo.

Los coches de las misiones se rigen por cada encargo. Si estabas trabajando con tu tractor, vuelve a elegir la misma labor y el mismo producto en la parcela para continuar.

- En pausa, **Cambiar de modo** vuelve a la portada y guarda tu equipo. También se conserva si vas al circuito, aceptas una invitación a otra modalidad o se corta la conexión. La mochila del pueblo se recupera al volver a Todos contra todos y queda separada del equipo del duelo.
- **Salir** deja atrás las armas, la munición, los consumibles, la leña suelta y las capturas de la mochila. La posición, las herramientas permanentes, las jaulas con sus aves, la carga del [remolque del alguacil](#vender-leña-al-alguacil) y el contenido de los muebles se mantienen.
- Si el navegador se cierra sin una orden de salida, el servidor conserva la carga. Una recarga o un corte de red pueden producir la misma desconexión que cerrar una pestaña.

## Cambiar de dispositivo

Si tu cuenta ya está jugando o en la cola de un duelo, al entrar en multijugador verás **¿Quieres jugar aquí?**. Pulsa **Cancelar** o **Esc** para dejar la otra partida como está. Si eliges **Jugar aquí**, el juego espera a que el mapa esté listo y el servidor admita la conexión antes de cerrar la sesión en el otro dispositivo. Si ambas pestañas comparten la misma sesión, solo se desconecta la partida de la pestaña anterior.

Al elegir el mismo modo conservas la partida, el equipo y la puntuación, o tu puesto en la cola. Si eliges otro modo, sales del anterior. El aviso indica cuándo el cambio implica abandonar un duelo en curso. El modo Individual funciona de forma independiente.

## Convivencia y reportes

En **Jugadores en línea**, pulsa la bandera junto al nombre o abre el perfil y elige **Reportar**. Revisa el nombre antes de pulsar **Enviar reporte**. También puedes hacerlo desde las colas de duelo y de karts. Usa esta opción para avisar de acoso, insultos o trampas.

Si **4 cuentas distintas** reportan a un jugador en **menos de una hora**, el servidor lo expulsa y bloquea su cuenta y su IP durante **12 horas**. El bloqueo afecta a otras cuentas que usen esa misma IP. Solo se admite un reporte por cuenta contra el mismo jugador en la última hora. Repetir el envío no renueva el plazo. El servidor conserva los reportes al reiniciarse.

## Avisos de actividades

En **Todos contra todos**, cuando alguien abre una cola de **Duelo por equipos**, **Carrera de karts**, **Brisca** o **Dominó**, aparece un aviso durante **18 segundos**. También lo recibes al entrar al servidor si la cola sigue abierta y quedan plazas. Muestra quién organiza la partida, cuántos se han apuntado y, en el bar, la apuesta por persona. Si te falta algún requisito, el aviso indica el motivo en lugar de ofrecerte entrar.

Pulsa **Unirme** o **Y** para aceptar el aviso seleccionado. Si hay varios, usa **Mayús + Y** o la flecha del aviso en el móvil para cambiar de actividad. Puedes cerrar un aviso con **×** o seguir jugando. Desaparece al caducar, al empezar la partida o al quedarse sin plazas.

- En [Duelo](#duelo-por-equipos) y [Carrera](#carrera-de-karts) sales de Todos contra todos y conservas tu puesto mientras carga la cola. Para correr necesitas haber conseguido el kart.
- En [Brisca y Dominó](#brisca-y-dominó) vas directamente a una silla libre del Bar Nuevo. Al unirte aceptas la apuesta indicada. Las monedas se descuentan al empezar. Debes haber desbloqueado el bar y tener saldo suficiente.

### Invitar desde la cola

Cualquier jugador apuntado a una de esas cuatro actividades puede pulsar **Invitar**. Verás a los demás jugadores conectados y el modo en el que están. Elige a una persona o pulsa **Invitar a todos**. Usa **Actualizar** si acaba de entrar alguien.

Cada cuenta recibe **una sola invitación personal por partida**, aunque la envíen varias personas o cambie el administrador. La marca **Invitado** es común a toda la cola. Si el aviso general sigue visible, aparece ahí el nombre de quien te invita y se conserva la cuenta atrás. Si ya caducó, la primera invitación personal abre un aviso de 18 segundos. Al cerrar con **×** dejas de recibir avisos de esa partida. Una cola nueva vuelve a admitir invitaciones.

Si estás esperando un duelo o una carrera y cumples los requisitos de la otra cola, puedes pulsar **Cambiar de cola** para dejar tu puesto y reservar el nuevo. Durante una partida en marcha, incluida una de Individual con sesión iniciada o una contrarreloj, la invitación es informativa y puedes seguir jugando.

## Niveles y experiencia

Abre **Progreso** junto a tu avatar para ver tu nivel, los puntos que te faltan y las recompensas de los 100 niveles. **Ir a nivel** lleva al nivel que elijas y **Avatar exclusivo** filtra los trajes y accesorios. En **Muebles** verás las [recetas de la mesa de trabajo](#fabricar-muebles) con su nivel, coste en leña y tamaño en casillas. Las cuentas nuevas y las que ya existían empiezan en el nivel 1 con 0 XP. Los duelos anteriores a esta actualización se mantienen en el historial sin otorgar puntos retroactivos.

En **Todos contra todos** ganas 80 XP la primera vez que completas cada misión. También sumas experiencia al terminar un **Duelo por equipos** con premios, con al menos dos jugadores conectados en cada equipo y sin bloqueo por inactividad. Quien abandona el duelo se queda sin premio. La pantalla final y el historial muestran tus XP por equipo e individuales.

| Resultado | XP |
|---|---:|
| Victoria | 80 |
| Empate | 40 |
| Derrota | 20 |
| Cada una de tus primeras 10 bajas | 3 |
| Al menos una baja y tantas bajas como muertes o más | 5 |

El primer ascenso cuesta 60 XP. El coste aumenta en cada nivel hasta acumular **100.000 XP en el nivel 100**. Una victoria con 5 bajas y 5 muertes suma 100 XP, lo que supone 1.000 victorias de ese tipo. Los puntos se acumulan en tu cuenta y se conservan al cambiar de modo.

Cada ascenso del 2 al 100 da una skin de arma. Empiezas con acabados comunes y los seis últimos niveles dan uno legendario por arma. Estas 99 skins también pueden salir en cajas. Si ya tenías una, recibes otra copia. Hay además 17 premios de avatar que solo se desbloquean por nivel.

### XP por trabajo

En **Todos contra todos** también puedes subir de nivel con tus tareas en el mundo abierto. Consulta los puntos en **Progreso → XP por trabajo**. Un aviso junto al saldo suma lo que acabas de hacer y destaca las subidas de nivel. Si estás en la tienda, en el inventario o viendo una escena, lo verás al volver al juego.

| Tarea | XP por hacerla | XP por vender |
|---|---:|---:|
| Abatir un ciervo, jabalí, buitre o lince con el permiso correspondiente | 5 | 3 por la pieza entera |
| Despellejar una pieza | 1 | 1 por cada parte |
| Abatir una perdiz, torcaz o conejo | 2 | 1 por pieza |
| Pescar un pez que quepa en la mochila | 2 | 1 por pez |
| Recoger cangrejos de tus redes | 0,05 por cangrejo | 0,05 por cangrejo |
| Enjaular un pájaro de tu palo | 2 | 1 al venderlo a Axel |
| Sembrar una casilla labrada | 0,10 | — |
| Regar una planta a mano | 0,05 por planta y día | — |
| Cosechar una casilla madura | 0,25 por corte | 0,05 por fruto |
| Terminar de talar un chopo o un árbol de la senda con hacha o motosierra | 1 | — |
| Fabricar un mueble | 0,10 por unidad de leña gastada | — |
| Completar los cuidados diarios de las gallinas | 0,50 por gallina | — |
| Fabricar un cebo de lince | 2 | — |

Las fracciones se guardan en la cuenta. Por ejemplo, recoger 15 cangrejos da 0,75 XP y venderlos suma otros 0,75 XP. Vender toda la cosecha de golpe o en varios lotes da la misma experiencia.

El trabajo de la azada cuenta al sembrar. Cavar y tapar la misma casilla, dejar que riegue la reguera, recoger otra vez una pieza o mover un mueble no da puntos. Las prácticas de misión conservan su propio premio. Si la patrulla te quita la pieza, no cobras la XP de venta.

## Personalizar el avatar

En la portada, pulsa **Avatar y armas** bajo tu nombre o al iniciar sesión. Al registrarte, pulsa **Crear cuenta y personalizar avatar**.

El vestuario permite combinar dos modelos, 12 peinados, 8 colores de pelo y 8 tonos de piel. En **Ropa** tienes 8 trajes iniciales y otros 8 que desbloqueas al subir de nivel, desde Leñador en el 8 hasta Centenario en el 100. En **Gafas y gorros** puedes elegir entre 7 modelos de gafas y 5 complementos para la cabeza, o quitártelos. Puedes probar las prendas bloqueadas y guardarlas al alcanzar el nivel indicado. Arrastra el personaje para girarlo y pulsa **Cara** o **Cuerpo** para cambiar la vista.

**Guardar avatar** asocia el aspecto a tu cuenta en MongoDB. Puedes cambiar de dispositivo sin perderlo. Si cierras con la X, se descartan los cambios. Las cuentas que aún no han guardado su avatar conservan su personaje original. La ropa es estética y el brazalete sigue indicando el equipo.

### Skins de armas

En **Avatar y armas → Armas**, elige el tipo de arma, selecciona una skin desbloqueada y pulsa **Guardar cambios**. Puedes elegir un acabado distinto para cada una de las seis armas, ver las bloqueadas sin cambiar tu selección y volver a **Original** cuando quieras. Hay 60 acabados por arma, 12 de cada rareza.

La selección se guarda en tu cuenta y se aplica al recoger cualquier arma de ese tipo, aunque la haya soltado otro jugador. Los demás ven tu acabado. Es un cambio visual que conserva el daño, el alcance y la cadencia. **Individual** también usa tus skins si tienes una sesión abierta en el servidor. El archivo descargado sin conexión usa las armas originales.

## Historial de capturas

En el perfil, junto a **Misiones**, pulsa **Capturas**. Durante la partida abre **Pausa → Mis capturas**. Elige el modo y pulsa **Peces**, **Cangrejos**, **Pájaros** o **Caza** para filtrar. Pulsa de nuevo el mismo filtro o **Ver todas** para quitarlo. Con mando, L1 y R1 cambian de modo en la cabecera y de página en la lista.

Cada registro muestra la fecha, la hora local y el lugar de captura. Las capturas de los tutoriales se identifican en la lista.

- **Peces** muestra la especie, el peso y el récord de peso. Si el pez volvió al agua al pescarlo, queda anotado.
- **Cangrejos** suma los ejemplares y guarda un registro por red recogida, con la cantidad y el peso del lote. El récord es el número máximo en una sola red.
- **Pájaros** muestra la especie, el color y el tamaño de cada captura con liga, incluido el jilguero de práctica. La ficha también cuenta los ejemplares excepcionales. El ave se anota al enjaularla y sigue en el historial aunque [la sueltes después](#soltar-pájaros). En Todos contra todos, indica cuánto vale cada ave enjaulada y marca como **Botín** las que recogiste de palos abandonados.
- **Caza** registra las siete especies de [la Vega](#caza-en-la-vega). Cada ficha muestra la talla relativa a su especie, el estado y el último impacto. Identifica la caza menor y la ilegal. En ciervos y jabalíes también indica las puntas por asta o la talla de los colmillos y el coto cuando corresponda.

El historial empieza con las nuevas capturas y se conserva al venderlas o perderlas. En **Todos contra todos** es privado y se guarda en tu cuenta. En **Individual** se guardan las últimas 500 fichas en el dispositivo y se conservan los totales y récords, separados por cuenta o invitado. Para gestionar las piezas que aún llevas encima, usa el inventario o, en Individual, **Pausa → Bolsa de pesca**.

## Historial de partidas

En la portada, abre **Historial** bajo tus estadísticas. Si todavía tienes que iniciar sesión, escribe tu nombre y contraseña y pulsa **Mi historial**. Cada jugador puede consultar sus propias fichas. Se guardan en la colección `matchHistory` de MongoDB y puedes verlas desde cualquier dispositivo.

Filtra por modo para consultar el tiempo jugado, las bajas y muertes, la mejor racha y el máximo de bajas en una partida. Abre una fila para ver la fecha, la duración, las bajas por arma o apoyo y los rivales que eliminaste o te eliminaron. La cronología muestra los 100 eventos más recientes de esa partida. Los totales y récords incluyen todos los eventos.

- **Todos contra todos** guarda una partida por cada visita a la sala. Si se corta la conexión, tienes 25 segundos para volver a la misma visita. Volver al menú la cierra. La mochila y la posición se guardan por separado.
- **Duelo por equipos** se registra desde el inicio del duelo. Al terminar se guarda la clasificación de ambos equipos, tu puesto y el marcador azul y rojo. Los abandonos e interrupciones se distinguen de las victorias, derrotas y empates. Si un apoyo consigue una baja tras tu salida, la ficha lo indica.

Las partidas en curso se actualizan con cada baja y periódicamente durante el juego. El historial empieza al instalar esta versión. Los totales anteriores siguen en el perfil.

## Panel privado de jugadores

Abre `/panel` en la misma dirección del juego. El acceso es independiente de las cuentas de jugador. La sesión dura dos horas como máximo y termina si se reinicia el servidor. Usa **Cerrar sesión** al acabar. El panel es de consulta y no permite modificar cuentas, premios ni partidas.

- Busca por nombre, filtra por modo o pulsa **en línea**. Puedes ordenar por conexión, partidas, tiempo, nivel, bajas o misiones. El resumen superior incluye todas las cuentas aunque filtres la tabla. Pulsa **Actualizar** para volver a consultar el servidor.
- En **Inversor Misterioso**, pulsa **Han pagado** o **Sin pago**. Los contadores incluyen todas las cuentas. Dentro de **Sin pago** puedes separar las ofertas rechazadas de las misiones sin completar. Pulsa el estado del jugador para ver en **Misiones** el piso reservado, las 100 monedas y la fecha del pago, o el motivo por el que aún no tiene reserva. La ficha separa esa reserva de la aportación posterior de 1.000 monedas en [A peso de oro](#a-peso-de-oro).
- Abre un jugador para ver su actividad de los últimos siete días, el tiempo por modo, las bajas por arma, las partidas y resultados, las misiones con sus marcas y reservas, las medallas y el progreso. Las fechas se muestran en hora de Madrid. Cada participación cuenta una vez por jugador, así que un duelo con cuatro jugadores aporta cuatro partidas al total.
- La última conexión toma la fecha más reciente entre el acceso a la cuenta, la entrada al juego y la actividad registrada. Hasta que una cuenta antigua vuelva a entrar, **≈** indica la última referencia disponible, que puede ser la fecha de alta. Las horas y los resultados abarcan el historial conservado.
- En **Individual** con cuenta y conexión, el servidor registra las partidas nuevas y los resultados de las misiones en `soloActivity`. El juego comunica el inicio, la pausa, la reanudación, el fin y una señal por minuto de juego activo. Un cierre inesperado puede dejar sin registrar el último intervalo. Las marcas de misión comunicadas por el dispositivo son informativas y no dan premios. Se mantienen los datos locales anteriores sin importarlos. Los invitados y el archivo descargado quedan fuera del panel.

Para configurar una instalación nueva o cambiar la clave, establece `PANEL_PASSWORD` en el entorno privado del servidor y reinicia. Esa variable tiene prioridad sobre el verificador con sal de MongoDB (`panelAccess`, documento `statistics`). Si la retiras, vuelve a aplicarse el verificador de esa base. Sin ninguno de los dos, el acceso queda cerrado. No guardes la clave en Git, en el código del navegador ni en la URL.

## Cómo jugar

| Acción | Control |
|---|---|
| Moverse, correr y saltar | W A S D, Mayús y Espacio |
| Agacharte o levantarte | Toque corto en X o en la silueta. También puedes levantarte con Espacio |
| Tumbarte | Mantén X o la silueta durante 0,4 segundos |
| Subir al coche o bajar cuando esté parado | C o botones Conducir y Bajar |
| Acelerar, girar y dar marcha atrás | W A S D, flechas o palanca táctil |
| Frenar al conducir | Espacio o botón Frenar |
| Mirar, disparar y apuntar | Ratón, botón izquierdo y botón derecho |
| Recoger un objeto o cambiar el arma en mano | E o botón de recogida |
| Inventario, equipar protección y soltar objetos | I |
| Equipar el mejor blindaje de la mochila | G o botón del escudo |
| Usar una cura | Q |
| Cambiar arma, recargar y guardar o sacar el arma | 1 o 2 en línea, 1–6 en individual, R y H |
| Mapa | M |
| Unirte a una actividad en Todos contra todos | Y o botón Unirme. Mayús + Y para cambiar de aviso |
| Jugadores, perfiles y clasificación | Tab o contador de jugadores |
| Omitir la repetición al morir | Espacio o botón Omitir |
| Menú, sonido y pantalla completa | Esc, V y F |

Utiliza un navegador con WebGL 2 y aceleración gráfica. En móvil se recomienda la orientación horizontal. Usa la palanca táctil izquierda para caminar, desliza el dedo para mirar y pulsa los botones de acción.

**Posturas.** En los tres modos, pulsa **X** o toca la silueta para agacharte. Mantén el mismo botón durante **0,4 segundos** para tumbarte, tanto de pie como agachado. Un toque corto te vuelve a poner de pie desde cualquiera de las dos posturas. Puedes moverte despacio, apuntar, disparar y recargar. Para correr o trepar, levántate primero. Para tumbarte, deja espacio detrás de ti. Si giras y las piernas chocan con una pared, te quedas agachado.

**Ratón en tablet.** Mueve el ratón para mirar, apunta con el botón derecho y dispara con el izquierdo. Si tiembla la cámara, ve a **Pausa → Calibrar ratón**. Sin pulsar botones, mueve el ratón hacia la derecha y luego hacia la izquierda siguiendo las indicaciones. El juego guarda la opción en ese navegador. También puedes elegir **Automático** para volver al ajuste original o **Solo al pulsar** para ignorar los movimientos sin botón.

En **Automático**, si necesitas seguir girando al llegar al borde de la pantalla, puedes probar **Pausa → Capturar cursor**. Mueve el ratón sin pulsar durante los cuatro segundos siguientes. Toca la pantalla para soltarlo en cualquier momento.

**Coches y radio.** En el pueblo hay doce coches aparcados en los tres modos. En Individual y Todos contra todos tienes otros dos en la zona de Venta Bonanza, uno junto al hostal y otro en la ITV. El rojo de la Plaza Mayor está cerca del Ayuntamiento. El azul de Huertas está en el ensanche frente a la calle de la Iglesia. El granate de la calle Mayor está frente al estanco, junto al cruce con Caracol. Los iconos azules del mapa y el minimapa indican coches libres. Acércate a la carrocería hasta que aparezca **Conducir**. Los coches y las pickups alcanzan **60 km/h** en el casco urbano y **100 km/h** al salir por la N-322 o el camino del cementerio. Al volver al pueblo reducen la velocidad de forma gradual. En Duelo por equipos el límite sigue siendo de 60 km/h en todo el mapa jugable. Puedes frenar y dar marcha atrás. Para bajar, detente donde quede espacio libre junto al coche. Cada coche admite un conductor. No puedes disparar al volante. Los demás jugadores pueden alcanzarte a través de las ventanillas. El coche se queda aparcado al salir, morir o desconectarte. Cada sala conserva sus propios coches.

Solo en **Todos contra todos**, tras **2 minutos sin conductor** el coche vuelve reparado a su plaza original. Si la plaza está ocupada, espera a que se despeje. Si alguien vuelve a subir, el plazo empieza de nuevo cuando se baja.

**Vespino.** Desde que compras tu primera [huerta en la Vega](#la-vega-del-cubillo), puedes [recoger tu ciclomotor](#cómo-recoger-tu-vespino) en cualquiera de los once aparcamientos de Robledo, la Vega, la Nava y El Cubillo. Solo tú puedes conducirlo. Alcanza **50 km/h de serie** y hasta **90 km/h** con las [mejoras de Cristóbal](#taller-de-vespino). Aguanta choques y disparos, aunque el piloto sigue expuesto fuera de las zonas seguras.

**Averías.** Seis choques a **40 km/h o más** destruyen un coche nuevo. Las pickups de misión llevan un refuerzo adicional para los golpes. A partir de 25 km/h ya acumula daños. También puede explotar tras unos 50 impactos de fusil de asalto a corta distancia en la carrocería. El indicador del salpicadero muestra la resistencia restante. Por debajo del 80 % sale humo y el motor pierde potencia. Al 25 % aparece un aviso para frenar y bajar. La explosión mata al conductor. Si la provoca un rival, suma una baja. El coche vuelve a su aparcamiento tras 12 segundos si la plaza está libre.

Los atropellos a **25 km/h o más** son mortales para peatones y rivales, incluso con chaleco. Entre 1 y 25 km/h restan salud en función de la velocidad, también marcha atrás. Se mantiene la protección al reaparecer y los compañeros de equipo están protegidos. Las bajas de jugadores y de Echato cuentan para el marcador y las rachas. El aviso y el historial identifican la causa como **Atropello**.

**Casa las Pulgas FM** suena en los turismos, el Vespino, el tractor y el tráfico del pueblo. La emisión dura 19 min 44 s y se repite al ritmo del reloj del servidor. Si cambias de vehículo, sigues escuchando lo que suena en ese momento. Desde la calle, el volumen baja con la distancia. Los vehículos con música propia conservan sus canciones.

En **Ajustes de sonido**, **Radio** regula la música de los vehículos y del bar. Pulsa **▶** para probar Casa las Pulgas FM. **Ambiente** regula los motores. La web carga la emisión por tramos cuando se oye. La versión descargable incluye el audio y usa el reloj del dispositivo sin conexión.

Para pasar un muro o una verja baja, acércate a un paso, mira de frente y pulsa **Espacio** o toca **↑**. El personaje se apoya, recoge las piernas y cae al otro lado. El salto asistido requiere que el borde no supere la altura del personaje y que haya sitio para aterrizar. Mientras tienes las manos apoyadas no puedes disparar. Si no se cumplen las condiciones, haces el salto normal.

Entras sin armas. Búscalas en los puntos dorados del mapa. En **Todos contra todos** los jugadores llevan nombre y brazalete amarillo. Los peatones y los coches comparten sus posiciones y reacciones entre clientes. La barrera roja delimita la zona jugable.

Solo en **Todos contra todos** hay un rival controlado por el servidor, **Echato**. Es un hombre mayor, calvo y barrigudo, con unos mechones blancos, camisa de cuadros rota y abierta y pantalón de campo. Su nombre aparece sobre la cabeza como el de los demás jugadores. Mientras está vivo, un **hexágono violeta** marca su posición en el radar y el mapa. Si queda fuera del minimapa, una flecha violeta indica su dirección.

Echato patrulla las calles sin conocer tu posición. Puede verte u oír tus disparos a **30 metros como máximo**, incluso cuando está herido. Si te pierde de vista, investiga unos segundos el último lugar donde te vio u oyó y vuelve a patrullar. Si te elimina, **te ignora durante 30 segundos desde que reapareces**. Mientras tanto puede enfrentarse a otros jugadores.

Cuando te detecta tarda alrededor de un segundo en abrir fuego. Dispara ráfagas con su fusil de asalto y aprovecha las esquinas y los coches para cubrirse. Respeta a los peatones. Si te dispara, recibes un aviso. Si te elimina, puedes ver la repetición desde su mira. Toda la sala ve las bajas en ambos sentidos.

Hay un solo Echato para toda la sala y no ocupa plaza en la lista de jugadores. Tiene 100 de salud y va sin chaleco. Cuando lo eliminas, reaparece en otro punto del pueblo al cabo de 1,5 segundos.

Mientras alguien hace [No sirve cualquier vino](#no-sirve-cualquier-vino) en **Todos contra todos**, Echato se queda en casa y desaparece del radar. Tras recibir la caja se toma cinco minutos de descanso antes de volver a patrullar. En **Individual** solo aparece en las escenas del encargo.

En los tres modos, la caída depende de la dirección, la fuerza y la zona del último impacto. Un tiro en la cabeza hace que los hombros se venzan primero. Con un impacto bajo cede la pierna alcanzada. El cuerpo puede girar de lado, rebotar al tocar el suelo y desviarse junto a una pared. También reaccionan los peatones y Echato en los modos donde aparecen.

En ambos modos online, si otro jugador te elimina de un disparo o te atropella, puedes ver hasta los tres segundos anteriores al impacto desde su perspectiva a cámara lenta. En un atropello verás la cámara de conducción. La marca **REPETICIÓN** identifica esa cámara y la etiqueta **TÚ** señala a tu personaje cuando vas a pie. Pulsa **Espacio** o toca **Omitir** para volver a la cuenta atrás. Las transiciones respetan la opción de reducir movimiento del dispositivo y se mantienen los cinco segundos de reaparición.

El navegador reconstruye la escena con las posiciones, los disparos y el estado de la mira que recibe durante el juego. Tras el disparo final, la cámara sigue la caída salvo si has activado la reducción de movimiento. La cámara y las animaciones son aproximadas. El servidor no graba vídeos y la repetición se descarta al volver a jugar. Si faltan datos por una reconexión o la baja se debe a perros o a un ataque aéreo, verás el aviso de muerte habitual.

En ambos modos en línea verás quién eliminó a quién debajo del contador de bajas. En **Duelo por equipos** cada nombre lleva el azul o el rojo de su equipo. En **Todos contra todos** quien elimina aparece en dorado y quien cae en blanco. Una raya dorada señala los avisos en los que participas. Los más recientes aparecen arriba y se desvanecen tras 5,5 segundos.

En **Todos contra todos**, el **minimapa** y el **mapa del pueblo** (tecla **M** o toca el minimapa) muestran la posición de los rivales vivos y conectados cada 5 segundos. En **Duelo por equipos** este barrido requiere un UAV aliado. El punto rojo queda fijo donde estaba cada jugador en el momento del barrido y se desvanece en 2 segundos. En ambos modos, un rombo naranja con ondas marca el origen de un disparo enemigo en cuanto ocurre y dura 2 segundos desde el último tiro. Las flechas del borde del minimapa indican la dirección de los rivales y disparos que quedan fuera de su alcance.

- En los dos modos en línea puedes llevar dos armas de fuego y un cuchillo. El equipo, las reservas, la protección y las curas cuentan para el límite de 16 kg o de 30 kg con la [mochila ampliada](#súper-m-y-estanco). Una caja de munición se recoge parcialmente si queda poco espacio.
- Si ya tienes dos armas, pulsa **E** o toca **Cambiar** para dejar la que llevas en la mano y recoger la del suelo. Si la tienes guardada, se cambia la seleccionada. Cada arma conserva su cargador. La otra arma y las reservas se quedan contigo. El límite de peso se comprueba descontando el arma que sueltas.
- La pistola y el subfusil comparten munición de 9 mm. El fusil de asalto y el de tirador comparten 5,56 mm. La escopeta usa cartuchos y el francotirador munición de precisión. El subfusil y el fusil de asalto disparan en automático al mantener pulsado el botón. El fusil de tirador y el francotirador tienen miras de 3 y 5 aumentos.
- Pulsa **G** o toca el **escudo** para equipar el mejor blindaje de la mochila. Se usa el reforzado (80 puntos) antes que el chaleco (55) y solo si mejora la protección que te queda. Cada impacto en el torso descuenta solo la protección utilizada. Los vendajes curan 30 y el botiquín restablece la salud completa.
- Al morir dejas el equipo en el suelo y reapareces a los 5 segundos con 100 de salud y sin objetos. La protección inicial de 7 segundos termina al disparar. Los objetos que suelta un jugador desaparecen a los dos minutos. Los puntos fijos se reponen a los 30 segundos y las armas a los 43.
- La sesión, las bajas y las muertes totales se guardan en MongoDB. En Todos contra todos, el servidor guarda también el equipo y la última posición por cuenta. Comprueba el equipo y los vehículos cada segundo, la posición a pie cada cinco segundos y el estado de la partida al cerrar el servicio. Si el proceso se interrumpe de golpe, se recupera la última copia confirmada. La clasificación de la partida y el botín del suelo se mantienen en el proceso de Node.js. Usa una sola instancia de la aplicación para la sala.
- En **Todos contra todos**, tras un corte de red el personaje permanece hasta 25 segundos en el mapa y puede recibir daño. Si sobrevive, el equipo sigue guardado aunque tardes más en volver. En **Duelo por equipos** tu plaza se mantiene hasta el final de la partida y el personaje desaparece del mapa mientras estás fuera. Las monedas del duelo siguen [sus propias reglas](#duelo-por-equipos).

### Jugar con mando

1. Conecta el mando por Bluetooth o USB a un dispositivo compatible. Para emparejar un DualSense apagado, mantén pulsados **Crear + PS** hasta que parpadee la barra de luz y selecciónalo en los ajustes Bluetooth de la tablet. Consulta la [guía de PlayStation](https://www.playstation.com/es-es/support/hardware/pair-dualsense-controller-bluetooth/).
2. Abre el juego por HTTPS o en localhost en un [navegador con acceso al mando](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/getGamepads). Pulsa un botón con la página activa para que lo detecte.
3. Entra en **Mando** desde la portada, **Cómo jugar** o el menú de pausa. Marca **Activar mando**, elige una distribución y pulsa **Guardar**. El mando empieza desactivado y sus ajustes se guardan en este navegador para los tres modos. El teclado, el ratón y la pantalla táctil siguen disponibles.

| Acción | DualSense con la distribución clásica |
|---|---|
| Moverse, mirar y correr | Palanca izquierda, palanca derecha y L3 |
| Apuntar y disparar | L2 y R2. La alternativa usa L1 y R1 |
| Saltar o trepar, recargar y cambiar de arma | Cruz, cuadrado y triángulo |
| Agacharte, levantarte o tumbarte | Asigna un botón en **Mando → A pie**. Mantenlo pulsado para tumbarte |
| Equipar el mejor blindaje | Asigna **Equipar mejor blindaje** en **Mando → A pie** |
| Recoger, arma anterior y guardar o sacar arma | L1, R1 y R3 |
| Inventario, cura, UAV y bombardeo | Cruceta abajo, izquierda, arriba y derecha |
| Subir o bajar del coche | Círculo |
| Conducir | Palanca izquierda, R2 para acelerar, L2 para retroceder y cruz para frenar |
| Mapa y menú de pausa | Crear y Options |
| Navegar, aceptar y volver | Cruceta o palanca izquierda, cruz y círculo |
| Cambiar de pestaña o página | L1 y R1 (LB y RB en Xbox) |
| Cambiar el valor de un ajuste o selector | Izquierda y derecha |
| Desplazar la guía, el historial y las listas de niveles y de duelo | Palanca derecha |

El mando funciona desde la portada, en la cola y en los menús de partida. Un borde amarillo indica la opción seleccionada. Mantén una dirección para recorrer varias opciones. En un mando Xbox, **A** acepta y **B** vuelve. Para escribir el nombre y la contraseña usa el teclado físico o el de la pantalla.

Usa **arriba y abajo** para cambiar de fila e **izquierda y derecha** para recorrerla. En **Avatar y armas → Pelo** puedes pasar de un color al peinado que queda debajo y volver al mismo color con una pulsación hacia arriba. **L1 y R1** cambian de sección desde cualquier opción del vestuario o de los ajustes del mando. En **Historial** cambian el modo desde la cabecera y pasan de página desde la lista de partidas.

Para personalizar una acción, toca su asignación en **A pie**, **Combate**, **Coche** o **Menús**. Pulsa el botón o el gatillo deseado, o mueve una palanca en la dirección que quieras registrar. Si ya tiene otra función en ese contexto, puedes confirmar la reasignación o cancelarla. El botón **×** borra una asignación. Sube la **zona muerta** si alguna palanca se mueve sola en reposo. También puedes ajustar la sensibilidad de giro e invertir la cámara vertical.

Si se pierde la conexión del mando, se abre el menú de pausa. Las partidas en línea continúan mientras está abierto.

### Daño y alcance en los tres modos

Cada proyectil pierde potencia gradualmente a partir de la distancia de daño completo. El alcance máximo marca el límite del disparo. En la mochila y en el selector de Individual puedes comparar el daño al torso sin protección, el alcance y la cadencia máxima en disparos por minuto.

| Arma | Torso de cerca | Cabeza de cerca | Daño completo hasta | Alcance máximo |
|---|---:|---:|---:|---:|
| Pistola | 34 | 102 | 13 m | 55 m |
| Subfusil | 25 | 55 | 16 m | 80 m |
| Fusil de asalto | 36 | 108 | 45 m | 185 m |
| Fusil de tirador | 64 | 138 | 90 m | 280 m |
| Escopeta, por perdigón | 17 | 26 | 9 m | 36 m |
| Francotirador | 110 | 220 | 190 m | 465 m |

La mira indica la zona del impacto y marca los aciertos en la cabeza con un círculo rojo. Las piernas reciben el 63 % del daño al torso y los pies el 32 %, redondeados al punto más cercano. La escopeta dispara siete perdigones que se agrupan más al apuntar. Solo cuentan los que alcanzan al objetivo.

El subfusil dispara hasta 800 balas por minuto. A corta distancia hacen falta cuatro aciertos en el torso para quitar 100 de salud sin protección. El francotirador puede conseguirlo con uno hasta 190 m y tarda 1,1 segundos entre tiros.

En **Individual** empiezas con la pistola. Puedes probar las seis armas con las teclas **1–6**, la rueda del ratón o el selector que se abre con **I** o tocando el arma. Cada una conserva su cargador y puedes recargar sin gastar reservas.

## Misiones

En **Individual** y **Todos contra todos**, busca una **M** en el mapa y entra a pie en el círculo de luz. Pulsa **E**, usa **○ / B** en el mando o toca **Empezar misión**. Puedes pasar de largo, abandonar desde la pausa y repetir las misiones mientras sigan disponibles.

Para saltar la presentación o la escena final, pulsa **Espacio**, usa **× / A** en el mando o toca **Saltar**. Si el juego ha capturado el ratón, también basta con un clic izquierdo. Saltar la escena conserva los objetivos y las recompensas.

Si se atasca el vehículo de tu misión, frena y pulsa **R**, usa **□ / X** en el mando o toca **Desatascar**. El juego busca un hueco libre entre 2 y 6,5 metros de tu posición y te lleva allí sin que tengas que bajar. Se conservan la carga, los daños y el progreso. El reloj sigue corriendo y puedes volver a usar el botón tras 5 segundos.

Solo ganas monedas y experiencia en **Todos contra todos**. Recibes **80 XP** la primera vez que completas cada misión en ese modo. Practicar en **Individual** conserva el premio de la primera victoria en la sala pública.

En Todos contra todos, los encargos con turno admiten una persona a la vez. Durante las escenas estás protegido. Si mueres, la misión queda libre y se reinicia al reaparecer si nadie se te ha adelantado. Cualquiera puede usar la máquina abandonada durante dos minutos. El Inversor enseña a pescar a cada jugador por separado. Axel atiende por turnos en el río y en la lección de aves. En [Más madera](#más-madera) acompaña a cada jugador por separado.

### La primera siega

Empieza en el campo de fútbol junto a la charca, frente a la piscina. En Todos contra todos ganas **6 monedas** cada vez que la completas.

1. Cuando termine de hablar el alguacil, sube al cortacésped con **C**, **○ / B** o el botón de subir. Sigue las zonas verde claro del plano. Cada zona cuenta una sola vez.
2. Al llegar al **50 %**, conduce hasta el círculo junto a la portería del parque y descarga con **E**, **○ / B** o **Descargar césped**.
3. Termina de segar para ver tu tiempo y tu récord. Puedes repetir la misión tantas veces como quieras.

Al subir por primera vez al cortacésped empieza **Baila Conmigo** de Dayvi, Víctor Cárdenas y Kelly Ruiz. Suena en bucle hasta que desaparece el cortacésped. Si bajas, la sigues oyendo desde cerca. Al volver a subir, continúa por donde iba.

### Cuatro alpacas

Busca al Caballista en la puerta de las **cuadras de caballos (21)**, en el camino alto. En Todos contra todos ganas **10 monedas** por entrega.

1. Ve a la era del Calvario y sube a la mini con **C**, **○ / B** o **Subir a la mini**. En la sala pública queda reservada para ti hasta que la conduzcas por primera vez.
2. Baja a la era junto a la N-322, frente a Bar Nuevo, por encima de la piscina. Puedes seguir conduciendo durante la llamada de Javier. Entra en el círculo y pulsa **E**, **○ / B** o **Cargar paja**.
3. Vuelve por el Calvario o por el camino de Bolea. Con la mini cargada, Javier te tiende una emboscada una sola vez por intento, en el primer paso que cruces. Puedes seguir conduciendo. Sus tres disparos te quitan hasta **24 de vida** y siempre te dejan al menos **1**.
4. Entra en el círculo de la puerta de las cuadras y pulsa **E**, **○ / B** o **Descargar paja**. La mini desaparece y el Caballista vuelve a hablar contigo.

La primera vez que alguien sube a cada mini empieza **Rise Up (Radio Edit)** desde el principio. La canción sigue en bucle hasta que desaparece esa máquina. Se oye también desde cerca al bajar y continúa por donde iba aunque cambie el conductor. El volumen se ajusta en **Radio**.

Tienes **10 minutos** desde la confirmación, incluida la presentación. Si mueres, conservas el tiempo que te quedaba. Si se agota, pierdes la misión y queda libre. El reloj se detiene al descargar, así que puedes ver el desenlace sin afectar a tu récord.

### Que no pare la feria

Habla con **Fabio** bajo la cúpula de las casetas del recinto ferial, junto a la valla de la piscina. Tienes **10 minutos** desde la confirmación hasta que vuelvas con los músicos. El reloj se detiene al entregarlos para que puedas ver la fiesta completa.

1. Sube a la **pickup** junto a las casetas con **C**, **○ / B** o el botón de subir. Sigue el trazado verde del radar por la N-322 hasta el hostal Venta Bonanza. Entra en el círculo para recoger al trío y su equipo.
2. Vuelve por la N-322 hasta el control de la Guardia Civil, a la altura de la avenida del Ayuntamiento. Elige con las flechas y **Enter**, la cruceta y **× / A** o los botones de pantalla.
   - **Dar la vuelta** es gratis. La pickup queda orientada hacia la Venta Bonanza. Sigue por la nacional, pasa el desvío del cementerio y espera a que Rafa te avise en el ensanche para regresar.
   - **Pagar 10 monedas** te permite seguir directamente. Requiere una cuenta con saldo suficiente. Se descuentan en el momento, también en Individual. El recibo sigue valiendo si tienes que reiniciar el recorrido dentro del mismo intento.
3. Lleva la pickup al círculo junto a las casetas. En **Todos contra todos** recibes **20 monedas** por entrega y **80 XP** la primera vez. En Individual solo se registra el tiempo.

**Cuidado con el [camino del cementerio](MAPA.md#camino-del-cementerio).** Si llevas al grupo y tomas el atajo para esquivar el control o antes de que Rafa te dé el aviso de vuelta, la patrulla os detiene a los cuatro. Tras la escena del cuartel, recuperas el control en Correos y puedes empezar otro intento en las casetas. Con el recibo o después del aviso, el camino queda libre.

Al subir por primera vez a la pickup suena **Como Antes** de Nani Cortés. La canción se repite en bucle y los jugadores cercanos la oyen al pasar. Si cambia el conductor, la radio continúa por donde iba.

Tras la descarga suena la grabación de **Un ramito de violetas** en el ferial. La escena completa dura **59 segundos**. Puedes ajustar el volumen en **Radio** o pulsar **Saltar** en cualquier momento sin perder la recompensa ni cambiar tu tiempo.

La pickup resiste los golpes, pero los disparos le hacen el daño habitual. En la sala pública queda reservada hasta que subas por primera vez. Si te la quitan, recupérala para poder continuar. Si explota, habrá otra en el ferial y tendrás que recoger al grupo de nuevo. El tiempo restante se mantiene.

### Tu primera ¿vivienda?

Solo en **Todos contra todos**. Salta al patio de **Mayor 31**, la casa del mural de la Virgen de Cortes en el cruce de Correos, Mayor y Cubillico. Habla con el Inversor Misterioso, entra en la obra contigua y sube las escaleras hasta la azotea. Tras la panorámica, vuelve al patio.

El inversor se queda el ático y cada vez te ofrece al azar uno de los otros ocho pisos, A o B del bajo al tercero. Elige con las flechas y **Enter**, con la cruceta y **× / A** o pulsando el botón en pantalla. Mientras eliges pueden atacarte.

- **Rechazar oferta** termina la misión sin gastar monedas. Puedes repetirla y se vuelve a sortear el piso.
- **Pagar 100 monedas** requiere saldo suficiente. Al terminar la conversación, el servidor descuenta el importe y guarda en tu cuenta el piso y la fecha de la reserva. La misión queda cerrada para ti.

Ambos finales cuentan para los **80 XP** de la primera vez. Puedes consultar tus ofertas y tu reserva en el historial de misiones.

### A peso de oro

Vuelve al patio de **Mayor 31** en **Todos contra todos** cuando hayan pasado **24 horas reales desde el pago de las 100 monedas** de [Tu primera ¿vivienda?](#tu-primera-vivienda). El tiempo sigue corriendo aunque salgas del juego. No hace falta haber ido al Arquillo.

1. Entra a pie en el círculo y confirma con **E** o **Empezar misión**. El Inversor te deja su Ribera granate junto a la fuente de Correos. Sube con **C** o el botón del coche.
2. Aparca en el círculo delante de **Súper M, Huertas 16**. Frena y pulsa **E** o **Cargar la esfinge**. El Tendero te ayuda a meterla en el maletero.
3. Lleva la esfinge de vuelta a la fuente, detente y confirma la entrega. Puedes saltar cada escena con **Espacio**, el mando o el botón **Saltar**.

En el patio, elige con las flechas y **Enter**, la cruceta y **× / A** o los botones de la pantalla. **No pagar** termina el encargo sin coste y te permite repetirlo enseguida. **Pagar 1.000 monedas** requiere saldo suficiente y cierra el encargo cuando acaba la conversación. Mantienes el mismo piso reservado en ambos casos. El primer final da hasta **80 XP** y queda registrado en **Misiones**.

### No sirve cualquier vino

Para que aparezca la marca de Echato, termina las misiones previas en el modo en el que vas a jugar.

- **Individual** requiere [La primera siega](#la-primera-siega), [Cuatro alpacas](#cuatro-alpacas) y [Que no pare la feria](#que-no-pare-la-feria). Cuentan los resultados de este navegador, por separado para cada cuenta y para el invitado.
- **Todos contra todos** requiere esas tres y [Tu primera ¿vivienda?](#tu-primera-vivienda). Vale tanto rechazar la oferta del Inversor como reservar el piso.

1. Sube por **Cubillico** hasta la última casa a la izquierda. Habla con Echato en el portal.
2. Pide una arroba de vino en los mostradores del **Estanco** y de **Súper M**, en el orden que prefieras. Cuando los dos se nieguen, podrás entrar en el [Bar Nuevo](#bar-nuevo) durante ese intento.
3. Entra por la cortina y busca al **Tabernero** en la barra de la izquierda. Para salir tienes que conseguir el vino. Responde con los números, las flechas y **Enter**, la cruceta y **× / A** o los botones de pantalla. Si te equivocas, te da una pista y vuelve a preguntar.
4. Lleva la caja a casa de Echato y confirma la entrega en el portal. En la caja se lee «Vino Tio Boquije» y debajo «Finca Fuente Miranda». **Al completar la misión, el bar queda abierto para siempre en ese modo.** En Todos contra todos ganas **20 monedas** y hasta **80 XP**. En Individual se guarda el tiempo sin dar monedas ni experiencia.

En **Todos contra todos**, si se corta la conexión, tienes **25 segundos** para volver al encargo. Se guardan las visitas a las tiendas, el pase que ya hayas conseguido y la pregunta del Tabernero. Mientras tanto, en la calle aún pueden abatirte. Si se reinicia el servidor, se intenta recuperar el último avance guardado al volver a la sala.

Puedes completar el encargo una vez por modo. En Individual el acceso queda guardado en este navegador para la cuenta o el invitado que hizo la entrega. En Todos contra todos queda asociado a la cuenta. Si mueres o abandonas antes de terminar, pierdes el acceso temporal. Puedes volver a intentarlo desde Cubillico y tendrás que pedir el vino otra vez en las dos tiendas.

### Un cordero para San Antonio

Completa [Que no pare la feria](#que-no-pare-la-feria) y [No sirve cualquier vino](#no-sirve-cualquier-vino) en el mismo modo. Busca a **Fabio** entre los árboles que separan la pista polideportiva del parque, junto a la piscina. Puedes repetir el encargo en Individual y Todos contra todos. En la sala pública solo puede hacerlo una persona a la vez.

1. Sube a la pickup del Camino de Viveros. Sigue la línea turquesa del radar hacia Huertas. Pasado el [cementerio](MAPA.md#camino-del-cementerio), aparca cerca del rebaño de la izquierda.
2. Agáchate antes de entrar al prado con **X** o el botón de postura. Con mando, asigna **Agacharse o tumbarse** en **Mando → A pie**. Acércate a una oveja, cógela y súbela por detrás a la caja. Si el perro te ataca tienes **5 segundos** para abatirlo. Si te ve el pastor o matas al perro, tienes **10 segundos** desde la primera alarma para salir del prado con la oveja.
3. Vuelve al parque. Si bajas hacia el cuartel por Huertas, los guardias pondrán una multa a Fabio y te dejarán seguir. Puedes continuar por el camino hasta la N-322 siguiendo la línea amarilla para evitar el control. Al llegar, Fabio recoge la oveja de la caja de la pickup.
4. Recoge la leña y llévala a la hoguera. Enciende el fuego, añade el aceite, los ajos, la carne y la sal. Remueve dos veces, echa un chorro de **vino Tío Boquije** y dale otras dos vueltas antes de retirar la sartén. Cada gesto se confirma con **E**, **○ / B** o el botón en pantalla.
5. Carga la sartén por detrás y sube a la explanada del Bar Nuevo. Tu tiempo se detiene al llegar. La charanga toca **La Amapola en Robledo** completa. Puedes regularla en **Radio** o pulsar **Saltar**.

En **Todos contra todos** ganas 20 monedas por entrega, o 10 si hay multa, y hasta 80 XP la primera vez. En Individual se registran los tiempos y la multa corre a cargo del alcalde.

### Harina de otro costal

Entra en la **iglesia de la Purísima** desde Correos y acércate al altar. El cura te presta su Cupra FR negro. Te espera fuera, junto al atrio. En carretera alcanza **200 km/h** y resiste golpes y disparos.

Sigue el recorrido del radar por la **N-322**. Pasarás por El Horcajo y verás el castillo de Alcaraz en la ladera. Deja el pueblo a tu izquierda, reduce la velocidad y gira a la derecha hacia **Povedilla**. Al recoger la harina se guarda un punto de control. En el viaje de vuelta tendrás que dar explicaciones a la Guardia Civil. Elige una de las tres respuestas y lleva el coche al atrio de Robledo.

Al subir al Cupra por primera vez suena **Demasiadas Mujeres** de C. Tangana y después **Ave María** de David Bisbal. Las dos se repiten en ese orden. Si te bajas, la música sigue sonando en el coche y los jugadores que pasen cerca pueden oírla.

El desvío de Povedilla se abre para el encargo del cura. Si ves antes una salida hacia Villanueva de la Fuente, sigue recto. Puedes repetirlo en Individual y Todos contra todos. En la sala pública solo se presta un Cupra a la vez.

Al terminar quedas **bendecido durante 10 minutos**. El contador aparece en el lugar del arma. Puedes moverte, comprar y hacer encargos a pie. Para atacar, conducir o empezar otra misión con vehículo tienes que esperar a que acabe la bendición. En Todos contra todos, si alguien te mata, la pierdes y puedes volver a conducir al reaparecer.

### Doce puntas

Para que aparezca la **M** del Cazador, completa en **Todos contra todos** la siega, las alpacas, la feria, la vivienda, el vino, el cordero y la harina. En [Tu primera ¿vivienda?](#tu-primera-vivienda) vale tanto reservar el piso como rechazar la oferta. La pesca es independiente. Consulta qué te falta en [Perfil de jugador → Misiones → Todos contra todos](#historial-de-misiones). Los resultados de Individual se guardan aparte.

Frente al cuartel, busca la puerta de la casa que hace esquina entre Correos, Huertas y Federico García Lorca. El Cazador lleva tres madrugadas contando las puntas de un ciervo. Puedes ir sin tener parcela. Si acabas de entregar la harina al cura, espera a que pase la bendición para poder conducir.

El Cazador enseña a **un vecino cada vez**. Si el Montero de uso público está ocupado, lleva carga o está aparcado en otro sitio, te presta otro para la misión. Deja espacio junto a la casa y sigue la marca del coche que te ha tocado. El Montero público y su carga se quedan donde estaban.

1. Sube al Montero con el Cazador de copiloto. En la bajada al cementerio toma el ramal derecho y confirma el viaje a la Vega.
2. Avanza hasta la primera senda, frena y baja. Llega al puesto, agáchate y apunta a la cabeza. El Cazador te presta su escopeta con cartuchos para este tiro, aunque lleves un arma cargada. Al dejar el puesto recuperas tu equipo. Si se escapa, repites desde el puesto.
3. Recoge el ciervo entero antes de cinco minutos. Está reservado para ti y no atrae a los buitres. Si se agota el tiempo, repites el tiro. Cárgalo en tu Montero y vuelve por la entrada de la Vega. Aparca en casa del Cazador. Él se lleva el ciervo y tú desbloqueas el [manejo y venta de caza legal](#caza-en-la-vega) y el Montero para tu cuenta.

Al terminar o cancelar se retira el coche de sustitución. Si mueres, cualquiera puede conducir el Montero del encargo durante **dos minutos**, sin copiloto ni carga. El reintento empieza en casa del Cazador.

**Solo puedes completar Doce puntas una vez por cuenta.** Si abandonas antes de terminar, puedes volver a intentarlo. Si ya la completaste, conservas tu historial, la caza y el Montero.

### Ni un tiro más

Después de [Doce puntas](#doce-puntas), vuelve a casa del Cazador en **Todos contra todos**. En el mismo halo, pulsa **E**, usa **○ / B** en el mando o toca **Empezar · Ni un tiro más**.

1. Conduce el Montero a la Vega y ve al puesto de la primera senda. Agáchate, abate el jabalí con la escopeta prestada y déjalo allí.
2. Espera **90 segundos** desde que caiga. Puedes moverte. Al terminar la cuenta atrás, vuelve a agacharte en el puesto si te has apartado. Verás llegar a los buitres y aparecer un lince. El Cazador te explicará el riesgo de vender esas piezas.
3. Vuelve en el Montero sin carga y aparca junto a la casa. Al terminar se desbloquean la recogida y la venta de [buitres y linces](#caza-en-la-vega). El siguiente encargo es [A la espera](#a-la-espera). **Ni un tiro más** se completa una sola vez por cuenta. Si mueres o abandonas antes del final, puedes volver a intentarlo.

Puedes saltar cualquiera de las cuatro escenas con la barra espaciadora, el mando o el botón **Saltar**. La espera en la senda forma parte del juego.

### A la espera

En **Todos contra todos**, vuelve al portal del Cazador después de [Ni un tiro más](#ni-un-tiro-más). Pulsa **E**, usa el mando o toca **Empezar · A la espera**. La misión no exige nivel mínimo, huerta, armas ni cebo propio.

1. Lleva al Cazador en el Montero a la Vega y aparca junto a la primera senda de la derecha.
2. Sube a pie, gira a la izquierda hacia el claro de la T1 y abre la mochila en el halo. Pulsa **Poner** junto a la **bolsa de manzanas** prestada. No ocupa espacio ni gasta tus cebos.
3. Ve al pie de la escalera lateral y sube andando. Espera **un minuto** en el piso de la T1 y mira hacia las huertas. Si bajas, la cuenta se pausa hasta que vuelvas a subir. Verás llegar al ciervo y comer. No hace falta disparar.
4. Regresa en el Montero y aparca junto a la casa del Cazador. Se desbloquean los [cebos de ciervo y jabalí](#caza-en-la-vega) en ambas tiendas. Desde el **nivel 15** podrás preparar el de lince en la mesa de trabajo de Axel.

Solo se completa **una vez por cuenta**. Las cinco escenas se pueden saltar. Si mueres, vuelves al principio.

### El negocio del sedal

Busca al **Inversor Misterioso** a pie junto a la charca del parque de Angelón, frente a la piscina (punto 18). Puedes aprender aunque nunca hayas hablado con él de pisos. Si sigues [bendecido](#harina-de-otro-costal), espera a que puedas conducir. La lección se completa **una vez por modo** en Individual y Todos contra todos.

1. El Inversor te presta la caña y te da cebo para toda la lección. Pon miga de pan en el anzuelo y lanza. Cuando se hunda el corcho, da un tirón y recoge sedal en cinco pulsaciones seguidas. Si se escapa, vuelve a poner cebo.
2. Devuelve la carpa y busca el **Ribera granate** a la salida del parque. Lleva dos cañas y una nevera azul en la baca. Pulsa **C**, usa **○ / B** o toca **Subir al Ribera granate**. El coche es indestructible y queda reservado para ti. El Inversor va de copiloto.
3. Toma la **N-322 hacia Albacete**, pasa la Venta Bonanza y la ITV y sigue hasta el [acceso al Arquillo](MAPA.md#laguna-del-arquillo). Si bajas, la charla se pausa hasta que vuelvas al volante. La radio sigue sonando desde la primera vez que subes.
4. Al llegar verás una panorámica de la laguna y después a los dos en el hidropedal. «Ella y Yo», de Aventura y Don Omar, sigue por donde iba en el coche. El Inversor pedalea hasta el puesto de pesca. Haz tres lances donde te indique.
5. Al volver a su casa le devuelves la caña. Se desbloquean [la pesca libre en el Arquillo](#pescar-en-la-laguna-del-arquillo) y el equipo de pesca en las dos tiendas. En la charca te espera ahora [Axel](#el-rey-del-río). El encargo da experiencia en Todos contra todos y la pesca se cobra al vender las capturas.

### El rey del río

Cuando completes [El negocio del sedal](#el-negocio-del-sedal), vuelve a pie al mismo halo de la charca de Angelón. Puedes completar la lección de Axel **una vez por modo** en Individual y Todos contra todos. No hay límite de tiempo y puedes volver a intentarlo si no la terminas. Axel trae las redes y el hígado. Deja libre al menos **1 kg** en la mochila para la pesca.

1. Sube al **Ribera verde** junto al parque. Lleva el techo crema, dos cañas y una nevera roja en la baca. Es indestructible y Axel va de copiloto. Al subir por primera vez empieza a sonar «El Hombre y la Tierra». Sigue la N-322 por El Horcajo y Alcaraz. Toma la salida a la **derecha hacia Villanueva de la Fuente**, antes del cruce de Povedilla.
2. Aparca al final de la bajada, sal del coche y acércate a Axel en la orilla. Fíjate en cómo coloca la cangrejera. Al cabo de 25 segundos te avisa para **Revisar con Axel**.
3. En el puesto de al lado elige **Poner hígado** y después **Dejar en la orilla**. Espera al menos 20 segundos y pulsa **Sacar cangrejera**. Si quieres apurar la captura, espera un minuto.

Te quedas los cangrejos de tu red y desbloqueas el material en ambas tiendas. Tras completar la lección aparece [otro halo junto al árbol de Axel](#más-vale-pájaro-en-mano). Puedes [volver al río por tu cuenta](#pescar-cangrejos-en-el-río) cuantas veces quieras. Conservas tu equipo y tu [historial](#historial-de-misiones). En **Todos contra todos** ganas hasta **80 XP** por la lección. Para cobrar las monedas, vende los cangrejos.

### Más vale pájaro en mano

Completa [El rey del río](#el-rey-del-río) en el mismo modo y vuelve al **parque de Angelón**. Busca el halo junto al árbol del otro lado de la charca. Acércate a pie y mira hacia arriba. Axel lleva media tarde contando palomos.

1. Acepta la lección y ve al punto señalado. Axel te presta una jaula y un palo con cebo de liga.
2. Coloca el palo. Axel espera a unos pasos y señala al jilguero cuando se posa. Tarda **entre 20 y 60 segundos**. Puedes moverte mientras esperas. Acércate al palo y pulsa **E** o toca el botón de acción para recoger el pájaro.
3. Vuelve al árbol. Axel se queda con el jilguero de práctica y tú desbloqueas el [equipo de aves](#capturar-pájaros-con-liga) en las dos tiendas.

La lección se completa **una sola vez por modo** en **Individual** y **Todos contra todos**. Si la dejas a medias, puedes volver a intentarlo. Después, Axel te espera en la rama. En la sala pública ganas hasta **80 XP** por la lección. El jilguero de práctica no cuenta para el [límite de ventas a Axel](#capturar-pájaros-con-liga).

### Más madera

En **Todos contra todos**, tras completar [Más vale pájaro en mano](#más-vale-pájaro-en-mano), habla con Axel junto a su árbol en el parque de Angelón. Si llevas aves enjauladas, primero puedes vendérselas o [soltarlas](#soltar-pájaros). Cuando alcanzas el [límite de ventas](#capturar-pájaros-con-liga), puedes empezar el encargo con los demás pájaros en sus jaulas. Puedes completar **Más madera una sola vez por cuenta**. Si la dejas a medias, vuelve al árbol para intentarlo de nuevo.

1. Lleva a Axel en el Ribera verde hasta el desvío de Huertas. Entra en [la Vega](#la-vega-del-cubillo), aparca junto a la chopera señalada y acércate a la entrada a pie.
2. Axel te presta el hacha. Mira al tronco de cerca y pulsa **E**, usa la acción del mando o toca **Cortar leña** por cada golpe. Si en la chopera elegida falta leña para reunir las **20 maderas** de la lección, aparecen **dos chopos intactos** solo para ti. También ocurre si otro jugador se te adelanta mientras cortas.
3. Axel te regala la **mesa de trabajo**. Abre el inventario, elige la mesa y fabrica el **leñero**. Durante la lección puedes hacerlo a cualquier nivel y guardarlo aunque aún no tengas tierra.
4. Vuelve con Axel por la entrada de la Vega y aparca donde recogiste el coche. Axel se lleva su hacha y tú te quedas con la mesa y el leñero.

Al despedirte de Axel ganas hasta **80 XP** y se cierra el encargo. Ya puedes [comprar un hacha o una motosierra](#leña-y-muebles-de-huerta) para volver a la chopera por tu cuenta. Axel vuelve a la rama y sigue [comprándote pájaros](#capturar-pájaros-con-liga).

### La cuenta de la vieja

En **Todos contra todos**, tras completar [Más madera](#más-madera) y con al menos una huerta de la Vega en propiedad, vuelve al árbol de **Axel** en el parque de Angelón. Si llevas pájaros para vender y todavía te los compra, entrégaselos primero.

Lleva a Axel en el Ribera verde a la Vega. Aparca junto al camino y acércate a la cancela. Echa pienso, renueva el agua y entra en la caseta para recoger los huevos. Vuelve con él al parque. Todo el material y las cuatro gallinas de la demostración son de prueba. Puedes hacer el recorrido sin gallinero y a cualquier nivel.

Puedes reintentar la lección hasta completarla. Al terminar se cierra **para esa cuenta**, se activa la [cría de gallinas](#criar-gallinas) y ganas hasta **80 XP**. En el árbol puedes seguir comprando gallinas y vendiendo los pájaros de tus jaulas.

### Por el surco

Después de visitar [la Vega](#la-vega-del-cubillo), baja por el callejón del **21 de Cubillico**. En la explanada, busca a **Jules** junto a la valla. En Todos contra todos, si ya tienes una huerta o has completado **Doce puntas** o **Más madera**, puedes ir directo a verle.

1. Habla con Jules, sube a su tractor y sal por el callejón. Toma Huertas hacia el cementerio y elige **Ir a la Nava con Jules** en el ramal derecho.
2. Frena en la entrada de la primera finca de la izquierda. Tras la explicación, inicia por orden **Labrar la tierra**, **Sembrar cebada** y **Abonar con purín** con el botón de acción.
3. Jules te explica cómo equiparte, qué cuesta cada cultivo y cómo vender el grano. Al acabar puedes entrar en [la Nava](#la-nava) por libre. La misión se completa **una vez por modo**. En Todos contra todos ganas **20 monedas** y hasta **80 XP**. Después, Jules te atiende en su tienda junto a la valla.

### A todo cerdo

En **Todos contra todos**, compra una parcela de [la Nava](#la-nava) y sigue el camino hasta las naves de la derecha, antes de la salida a la Vega. Aparca fuera, entra a pie y habla con **Josua** en el círculo de la entrada.

1. En el corral de prácticas, echa pienso, retira el estiércol, friega el barro y llena el bebedero. Ve a cada círculo y usa el botón de acción o **E**.
2. Vuelve con Josua. Te ofrece uno de los veinte corrales por **3.000 monedas**. Si eliges **Ahora no**, puedes volver a hacer la lección. Si no queda sitio o te falta saldo, conservas el dinero.
3. Al comprarlo termina la misión para tu cuenta y recibes hasta **80 XP**. Habla de nuevo con Josua para [comprar y cuidar tus gorrinos](#los-corrales-de-josua).

### A ras de suelo

**Solo en Todos contra todos.** No necesitas tener una huerta. Llega a [El Cubillo](MAPA.md#el-cubillo) por la N-322 pasada la Venta Bonanza o desde el final de [la Vega](#la-vega-del-cubillo). Si vas en vehículo, te lo llevas. Entra a pie en la nave blanca y azul del **Taller García González**.

Habla con el Mecánico y completa **dos vueltas seguidas** entre los conos de la explanada. Tienes diez minutos desde que aceptas. Sigue las flechas y el punto amarillo del plano. **Meta** devuelve el kart a la salida y borra las vueltas de ese intento. Si cancelas, mueres o se agota el tiempo, puedes volver a pedir turno.

Al completarla recibes tu kart, acceso a las mejoras y a [Circuito](#circuito) y hasta **80 XP**. Se completa una vez por cuenta y no paga monedas. El kart queda reservado para la contrarreloj y las [carreras](#carrera-de-karts).

### De piedra y madera

En **Todos contra todos**, al comprar un [solar en la Bolea](#solares-de-la-bolea) aparece una **M** con su referencia en el mapa. Entra a pie en el círculo de luz de la entrada y elige **Hablar con el albañil** con **E**, **○ / B** en el mando o el botón de pantalla. La compra puede ser municipal o a otro vecino.

El albañil te explica el presupuesto y su peón te enseña a usar el pico en la cantera. Es una demostración. Tu personaje permanece protegido en el solar y conserva el dinero y los materiales. Si pulsas **Saltar** desde el principio, **Espacio** o **× / A**, consigues el mismo resultado.

Al terminar puedes abrir el menú de tu casa en el solar para construir, ampliar y colocar muebles. Recibes hasta **80 XP** y ninguna moneda. Si se corta la conexión antes de terminar, vuelve al halo. Una vez completada, la visita queda en tu [historial](#historial-de-misiones) aunque vendas el solar. Si compras otro, puedes abrir directamente el menú de la casa.

### Historial de misiones

En el menú de inicio, abre **Misiones** junto a **Historial** en tu perfil o junto a **Cómo jugar** si entras como invitado. El aviso **Sigue la historia de Robledo** también ofrece el botón **Ver misiones**. Aparece una vez por cuenta o en este navegador para invitados. Al iniciar sesión tras leerlo no tienes que cerrarlo otra vez.

Puedes consultar las **20 misiones de Todos contra todos** y las **10 de Individual** antes de desbloquearlas. Elige una en **Ir a una misión** para ver el lugar, la tarea, los requisitos, los premios y las actividades o encargos que habilita. Las fichas siguen disponibles al terminar. Pulsa un requisito con nombre de misión para saltar a su ficha.

Con tu cuenta, una marca indica los requisitos cumplidos y un candado los pendientes. Por ejemplo, para [Doce puntas](#doce-puntas) hace falta terminar siete misiones en Todos contra todos. Cuenta la visita al Inversor aunque rechaces el piso. Para [A peso de oro](#a-peso-de-oro) sí hay que reservarlo y esperar 24 horas desde el pago.

Elige el modo para ver cuántas veces has completado cada misión. La ficha muestra tu récord personal, el último tiempo y la media de hasta 32 resultados recientes. En la tabla puedes consultar la fecha, la hora, el tiempo y cuánto te faltó para igualar tu récord. El total y el récord abarcan todas las veces que has terminado la misión.

- **Todos contra todos** guarda los resultados en tu cuenta. En tu ficha puedes ver las monedas y la experiencia que ganaste en cada ocasión.
- **Individual** guarda los tiempos de cada cuenta y los de invitado por separado en este navegador. También puedes consultarlos en **Pausa → Misiones**, incluso sin conexión. Con cuenta y conexión se registran además en el panel privado.

Con el mando, usa **L1 / R1** en las pestañas para cambiar de modo y en los botones de la tabla para pasar de página. Usa la palanca derecha para desplazarte.

Se conservan los totales y récords antiguos aunque falten fechas o tiempos individuales. Las partidas que se guardaron en la cuenta antes de separar los modos siguen juntas porque no indicaban el modo.

## Monedas en Todos contra todos

El contador junto a las bajas muestra tu saldo y la racha de días seguidos. Las monedas de este modo se guardan en la cuenta y puedes gastarlas en las tiendas y en el [Bar Nuevo](#bar-nuevo). Las conservas aunque mueras, salgas o cambies de dispositivo. En el **Historial** puedes abrir cada visita para ver cuántas ganaste por cada motivo.

Pulsa **el saldo** para abrir tu **Extracto de monedas**. También puedes pulsar **L** mientras juegas con el ratón capturado, elegir **Extracto de monedas** en la pausa o tocar el saldo de la portada. Si pulsas **Bajas** o **Jugadores**, se abre la clasificación de la sala, igual que con **Tab**.

El extracto es privado. Muestra la fecha, la hora, el concepto, el importe y el saldo tras cada movimiento. En Duelo por equipos, las monedas que todavía llevas encima se indican por separado hasta que se confirme el premio.

- **Desde siempre** abre todo el historial disponible. Puedes elegir **Hoy**, **Últimos 7 días**, **Últimos 30 días** o **Este año**. Los días se cuentan desde la medianoche de Madrid e incluyen el de hoy.
- Pulsa **Ingresos** o **Gastos** para ver solo esos movimientos. Arriba verás los totales del periodo elegido sumando todas las páginas y tu saldo actual.
- Para ir directamente al principio o al final, usa **Más recientes** o **Más antiguos** (**Primera** y **Última** en móvil), o las teclas **Inicio** y **Fin**. Con **Re Pág** y **Av Pág**, o **L1** y **R1** en el mando, avanzas de página en página.

En las cuentas antiguas se indica cuándo empezó el registro completo, el saldo inicial y cuántos movimientos anteriores se han podido recuperar. Elige **Anteriores al registro** para verlos por separado. Llevan la marca **Recuperado** y una raya si se desconoce el saldo de entonces. De algunas partidas solo queda el total de cada tipo de premio al cierre o al último control guardado. Las operaciones que no dejaron constancia suficiente pueden faltar en la lista y en los totales.

- La **primera entrada del día** en la sala pública te da 1 moneda, según la hora de Madrid. El tercer día seguido ganas 2 en total y el séptimo, 4. Tras completar la semana o si faltas un día, la próxima entrada diaria empieza otra racha.
- Ganas **1 moneda por baja** al eliminar a otro jugador. Para volver a cobrar por ese mismo rival deben pasar 60 minutos desde la última baja premiada. Las bajas intermedias cuentan para el marcador y mantienen el plazo original. Cada rival tiene su propio contador.
- Cada vez que eliminas a **Echato** recibes **1 moneda** directamente en tu saldo, sin tiempo de espera entre bajas.
- Cada vez que completas una misión ganas **6 monedas** en **La primera siega**, **10** en **Cuatro alpacas** o **20** en **Que no pare la feria**.
- [Un cordero para San Antonio](#un-cordero-para-san-antonio) da **20 monedas** o **10** si los guardias multan al alcalde.
- [Harina de otro costal](#harina-de-otro-costal) da **20 monedas** cada vez que vuelves con la harina.
- [Doce puntas](#doce-puntas) da acceso permanente al Montero y a la venta de caza legal. El Cazador se queda el ciervo del encargo, sin pago en monedas.
- [Ni un tiro más](#ni-un-tiro-más) desbloquea la caza furtiva al regresar a Robledo. Se completa una vez por cuenta y otorga hasta 80 XP, sin monedas.
- [A la espera](#a-la-espera) abre la compra de cebos, la receta de lince de nivel 15 y el [taller de taxidermia](#taxidermia-del-cazador). Da hasta 80 XP y ninguna moneda.
- [El negocio del sedal](#el-negocio-del-sedal) desbloquea el Arquillo. Cada pez que vendas después en Súper M o el estanco vale de **20 a 500 monedas**.
- Tras [El rey del río](#el-rey-del-río), las dos tiendas compran los cangrejos a **2 monedas por unidad**.
- Tras [Más vale pájaro en mano](#más-vale-pájaro-en-mano), Axel paga **de 30 a 900 monedas** por ave. Te compra [hasta nueve en 60 minutos](#capturar-pájaros-con-liga).
- Tras [A ras de suelo](#a-ras-de-suelo), en el [taller](#preparar-tu-kart) puedes comprar piezas permanentes de **100 a 1.000 monedas**.
- La entrega de [No sirve cualquier vino](#no-sirve-cualquier-vino) da **20 monedas** una sola vez.
- En la [mesa de juegos del Bar Nuevo](#brisca-y-dominó) podéis jugar gratis o poner monedas de la cuenta en un bote común. El ganador se lleva lo que han aportado los participantes.
- Siempre hay **una moneda secreta** en el pueblo, incluso si estás solo en la sala. Busca en tejados accesibles, rincones y lugares emblemáticos. Se recoge automáticamente al acercarte a pie y aparece otra al instante en otro lugar. Si nadie la recoge en una hora, cambia de escondite.

## Circuito

Completa [A ras de suelo](#a-ras-de-suelo) y elige **Circuito** en el menú principal o desde el taller. Si estás en Todos contra todos, abre **Pausa → Salir e ir a Circuito** para dejar la partida y pasar a la contrarreloj. Conduces a solas por [el circuito urbano de Robledo](MAPA.md#circuito-urbano), sin tráfico. Las vueltas consecutivas se cronometran de forma independiente.

La vuelta de **641 metros** sigue por Huertas hasta Barcelona. Sube a la plaza, toma la rotonda por la derecha y sal hacia Zapateros. Al llegar a Mayor, gira a la derecha para subir a la fuente. La clasificación de contrarreloj empieza de cero con este recorrido. Conservas el kart, sus piezas y tus resultados de carrera.

| Acción | Teclado y ratón | Pantalla táctil |
|---|---|---|
| Acelerar | W o ↑ | Pedal verde |
| Girar | A y D o ← y → | Desliza el joystick a izquierda o derecha |
| Frenar y, si mantienes, retroceder | S, ↓ o Espacio | Pedal rojo |
| Mirar alrededor | Ratón. C centra la vista | Desliza fuera de los controles |
| Reiniciar en la salida en contrarreloj | R | Meta |
| Enderezar el kart en carrera | R | Recolocar |
| Consultar las marcas en contrarreloj | T | Tiempos |
| Alternar pantalla completa | F | Icono de las cuatro esquinas |

**En móvil** tienes el joystick a la izquierda y los dos pedales a la derecha en la prueba del taller, la contrarreloj y las carreras. Cuanto más apartes el joystick del centro, más girará el kart. Al soltarlo, vuelve al centro.

Con mando, usa la configuración de conducción y la palanca derecha para mirar. Para salir de una curva, endereza el volante antes de acelerar a fondo. Si pisas de golpe, puedes perder agarre atrás.

El punto amarillo marca el siguiente control. El servidor reproduce los mandos a 60 pasos por segundo para comprobar el recorrido de cada vuelta. Si falla el envío, se reintenta automáticamente mientras sigues rodando. Si pierdes la conexión, espera la confirmación antes de salir o volver a Meta. Una vuelta de más de diez minutos queda sin registrar y la siguiente se cronometra con normalidad. **Meta** descarta la vuelta en curso y conserva las registradas. En **Tiempos**, tanto en el circuito como en el taller, consulta **Por piloto** para comparar récords, **Mis vueltas** para ver tu historial o **Todas** para comparar vueltas de cualquier jugador. Abre una fila para consultar las piezas que llevaba ese kart.

### Carrera de karts

Elige **Carrera** en la portada. Necesitas el kart de [A ras de suelo](#a-ras-de-suelo). La cola admite **de 2 a 8 pilotos**. Quien llega primero puede pulsar **Empezar carrera** cuando haya otro piloto. Si el administrador se marcha antes de empezar, toma el relevo el siguiente. El servidor sortea la parrilla y espera a que se cargue el circuito antes de la cuenta atrás.

Son **8 vueltas** por las mismas calles con las piezas que llevas montadas. Los puntos rojos del plano indican dónde están los rivales. Los karts chocan entre sí. Deja hueco al adelantar, sobre todo en las curvas. La clasificación y el contador muestran la misma vuelta confirmada por el servidor. Si te quedas atravesado, **Recolocar** endereza el kart en ese punto, sin avanzar ni detener el reloj.

Junto a tu puesto verás cuántos segundos te saca el piloto de delante y cuántos le sacas al de detrás. El servidor compara los tiempos al pasar por el mismo control en la misma vuelta. Hay **20 controles por vuelta**, incluida la meta. Al salir o tras un adelantamiento, una raya indica que falta un paso común para medir la diferencia.

El ganador recibe 100 monedas por cada piloto que toma la salida. El segundo cobra 100 menos que el primero y el tercero, 100 menos que el segundo. Con dos pilotos se pagan **200 y 100**. Con tres se pagan **300, 200 y 100**. Con ocho se pagan **800, 700 y 600**. Solo cobran quienes completan las ocho vueltas en uno de esos puestos. Si se corta la conexión en plena carrera, el juego intenta retomarla durante 15 segundos. El reloj sigue corriendo. Si abandonas antes de llegar a meta o se agota ese plazo, quedas fuera. Tras cruzar la meta puedes salir con tu premio o esperar la clasificación final. La carrera se cierra a los 30 minutos si aún quedan pilotos en pista.

### Preparar tu kart

Vuelve a hablar con el Mecánico. Arrastra la vista en 3D para girar el kart. Selecciona una pieza para probarla en pantalla y comprobar cómo afecta a la punta, la aceleración, la frenada, el agarre, el giro y la estabilidad. **Comprar y montar** descuenta el precio de tu saldo. Puedes volver a **Montar** piezas de serie y las que ya tengas sin pagar otra vez.

- **Mecánica** permite cambiar motor, desarrollo, frenos, neumáticos y dirección. La corona corta de 88 dientes mejora la aceleración un 11 % a cambio de un 8 % de punta.
- **Chasis** reúne alerones, protecciones, morros, llantas y volantes. El alerón biplano añade estabilidad y agarre, pero reduce punta y giro.
- **Diseño** cambia la pintura, los detalles, los gráficos y el dorsal sin modificar la conducción.

## Solares de la Bolea

En la parte alta de la calle de la Bolea hay [20 solares con acceso para coche](docs/solares-bolea.png). Busca el cartel **Solares B01 – B20**. Los mojones blancos con franja roja marcan las lindes. Cada cartel indica el número, la superficie y, en Todos contra todos, el precio o el nombre del propietario.

Para comprar en **Todos contra todos**, entra a pie en el Ayuntamiento por la Plaza Mayor y ve a Secretaría, a la derecha. Abre el tablón con **E**, el botón de interacción del mando o un toque en pantalla. Elige **Solares**, selecciona una parcela en el plano o en la lista y pulsa **Comprar**. Revisa las medidas, el precio y el saldo que te quedará antes de pulsar **Confirmar compra**.

Puedes tener **un solo solar de la Bolea por cuenta**, tanto si lo compras al Ayuntamiento como a otro jugador. Los solares municipales cuestan **40 monedas por m²**. El B06 tiene 285 m² y cuesta 11.400 monedas. El B20 tiene 486 m² y cuesta 19.440. Los particulares fijan su propio precio.

Para vender, selecciona tu solar en el mismo tablón y pulsa **Poner en venta**. Escribe el precio en monedas enteras y pulsa **Publicar anuncio**. Puedes cambiar el precio o retirar el anuncio. El solar sigue siendo tuyo hasta que otro jugador confirme la compra. Entonces recibes el importe íntegro, incluso si estás desconectado, y cada cuenta ve su movimiento en el extracto.

Si tenías varios solares antes del cambio, los conservas y puedes anunciarlos por separado. Solo podrás comprar otro cuando hayas vendido todos los tuyos. Los solares no cuentan para el límite de huertas ni dan derecho al Vespino.

### Construir y decorar tu casa

Busca el círculo de luz a la entrada de tu solar y pulsa **Hablar con el albañil**. Completa [De piedra y madera](#de-piedra-y-madera) una vez en Todos contra todos. Entra a pie en el solar y abre **Construir mi casa** o **Mi casa** con **E**, el mando o el botón de pantalla. Puedes girar la maqueta y consultar los diez niveles antes de decidir. La obra se paga al confirmar y cada nivel requiere el anterior.

| Nivel | Obra | Madera | Piedra | Monedas |
|---:|---|---:|---:|---:|
| 1 | Casa de piedra | 400 | 500 | 10.000 |
| 2 | Casa de labor | 480 | 620 | 12.000 |
| 3 | Porche de madera | 550 | 740 | 14.000 |
| 4 | Bodega y sótano | 630 | 880 | 16.000 |
| 5 | Dos alas | 720 | 1.020 | 18.000 |
| 6 | Primera planta | 820 | 1.200 | 20.000 |
| 7 | El mirador y el balcón | 940 | 1.400 | 22.000 |
| 8 | La cochera | 1.080 | 1.630 | 25.000 |
| 9 | Gran galería | 1.240 | 1.900 | 29.000 |
| 10 | La casona con segunda planta | 1.450 | 2.250 | 34.000 |
| | **Total sin solar** | **8.310** | **12.140** | **200.000** |

La piedra se usa para los muros y la madera para la cubierta y los acabados. Se gasta primero la leña de la mochila, después la del remolque si estás junto a él y por último la de tus leñeros y cobertizos de la Vega.

En **Decorar y visitar**, elige una planta y toca un mueble del inventario y una casilla. Puedes girarlo antes de colocar. Toca una pieza colocada para moverla, incluso a otra planta, o devolverla al inventario. La entrada queda abajo en el plano. El paso central y el garaje se mantienen libres. Al construir el garaje recuperas los muebles que ocupaban ese espacio. Para visitar otro piso, entra por la puerta, abre el mismo menú, selecciona la planta y pulsa **Ir a**.

**La casa es zona segura**, incluido el garaje. El jardín y la calle están fuera de la zona protegida. Solo el propietario entra directamente y puede meter un vehículo en la cochera, sin acompañante.

Para visitar a un vecino, acércate a pie a la puerta y pulsa **Llamar a la puerta**. Si está en casa, le aparecerá tu nombre y podrá **Abrir la puerta** o **Rechazar**. Espera junto a la entrada hasta que conteste. La llamada caduca en 30 segundos. Si acepta, entras en su planta. Desde **De visita** puedes cambiar de piso o salir. Solo el dueño puede construir y decorar.

El permiso vale para una visita. Si sales, tendrás que volver a llamar. Si el propietario sale, se desconecta o vende la casa, las visitas vuelven a la entrada. Los permisos tampoco se conservan al reconectar.

**La venta incluye la casa y todos los muebles que dejes colocados.** Guarda los que quieras conservar antes de publicar el anuncio. Mientras esté a la venta puedes consultar el plano. Retira el anuncio para volver a hacer obras o decorar.

### Cantera de El Horcajo

Compra el **pico por 25 monedas** en Súper M o el Estanco. Conduce hacia Alcaraz por la salida de Huertas, elige la cantera y toma el desvío de la derecha antes de El Horcajo. Baja del vehículo, acércate al frente de roca y mira hacia él. Pulsa **Picar piedra** para empezar y vuelve a pulsar o apártate para parar. Cada golpe da de **2 a 4 piedras**. El remolque de la cantera las envía automáticamente a tu inventario, sin transporte, peso ni límite de capacidad.

## La Nava

Tras [Por el surco](#por-el-surco), en el camino del cementerio puedes elegir **La Nava** o seguir usando el viaje directo a la Vega. El extremo opuesto del [camino de secano](MAPA.md#la-nava) enlaza con la entrada de la Vega. Puedes ir a pie o en vehículo. En la Nava no hay animales de caza.

En **Todos contra todos**, consulta **Ayuntamiento → Secretaría → Tablón → La Nava**. Hay veinte parcelas de una a dos hectáreas. El Ayuntamiento cobra **1.000 monedas por hectárea**. Puedes tener **dos parcelas** entre compras municipales y particulares, además de tus huertas y tu solar. Puedes anunciar una parcela, cambiar su precio o retirar el anuncio. Si la vendes, el cultivo pasa al comprador. También puedes [tomar parcelas a rento](#parcelas-a-rento). Están protegidos el dueño y quien las alquila.

En la **Tienda de Jules**, junto a la valla del 21 de Cubillico, compra y selecciona tractor. El de prácticas se lo queda Jules. Todos admiten los mismos aperos.

| Tractor | Potencia | Precio | Reventa a Jules | Manejo |
|---|---:|---:|---:|---|
| Sierra 76 | 76 CV | 1.500 | 750 | Manual, puesto abierto |
| Vega 105 | 105 CV | 2.840 | 1.420 | Manual, cabina con radio |
| Nava 145 | 145 CV | 10.000 | 5.000 | Automático, 6 s por labor |

En **Tractores → Vender** puedes venderle la máquina a Jules por la mitad de su precio de tienda o anunciarla en el **Tablón** de su casa. Elige el precio en monedas enteras. Puedes modificar o retirar el anuncio y seguir usando el tractor mientras esté anunciado. Si alguien intenta comprarlo mientras trabajas, tendrá que volver a intentarlo cuando termines. Conservas tus aperos y existencias. En el tablón puedes comprarle a otro jugador un modelo que aún no tengas.

Compra el **arado** (1.045), la **sembradora** (1.285) y la **segadora** (1.495). Para abonar elige la **cuba de purín** (1.375) o el **esparcidor de gallinaza** (1.195). El equipo se paga una vez y lo conservas aunque vendas la finca. En **Semillas** y **Abonos** puedes pedir la cantidad justa para una parcela o para las dos. Cada compra cubre hasta 4 ha y puedes guardar reservas para 20 ha de cada producto.

Pulsa **Trabajar mi parcela** a pie dentro de la finca o en su acceso junto al camino. Elige cada labor por separado. Labra, siembra, abona si quieres antes de que madure y cosecha. El purín cuesta **100 monedas/ha** y la gallinaza **150 monedas/ha**. El plazo comienza al sembrar y sigue corriendo mientras estás desconectado.

Al terminar una labor o vender el grano, apareces junto al camino y puedes empezar la siguiente labor desde allí. Si te vas mientras trabaja Jules o el tractor automático, sigues donde estés. La protección de la parcela termina en la linde.

En exploración libre, **Pausa → Volver a Robledo** te lleva al camino del cementerio a pie o con el vehículo que conduces. También puedes volver desde el menú de la parcela una vez terminada la labor.

- Con el **Sierra** y el **Vega**, pulsa **Conducir** y recorre las flechas con los mandos habituales del coche. Los tramos terminados se vuelven verdes en el plano. Puedes frenar y bajar para pausar. Para continuar, elige otra vez la misma labor y el mismo producto. Incluso tras un reinicio, conservarás los tramos si la parcela sigue siendo tuya y la labor sigue pendiente. Las reservas se descuentan al terminar.
- También puedes **Contratar a Jules** para cualquiera de las cuatro labores con esos dos modelos. Usa tu tractor, tus aperos y tus productos. Ves el jornal de la parcela antes de pagar y Jules termina la labor en 10 segundos.
- Con el **Nava**, el tractor hace solo la labor que elijas sin pagar jornales. Los tres modelos dan la misma cosecha.

| Cereal | Semilla por ha | Plazo | Beneficio con purín | Con gallinaza | Sin abonar |
|---|---:|---:|---:|---:|---:|
| Cebada | 103 | 18 h | 1.008 | 1.052 | 504 |
| Avena | 197 | 21 h | 1.246 | 1.290 | 623 |
| Trigo | 293 | 24 h | 1.482 | 1.526 | 741 |

Estos beneficios por hectárea descuentan semilla y abono. Antes de jornales, sin abonar queda la mitad del beneficio con purín. El precio de cada labor se ajusta a la superficie y se redondea hacia arriba a monedas enteras.

| Jornales por hectárea | Labrar | Sembrar | Abonar | Cosechar | Beneficio con purín encargándolo todo |
|---|---:|---:|---:|---:|---:|
| Cebada | 125 | 140 | 160 | 140 | 443 |
| Avena | 125 | 175 | 195 | 175 | 576 |
| Trigo | 125 | 210 | 230 | 210 | 707 |

La ficha muestra la venta y el beneficio estimado de toda la cosecha, descontando también los jornales ya pagados. Si dejas la finca sin abono te ahorras el jornal de abonar. Al segar, el grano queda en la finca. Cuando elijas **Vender a Jules**, él irá a recogerlo y te pagará la venta íntegra. Vuelve a labrar antes de sembrar.

### Los corrales de Josua

Las [dos naves](MAPA.md#la-nava) son zona segura para todos. El cartel del pasillo indica dónde está tu corral. Puedes ver los animales de los demás desde la valla. Solo se abren tu cancela y la de prácticas. Tu corral se conserva si vendes tu última parcela.

Tras [A todo cerdo](#a-todo-cerdo), cada gorrino cuesta **500 monedas**. Puedes comprar de uno en uno o en grupo, hasta **20 por corral**. Llenarlo cuesta 10.000 monedas, aparte del corral. El pienso, el agua y los útiles son gratis.

- **Una vez al día**, completa las cuatro faenas en tu corral, en cualquier orden. Quedan guardadas aunque salgas y vuelvas. El día cambia a medianoche, hora de Madrid.
- Con la última faena, cada gorrino atendido añade a tus reservas purín para **0,2 ha**. Cinco cubren una hectárea y veinte cubren cuatro. Usa el tractor y la cuba en tu parcela. El purín se suma al que compraste a Jules.
- Si amplías el lote, repite las faenas. Los animales que ya produjeron ese día no vuelven a producir. Cada gorrino que completa su jornada suma medio punto de experiencia, hasta el límite de nivel.
- Si un día dejas faenas pendientes, ese día no hay producción para los animales pendientes. **Al pasar cuatro días completos consecutivos sin cuidados, mueren**. Se cuentan por separado los días de cada lote a partir de la compra o de los últimos cuidados. Los gorrinos nuevos no reinician el plazo de los antiguos.

## La Vega del Cubillo

En **Individual** y **Todos contra todos** puedes recorrer [el camino junto al río](MAPA.md#la-vega-del-cubillo) y subir al monte sin tener tierras. La [caza](#caza-en-la-vega), la propiedad y las labores de huerta se juegan en Todos contra todos. Las cancelas se abren a cualquier peatón. En una huerta [a rento](#parcelas-a-rento), quien la alquila se encarga de los aperos, los riegos y la cosecha.

**Dentro de la parcela están protegidos el propietario y el arrendatario.** Los visitantes siguen expuestos. En la Vega se puede disparar y los tiros no dañan los cultivos. Los vehículos no causan daño por atropello en la zona.

### Leña y muebles de huerta

Para talar por libre, completa [Más madera](#más-madera) con Axel en **Todos contra todos**. En **Súper M** y en el **Estanco**, abre **Huerta → Herramientas**. Las dos herramientas también aparecen al principio de **Comprar** hasta que las tengas. No necesitas huerta. Puedes comprar cualquiera de las dos primero.

| Herramienta | Precio | Cómo se corta |
|---|---:|---|
| Hacha | 25 monedas | **Cortar leña** da una madera por cada golpe acertado. |
| Motosierra | 1.500 monedas | **Talar** derriba el árbol en una sola acción y te da toda la madera que le quede. |

La primera herramienta se equipa sola. Si tienes las dos, abre **Inventario → Suministros** y pulsa **Equipar** en la que prefieras. La marca **Equipada** indica cuál vas a usar. Puedes cambiarla en cualquier momento entre cortes. Tu cuenta recuerda la elección aunque salgas, cambies de dispositivo o se reinicie el servidor. Las dos se compran una sola vez y no añaden peso.

A pie, acércate al tronco en una de las [cuatro choperas o en el monte de la Senda alta](MAPA.md#la-vega-del-cubillo) y míralo. Pulsa **E**, usa la acción del mando o toca el botón en pantalla. Mantente cerca y apunta al tronco hasta que termine el corte. Con la motosierra oirás subir el motor y verás saltar virutas. El aviso indica cuánta leña queda.

La motosierra se oye en toda la Vega. Si estás lejos, oirás el motor de fondo. Al acercarte se distingue también el ruido de la cadena.

Los chopos dan **10 maderas** cada uno. En las nueve subidas y la vereda alta, cada carrasca y olivo da **de 5 a 10 maderas** según su tamaño. La leña se comparte entre todos los jugadores. Los cortes se conservan hasta que cae el árbol. Si un ejemplar de ocho ya lleva tres hachazos y lo terminas con la motosierra, recibes las cinco restantes.

Cada tronco suelto pesa **1 kg**. Antes de cortar, deja hueco para un tronco con el hacha o para todo lo que quede en ese árbol con la motosierra. Si falta espacio, el árbol conserva la leña. En la lección de Axel las veinte maderas del primer leñero se apartan para la práctica.

**Las 24 horas de crecimiento empiezan al caer el árbol.** Del tocón salen brotes a las 6 horas. A las 12 horas verás un árbol joven y a las 18 uno mediano, con más ramas y hojas. A las 24 horas recupera su tamaño original y puedes volver a cortarlo con cualquiera de las dos herramientas.

![Una carrasca de la Senda alta tras la tala y a las 6, 12, 18 y 24 horas](docs/senda-crecimiento.jpg)

#### Vender leña al alguacil

En **Todos contra todos**, ve a la **calle Bolea**, casi en la esquina con Milagros. Busca el porche de ladrillo con verja marrón y cancela oscura, donde suele aparcar un coche rojo. El coche se puede conducir y quizá no esté allí.

Acércate a pie al círculo de la puerta y pulsa **E** o toca **Alguacil · Leña y remolque**. El alguacil paga **2 monedas por tronco** tanto de la mochila como del remolque. Para vender de la mochila, escribe la cantidad, usa **−** y **+** o elige **Todo**. Si quieres vender la del leñero o el cobertizo, sácala antes. El cobro aparece en el extracto. Puedes saltar la charla y la entrega sin cambiar el trato.

**Para llevar más leña en un viaje**, puedes pedirle gratis su 4×4 verde con el remolque enganchado, aunque llegues sin leña. Solo tú puedes conducirlo y mover la carga.

1. Conduce a la Vega. Puedes aparcar entre las filas de chopos o subir por una senda y salir de la pista para cargar en el monte. A pie, al lado del remolque, pulsa **E** o toca **Mover leña**.
2. **Cargar** pasa al remolque todos los troncos que quepan. Puedes hacer varias cargas hasta reunir **750 kg de leña** (750 troncos, el equivalente a 75 chopos enteros). **Descargar** devuelve a la mochila solo los que quepan por peso.
3. Para volver por la pista, frena y pulsa **R** al volante o toca **Dar la vuelta**. Aparca a menos de **20 m** del portal del alguacil y baja del coche.
4. Vuelve a la puerta y elige **Vender carga del carro**. Te paga el remolque entero sin descargarlo. Una carga completa de 750 troncos vale **1.500 monedas**. La leña de la mochila se vende aparte. Puedes volver a la Vega o **Devolver 4×4 y remolque** en la puerta cuando el carro esté vacío.

Si te atascas en la Vega, frena y toca **Restablecer 4×4** o pulsa **K**. También puedes hacerlo a pie a menos de 7 m de tu coche o del remolque. El conjunto queda alineado en un camino, una senda o un pasillo cercano de la chopera, con toda la leña. Si vas a pie, el aviso te indica a qué distancia ha quedado. Entre maniobras hay que esperar 5 segundos.

Con el mando predeterminado, pulsa **Y** o **△** al volante. A pie, mantén **LT** o **L2** y pulsa **Y** o **△**.

Si dejaste el 4×4 vacío lejos, puedes pedirlo otra vez en la puerta. Si lleva leña, tendrás que traerlo conduciendo. Al reconectar, el carro conserva el sitio y la carga. Si se guardó leña antes de que el servidor registrase la posición del vehículo, búscalo en la Bolea si ya habías vuelto al pueblo o en la entrada de la Vega si seguías fuera. Si no había hueco, vuelve a pedirlo al alguacil.

#### Mercadillo de la calle Mayor

Desde Súper M gira hacia la cuesta de Mayor. En la placeta del **número 8**, a la izquierda, busca el toldo azul entre la fruta y las flores. En **Todos contra todos** acércate a pie al mostrador y pulsa **E** o toca **Hablar con el Mueblista**. La primera vez te enseñará el puesto. Puedes saltar la presentación.

**Comprar.** El puesto vende todos los [muebles de la mesa](#fabricar-muebles) sin pedir nivel, madera ni la mesa de Axel. Cobra el triple de lo que el alguacil pagaría por los troncos, es decir, **6 monedas por cada unidad de madera** de la receta. El gallinero cuesta 240 y la cabaña 1.200. Comprar un mueble no desbloquea su receta ni los cuidados de las gallinas.

Debajo de cada precio figuran los anuncios de los vecinos para ese mismo mueble. Puedes comprar al instante o hacer una oferta inferior a un jugador. Mientras esperas puedes cambiarla o cancelarla en el puesto. Necesitarás saldo al hacer la oferta y cuando la acepten.

**Vender.** En el inventario elige un mueble guardado, pulsa **Poner en venta** y fija tu precio. Se aparta una unidad. Si está colocado, primero [vacíalo y guárdalo](#cómo-colocar-mover-y-guardar-muebles). Cada venta cobra y entrega el mueble automáticamente aunque el vendedor esté desconectado.

**Inventario → Mis ventas** reúne muebles y [pájaros](#tablón-de-ventas-del-bar-nuevo). A pie puedes aceptar o rechazar ofertas y retirar anuncios desde cualquier lugar. Al retirar un mueble vuelve al inventario. Los cobros y pagos quedan en el extracto.

#### Fabricar muebles

En **Todos contra todos**, abre **Inventario → Mesa de trabajo** (teclas **I** y **T**). Puedes fabricar muebles en cualquier sitio a pie, incluso si aún no tienes huerta. En **Mi progreso → Muebles** puedes consultar el nivel de cada receta, su coste y el espacio que ocupa.

La mesa usa primero la leña de la mochila, luego la del remolque si estás junto a él y por último la de tus leñeros y cobertizos. Así puedes fabricar una cabaña de 200 maderas sin llevarlas todas encima.

| Mueble | Nivel mínimo | Madera | Casillas | Uso |
|---|---:|---:|---:|---|
| Cobertizo | Con la mesa | 50 | 3 × 6 | 320 kg, el peso de 20 mochilas. Admite leña, semillas, cosecha, peces, cebos, caza y otros suministros de mochila |
| Leñero | 7 | 20 | 1 | Solo leña, sin límite |
| Armero | 7 | 30 | 1 | 320 kg. Solo armas de fuego, cuchillos y munición |
| Gallinero | 12 | 40 | 2 × 3 | Caseta con nidos y patio vallado. Hasta 20 gallinas tras [la lección de Axel](#la-cuenta-de-la-vieja) |
| Cabaña | 15 | 200 | 5 × 5 | Puedes entrar por el porche y [decorar la sala](#decorar-la-cabaña) |
| Estantería | 16 | 10 | 1 hueco interior | Una perdiz, una paloma torcaz o un conejo |
| Mesa rústica | 16 | 12 | 1 hueco interior | Cualquier figura con peana |
| Vitrina | 16 | 18 | 1 hueco interior | Cualquier figura con peana tras el cristal |
| Cama de pino | 17 | 24 | 1 hueco interior | Dormitorio de la cabaña o de la casa |
| Sofá de madera | 17 | 22 | 1 hueco interior | Salón de la cabaña o de la casa |
| Expositor de pájaros | 18 | 35 | 1 | Tejadillo abierto de jardín con tres jaulas para [aves vivas](#exponer-pájaros) |

El nivel solo se exige al fabricar por libre. Puedes usar todos tus muebles anteriores y el primer leñero que haces con Axel en [Más madera](#más-madera).

La flecha del plano marca la puerta de la **cabaña** y gira con el porche. Tú y tus visitantes podéis entrar y salir a pie por esa puerta. Solo tú puedes cambiar la decoración.

Los cinco muebles de interior se pueden usar también en [la vivienda de la Bolea](#construir-y-decorar-tu-casa). La exposición de trofeos se gestiona en la cabaña.

En **Todos contra todos**, solo el **armero** admite depósitos de armas y munición. Si ya tenías munición en un cobertizo, puedes sacarla y llevarla al armero.

Cada arma conserva su cargador. Si desactivas el cargador ampliado, al retirar el arma las balas que sobren se quedarán en el armero como munición suelta. Para sacar un arma de fuego necesitas una de las dos ranuras libres. El cuchillo tiene su propia funda. También debe quedar sitio en la mochila.

#### Decorar la cabaña

Dentro de tu cabaña pulsa **E** o toca **Decorar cabaña**. También puedes abrir el plano desde **Mis cabañas y trofeos** en la mesa de trabajo o desde **Mis trofeos** en el inventario.

- Elige uno de los seis escudos para colgar una cabeza de ciervo, jabalí o lince. Puedes hacerlo desde que tengas la cabaña, sin fabricar otro mueble.
- A partir del nivel 16, fabrica un mueble de interior y colócalo en uno de los seis huecos de suelo. Toca el mueble para elegir una de las figuras de [taxidermia del Cazador](#taxidermia-del-cazador) que caben en él.
- Puedes mover un mueble con su figura, cambiar una cabeza de pared o devolver una pieza a **Mis trofeos**. Si trasladas la cabaña por tu huerta, la decoración va con ella. Para guardar el mueble o la cabaña en el inventario, vacíalos primero.

#### Leer la placa de un trofeo

Dentro de la cabaña, acércate a menos de **2,25 m** y mira la cabeza o la figura. Tanto el dueño como las visitas verán la ficha sobre la escena. Gira hacia otro trofeo para leerlo o aléjate para ocultarla. También puedes consultarla en **Mis trofeos** y al elegir qué pieza exponer en **Decorar cabaña**.

La placa indica quién dio el **tiro mortal**, la fecha y hora de Madrid, el peso del animal entero, dónde recibió el disparo y en qué estado quedó. Muestra las puntas totales del ciervo, la talla de los colmillos del jabalí o el tamaño del resto de especies. Recoger una pieza ajena o llevarla al taller en otro momento no cambia la autoría ni la hora de caza.

Las piezas anteriores a este registro solo indican el peso estimado según la talla. Los datos de cazador y fecha quedan sin registrar.

#### Exponer pájaros

En **Todos contra todos**, fabrica el expositor en la mesa de Axel y colócalo en tu huerta. Puedes girarlo con **R** o **Girar**. Acércate a pie y pulsa **E** o toca **Abrir expositor de pájaros**.

- **Exponer** pasa el pájaro a una de las tres jaulas del mueble y deja tu jaula de mano libre. Se queda vivo aunque te desconectes. Tú y las visitas podéis verlo y [escuchar su canto](assets/birds/CREDITS.md) de cerca. Ajusta el volumen en **Ambiente**.
- **Recuperar** devuelve el mismo ejemplar, con su plumaje, tamaño y valor. Necesitas una jaula de mano libre. Cada palo de liga activo reserva una. Recupera el ave antes de vendérsela a Axel, soltarla o aprovechar sus plumas.

Solo tú puedes cambiar los pájaros de tu expositor. Puedes moverlo con las aves dentro de la misma huerta. Para guardarlo en el inventario, vacía las tres jaulas.

#### Criar gallinas

1. Desde el **nivel 12** puedes fabricar y colocar el gallinero aunque aún tengas pendiente [La cuenta de la vieja](#la-cuenta-de-la-vieja). Completa la lección para ponerlo en marcha.
2. Habla con Axel en su árbol. Elige la huerta, la fila y la columna del gallinero y compra hasta **20 gallinas por gallinero** a **1.000 monedas** cada una. Axel las lleva allí. Compra pienso en **Huerta → Gallinas** en Súper M o el estanco.
3. Entra por la cancela que señala la flecha del plano. A la izquierda tienes el comedero y a la derecha el bebedero. Junto a cada uno pulsa **E** o toca la acción. Cada día de Madrid, reparte una ración por gallina (2 monedas) y cambia el agua (gratis). Si amplías el grupo ese día, solo gastarás las raciones nuevas.
4. Al completar los dos cuidados cada gallina pone un huevo de **5 a 10 monedas** y añade gallinaza para **0,2 ha** a tus reservas de la Nava. Con 20 gallinas son 40 monedas de pienso, 20 huevos y abono para 4 ha. Entra bajo techo a recoger los huevos. Se acumulan en los nidos hasta que los recojas. Vende la cesta en cualquiera de las dos tiendas.
5. Cada día sin completar ambas tareas se pierde esa producción. Tras **cuatro días completos seguidos** sin los dos cuidados, las gallinas desatendidas mueren. No hace falta recoger los huevos cada día.

Solo el dueño puede atenderlas. Puedes trasladar el gallinero en la misma huerta con sus gallinas y sus huevos. Para recoger el mueble debe estar vacío.

#### Cómo colocar, mover y guardar muebles

Desde cualquier lugar a pie, abre **Inventario → Mesa de trabajo → Mis huertas** y elige una parcela tuya. Si compraste en el [mercadillo](#mercadillo-de-la-calle-mayor) antes de recibir la mesa de Axel, entra por **Inventario → Mis muebles**. Verás el plano completo.

- **Para mover o girar un mueble**, toca cualquiera de las casillas que ocupa y pulsa **Mover o girar**. Dentro de la misma huerta conserva todo su contenido. Si estás junto a un mueble de almacenamiento también puedes abrirlo y pulsar **Mover**.
- **Para guardarlo en el inventario**, selecciónalo en el plano y pulsa **Guardar**. Tiene que estar vacío. Para llevarlo a otra huerta, guárdalo y vuelve a colocarlo allí.
- **Para colocar un mueble nuevo o guardado**, pulsa **Colocar** en su ficha de la mesa de trabajo y elige la huerta.

Al colocar o mover, toca la casilla donde quieres la esquina superior izquierda. Verás en el plano las casillas que ocupará el mueble hacia la derecha y hacia abajo. Puedes tocar otro punto o ajustar con las flechas.

Pulsa **Girar** o **R** para dar un cuarto de vuelta. Funciona con la cabaña, el gallinero, el cobertizo, el armero, el leñero y el expositor de pájaros. Puedes girarlos en su sitio. La flecha indica hacia dónde mira el frente. Con la cabaña gira también la decoración. Deja toda la superficie dentro de la parcela, libre de matas, regueras y otros muebles. Pulsa **Colocar** si es nuevo o **Confirmar** si ya estaba en el terreno.

En móvil, **Ampliar** agranda las casillas y permite desplazar el plano con el dedo. **Ver todo** recupera la vista de la parcela entera. También puedes elegir un mueble de la lista por su fila y columna, o tocar una casilla libre y elegir allí mismo un mueble del inventario.

Para meter o sacar artículos, acércate a pie al mueble. Solo puede abrirlo el dueño. Las capturas conservan su valor. Antes de anunciar la huerta en venta, vacía y guarda todos sus muebles.

### Cómo comprar y vender huertas

Puedes tener **hasta dos huertas**. Entra por la puerta principal del **Ayuntamiento** y ve al despacho de la derecha. Abre el tablón con **E**, el botón de interacción del mando o un toque en pantalla. La pestaña **Huertas** muestra las 20 huertas. Las cuatro choperas quedan fuera de la venta.

- **Para comprar**, elige una huerta libre o en venta, pulsa **Comprar** y revisa el precio antes de confirmar. Las libres cuestan de 250 a 750 monedas. Si la vende otro jugador, él pone el precio.
- **Para vender**, elige una de tus huertas y pulsa **Poner en venta**. Escribe el precio en monedas enteras, desde **1 moneda**, y pulsa **Publicar anuncio**. En el mismo tablón puedes elegir **Cambiar precio** o **Retirar anuncio**. Hasta que alguien la compre, la huerta sigue siendo tuya y cuenta para el límite de dos.

Al cerrar la venta, el vendedor cobra automáticamente aunque esté desconectado. El comprador recibe la tierra labrada, los cultivos y las regueras. Si hay una compuerta abierta en esa huerta, se cierra. Cada jugador conserva sus aperos, semillas, frutos recogidos y [Vespino](#cómo-recoger-tu-vespino).

Si ya tenías tres huertas al cambiar el límite, al entrar en **Todos contra todos** podrás elegir cuál devolver al Ayuntamiento. Verás el precio de coste y las semillas que recuperarás por cada opción. Al confirmar, recibes las monedas y una semilla por cada mata viva de esa parcela. Si vuelves al menú sin confirmar, el aviso seguirá pendiente.

### Parcelas a rento

En **Todos contra todos**, entra en **Ayuntamiento → Secretaría → Tablón** y elige **Huertas** o **La Nava**. Para la Nava completa primero [Por el surco](#por-el-surco). Puedes **alquilar sin límite**, incluso si ya eres dueño de dos parcelas de esa zona. Alquilar te deja cultivar, pero las misiones y regalos que exigen propiedad siguen requiriendo la compra.

1. **Para ofrecer una finca**, recoge la cosecha, cierra la reguera, retira los muebles y quita cualquier anuncio de venta. Pulsa **Poner a rento** y elige una comisión del 0 al 100 % y un fijo diario de hasta el precio municipal de la parcela. Usa números enteros y deja al menos uno por encima de cero. El trabajo se pausa al anunciarla. Puedes retirar el anuncio y volver a publicarlo con otras condiciones.
2. **Para alquilar**, elige una parcela marcada **A rento**, pulsa **Tomar a rento** y confirma las condiciones. Usas tus semillas, herramientas y maquinaria. El propietario conserva el título y el coto de caza. Solo el arrendatario trabaja la tierra. No se colocan muebles durante el rento.
3. **Al vender la cosecha**, el dueño recibe el porcentaje del importe bruto. Si vendes 200 monedas de grano al 15 %, te quedan 170 y el dueño cobra 30. En la Vega se venden primero los frutos de rento. Conservan su procedencia y porcentaje aunque los guardes en un cobertizo o termine el contrato. Puedes consultar los movimientos en el extracto.
4. **Cada 24 horas desde la firma**, el servidor cobra el fijo, incluso si estás desconectado. Si falta saldo, el primer cargo deja la cuenta en negativo. Si cubres el siguiente pago, se borra el aviso de descubierto. Si vuelve a faltar dinero en dos vencimientos consecutivos, el segundo se cancela sin cargo y el dueño recupera la tierra y sus cultivos.
5. **Si el dueño cancela**, el tablón calcula la indemnización. Por cada cultivo vivo se paga la semilla y la parte del precio de venta que ya ha crecido. En la Vega cuentan los días de crecimiento por riego del próximo corte. En la Nava cuenta el tiempo de maduración desde la siembra y el valor según el abono usado. El cereal segado pendiente de venta cuenta al 100 %. Si el dueño no tiene saldo suficiente, el contrato sigue en vigor.
6. **Si el arrendatario deja el rento**, los cultivos quedan para el dueño sin indemnización. El arrendatario conserva lo que ya lleva en el inventario.

Acércate a pie a los **carteles grandes en ambos extremos de cada camino**. Pulsa **E**, usa el botón de interacción del mando o toca la acción para abrir la guía de esa zona.

### Cómo trabajar tu huerta

1. [Compra una huerta](#cómo-comprar-y-vender-huertas) o [tómala a rento](#parcelas-a-rento) en el tablón del Ayuntamiento.
2. En la sección **Huerta** de Súper M o el Estanco compra aperos de 20 a 30 monedas y semillas de 5 a 15. Ambas tiendas compran la cosecha. En **Pausa → Huertas** tienes el manual con los precios, días de crecimiento, frutos por corte y rebrotes.
3. Al bajar hacia el cementerio toma el primer ramal a la derecha. En el cartel elige **¿Ir a la Vega?** Puedes viajar a pie, en un coche del pueblo o con tu Vespino. Si haces [Doce puntas](#doce-puntas), [Ni un tiro más](#ni-un-tiro-más) o [A la espera](#a-la-espera), viaja en el Montero del Cazador. Para los demás encargos, termina o cancela antes de viajar. Desde la entrada puedes recorrer el camino o ir directamente a tu huerta. Puedes entrar con el vehículo en las cuatro choperas y, una vez superado el talud de las sendas, circular entre los árboles. Para visitar una huerta, aparca fuera y cruza la cancela a pie. Para volver al pueblo usa la entrada de la Vega o la puerta de tu huerta.
4. Entra en tu parcela y elige **Sacar aperos** con **E**, el botón de interacción del mando o un toque en pantalla. Mira al suelo. El contorno marca una sola casilla en el mundo 3D. Muévete para llegar a la siguiente. Selecciona un útil con **1–7**, la rueda o la barra táctil. Usa **E**, clic o el botón de acción. Cambia las semillas con **R** o tocando su nombre. Con el mando usa el cambio de armas, recarga y el gatillo. Pulsa **H** o la cruz para guardar los aperos.
5. Labra, siembra, riega y recoge con la hoz. Cada medianoche peninsular cuenta un día de crecimiento si hubo riego. Tras tres días completos seguidos sin agua, la planta se seca. Limpia esa casilla con la azada.
   Para liberar la casilla antes de que madure, selecciona la **hoz (4)**, pulsa **Arrancar** y **Confirmar** sobre la misma mata. Aparta la mira para cancelar. Pierdes la planta y sus próximos cortes. No recibes frutos ni recuperas la semilla. Para sembrar de nuevo, vuelve a labrar la casilla.
6. Para regar en bloque, cava una reguera desde el río y abre la compuerta en la boca. Puede girar sin bifurcarse. Cada 30 segundos el agua recorre una casilla y riega las matas contiguas. Vuelve a la boca para cerrar antes del final o espera al cierre automático, incluso sin conexión. Se permite una reguera por cuenta y tres simultáneas en total.

### Cómo recoger tu Vespino

Con la primera huerta recibes **un Vespino de los años setenta por cuenta**, sin coste adicional. Si ya tenías una huerta, también te corresponde. Te toca uno rojo, azul o negro y conservas la misma moto aunque vendas todas tus huertas y vuelvas a comprar.

Busca las señales **P** en los mapas de **Todos contra todos**. Si ya tienes moto, también verás una **P** azul en el minimapa al acercarte. Cada aparcamiento tiene cinco plazas.

- **Huertas**, frente al cuartel de la Guardia Civil.
- **N-322**, junto a la farmacia, en la explanada de la calle Nueva.
- **Mayor con Zapateros**, en la placeta de tierra.
- **N-322**, en la explanada de abajo del parque de la biblioteca.
- **La Vega**, a ambos extremos del camino, junto al acceso desde Robledo y la Nava y al paso hacia El Cubillo.
- **La Nava**, junto a la entrada desde Robledo y a la salida hacia la Vega.
- **El Cubillo**, en el acceso desde la Vega y en los dos extremos de la N-322, hacia Robledo y hacia el Arquillo.

Acércate a pie y pulsa **E**, usa el botón de interacción del mando o toca **Recoger mi Vespino**. Si hay una plaza libre, aparecerás ya montado. Si están todas ocupadas, tu moto se queda donde la dejaste. Puedes recuperarla desde cualquier aparcamiento, incluso si la dejaste lejos. Tras un corte de conexión o un reinicio, recuperas la moto donde se quedó, con las piezas instaladas y la caza que llevabas atada. Mientras dure la [bendición del cura](#harina-de-otro-costal), tendrás que esperar para recogerla o conducirla.

### Taller de Vespino

En **Todos contra todos**, si tienes un Vespino y al menos una huerta de la Vega en propiedad, busca a **Cristóbal**, el hijo de Jules, con su minimoto en la explanada del **21 de Cubillico**. Puedes ir antes o después de *Por el surco*. Acércate a pie al círculo junto al chico. No hace falta que lleves la moto. La primera vez te enseña su minimoto en una escena que puedes saltar. Después entras directamente al taller.

Gira la vista de tu moto para probar las piezas y la pintura antes de pagar. Puedes desmontar y volver a montar lo que ya tienes o cambiar entre tus colores gratis.

| Mejora | Qué cambia | Monedas |
|---|---|---:|
| Carburador | +15 km/h y +10 % de aceleración | 145 |
| Bujía de alto rendimiento | +15 % de aceleración | 45 |
| Variador deportivo | +25 km/h y +10 % de aceleración | 195 |
| Neumáticos de carretera | +20 % de manejo y +10 % de frenada | 95 |
| Amortiguadores traseros | +15 % de manejo | 115 |
| Zapatas de freno | +25 % de frenada | 65 |
| Asiento clásico | Tapizado marrón | 55 |
| Cúpula corta | Parabrisas transparente | 70 |
| Llantas de aleación | Acabado deportivo | 85 |
| Pintura | Ocho colores para elegir | 35 por color nuevo |

El carburador y el variador juntos cuestan **340 monedas** y permiten alcanzar los **90 km/h**. Las piezas y pinturas se guardan en la cuenta y se ven en la moto del mundo. Si vendes la última huerta conservas la moto y las compras. Para volver a ver al chico en el taller tendrás que tener otra huerta.

### Caza en la Vega

En **Todos contra todos** puedes disparar desde el principio. Completa [Doce puntas](#doce-puntas) para recoger y vender piezas de caza legal, incluso si las abatió otra persona. Busca animales en los claros, a orillas del río y en la [Senda alta](MAPA.md#la-vega-del-cubillo). Acércate despacio, porque las carreras, los motores y los disparos pueden espantarlos. Un primer tiro a la cabeza deja la pieza intacta.

| Especies | Cuántos puedes encontrar | Precio por pieza entera |
|---|---|---|
| Ciervo y jabalí | Hasta dos entre ambos, incluido el ciervo del tutorial, más los que acudan a los cebos | De **20 a 200 monedas** según la talla, el trofeo y los daños. Hasta **1.000** por los especiales de cebo |
| Perdiz, paloma torcaz y conejo | Hasta cuatro de cada especie, además de la caza mayor | **20–30 monedas** por un tiro a la cabeza y **10–15** por cualquier otro impacto, según la talla |
| Lince | Como máximo, **uno por hora y seis al día** en toda la Vega. Si muere, la hora vuelve a contar desde la muerte | Hasta **600 monedas** según los daños |
| Buitre | Dos o tres por pieza abandonada | Hasta **400 monedas** según el impacto |

**Esperas desde las torretas.** Busca los [cinco puestos de madera T1–T5](MAPA.md#la-vega-del-cubillo) en la Senda alta. No necesitas huerta propia. Sube andando por la escalera lateral y dispara por las ventanas. Si te agachas, acércate al borde para que la bala pase por encima del antepecho.

1. Tras [A la espera](#a-la-espera), compra **cebo de jabalí** (maíz) o **de ciervo** (manzanas) en Súper M o el estanco. Cuestan **15 monedas** por unidad y pesan 100 g. Puedes guardarlos en el cobertizo.
2. En un claro de la Vega, a pie, abre **Inventario** y elige **Poner** junto al cebo. **Soltar** deja el paquete sin abrir. Cada jugador puede tener un cebo activo. Prueba a unos 20 m frente a la torreta.
3. Sigue la flecha bajo la brújula. Indica la distancia y el tiempo hasta que llegue un animal adicional de esa especie, entre **60 y 120 segundos**. Si nadie lo espanta, come durante 20–30 segundos y se marcha.
4. El cebo aumenta las opciones de conseguir una pieza grande y un buen trofeo. Para mejorar ambas aún más, sube a una torreta a **80 m o menos** antes de que el animal empiece a acercarse. Entre los ejemplares normales, la probabilidad de seis puntas por asta pasa del 14,3 % en libertad al 26,5 % con cebo y al 37 % con cebo y torreta.

**Ejemplares especiales.** Cada cebo tiene un **10 % de probabilidad** de atraer uno, estés en la torreta o en el suelo. Las manzanas pueden traer un ciervo de **24 puntas** (12 por asta) y el maíz un jabalí con **colmillos de talla 8**. Ambos superan en un 23 % la talla máxima habitual. El Cazador paga **1.000 monedas** por la pieza entera e intacta. Las heridas reducen su valor y se sigue aplicando el reparto del coto. Puedes reconocerlos también en tu historial de capturas.

**Cebo de lince.** Solo se consigue con la receta. No se vende en Súper M ni en el estanco. Tras [A la espera](#a-la-espera), al alcanzar el **nivel 15**, abre la mesa de trabajo de [Más madera](#más-madera). Lleva un gorrión y una perdiz en tus jaulas. Aprovechas las plumas y conservas ambas aves. Puedes fabricar un cebo y colocar un reclamo por cuenta y día de Madrid. Si se agota tu cupo o el de la Vega, al pulsar **Poner** verás la primera hora de Madrid a la que puedes volver a intentarlo. Conservas el cebo y el turno sigue abierto a todos.

**Buitres.** Una pieza en el suelo dura como máximo cinco minutos. Si la dejas en la Vega más de **90 segundos**, llega volando una bandada. Puedes recoger la pieza antes del primer picotazo. Después queda inservible y los restos desaparecen a los 30 segundos. Un disparo cercano espanta a toda la bandada, aunque falles. Solo puedes abatir un buitre por bandada, durante el vuelo de llegada o mientras come. Cada pieza atrae a una sola bandada, salvo los buitres muertos y el ciervo del tutorial, que no atraen ninguna.

**Caza menor.** Guarda las perdices, las palomas torcaces y los conejos enteros en la mochila. Comparten el límite de la mochila con el resto del equipo, **16 kg** o **30 kg** con la ampliación. Véndelos en Súper M, en el estanco o de uno en uno en la puerta del Cazador, con las manos libres. La caza menor se vende **sin límite por hora**.

**Apariciones del lince.** Todos los jugadores comparten el cupo. Cada lince cuenta aunque se marche vivo. El cupo diario se renueva a medianoche, hora de Madrid, y se respeta la hora de espera aunque cambie el día. El lince que ves con el Cazador en [Ni un tiro más](#ni-un-tiro-más) queda fuera del cupo.

**Caza ilegal.** Puedes abatir buitres y linces antes de completar [Ni un tiro más](#ni-un-tiro-más), pero hace falta terminar esa misión para recogerlos, descargarlos de vehículos o venderlos. Los linces y buitres solo se venden enteros al Cazador. Al intentar vender uno hay un **30 % de riesgo** de que intervenga la Guardia Civil. Si te sorprende, pierdes la pieza, te quedas sin cobrar y pagas **200 monedas de multa**, aunque el saldo quede en negativo.

**Límite de ventas.** Ciervos, jabalíes, linces y buitres comparten un máximo de **tres animales distintos en 60 minutos** entre el Cazador y las dos tiendas. Un decomiso no cuenta. Si vendes la piel a las 17:20 y la carne del mismo ciervo a las 17:45, solo cuenta una pieza y a las 18:20 vuelves a tener hueco. Si llegas al límite, puedes seguir cazando y conservas la pieza o el lote que no hayas podido vender.

**Coto de caza.** Solo se aplica a ciervos y jabalíes. Cuenta dónde cae el animal, aunque lo hirieras en otra parcela. Si cae en una huerta ajena, su dueño en ese momento recibe el **30 % de cada venta**, redondeado a la moneda más cercana. De una pieza de 200 monedas te quedas 140 y el dueño recibe 60. El reparto se mantiene aunque la huerta cambie de manos u otra persona recoja la pieza. Si la parcela era tuya o estaba sin dueño, cobras el precio completo. Como propietario también cobras estando desconectado. Al volver a la sala verás el total cobrado desde el último aviso.

**Recogida y transporte.** Espera a que las aves abatidas en vuelo toquen el suelo. Al acercarte verás el precio de la pieza y, si admite despiece, cuánto suman sus partes. Las heridas previas reducen el precio aunque remates al animal de un tiro en la cabeza.

| Acción | Teclado |
|---|---|
| Recoger una pieza cercana o guardar la caza menor en la mochila | **E** |
| Cargarla o sacarla junto a un vehículo libre y aparcado | **E** |
| Dejar en el suelo la pieza que llevas en brazos | **H** |
| Despiezar un ciervo o jabalí en el suelo o en brazos | **R** |
| Vender al Cazador la pieza que llevas en brazos | **E** |
| Vender al Cazador una pieza de caza menor de la mochila | **R** |

En pantalla táctil, pulsa el botón de la acción correspondiente. Guarda antes los aperos si estabas cultivando. Con una pieza en brazos puedes volver andando a Robledo, meterla en el maletero de un coche o atarla detrás de tu Vespino. Para venderla, descárgala y llévala en brazos a la puerta del Cazador, frente al cuartel. Puedes pulsar **Saltar** o la barra espaciadora durante la entrega. Se mantiene el cobro o la multa.

El **Montero de uso público** resiste choques y disparos y admite tres piezas. Si está fuera, acércate a pie a su plaza frente al cuartel para consultar dónde está. Tras 30 minutos sin uso vuelve con la carga cuando la plaza queda libre. En los dos viajes con el Cazador, el coche de sustitución se reserva para el encargo. Los turismos y el Vespino admiten una pieza cada uno.

**Viajar en pareja.** Los dos jugadores deben haber completado [Doce puntas](#doce-puntas). El primero conduce. Con el coche parado, el segundo se acerca y pulsa **C** o toca **Subir de copiloto**. El conductor confirma el viaje a la Vega para ambos. El acompañante puede apuntar por la ventanilla derecha, disparar, cambiar de arma y recargar con los controles habituales. También puede recibir disparos. Para bajarte, espera a que el coche se detenga y pulsa **C** o **Bajar**. Durante el tutorial el Cazador ocupa la segunda plaza.

La primera subida pone *Una Paloma Blanca* de Los Calis x Chocano en bucle. Las dos plazas y quienes lo ven pasar a pie oyen el mismo tramo. Cambiar de conductor mantiene la canción. Al volver el Montero a su plaza por inactividad, la radio se apaga.

Cualquiera puede llevarse un turismo aparcado con su carga. Si ya completó el tutorial, también puede abrir el maletero y llevarse una pieza. Tu Vespino siempre es tuyo. Solo el jugador que te mató puede quitarte la carga si ya completó el tutorial y la moto está parada. Al volver a montarte, la carga queda protegida otra vez.

En [Súper M y el estanco](#súper-m-y-estanco), abre **Vender → Caza de la Vega** para vender caza menor entera o lotes de ciervo y jabalí. Un ciervo o jabalí intacto vale más entero en casa del Cazador. Si está dañado, suele compensar el despiece. La piel pierde mucho valor y la carne y el trofeo conservan casi todo el suyo.

Para despiezar, deja sitio en la mochila y quédate quieto unos segundos. Si saltas o te alejas, la pieza queda en el suelo. Obtendrás lotes separados de piel, carne y, cuando los haya, cuernas o colmillos. Los lotes ocupan espacio en la mochila y puedes venderlos por separado. Al morir caen al suelo con el resto de la mochila, incluidos los consumibles de tienda. Los lotes duran dos minutos y solo los pueden recoger los cazadores.

#### Taxidermia del Cazador

En **Todos contra todos**, tras completar [Doce puntas](#doce-puntas), [Ni un tiro más](#ni-un-tiro-más) y [A la espera](#a-la-espera), habla con el Cazador en su puerta de Huertas. Te enseñará su trabajo una vez, aunque llegues con las manos vacías. Puedes encargar trofeos antes de tener una cabaña.

Lleva una pieza entera en brazos y pulsa **T** para ver el encargo. Para una presa de caza menor de la mochila, ve con las manos libres, elige con **←** y **→** y pulsa **E**. En móvil toca **Taxidermia**. Comprueba el precio y elige el montaje o vuelve atrás con **H**. También puedes vender la pieza como antes.

| Encargo | Especies | Precio |
|---|---|---|
| Cabeza de pared | Ciervo, jabalí y lince | 5 monedas más el 10 % del valor de la presa |
| Figura entera en peana | Lince, buitre, conejo, perdiz y paloma torcaz | 5 monedas más el 15 % del valor de la presa |

El precio se redondea a la moneda más próxima. Una perdiz valorada en 20 cuesta **8 monedas**. Por un lince de 600, pagas **65** por la cabeza o **95** por la figura entera. El Cazador se lleva la presa dentro y vuelve con el trofeo. Aunque saltes la escena, encontrarás la pieza y [su placa](#leer-la-placa-de-un-trofeo) en **Mis trofeos** para [decorar la cabaña](#decorar-la-cabaña).

El encargo consume la presa. El cupo, el reparto del coto y la intervención de la patrulla se aplican solo a las ventas. El taller no admite animales vivos, restos ni piezas despiezadas.

## Pescar en la laguna del Arquillo

Tras [la lección del Inversor](#el-negocio-del-sedal), pasa por [Súper M o el estanco](#súper-m-y-estanco) y elige **Comprar → Pesca**. Para pescar necesitas caña y cebo.

- En **Todos contra todos**, la caña cuesta **25 monedas**. Se guarda en tu cuenta y nunca se estropea. Cada paquete de **5 cebos cuesta 1 moneda** y ocupa 0,05 kg en la mochila.
- En **Individual**, recoge gratis el equipo de práctica en ese mismo apartado. La caña y los cebos se guardan en este navegador, separados del equipo de la sala pública.

**Gastas un cebo al lanzar**, aunque no pique nada o se escape el pez. Si te quedas sin cebo, puedes reponerlo en cualquiera de las dos tiendas.

Sigue la N-322 hacia Albacete, pasa la Venta Bonanza y elige [Laguna del Arquillo](MAPA.md#laguna-del-arquillo) al llegar al límite. También puedes salir de [El Cubillo](MAPA.md#el-cubillo) en dirección a Albacete. Puedes ir a pie, en un coche normal o en Vespino. Deja en el pueblo el Montero de caza y los vehículos de misión. Si llevas vehículo, te espera junto a la playeta. Al regresar vuelves al punto desde el que viajaste.

Sube a un hidropedal en uno de los cuatro amarres. Aléjate del embarcadero, pulsa la acción de pesca y sigue los avisos. De media, 23 de cada 100 lances se quedan sin picada. Cuando pique, tienes 2,7 segundos para dar el tirón. Recoge sin dejar pasar más de 3,2 segundos entre pulsaciones. Para bajar, **atraca en la playeta**. Vuelve al aparcamiento para regresar por la nacional.

La especie y la talla se sortean por separado. De cada 100 capturas, en promedio 48 son percas americanas, 26 truchas arcoíris, 22 truchas comunes y 4 barbos mediterráneos. A igualdad de peso, el barbo se paga mejor.

| Talla | Probabilidad por captura | Peso | Monedas según especie y peso |
|---|---:|---:|---:|
| Pequeña | 86 % | 0,25–0,65 kg | 20–40 |
| Mediana | 11,5 % | 0,66–1,60 kg | 33–100 |
| Grande | 2,3 % | 1,61–3,50 kg | 81–213 |
| Excepcional | 0,2 % | 3,51–6,20 kg | 171–500 |

**Si el pez no cabe**, verás su peso y cuánto espacio falta. Pulsa **Hacer sitio** para marcar peces u otros objetos. Puedes ajustar las cantidades con **+** y **−**. Al pulsar **Tirar y guardar**, el pez entra en la mochila. En Todos contra todos, lo que tires queda flotando junto al hidropedal. En Individual se pierde. Si prefieres **Devolver al agua** o pulsas **Esc**, solo sueltas el pez recién pescado y conservas todo lo que habías marcado. El cebo del lance ya se ha gastado.

En **Individual**, abre **Pausa → Bolsa de pesca** para consultar el espacio disponible y soltar peces. Los peces, los cangrejos y los cebos de práctica se guardan en este dispositivo para ese perfil. Los peces de práctica no se pueden vender. En **Todos contra todos**, los peces comparten la mochila con el resto del equipo. Solo quien ha completado la lección puede recogerlos. En [las tiendas](#súper-m-y-estanco), elige **Vender → Pesca** para vender cada pez entero. La venta no tiene cupo por hora ni consume el de caza.

**Botín en el Arquillo.** En Todos contra todos se puede disparar desde la playa. Si mueres, los peces y el resto de la mochila quedan donde caíste durante dos minutos. Si ibas en hidropedal, el botín flota. Acerca tu barca y recógelo entre lances. En el agua tienes las manos ocupadas y no puedes disparar. Conservas la caña y las redes.

Si coinciden dos acciones, pulsa **Z** para recoger y **E** para pescar, atracar o revisar tu red. En pantalla táctil toca el botón del botín y en mando usa **Recoger**.

### Dos en el hidropedal

En **Todos contra todos**, los dos debéis haber terminado [El negocio del sedal](#el-negocio-del-sedal). Viajad por separado al Arquillo y quedaos en el mismo pantalán. Quien suba primero lleva el timón. Espera en el amarre hasta que tu compañero elija **Subir de acompañante** con **E** o tocando el botón. Si preferís ir en dos barcas, elegid pantalanes distintos.

Al alejaros de la playeta podéis pulsar **Pescar** a la vez. Cada uno usa su caña, gasta su cebo y guarda su pez en su mochila. La barca se detiene mientras alguno pesca. Si dejas a medias la preparación del lance durante 45 segundos, se cancela sin gastar cebo.

Para bajar, atracad en cualquiera de los cuatro amarres. Cada uno baja por su cuenta. Si uno baja, muere o pierde la conexión, el otro conserva el lance y se queda al timón.

Al reconectar, recuperas la plaza de acompañante si sigue libre y tu compañero está a menos de tres metros del punto donde te quedaste. Si ya se alejó, vuelves en otro hidropedal en ese punto o cerca. El lance interrumpido se cancela y el cebo que ya lanzaste se pierde. En un reinicio, el Vespino sigue en el aparcamiento. Si viniste en un turismo, tienes dos minutos para recuperar el mismo coche antes de que vuelva a su plaza. En una desconexión corriente, el vehículo regresa al acceso de origen. Desde el aparcamiento puedes regresar a pie por donde llegaste.

## Pescar cangrejos en el río

Después de [aprender con Axel](#el-rey-del-río), elige **Comprar → Pesca** en [Súper M o el estanco](#súper-m-y-estanco). Cada cangrejera cuesta **25 monedas** y dura para siempre. Una moneda compra **cinco porciones de hígado de cerdo**. En Individual, recoge gratis el material de práctica en esos mismos mostradores.

Conduce por la **N-322 hacia Alcaraz**. En el límite de Robledo elige **Ir al río a pescar** con un coche normal o el Vespino. El Ribera se devuelve al terminar la lección y el Montero se reserva para la caza. Sigue la [ruta hacia Villanueva de la Fuente](MAPA.md#el-río-de-las-cangrejeras). Para volver, conduce hacia Robledo o elige el regreso en el menú de pausa.

- Hay **tres puestos** en la orilla. Puedes dejar una red en cada uno si tienes tres. Con una sola red tienes que recogerla antes de cambiar de puesto.
- Cada red gasta una porción de hígado al dejarla en el agua. Acércate a ese puesto para consultar la espera o recogerla. Cada una tiene su propio reloj.
- La captura depende de la suerte y del tiempo. A los **20 segundos** salen de 5 a 10 cangrejos. A los **40 segundos**, de 10 a 15. Desde el **minuto** salen de 15 a 20, aunque esperes más.
- Cada cangrejo pesa 50 g. Deja **1 kg por red** para que incluso una captura de 20 quepa entera. Si no cabe, haz sitio antes de volver a tirar de la cuerda.

En **Todos contra todos**, elige **Vender → Pesca** en cualquiera de las dos tiendas. Se vende el lote completo a **2 monedas por cangrejo**. Por 50 cangrejos cobras **100 monedas**. No hay cupo de ventas. El hígado y los cangrejos caen al morir y solo puede recogerlos quien haya aprendido con Axel.

**Botín en el río.** Si mueres en una salida libre, otro jugador puede llevarse lo que había en tu mochila y acercarse a cada puesto para recoger los cangrejos de las redes que llevaban al menos 20 segundos en el agua. La cantidad se fija al morir y el botín dura dos minutos. Conservas todas tus cangrejeras, incluso las que habías dejado puestas.

En **Individual** puedes consultar el peso y soltar capturas en **Pausa → Bolsa de pesca**.

## Capturar pájaros con liga

Después de [Más vale pájaro en mano](#más-vale-pájaro-en-mano), busca **Comprar → Aves** en [Súper M o el estanco](#súper-m-y-estanco). Una moneda compra **cinco porciones de cebo de liga**. Cada **jaula** cuesta **25 monedas** y puedes tener hasta **tres**. Son reutilizables y el equipo de aves queda fuera del límite de peso.

- En el **parque de Angelón** salen gorriones, mirlos, jilgueros, canarios y, de vez en cuando, palomos. En **Todos contra todos** también puedes capturar perdices y torcaces en la **Vega**.
- Busca tierra despejada a pie, lejos del árbol de Axel, y pulsa **E** o toca el botón de acción. Cada palo consume una porción y reserva una jaula. Separa los palos al menos **2,8 m**. Con tres jaulas libres puedes tener tres palos a la vez.
- Cada pájaro tarda **entre 20 segundos y un minuto** en picar. Cuando veas la exclamación verde en el minimapa, acércate a tu palo. En **Todos contra todos** verás también cuánto pagaría Axel. Elige **Guardar en jaula** (**E**) o [**Soltar**](#soltar-pájaros) (**N**). En móvil, toca la opción que prefieras.
- En el árbol, Axel recoge **un pájaro por entrega**, empezando por el primero de tus jaulas. Recuperas la jaula vacía. En la sala pública paga **de 30 a 900 monedas** según la especie, el tamaño y el plumaje. También puedes [vender a otros jugadores](#tablón-de-ventas-del-bar-nuevo) al precio que tú decidas.
- En **Todos contra todos**, Axel te compra **hasta 9 pájaros por hora**. El límite se aplica a las ventas de tu cuenta en los últimos 60 minutos. Cada venta libera un hueco al cumplir una hora. Si llegas al límite, verás cuánto falta para la siguiente venta y los demás pájaros seguirán en sus jaulas.
- En **Individual**, el material de práctica es gratuito y Axel recoge tus pájaros sin límite y sin pagar monedas. El equipo se guarda en este dispositivo. Abre **Pausa → Bolsa de pesca** para consultar las jaulas, los pájaros y el cebo.

**Si mueres en la sala pública**, las jaulas y los pájaros que ya llevan dentro siguen contigo. Cualquier jugador que haya aprendido con Axel y tenga una jaula libre puede recoger lo que pique en tus palos. Dispone de **dos minutos** desde tu muerte o desde la picada si llega más tarde.

### Soltar pájaros

- **En tu palo**, una vez que haya picado el pájaro, pulsa **N**, toca **Soltar** o usa el botón del mando asignado a **Guardar o sacar arma**. El pájaro se va sin pasar por la jaula ni por el [historial de capturas](#historial-de-capturas). Esta opción solo aparece en tus propios palos cuando juegas por libre. El jilguero de la lección se lo tienes que llevar a Axel.
- **En una jaula**, abre **Inventario** (**I**) a pie y fuera de una misión en Todos contra todos o **Pausa → Bolsa de pesca** en Individual. Busca el pájaro que quieras liberar y pulsa **Soltar → Confirmar** en su fila. Si cambias de idea, elige **Cancelar**.

En ambos casos verás al pájaro levantar el vuelo y la jaula quedará libre. **El cebo se gasta al colocar el palo** y no se recupera. Soltar un ave no da monedas ni cuenta para el límite de nueve ventas por hora a Axel.

## Súper M y estanco

Busca **Súper M en la calle Huertas, 16** (punto 22 del mapa) o el **estanco de la calle Mayor, 9** (punto 23). Las puertas se abren al acercarte a pie y puedes entrar y salir sin cambiar de pantalla. Dentro se guardan las armas y nadie puede atacar a los clientes. En **Duelo por equipos** las dos tiendas están cerradas.

Frente al mostrador, pulsa **E**, usa el botón de recoger del mando o toca el botón para hablar. En **Todos contra todos** los jugadores comparten el espacio. Cada tienda atiende a un cliente por turno, así que las dos pueden atender a la vez. La caja se libera al cerrar el menú, alejarse, desconectarse o dejar pasar 90 segundos sin operaciones. Selecciona un producto y confirma la cantidad y el precio con el botón de compra o venta. Con el mando, cambia de sección con L1 y R1.

| Artículo | Compra | Venta |
|---|---|---|
| 9 mm o 5,56 mm | 30 balas por 1 moneda | 60 del mismo calibre por 1 moneda |
| Cartuchos o munición de precisión | 10 por 1 moneda | 20 del mismo tipo por 1 moneda |
| Vendaje, botiquín, chaleco o blindaje reforzado | 1 por 1 moneda | 2 iguales por 1 moneda |
| Kit integral | 2 monedas | Sin reventa |
| Inmunidad inmediata de 5 segundos en Súper M | 3 monedas | Sin reventa |
| Cigarrillo del estanco · 5 segundos de inmunidad | 1 moneda | Sin reventa |
| Puro del estanco · 10 segundos de inmunidad | 2 monedas | Sin reventa |
| [Caña de pescar](#pescar-en-la-laguna-del-arquillo) | 25 monedas tras la lección | Permanente |
| Cebos de pesca | 5 por 1 moneda tras la lección | Sin reventa |
| [Pez entero del Arquillo](#pescar-en-la-laguna-del-arquillo) | Solo pescando | De 20 a 500 monedas por pez |
| [Cangrejera](#pescar-cangrejos-en-el-río) | 25 monedas cada una tras aprender con Axel | Permanente, hasta tres |
| Hígado de cerdo | 5 porciones por 1 moneda | Sin reventa |
| Cangrejo de río | Solo pescando | 2 monedas por unidad, en un solo lote |
| [Jaula](#capturar-pájaros-con-liga) | 25 monedas cada una | Permanente, hasta tres |
| Cebo de liga | 5 porciones por 1 moneda | Una por cada palo |
| Mochila ampliada de 30 kg en ambas tiendas | 500 monedas | Permanente por cuenta |
| Cargador ampliado o mira en Súper M | 36 a 96 monedas | Permanente por arma |
| Recarga rápida o empuñadura estable en el estanco | 36 a 96 monedas | Permanente por arma |

En **Mejoras → Equipamiento** de cualquiera de las dos tiendas puedes comprar la **Mochila ampliada**. Cuesta **500 monedas** una sola vez y aumenta la capacidad de **16 a 30 kg**. Se equipa automáticamente en Individual con cuenta, Todos contra todos y Duelo por equipos. Se conserva al morir, al salir y al cambiar de modo.

En **Todos contra todos**, el servidor usa el saldo de tu cuenta y comprueba la capacidad de tu mochila. Para vender munición o consumibles se cuentan las unidades de la mochila, incluidas las recogidas por el pueblo. Quedan fuera las balas del cargador y el blindaje que llevas puesto. Desde el inventario, pulsa **Usar** para activar la inmunidad inmediata o el kit integral, que deja la salud en 100 y el blindaje en 80. Los consumibles se pierden al morir o pulsar **Salir**. Consulta [qué se conserva al cambiar de modo](#reinicios-y-cambios-de-modo).

La sección **Huerta** solo está disponible en Todos contra todos. En **Gallinas** puedes [comprar pienso y vender huevos](#criar-gallinas). En **Herramientas** puedes comprar el [hacha o la motosierra para cortar leña](#leña-y-muebles-de-huerta) tras completar **Más madera**. Ambas herramientas, los aperos, las semillas y los frutos se guardan en la cuenta y se conservan al morir o salir de la partida. Consulta [cómo cultivar y vender la cosecha](#cómo-trabajar-tu-huerta). Las dos tiendas también compran [caza menor entera y lotes de ciervo y jabalí](#caza-en-la-vega) en la pestaña **Vender**.

Al pulsar **Fumar** en la mochila, el cigarrillo y el puro descuentan 10 puntos de vida. Necesitas más de 10 de vida y que haya terminado cualquier protección anterior. Puedes caminar mientras enciendes el mechero y das tres caladas. Durante esos 7,2 segundos tienes las manos ocupadas y otros jugadores cercanos pueden ver la animación. Si mueres antes de terminar, pierdes el efecto. Al terminar empiezan los 5 o 10 segundos completos de inmunidad, que se mantienen aunque dispares.

Cada una de las seis armas admite cuatro accesorios que se pueden combinar. El cargador permite cargar más balas al recargar y la mira aumenta el zoom. La recarga rápida reduce el tiempo de recarga un 20 %. La empuñadura reduce el retroceso un 25 % y, en la escopeta, también la dispersión de los perdigones.

Los accesorios de armas se equipan al comprarlos. En **Avatar y armas → Armas → Accesorios**, junto a **Skins**, verás la tienda, el precio y el efecto de cada pieza. Pulsa **Equipar** o **Quitar** y luego **Guardar cambios** para aplicar la selección a los tres modos. Volver a equipar una mejora es gratis. En **Individual** puedes consultar las mejoras y, con cuenta y conexión, comprarlas. La compraventa de artículos para la mochila solo está disponible en Todos contra todos.

## Bar Nuevo

Encontrarás el [Bar Nuevo junto a la N-322](MAPA.md#bar-nuevo-y-bajada-por-la-n-322), frente a la era donde se carga la paja en **Cuatro alpacas**. En **Individual** y **Todos contra todos**, acércate a pie a la cortina después de que ambas tiendas te nieguen el vino en [No sirve cualquier vino](#no-sirve-cualquier-vino). Ese permiso dura lo que dure el intento. Solo se conserva al completar la entrega en el modo correspondiente. En **Duelo por equipos** la entrada permanece cerrada.

La sala principal es zona segura. Dentro se guardan las armas y nadie puede atacar ni recibir daño de otros jugadores. La protección termina en la puerta. En la acera y la terraza se sigue jugando con normalidad.

### Tablón de ventas del Bar Nuevo

En **Todos contra todos** puedes comerciar con los pájaros de tus jaulas tras completar [Más vale pájaro en mano](#más-vale-pájaro-en-mano). La primera vez que entres con tu cuenta verás una presentación con el recorrido hasta el tablón. Puedes saltarla.

1. **Para vender**, abre **Inventario → Suministros**, pulsa **Poner en venta** junto al ave, escribe tu precio en monedas enteras y confirma. La jaula queda libre en ese momento. Tu anuncio sigue disponible aunque te desconectes.
2. **Para comprar**, entra en el [Bar Nuevo](#bar-nuevo). Sigue el pasillo entre las dos filas de mesas hasta la pared del fondo, entre los abrigos y la pizarra de juegos. Pulsa **E** o toca **Tablón de ventas**. Verás el vendedor, el plumaje, el tamaño y el precio de cada pájaro. Si confirmas **Comprar**, recibes el ave y el vendedor cobra al instante.
3. **Para negociar**, pulsa **Hacer oferta** en el tablón y propón un importe inferior. Puedes cambiar o cancelar tu propuesta allí. Necesitas saldo y una jaula libre, pero ambos siguen disponibles mientras esperas. El vendedor puede vender a otro jugador.
4. **Para responder**, abre **Inventario → Mis ventas** desde cualquier lugar. Verás el número de ofertas pendientes y podrás aceptar o rechazar cada una. Si al aceptar el comprador ya no tiene dinero o espacio, el anuncio sigue publicado. Para **Retirar de la venta** necesitas una jaula libre. Al retirar o vender se cierran las demás ofertas.

Cada palo de liga reserva una jaula. La operación se registra en el extracto de ambos jugadores y conserva la tasación del ave. Las ventas entre jugadores no consumen el cupo de Axel.

### Chat de voz

En **Todos contra todos**, dentro de **Robledo**, te oyen quienes están a **menos de 16 metros**, tanto a pie como en coche. La voz se atenúa con la distancia.

**Fuera del pueblo** se oye por igual a todos los que estén en la misma zona. Por ejemplo, en la laguna del Arquillo puedes hablar desde la playa con quien está en una barca. La Vega, la laguna, El Cubillo, Venta Bonanza, el camino del Cementerio, el río, Povedilla y los tramos de la N-322 hacia Albacete y hacia Jaén tienen conversaciones independientes. El panel **Voces** indica en cuál estás. Al volver al pueblo recuperas el alcance de 16 metros.

En **Duelo por equipos** se oyen los dos equipos de la partida en todo el mapa, incluso durante la reaparición. En **carreras de karts** se oyen todos los pilotos de la misma carrera desde la parrilla hasta la clasificación final. Si acabas antes, puedes seguir hablando mientras esperas a los demás.

- **J** o el botón del micrófono activa o apaga tu voz. Cada partida empieza con el micro apagado. Si lo activas, sigue abierto al cambiar de zona, pausar, consultar el mapa, abrir menús o ver una animación. Puedes apagarlo durante la escena con **J** o con el botón bajo la pausa. Puedes escuchar sin abrir tu micro.
- Abre **Voces** con **B** en Todos contra todos y en carreras o **K** en Duelo. En el móvil toca los auriculares. En el bar puedes usar la acción **Arma anterior** del mando, normalmente **R1 / RB**.
- Ajusta **Volumen de voces** entre el **0 % y el 200 %**. El 100 % es el volumen inicial. El ajuste se guarda en el navegador para las siguientes partidas y solo afecta a las voces que recibes, incluso con el micro abierto.
- **Recibido** indica cuántos dispositivos han detectado tu voz recientemente. En **Voces** verás quién la recibió. Si pone **Sin confirmar**, comprobad el sonido del juego, el volumen de voces y si alguno ha silenciado al otro. Desde ahí puedes activar el sonido, ajustar el volumen y silenciar a alguien.
- Un micro verde junto al nombre señala quién habla. En los karts se ilumina su fila en la clasificación. En el bar la música baja mientras oyes a otra persona. Puedes conversar al pedir, al comer y al jugar a la brisca o al dominó.
- La voz se interrumpe al ocultar la pestaña, al perder la conexión y al morir en Todos contra todos. Al volver a la misma partida recuperas el estado que elegiste. Salir de la partida libera el micrófono.

Usa HTTPS o localhost para hablar. Si falla la comunicación directa, el [servidor reenvía la voz a los oyentes que lo necesiten](DEPLOY_RENDER.md#chat-de-voz).

### Pedir en la mesa

Al entrar, busca la **primera mesa de la derecha**, la del servilletero. En Todos contra todos podéis compartirla entre tres. Cada uno paga y consume lo suyo.

1. Acércate y pulsa **E** para sentarte en la silla libre más cercana.
2. Pulsa **E** para abrir la carta. Elige una ración o bebida, revisa el efecto y confirma con **Pedir**. **El pedido se cobra al confirmarlo** con monedas de tu cuenta. En Individual puedes sentarte como invitado y consultar la carta. Para pedir necesitas una cuenta con conexión y saldo suficiente.
3. Cuando veas el pedido delante de ti, pulsa **E** para comer o beber. Puedes pedir otra cosa al terminar.
4. Pulsa **R** para levantarte. Si dejas una consumición pagada, vuelve a sentarte durante esa partida para tomarla.

En la carta puedes moverte con las flechas y confirmar con **Enter**. Con el mando usa **Recoger** o **Subir al coche** para sentarte, abrir la carta y consumir, la cruceta y **× / A** para elegir y confirmar, y **Recargar** para levantarte. En pantalla táctil usa **Sentarse**, **Pedir**, **Comer** o **Beber** y **Levantarse**.

Si te sientas durante el encargo de Echato, recuerda que la arroba te la da el Tabernero en la barra. La copa de **Vino de la tierra** que pidas en la mesa es para ti.

| Carta | Monedas | Vida | Blindaje |
|---|---:|---:|---:|
| Ensaladilla rusa | 1 | +20 | — |
| Tortilla de patatas | 1 | +24 | — |
| Croquetas de jamón | 2 | +38 | — |
| Forro a la plancha | 2 | +40 | — |
| Patatas bravas | 2 | +35 | — |
| Queso manchego | 2 | +36 | — |
| Magra con tomate | 3 | +60 | — |
| Salmón con arenques | 3 | +55 | — |
| Cerveza | 1 | −5 | +15 |
| Vino de la tierra | 2 | −8 | +27 |
| Café | 1 | +15 | — |

El efecto se aplica al consumir. Puedes llegar a **100 de vida** y **80 de blindaje**. La cerveza y el vino te dejan al menos un punto de vida.

### Brisca y dominó

En **Todos contra todos**, entra en el Bar Nuevo y pasa a la derecha de la mesa de las tapas. Busca el **tapete verde de cuatro sillas más próximo a la entrada**. Pueden jugar de dos a cuatro personas, cada una por su cuenta. Al fondo verás a los vecinos jugando al mus y al dominó en sus propias mesas.

1. Pulsa **E** o **Sentarse**. Si eres el primero en apuntarte, elige **Brisca** o **Dominó**, marca **Gratis** o una apuesta de **1, 2, 5, 10 o 20 monedas por persona** y pulsa **Apuntarme**.
2. Los demás revisan el juego y la cantidad y pulsan **Aceptar**. Cuando hay al menos dos en la cola, quien organiza tiene **90 segundos** para pulsar **Empezar**. Si deja pasar ese tiempo, queda libre su silla y le toca organizar al siguiente. Puedes **Salir de la cola** antes de empezar sin gastar monedas.
3. El servidor comprueba todos los saldos antes de repartir. Si alguien no puede pagar o se marcha durante el cobro, se cancela el reparto y se devuelve lo retenido. En una partida de tres personas a 5 monedas, el ganador recibe las 15 del bote, incluidas las 5 que puso.
4. Tienes **45 segundos por turno**. Si te retiras, te desconectas o agotas el tiempo, pierdes tu aportación y los demás siguen. Si queda un solo participante, gana. Si el servidor se interrumpe antes de decidir el reparto, al recuperar la sala se devuelven las apuestas. Si el reparto ya estaba registrado, se termina de pagar el bote.

| Acción | Teclado | Mando | Pantalla táctil |
|---|---|---|---|
| Sentarte o volver a la partida desde la silla | **E** | Recoger o Subir al coche | **Sentarse** o **Ver mesa** |
| Elegir jugada y confirmar | Flechas y **Enter** | Cruceta y **× / A** | Toca una carta, una ficha o la acción disponible |
| Pedir una copa o dar un trago desde la silla | **Q** | Curarse | **Pedir** o **Beber** |
| Invitar a todos los que estén sentados | **T** | Guardar o sacar arma | **Pedir ronda** |
| Dar un golpe durante la partida | **G** | Cruceta y **× / A** sobre Golpe | **Golpe** |
| Dejar la silla | **R** | Recargar | **Levantarse** |
| Ver u ocultar las manos como espectador | **T** | Guardar o sacar arma | **Ver manos** u **Ocultar manos** |

Pulsa **Mirar** o vuelve atrás. Junto a **Ver mesa** encontrarás **Pedir**. El **cubata** y el **whisky con hielo** cuestan **2 monedas** cada uno. Confirma la compra y pulsa **Beber** para dar uno de los **cuatro tragos**. Se ve el vaso de cada jugador y cuánto le queda. Las copas no cambian la vida ni el blindaje. El dinero que ya has comprometido en una apuesta queda reservado.

Si hay al menos dos personas sentadas, puedes elegir **Pedir ronda** desde la silla o en la carta de bebidas. Elige cubata o whisky con hielo y revisa el total antes de pulsar **Invitar**. Pagas tú dos monedas por persona, incluida tu copa. Con cuatro personas son ocho monedas. Todos recibís la bebida elegida con cuatro tragos, aunque os quedara algo de la anterior. Si cambia la mesa antes del cobro, revisa la ronda de nuevo.

Durante la partida puedes dar un **Golpe** en el tapete, incluso mientras juega otra persona. El Tabernero protesta desde la barra. Cuanto más seguidos sean los golpes, más se enfada. Aunque se calme, recuerda los de toda la mesa hasta que termine la partida.

Si el **Tabernero se acerca a la mesa**, el reloj se para. La primera vez os avisa y después retomáis el mismo turno con el tiempo que quedaba. Si vuelve, os echa del bar y se acaba la partida. **Quien iba ganando en el momento del último golpe cobra todo el bote**. Si el líder dio ese golpe, los demás que seguían jugando se reparten el bote a partes iguales.

En brisca gana quien suma más puntos en las bazas terminadas. En dominó gana quien tiene menos puntos en la mano. Se aplican los desempates habituales de cada juego. Si todavía no hay una jugada que deshaga el empate, se reparten el bote los empatados en cabeza salvo quien dio el golpe. Las monedas sobrantes se asignan de una en una entre quienes cobran, por orden de turno a partir del que golpeó.

Puedes cerrar la vista y volver a abrirla desde tu silla. El reloj sigue corriendo. Para irte en plena partida confirma **Retirarme**. Mientras juegas solo ves tus propias cartas o fichas. Los espectadores pueden seguir todas las manos mientras caminan por el interior del bar.

**Brisca.** Se reparten tres cartas por persona. Con tres jugadores se quita el dos de bastos. La última carta del mazo se deja boca arriba y marca el triunfo. Puedes jugar cualquier carta. Gana la baza el triunfo más alto o, si nadie echa triunfo, la carta más alta del palo de salida.

De mayor a menor, el as vale 11 puntos, el tres 10, el rey 4, el caballo 3 y la sota 2. El siete, el seis, el cinco, el cuatro y el dos valen cero. Quien gana la baza roba primero y sale en la siguiente. Antes de robar puede cambiar el siete de triunfo por la carta descubierta si vale puntos, o el dos de triunfo si vale cero. Gana quien suma más puntos. En caso de empate, gana quien se llevó la última baza entre los empatados.

**Dominó.** Se reparten siete fichas por persona. Sale el doble más alto. Si nadie tiene dobles, sale la ficha de mayor suma y, a igual suma, la que tenga el extremo más alto. Encaja tu ficha en una punta de la cadena. Si encaja en ambas, elige el lado. Cuando no tengas jugada, roba de una en una hasta poder jugar. Si el pozo está vacío, pasa.

Gana quien se queda sin fichas. Si todos pasan, gana quien tenga menos puntos en la mano. En empate se recorre la mesa desde quien colocó la última ficha, siguiendo el orden de turno. Gana el primero con la puntuación mínima.

## Duelo por equipos

1. Pulsa **Duelo por equipos**. Si tienes una partida en curso, volverás directamente a ella con tu cuenta. En caso contrario entrarás en la cola y verás quién está listo mientras se carga el mapa. El primer jugador es el administrador. Si sale de la cola, pasa a serlo el siguiente.
2. Cuando haya entre 2 y 24 jugadores y todos estén listos, el administrador puede pulsar **Empezar**. El servidor reparte al azar los equipos azul y rojo. Si hay un número impar de jugadores, un equipo tendrá una persona más.
3. Solo los participantes de esa cola comparten el mapa, el botín y los disparos. No hay peatones, tráfico ni fuego amigo. Quien llegue después entra en la cola del siguiente duelo. Se pueden jugar varios duelos a la vez.
4. El marcador indica tu equipo, las bajas de ambos bandos y el tiempo restante. El color del brazalete y las letras **A** y **R** identifican los equipos. Las cruces celestes del mapa siguen a tus aliados en tiempo real.
5. Cada baja enemiga vale un punto, que se conserva aunque el jugador se marche. Si sales al menú, cierras el navegador o pierdes la conexión, pulsa **Duelo por equipos** con la misma cuenta, incluso desde otro dispositivo. Recuperas tu equipo, bajas, muertes y la misma ficha de historial. El reloj sigue corriendo mientras estás fuera. Si entras en **Todos contra todos**, renuncias a la plaza del duelo.
6. Al terminar los **10 minutos**, gana el equipo con más bajas. Si empatan, el duelo queda en tablas. La clasificación individual incluye a todos los participantes y se ordena por bajas, menos muertes y nombre. Vuelves al menú tras 22 segundos si recibes caja o 15 si no la hay. También puedes pulsar **Volver al menú**.

### Cajas de regalo

Si al terminar quedan **al menos dos jugadores conectados en cada equipo** y los premios siguen activos, cada uno recibe una caja con una skin de la rareza sorteada. El servidor guarda el premio antes de la animación. Puedes saltarla y consultar el premio más tarde en el historial del duelo.

Las cajas pueden ser comunes, poco comunes, raras, épicas o legendarias. Ganar, conseguir bajas y morir menos mejora tus probabilidades. La legendaria tiene entre un **0,10 % y un 0,50 %** de probabilidad. Pulsa el porcentaje del premio para ver las cinco probabilidades de esa partida.

### Monedas del duelo

En **Duelo por equipos** con al menos dos jugadores conectados por equipo, cada muerte deja una moneda más todas las que llevara el jugador. Acércate a pie para recogerlas automáticamente. Las puede recoger cualquiera de los dos equipos. El contador junto a las bajas indica cuántas llevas en ese duelo.

Si un equipo se queda con menos de dos jugadores, se pausa la recogida y dejan de generarse monedas hasta que vuelva a cumplirse el mínimo. Al terminar con el mínimo de jugadores, las monedas que sigas llevando pasan a tu cuenta junto con la caja gratuita. Las monedas de partidas anteriores están a salvo. Tras un corte de conexión tienes 25 segundos para volver con las monedas del duelo. Si pasa ese tiempo o sales voluntariamente, las dejas en el suelo y aún puedes volver a la partida.

Al cerrar un duelo con ese mínimo, cada jugador recibe **2 monedas por ganar o 1 por perder o empatar**. Además puedes sumar **1 moneda por cada mérito** entre los jugadores que terminan, sean del equipo que sean.

- Mejor racha de bajas sin morir en cualquier momento del duelo.
- Mejor promedio de bajas por muerte (B/M). Si no has muerto, se usa tu número de bajas.
- Menos muertes.
- Más bajas.

Todos los que empaten en una categoría cobran su moneda. Si nadie logra bajas o rachas, no se conceden los premios correspondientes. Hace falta al menos una muerte para premiar a quien menos ha muerto. Puedes ganar hasta **6 monedas extra** además de las que conserves. La clasificación final y el historial muestran los premios de cada jugador. Solo tú ves el desglose de lo que has guardado en tu cuenta.

### Avisos de inactividad en el duelo

En los duelos con premios, si **al menos el 40 %** de los jugadores conectados acumula **75 segundos de juego efectivo** sin actividad suficiente, todos reciben un aviso. Son dos jugadores en un duelo de cuatro o de cinco, y cuatro en uno de ocho. Hay **60 segundos** para recuperar la actividad. Si la proporción baja del 40 %, el aviso se retira. Si vuelve a alcanzarse ese porcentaje, comienza un nuevo plazo completo.

Puedes vigilar desde una posición fija. El servidor reconoce los barridos de cámara, los ajustes finos con visor, los disparos, el desplazamiento a pie o en coche y el uso de equipo o apoyos. Mantener la mira quieta, caminar contra una pared o mover un poco el joystick de vez en cuando no basta. El tiempo de reaparición y los cortes de conexión no suman inactividad. Cuando falta el mínimo de dos por equipo, se pausa la cuenta.

Si se agota el plazo y la inactividad continúa, el **segundo aviso** anula la experiencia, las cajas y todas las monedas de ese duelo para ambos equipos, incluidas las recogidas y los premios de clasificación. Podéis terminar la partida y consultar su resultado en el historial. Conserváis todo lo ganado antes de este duelo.

### Comprar cajas

En el menú principal, pulsa **Tienda**, elige una caja y pulsa **Comprar y abrir**. Puedes consultar el saldo que te quedará antes de confirmar.

| Caja | Monedas |
|---|---:|
| Común | 6 |
| Poco común | 18 |
| Rara | 45 |
| Épica | 120 |
| Legendaria | 300 |

Cada caja, comprada o gratuita, sortea una de las 72 skins de su rareza con la misma probabilidad para todas. Si sale una que ya tenías, se añade otra copia. Para consultar las cantidades, abre **Avatar y armas → Armas** y selecciona **Repetidas** en el filtro. Desde la tienda, **Ver en vestuario** abre la skin que acaba de salir. Pulsa **Equipar** y **Guardar cambios** para usarla.

### Rachas de bajas

Cada recompensa se desbloquea una vez por vida. Al morir, el contador vuelve a cero y conservas los UAV y ataques aéreos que aún no hayas usado. Las bajas de un ataque o una jauría cuentan para tu equipo. Solo se suman a la racha si sigues en la misma vida.

| Bajas seguidas | Recompensa | Cómo se usa |
|---|---|---|
| 3 | UAV | Pulsa **U**, toca el radar dorado o actívalo desde el mapa. Durante 60 segundos todo tu equipo verá un barrido inmediato y otro cada 5 segundos. No se gasta otro UAV mientras haya uno activo. |
| 5 | Ataque aéreo | Pulsa **B**, toca el avión o elige **Ataque aéreo** en el mapa. Marca un punto dentro del límite, revisa el círculo de 16 m de radio y confirma **Lanzar ataque**. Puedes cambiar el objetivo o cancelar antes de confirmar. |
| 7 | Jauría | Sale automáticamente durante 30 segundos. Si ya hay una jauría aliada, la siguiente espera su turno. Los perros llevan el color de su equipo. |

El bombardeo tarda 5 segundos. En ambos mapas, el círculo rojo indica un ataque enemigo y el celeste, uno aliado. Si estás dentro del círculo enemigo, verás una cuenta atrás. Sal antes del impacto para sobrevivir. El ataque elimina a los rivales que sigan dentro, incluso con chaleco. Tanto los perros como el bombardeo respetan la protección de reaparición y el fuego amigo está desactivado.

Cada jauría puede tener hasta 6 perros en un duelo de 1 contra 1, 10 en uno de 4 contra 4 y 16 en partidas grandes. Cada 0,6 segundos el servidor revisa si hacen falta refuerzos. Busca calles transitables cerca de los jugadores, normalmente a entre 14 y 20 metros. Los dos equipos ven correr a los mismos perros.

La jauría da prioridad a los rivales que aún no tienen perseguidor. Pueden perseguirte hasta dos perros a la vez y volver a por ti después de reaparecer. Tienes al menos 1,5 segundos tras perder el escudo de reaparición antes de recibir un mordisco. Un disparo abate a un perro enemigo y no suma una baja al marcador.

Sin blindaje basta un mordisco. Con blindaje, el primero quita 50 de salud y la mitad de la protección, y el segundo puede matarte. Tienes al menos 1,8 segundos entre mordiscos.

## Jugadores en línea

En partida, pulsa **Tab**, toca el contador de jugadores o abre **Menú → Jugadores y clasificación**. Selecciona un nombre para ver su perfil. En PC también puedes moverte con las flechas arriba y abajo. En la portada, si ya tienes la sesión iniciada, puedes pulsar el contador para consultar la sala pública antes de entrar.

La lista ordena a los jugadores conectados por bajas de la partida, después por menos muertes y por nombre en caso de empate. El perfil muestra el retrato del personaje, el puesto, el tiempo en la sala, el mes de registro y las estadísticas de la partida y de la cuenta. **B/M** son las bajas por muerte. Si todavía no hay muertes se muestra el número de bajas.

El icono de móvil incluye las tabletas. La detección depende de lo que comunique el navegador y puede equivocarse si se solicita la versión de escritorio. El servidor solo comparte la categoría de dispositivo. El listado requiere una sesión iniciada y se actualiza al cambiar la clasificación o las conexiones. En la portada se consulta cada cinco segundos mientras esté abierto. Los jugadores que pierden la conexión desaparecen de la lista durante la reserva para reconectar.

## Sonido

Abre **Sonido** en la portada o **Esc → Sonido** durante la partida. En móvil, toca el altavoz de la portada o entra desde el menú de pausa. Puedes regular el volumen general, los efectos, los pasos, los avisos, el ambiente, la lluvia, la música y la radio. La guitarra instrumental empieza al 0 %. Sube su volumen si quieres escucharla.

En el **Bar Nuevo**, el control **Radio** regula la sesión de pop y **Ambiente** regula el murmullo grabado del salón. Ajusta a los jugadores por separado en [Voces](#chat-de-voz). La sesión y el murmullo suenan también al consultar la carta y jugar a las cartas o al dominó. Al salir se apagan poco a poco. La sesión de pop sigue en bucle al ritmo del reloj del servidor, como las radios de los coches. Al volver o quitar el silencio oirás el mismo tramo que los demás. En Individual sin conexión se usa el reloj del dispositivo.

Pulsa **▶** junto a un canal para probarlo y mueve el deslizador mientras suena. **Aplicar** guarda los niveles en este navegador para el modo individual y los dos modos online. **Restablecer** recupera los valores iniciales y cerrar sin aplicar descarta los cambios. Durante la partida, **V** o el altavoz silencian y reactivan el sonido sin cambiar la mezcla.

## Gráficos y rendimiento

Abre **Gráficos** en la portada (el icono de los deslizadores en móvil) o **Esc → Gráficos** en la partida. Elige un perfil o pulsa **Recomendado** para partir de la configuración sugerida para tu equipo. Puedes cambiar cada opción por separado. Pulsa **Aplicar** para guardar la selección en este navegador. Así puedes usar ajustes distintos en el móvil y en el ordenador con la misma cuenta.

En **Tamaño del minimapa** puedes elegir **Pequeño**, **Normal**, **Grande** o **Muy grande**. El tamaño normal se adapta a la pantalla y aumenta en tabletas horizontales. El tamaño elegido se conserva al cambiar la calidad gráfica y se limita al espacio disponible para dejar libres los controles. El área del pueblo que ves en el minimapa sigue siendo la misma.

En móviles y tabletas, los tres modos empiezan en **Ahorro** si todavía no has guardado ajustes. Si el dispositivo se calienta y ya tenías una configuración propia, elige **Gráficos → Ahorro → Aplicar**. El límite de 30 FPS, la resolución dinámica y la desactivación de sombras y reflejos reducen el trabajo de la pantalla 3D. Si venías de Alta o Ultra, vuelve a entrar para cargar también los modelos ligeros.

En multijugador, abrir un menú detiene los envíos periódicos de controles. Al cambiar de pestaña o de aplicación se interrumpe el dibujo del escenario y el servidor reduce las actualizaciones de posición y tráfico a una por segundo mientras el navegador mantenga la conexión. La partida sigue en curso y tu personaje puede recibir daño.

| Perfil | Resolución | Sombras | Texturas y modelos | Oclusión ambiental | Reflejos en lluvia | Distancia de detalle | Límite |
|---|---:|---|---|---|---|---:|---|
| Ahorro | 65 % | Desactivadas | Ligeros | Desactivada | Desactivados | 60 % | 30 FPS |
| Equilibrado | 85 % | Bajas | Ligeros | Desactivada | Medios | 85 % | 60 FPS |
| Alta | 100 % | Altas | Alta definición | Media | Medios | 100 % | Sin límite |
| Ultra | 125 % | Ultra | Alta definición | Alta | Altos | 125 % | Sin límite |

Activa **Mostrar FPS y resolución** para comprobar cómo responde tu equipo. Para probar los giros en PC, empieza con **Equilibrado** y prueba **Sin límite** si la pantalla supera los 60 Hz. Si usas Ahorro, puedes cambiar **Límite de FPS** de 30 a 60 sin subir el detalle. **Ajustar resolución si bajan los FPS** mide el rendimiento durante varios fotogramas y recupera la resolución por etapas cuando se estabiliza. Esta opción viene activada en todos los perfiles salvo Ultra.

Al cargar la partida se preparan también las calles cercanas que quedan a la espalda del jugador. El minimapa reutiliza el plano del pueblo al caminar y girar. Las sombras del sol se atenúan y dejan de actualizarse cuando el cielo está completamente cubierto. Ultra conserva las sombras de las piezas pequeñas de las fachadas.

Durante la partida, el cambio de **Texturas y modelos** se aplica al volver a entrar en el juego. El resto de los ajustes se aplica en el momento. En línea, la opción **Ligeros** evita descargar los 15 mapas de detalle (unos 3,9 MB). La versión individual descargable los incluye para poder jugar sin conexión.

## Personajes y tráfico

Los doce personajes tienen ropa, caras y esqueletos propios. El cliente adapta la zancada al desplazamiento en el mapa y combina animaciones de paseo, carrera, respiración y mirada. Los jugadores de la sala usan esos mismos modelos con brazalete amarillo, mochila o chaleco. Los conductores aparecen de cerca en Equilibrado, Alta y Ultra.

El servidor calcula las rutas y reacciones del tráfico en línea. El modo individual usa las mismas reglas de giro, frenada y aceleración. El cliente ajusta la inclinación del coche al suelo, anima la suspensión, el volante, las ruedas y las luces de freno. Pueden formarse colas en los pasos estrechos.

En la primera carga de la partida en línea, los personajes y los coches suman aproximadamente 1,9 MB en Ahorro, 3,3 MB en Equilibrado y 5,8 MB en Alta o Ultra. Se sirven desde la propia aplicación. El navegador puede reutilizar cada archivo mientras su contenido no cambie. La descarga individual incluye ambos niveles de detalle.

## Consumo de datos

El navegador puede guardar durante un año las texturas, los modelos, la música y los módulos con una huella en su nombre. Al volver a entrar, comprueba los archivos de nombre fijo, incluido `individual.html`. Si conserva la copia y el contenido sigue igual, el servidor responde con un 304 sin volver a enviar el archivo. El navegador puede liberar espacio y volver a descargarlo.

En la web, el navegador pide el audio del Bar Nuevo al entrar en el salón si el canal correspondiente tiene volumen. La música se reproduce por tramos. Para jugar sin conexión, [descarga Individual con las dos pistas incluidas](/individual.html?descargar=1).

Todos contra todos y Duelo por equipos conservan hasta 20 actualizaciones de jugadores por segundo. El cliente guarda en memoria los datos que se repiten durante la conexión. Los cambios de equipo, mochila o misión llegan por mensajes fiables. Las posiciones se leen sin depender del paquete de movimiento anterior. Al reconectar se reconstruye la caché. Los clientes anteriores pueden seguir jugando con el formato completo.

En Todos contra todos, el servidor envía hasta 10 actualizaciones de tráfico por segundo. Selecciona los peatones y coches según la distancia, las armas que llevas y las posibles cámaras de repetición. Con un francotirador puede ser necesario incluir todo el tráfico. En segundo plano se mantiene una actualización por segundo de jugadores y tráfico.

Para estimar la salida desde la raíz del proyecto, ejecuta `node tools/bandwidth.cjs both 60 move`. Compara ambos formatos en salas de cinco y seis jugadores con los mismos movimientos. Cambia `move` por `all` para incluir jugadores quietos y combates. `MBhPlayer` indica MB por jugador y hora. `GBRoom6h` extrapola los GB de toda la sala a seis horas de juego a partir del intervalo medido. El cálculo incluye los eventos del juego y las cabeceras WebSocket. Excluye la carga inicial, las descargas HTTP, los mensajes de mantenimiento, TLS, TCP y las conexiones a la base de datos.

## Tiempo atmosférico

La partida usa clima simulado. Los jugadores de la sala reciben la hora del servidor al entrar o reconectar. Todos comparten el mismo ciclo de unos cuatro minutos con claros, cielos cubiertos, chubascos y recuperación del sol. La humedad depende de la lluvia acumulada, el drenaje y la evaporación. El indicador de la esquina superior izquierda muestra las condiciones y la velocidad del viento simulado en km/h.

En solitario, la tecla **T**, el indicador meteorológico o la opción **Tiempo** del menú permiten cambiar entre Automático, Soleado, Nublado y Lluvia. Abre `/individual.html?clima=chubasco` para comenzar en plena lluvia y ver cómo escampa. Los enlaces `?clima=sol`, `?clima=nubes` y `?clima=lluvia` fijan el tiempo inicial hasta que vuelvas al modo automático. La selección manual solo afecta a la sesión individual.

`weather.js` define las condiciones y las ráfagas. El cielo y la iluminación se calculan en `atmosphere.js`. Las banderas tienen una malla de tela en `flags.js` y el movimiento de las ramas se aplica en `foliage.js`. Al caminar, `rain.js` actualiza por partes las franjas nuevas de la cuadrícula de alturas donde impactan las gotas. La distancia de detalle y la resolución dinámica ajustan la cantidad de gotas visibles.

`pavement.js` y `reflection.js` reflejan una versión simplificada de las fachadas, los tejados, los muros y los árboles cercanos. Los charcos omiten los personajes y los coches en movimiento. En pendientes pronunciadas los reflejos pierden precisión. Con la cámara y la luz estables se reutiliza la captura y las ondas siguen animadas. Si desactivas los reflejos, el suelo se oscurece al mojarse.

## Desarrollo y comprobaciones

Para desarrollar, instala también las dependencias de desarrollo con `npm ci`. Modifica los originales y ejecuta `npm run build` para regenerar el cliente y el servidor. El servidor valida el movimiento, los límites, la visibilidad de los impactos, la munición, la capacidad y las reapariciones. La geometría de colisión es una simplificación del modelo visual. Al cambiar las calles y los obstáculos, revisa también `shared/obstacles.json` y `shared/physics.js`.

- `server/` contiene las cuentas, los eventos y las reglas de la sala.
- `shared/` contiene el perímetro, el movimiento, el catálogo y la simulación del tráfico.
- `online/`, `main.js` y `ui.html` contienen la interfaz, las entidades, las armas y la conexión.
- `public/individual.html` es la versión individual autónoma. El servidor utiliza `public/individual-web.html` para jugar en el navegador. Ambas se generan desde `solo/` y el motor 3D común al compilar. `public/plaza.webp` es la ilustración de portada.
- `npm test` comprueba las reglas y la validación. Para incluir MongoDB y dos clientes de Socket.IO, usa en una terminal compatible con POSIX `MONGO_TEST_URI=mongodb://127.0.0.1:27017/robledo_test npm test`. Estas pruebas crean y borran bases temporales con nombres únicos. Usa una instancia de pruebas con permisos adecuados.

Una prueba adicional de capacidad se lanza con `node test/load.mjs` tras compilar. Usa MongoDB de pruebas local o la variable `MONGO_TEST_URI`. Registra 25 usuarios temporales y espera el límite de registro. Verifica 24 conexiones, la denegación de una plaza adicional y la reconexión de un jugador. Cuenta mensajes de red, sin simular el coste gráfico de 24 navegadores.

## Fuentes

Se adaptaron los [personajes y animaciones de Microsoft Rocketbox](assets/people/CREDITS.md) y [cuatro coches de tevy](assets/vehicles/CREDITS.md) para el juego. Las matrículas son ficticias.

Los mapas de normales, oclusión y rugosidad de `textures/relief/` proceden de [Poly Haven](https://polyhaven.com/license) (CC0). Incluyen [estuco](https://polyhaven.com/a/white_stucco_02), [mampostería](https://polyhaven.com/a/rock_wall_11), [tejas](https://polyhaven.com/a/clay_roof_tiles_02) y [asfalto](https://polyhaven.com/a/asphalt_04).

Calles y contornos © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. Parcelas y plantas a partir de la Dirección General del Catastro. Relieve y ortofotografía adaptados de MDT05, PNOA-MA y PNOA-LiDAR © [Instituto Geográfico Nacional](https://www.scne.es/), CC BY 4.0. Recreación artística con alturas, edificios y acabados aproximados. Personajes ficticios. El menú del juego reúne las referencias visuales y los créditos. Texturas de Poly Haven (CC0), Three.js, Earcut y fuentes Barlow y Barlow Condensed. Las licencias de bibliotecas del cliente se generan en `public/licenses.txt`.
