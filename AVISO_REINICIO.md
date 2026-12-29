# Aviso de reinicio

La [primera regla del proyecto](AGENTS.md#aviso-de-reinicio-del-servidor) se aplica a todas las actualizaciones que van a reiniciar el servidor. Quien publica controla la banda desde la raíz del proyecto. No se cambia el código ni se hace un despliegue para encenderla o apagarla.

> El servidor se reiniciará en los próximos minutos por una actualización. No perderás tus enseres.

En la portada online, cada cuenta ve una vez [la explicación del aviso](missionNotice.js). Recuerda que el reinicio puede interrumpir misiones y aclara [qué se conserva](README.md#reinicios-y-cambios-de-modo). La lectura se registra en la cuenta al cerrar el diálogo y no afecta a la banda de los siguientes reinicios. El interruptor solo controla la visibilidad de la banda. El texto se distribuye con el cliente del juego.

## Al empezar

Ejecuta este comando como primera acción de cada petición de actualización, antes de investigar o tocar archivos.

```powershell
npm.cmd run aviso -- activar
```

Comprueba que devuelve `ACTIVADO`. Mantén el aviso encendido durante la edición, las pruebas y el commit. Una misma petición puede incluir varios cambios o varios agentes. Solo quien se encarga del push controla la banda.

## Justo antes de publicar

Con el commit listo, ejecuta el siguiente bloque. El comando de apagado comprueba que la orden queda guardada y devuelve `DESACTIVADO`. El siguiente paso es el push a la rama que [despliega Render](DEPLOY_RENDER.md#3-sincronizar-cambios-con-github).

```powershell
npm.cmd run aviso -- desactivar
if ($LASTEXITCODE -ne 0) { throw 'Comprueba el aviso antes de publicar' }
git push origin main
if ($LASTEXITCODE -ne 0) { throw 'No se pudo publicar' }
$local = git rev-parse HEAD
$remoto = (git ls-remote origin refs/heads/main).Split()[0]
if ($local -ne $remoto) { throw 'Revisa origin/main' }
```

Si tienes que volver a editar o probar, activa de nuevo el aviso y repite el apagado justo antes de publicar. Si se cancela o aplaza el despliegue, apágalo al detenerte. Para consultas o trabajo exclusivamente local déjalo como estaba.

## Comprobar el aviso

```powershell
npm.cmd run aviso -- estado
```

- **Confirmado por el servidor** indica que el servicio leyó la orden y distribuyó el estado a los canales abiertos. Cada pestaña que llega después recibe el estado vigente.
- **Sin confirmación en directo** indica que se comprobó el valor en la base de datos, pero el servicio no confirmó esa orden en cinco segundos. Puede ocurrir si no hay nadie conectado, si Render está en reposo o si la versión anterior todavía carece de la banda. Con el juego abierto, vuelve a consultar el estado. También puedes comprobar el valor en `/api/restart-notice` en la web del juego.
- Si el comando falla, revisa la conexión, las dependencias y que las variables `MONGODB_URI` y `MONGODB_DB` del entorno o del archivo local `.env` coincidan con el servicio. Reintenta la orden y comprueba el resultado. No publiques credenciales ni añadas `.env` a Git.

## Funcionamiento

La [orden de administración](scripts/aviso.js) usa la conexión configurada de MongoDB y solo modifica el documento `restartNotice` de `serverSettings`. El [servidor](server/restartNotice.js) comparte una consulta entre las pestañas conectadas cada 2,5 segundos. El navegador solo puede leer si la banda está activa. El [cliente](restartNotice.js) recibe los cambios en directo y puede consultar el estado cada cinco segundos si falla la transmisión.

La [banda superior](restartBanner.js) permanece a la vista hasta que se desactive. No se puede cerrar, no captura teclas ni pulsaciones y no caduca al cabo de unos segundos. Cubre portada, colas, Todos contra todos, Duelo por equipos, karts e Individual en la web. El archivo de Individual abierto desde el disco funciona sin conexión.
