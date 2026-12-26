# Publicar en Render con MongoDB Atlas

Repositorio: https://github.com/cricugon/battleroyal

## 1. Preparar MongoDB Atlas

1. Crea un clúster en MongoDB Atlas, preferiblemente cerca de Frankfurt.
2. Crea un usuario de base de datos con permiso `readWrite` sobre `robledo`. Es distinto de tu usuario de la web de Atlas.
3. En **Connect → Drivers**, copia la URI de Node.js y sustituye los datos del usuario y su contraseña. Codifica los caracteres especiales de la contraseña para una URL.

Ejemplo orientativo (no son credenciales reales):

```text
mongodb+srv://USUARIO:CONTRASENA@TU_CLUSTER.mongodb.net/robledo?retryWrites=true&w=majority
```

Guarda esa URI solamente en Render como `MONGODB_URI`. No la subas a GitHub.

## 2. Crear el servicio de Render

1. En Render, selecciona **New → Blueprint**, conecta GitHub y elige `cricugon/battleroyal`.
2. Selecciona la rama `main`. Render leerá el archivo `render.yaml` de la raíz.
3. Introduce la URI de Atlas cuando te pida `MONGODB_URI` y crea el servicio.
4. En el servicio, abre **Connect → Outbound** y copia todos sus rangos IP. Añádelos a la lista de acceso de red de Atlas (**Network Access**).
5. Si el primer despliegue falló mientras autorizabas las IP, repítelo desde **Manual Deploy → Deploy latest commit**.
6. Abre la URL HTTPS que Render asigne. Comprueba `/health`: debe devolver `{"ok":true}`. Crea una cuenta y prueba la partida con dos navegadores.

El Blueprint configura Node 22, compilación con dependencias de desarrollo, arranque con `npm start`, cookies seguras y el proxy de Render. Render asigna `PORT` automáticamente. No necesitas Docker ni un sitio estático separado: Node sirve la web, la API y Socket.IO.

Opcionalmente, añade `PUBLIC_ORIGIN` en **Environment** con tu URL exacta, por ejemplo `https://robledo-online.onrender.com`, usando el nombre real asignado. Si después cambias a un dominio propio, actualiza esa variable.

El panel privado está en `/panel` bajo el mismo dominio HTTPS. Utiliza la misma base que las cuentas y las partidas. Si esa base ya contiene el verificador de acceso de `panelAccess`, no necesitas añadir otra clave. En un servicio nuevo puedes definir `PANEL_PASSWORD` en **Environment**. Tiene prioridad sobre el verificador mientras esté configurada. El acceso permanece cerrado si faltan ambos. No escribas la clave en `render.yaml`.

Se usa el plan gratuito para comenzar. Puede suspenderse por inactividad, y al reiniciar se pierde el estado de la partida. Para mantenerlo activo, cambia a un plan de pago en Render. Mantén **una sola instancia**: el mundo y las conexiones viven en la memoria del proceso. MongoDB conserva cuentas, sesiones y estadísticas, pero no la partida en curso. Cada despliegue también reinicia la partida.

## 3. Sincronizar cambios con GitHub

Desde PowerShell, en la carpeta del proyecto:

```powershell
git add .
git commit -m "Actualizar juego"
git push origin main
```

Cada push a `main` inicia un despliegue automático en Render. Antes de subir cambios de código, ejecuta `npm ci --include=dev` y `npm test`. No hace falta subir `node_modules`, `dist` ni los archivos web generados: Render los genera al compilar. El archivo `.gitignore` excluye también `.env`.

Si configuras el servicio manualmente, elige **Web Service**, lenguaje **Node**, rama `main`, compilación `npm ci --include=dev && npm run build`, inicio `npm start` y health check `/health`. Copia las variables de `render.yaml` a **Environment** y activa los despliegues automáticos al hacer commit.

## Voz en el Bar Nuevo

Abre el juego por HTTPS para que el navegador pueda [pedir permiso para usar el micrófono](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia). En Todos contra todos, Render valida quién está dentro e intercambia los mensajes de conexión. El audio viaja por WebRTC entre dispositivos. Cada interlocutor adicional consume tráfico en el dispositivo que habla. Si la red impide la conexión directa, un [servidor TURN](https://webrtc.org/getting-started/turn-server) puede retransmitir el audio y consumir ancho de banda de ese proveedor.

Por defecto se usa `stun:stun.l.google.com:19302` para descubrir las direcciones de conexión. TURN está desactivado. En **Environment** puedes definir estas variables y volver a desplegar.

- `BAR_STUN_URLS` admite direcciones STUN separadas por comas. Un valor vacío desactiva STUN.
- `BAR_TURN_URLS` admite varias direcciones separadas por comas, por ejemplo `turn:relay.example.org:3478,turns:relay.example.org:443?transport=tcp`. Sustituye el dominio y los puertos por los de tu proveedor.
- Con coturn, guarda el secreto compartido de TURN REST en `BAR_TURN_SECRET`. El juego entrega a cada participante credenciales de una hora y las renueva a los 55 minutos. El secreto permanece en el servidor.
- Si el proveedor solo ofrece credenciales fijas, usa `BAR_TURN_USERNAME` y `BAR_TURN_CREDENTIAL` en lugar del secreto. Los navegadores de los participantes recibirán ambos valores. Usa una cuenta dedicada con cuotas y guarda las claves fuera del repositorio.

Para probarlo, entra al bar con dos cuentas que lo tengan desbloqueado, una por wifi y la otra por datos móviles. Mantén ambas partidas en primer plano, activa el micrófono en una y acepta el permiso. Comprueba con auriculares que se oye en la otra, intercambia los papeles y sal a la calle para confirmar que se corta la voz.

## Diagnóstico

- **Comprueba MongoDB y MONGODB_URI**: revisa la URI, el usuario de base de datos, la contraseña y los rangos IP autorizados en Atlas.
- **Origen no autorizado**: comprueba que `PUBLIC_ORIGIN`, si existe, coincide con la URL usada en el navegador.
- **Fallo al compilar**: comprueba que se usa `npm ci --include=dev`; esbuild, las fuentes y Three.js se necesitan durante la compilación.
- **Datos en otra base**: la aplicación usa explícitamente `MONGODB_DB=robledo` en Render.

Referencias: [Blueprints](https://render.com/docs/blueprint-spec), [conectar MongoDB Atlas](https://render.com/docs/connect-to-mongodb-atlas), [IP de salida](https://render.com/docs/outbound-ip-addresses), [plan gratuito](https://render.com/docs/free).
