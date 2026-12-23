# Vehículos de Robledo Royale

Las mallas originales proceden de [tevy](https://tevy.dev/). El autor publicó
la versión 1 de los cuatro modelos con la dedicación al dominio público
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).
Las fichas y los metadatos de los GLB originales identifican la misma licencia.

| Modelo original | Fuente para ambos niveles de detalle |
|---|---|
| [Five-Door Hatchback](https://tevy.dev/models/hatchback) | [LOD 0](https://tevy.dev/models/hatchback/v1/lod0.glb) |
| [Family Estate Car](https://tevy.dev/models/estate-car) | [LOD 0](https://tevy.dev/models/estate-car/v1/lod0.glb) |
| [Family Sedan](https://tevy.dev/models/family-sedan) | [LOD 1](https://tevy.dev/models/family-sedan/v1/lod1.glb) |
| [Mid-Size SUV](https://tevy.dev/models/suv) | [LOD 0](https://tevy.dev/models/suv/v1/lod0.glb) |

Para ajustar los vehículos al tráfico del juego se normalizaron las dimensiones
y el centro de los ejes. Se añadieron matrículas ficticias, detalles en las
parrillas y surcos en los neumáticos. Se transfirió la oclusión ambiental
disponible a los colores de vértice y se agruparon las piezas de cada vehículo.
La versión de proximidad está en `close.glb`. Para `traffic.glb` se simplificó
la geometría con Meshoptimizer y se retiraron detalles del habitáculo.
Los dos archivos GLB usan cuantificación y compresión Meshopt. El juego incluye
los recursos localmente y utiliza el decodificador distribuido con Three.js.

La coordenada U selecciona el acabado en la paleta de `vehicles.js`. El atributo
`_RIG` identifica la carrocería (0), las ruedas (1 a 4) y los soportes de freno
(5 a 8) y el volante (9). El orden de cada eje es izquierda y derecha, primero delante y después
detrás. La propiedad `extras.opaque` indica el número de índices opacos antes
del grupo de cristales.
