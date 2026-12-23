# Personajes de Robledo Royale

Se adaptaron mallas, texturas y animaciones de [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets) con [licencia MIT](LICENSE.md). Copyright © 2020 Microsoft.

| Índices en el juego | Modelos de la carpeta Avatars/Adults, en orden |
|---|---|
| 0, 2, 4, 6, 8, 10 | Male_Adult_09, 04, 14, 12, 07, 17 |
| 1, 3, 5, 7, 9, 11 | Female_Adult_01, 07, 04, 17, 05, 03 |

Los retratos de `public/players.webp` se renderizaron con Three.js a partir de los doce modelos de `pedestrians.glb`. La hoja contiene cuatro columnas y tres filas de 192 × 192 píxeles, en orden de índice de izquierda a derecha.

Cada modelo se adaptó a metros y a una pose base relajada. La malla conserva 32 articulaciones para el cuerpo, los ojos, los párpados, las cejas y la boca. Se reunieron las texturas de ropa, cara y pelo en un atlas WebP por persona. La opción de alta definición incluye mapas normales. La versión ligera contiene aproximadamente el 40 % de los triángulos y reduce la resolución de los atlas a la mitad en cada eje.

Se usaron las variantes de mujer y hombre de `idle_breathe_01`, `idle_look_around_02`, `walk_neutral_01`, `walk_neutral_02`, `run_neutral_01` y `run_fast_01`. El movimiento de avance de cada ciclo se separó de la pose para sincronizar las pisadas con el desplazamiento del servidor. El cliente calcula las transiciones, la mirada y el parpadeo, la caída, los saltos y el agarre de los objetos.

Los dos archivos GLB emplean compresión [Meshoptimizer](MESHOPT-LICENSE.md). La simplificación conserva los vértices con mayor influencia de los huesos faciales. Las normales del pelo siguen el contorno de la cabeza para evitar reflejos planos. El proyecto incluye los recursos preparados y el decodificador de Three.js. La compilación no necesita descargar los FBX originales.
