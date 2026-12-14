# ChromaDrop

Estudio de color local para extraer, inspeccionar y exportar paletas de imágenes. Una interfaz de trabajo de tres paneles, con visor de precisión y análisis RGBA sin enviar archivos a servidores.

## Inicio rápido

Requisitos: Node.js 22 y npm.

    npm install
    npm run dev

Abre la dirección que muestra Vite. Para comprobar y generar una versión de producción:

    npm test
    npm run build
    npm run preview

La salida estática se genera en dist/.

## Funciones

- Apertura de PNG, JPG, JPEG, WEBP y GIF, mediante selector, arrastre o pegado desde el portapapeles.
- Histograma de colores RGBA únicos a resolución original, paginado de 60 en 60 y ordenado por frecuencia.
- Hasta 12 grupos dominantes; cada grupo representa colores similares mediante su color real más frecuente y muestra la proporción respecto al total de píxeles.
- Inspector HEX (8 dígitos cuando hay transparencia), RGB, RGBA y HSL; copia individual de valores.
- Gotero con lupa de 9 × 9 píxeles, coordenadas y marcador de selección.
- Desplazamiento, zoom hasta 3200 %, ajuste al lienzo y tamaño real.
- Favoritos persistentes y tema claro/oscuro mediante localStorage.
- Exportación PNG, JSON y variables CSS de la paleta activa: dominantes, favoritos o página actual de colores únicos.
- Interfaz adaptable con navegación inferior en móviles, controles táctiles amplios, copia y favoritos rápidos, zoom con dos dedos y navegación por teclado.

## Atajos

| Tecla | Acción |
| --- | --- |
| I | Gotero |
| H | Herramienta de desplazamiento |
| F | Ajustar imagen al visor |
| + / - | Zoom |
| Ctrl/Cmd + V | Pegar una imagen |
| Flechas + Enter | Elegir un píxel con el visor enfocado |
| Esc | Ocultar lupa |

## Arquitectura

- React, TypeScript, Vite, Tailwind CSS y Lucide. Inter se sirve como recurso local del proyecto, no desde un CDN.
- src/App.tsx: interfaz y control del visor, portapapeles, estado y favoritos.
- src/colors.ts: funciones puras de conversión, histograma y agrupación.
- src/analyze.worker.ts: análisis completo en Web Worker con OffscreenCanvas; los datos se leen en bloques y solo se envían páginas al hilo de interfaz.
- src/protocol.ts: mensajes tipados entre el worker y la aplicación.
- src/export.ts: exportaciones descargables sin servicios externos.
- tests/: pruebas unitarias del procesamiento de color.

El análisis usa RGBA de 8 bits en el espacio de color sRGB de Canvas. Los porcentajes incluyen píxeles transparentes; la decodificación y premultiplicación del navegador puede normalizar sus canales RGB. HSL y RGB representan los canales de color sin el alfa; RGBA y HEX conservan la transparencia. Las imágenes animadas se analizan como una imagen fija (fotograma inicial), no como una suma temporal de todos los fotogramas. No se aplica reducción de resolución al análisis. Las dimensiones máximas y la memoria disponible dependen del navegador y del dispositivo; archivos extremos pueden no ser procesables.

## GitHub Pages

El workflow .github/workflows/pages.yml ejecuta las pruebas y compila en cada push a main y cada pull request. Despliega la compilación de main en GitHub Pages automáticamente.

1. En GitHub, abre Settings → Pages.
2. En Build and deployment → Source, elige GitHub Actions.
3. En Actions, ejecuta el workflow Build and deploy ChromaDrop si no se ha iniciado ya.
4. La URL del sitio aparece en el trabajo de despliegue.

Vite utiliza una base relativa, por lo que funciona tanto en dominios raíz como en rutas de repositorio.

## Privacidad

Las imágenes y los píxeles se procesan íntegramente en el navegador. No hay cuentas, backend, telemetría ni API externas. Solo se guardan las preferencias y los valores de colores favoritos en almacenamiento local. Las exportaciones se generan en memoria y se descargan directamente.
