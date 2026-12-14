<div align="center">
  <img src="public/logo.svg" alt="Logotipo de ChromaDrop" width="82" height="82">

  # ChromaDrop

  **Extrae, inspecciona y exporta los colores de cualquier imagen.**

  Un espacio de trabajo de color privado, rápido y accesible, directamente en el navegador.

  [Abrir aplicación](https://ericantoniovibecoding.github.io/chromadrop/) · [Guía de uso](#guía-de-uso) · [Guía de desarrollo](#instalación-y-desarrollo) · [Reportar un problema](https://github.com/ericantoniovibecoding/chromadrop/issues)

  [![Build and deploy](https://github.com/ericantoniovibecoding/chromadrop/actions/workflows/pages.yml/badge.svg)](https://github.com/ericantoniovibecoding/chromadrop/actions/workflows/pages.yml)
  [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)](https://react.dev/)
  [![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)](https://vite.dev/)
  [![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)

</div>

---

## Índice

El manual se organiza en guías orientadas a tareas, explicación del sistema y referencia técnica.

- [Presentación](#presentación)
- [Características](#características)
- [Guía de uso](#guía-de-uso)
- [Atajos y accesibilidad](#atajos-y-accesibilidad)
- [Funcionamiento interno](#funcionamiento-interno)
- [Lenguajes y tecnologías](#lenguajes-y-tecnologías)
- [Arquitectura y archivos](#arquitectura-y-archivos)
- [Instalación y desarrollo](#instalación-y-desarrollo)
- [Pruebas](#pruebas)
- [Despliegue en GitHub Pages](#despliegue-en-github-pages)
- [Privacidad y límites](#privacidad-y-límites)
- [Resolución de problemas](#resolución-de-problemas)
- [Referencias](#referencias)

## Presentación

ChromaDrop es una aplicación web para diseñadores, desarrolladores y cualquier persona que necesite identificar los colores de una imagen. No requiere cuenta ni backend. La pantalla de bienvenida permite elegir un archivo o recuperar los favoritos; al abrir una imagen puedes elegir entre el modo básico y el experto.

**Requisitos de uso:** un navegador moderno con Canvas, Web Workers, OffscreenCanvas y createImageBitmap. No es necesario instalar la aplicación.

## Características

| Función | Descripción |
| --- | --- |
| Importación | PNG, JPG, JPEG, WEBP y GIF; selector, arrastre o pegado desde el portapapeles. |
| Dominantes | Hasta 12 grupos de colores similares, ordenados por presencia. |
| Colores únicos | Histograma RGBA a resolución original, 60 muestras por página, ordenadas por frecuencia. |
| Modos | Básico: cuadrícula de todos los colores únicos, paginación y copia HEX. Experto: editor completo con todas las herramientas. |
| Inspector | HEX, RGB, RGBA y HSL; copia individual y porcentaje de presencia. |
| Gotero | Selección por píxel con lupa de 9 × 9, coordenadas y marcador. |
| Visor | Zoom, desplazamiento, ajuste al lienzo, tamaño real y gesto de pellizco. |
| Favoritos | Persistencia local, consulta y exportación incluso sin una imagen abierta. |
| Exportación | PNG, JSON y variables CSS de la paleta activa. |
| Interfaz | Modos claro y oscuro, controles de teclado y navegación móvil. |
| Eliminar imagen | Cierra el archivo del editor y vuelve al inicio sin borrar favoritos ni el archivo original. |

## Guía de uso

### 1. Abrir una imagen

Desde la bienvenida, pulsa **Abrir imagen** y elige un archivo. En ordenador también puedes arrastrar una imagen o pegarla con Ctrl/Cmd + V. Después de decodificar el archivo, elige **Modo básico** (cuadrícula de todos los colores únicos, copia HEX, favoritos y exportación de la página) o **Modo experto** (editor completo). El análisis continúa en segundo plano. Puedes cambiar de modo desde la cabecera sin volver a cargar la imagen.

### 2. Explorar la paleta

- **Dominantes:** grupos de tonos similares, con el porcentaje de todos los píxeles que pertenecen a cada grupo.
- **Todos:** colores RGBA exactos que Canvas ha leído. Utiliza las flechas o introduce un número de página.
- **Guardados:** colores que has marcado con una estrella. No dependen de la imagen abierta.

Pulsa una muestra para inspeccionarla. El porcentaje de un grupo dominante no es el porcentaje de su color representativo individual.

### 3. Seleccionar un píxel

Activa **Gotero**, mueve el puntero o desliza un dedo por la imagen y selecciona el píxel. La lupa muestra los nueve píxeles por lado alrededor del objetivo. Para ampliar, utiliza los controles de zoom, la rueda del ratón o el gesto de dos dedos en una pantalla táctil. Usa **Desplazar** para mover la imagen y **Encajar** para recuperar la vista inicial.

### 4. Copiar y guardar

El inspector muestra cuatro formatos. Pulsa una fila para copiar su valor. Pulsa la estrella para añadir o quitar ese color de los favoritos. En móvil tienes además acciones rápidas debajo del lienzo.

### 5. Exportar

Elige una pestaña de paleta y pulsa el formato deseado:

| Formato | Resultado |
| --- | --- |
| PNG | Imagen con muestras, códigos HEX y porcentajes cuando están disponibles. |
| JSON | Valores HEX/RGB/RGBA/HSL, recuento, porcentaje y tipo de agrupación. |
| CSS | Variables personalizadas dentro de un bloque :root. |

La pestaña Todos exporta la página visible, no el histograma completo. Desde la bienvenida puedes desplegar **Mis colores favoritos** para consultarlos, copiarlos, eliminarlos o exportarlos.

### 6. Volver al inicio

Pulsa la papelera **Eliminar imagen** en la barra superior. Se cancela el análisis, se libera el lienzo y se limpia el estado del editor. El archivo original de tu dispositivo, los favoritos y el tema no se eliminan.

## Atajos y accesibilidad

| Control | Acción |
| --- | --- |
| I | Gotero |
| H | Desplazar |
| F | Ajustar al lienzo |
| + / - | Ampliar / reducir |
| Ctrl/Cmd + V | Pegar una imagen |
| Flechas con el lienzo enfocado | Mover el objetivo un píxel |
| Enter / Espacio con el lienzo enfocado | Seleccionar el objetivo |
| Esc | Ocultar lupa |
| Tab / Mayús + Tab | Navegar entre controles |

En móvil, la barra inferior permite saltar a Imagen, Colores, Favoritos y Abrir. Los botones tienen etiquetas accesibles y objetivos táctiles amplios. Se respeta la preferencia del sistema para reducir las animaciones.

## Funcionamiento interno

### Flujo de datos

```mermaid
flowchart TD
    A["Archivo local / portapapeles"] --> B["Decodificación: createImageBitmap"]
    B --> C["Canvas del visor"]
    B --> D["Web Worker: OffscreenCanvas"]
    D --> E["Histograma RGBA"]
    E --> F["Colores dominantes y páginas"]
    C --> G["Gotero y lupa"]
    F --> H["Inspector de color"]
    G --> H
    H --> I["Favoritos en localStorage"]
    F --> J["Exportación PNG / JSON / CSS"]
    I --> J
```

1. **Decodificación.** El navegador crea un ImageBitmap a partir del archivo. Se dibuja en el lienzo del visor a su resolución original y se transfiere el bitmap al worker.
2. **Histograma.** El worker lee bloques de hasta 1024 × 256 píxeles mediante OffscreenCanvas y getImageData. Cada cuádrupla RGBA se empaqueta en un entero sin signo de 32 bits; un Map acumula sus apariciones.
3. **Agrupación.** Para la paleta dominante, se agrupan los canales RGB en intervalos de 16 niveles y alfa en intervalos de 32 niveles. Se conserva el color real más frecuente de cada grupo y se ordenan los 12 grupos principales por cantidad.
4. **Paginación.** El histograma se ordena por frecuencia en el worker. Solo se envían a la interfaz las páginas solicitadas (60 entradas) y el resumen dominante.
5. **Selección.** Las coordenadas del puntero se transforman de píxeles CSS a coordenadas del lienzo original. El gotero lee una región de 9 × 9 alrededor del objetivo, sin depender del zoom visual.
6. **Conversión.** El código hexadecimal conserva el alfa cuando no es completamente opaco. RGB y HSL representan los canales de color sin alfa; RGBA incluye transparencia.
7. **Exportación.** Se construyen archivos Blob localmente y se descargan mediante una URL de objeto temporal.

El porcentaje se calcula como recuento de píxeles dividido por el número total de píxeles, multiplicado por 100.

## Lenguajes y tecnologías

### Lenguajes

| Lenguaje | Uso en ChromaDrop |
| --- | --- |
| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) | Lógica, modelos de datos, worker y protocolo de comunicación. TSX describe los componentes React. |
| [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript) | Configuración de herramientas, pruebas unitarias y código que ejecuta el navegador tras compilar TypeScript. |
| [![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML) | Documento inicial, metadatos y estructura semántica. |
| [![CSS](https://img.shields.io/badge/CSS-663399?logo=css&logoColor=white)](https://developer.mozilla.org/docs/Web/CSS) | Diseño, temas, distribución responsive, estados y accesibilidad visual. |
| [![YAML](https://img.shields.io/badge/YAML-CB171E?logo=yaml&logoColor=white)](https://yaml.org/) | Configuración del workflow de integración y publicación continua. |
| [![Markdown](https://img.shields.io/badge/Markdown-222222?logo=markdown&logoColor=white)](https://www.markdownguide.org/) | Manual del proyecto y documentación. |

### Frameworks, bibliotecas y herramientas

| Tecnología | Responsabilidad |
| --- | --- |
| [React](https://react.dev/) | Componentes, estado y eventos de la interfaz. |
| [Vite](https://vite.dev/) | Servidor de desarrollo y compilación estática. |
| [Tailwind CSS](https://tailwindcss.com/) | Utilidades y base de estilos, complementadas con CSS propio. |
| [Lucide](https://lucide.dev/) | Iconos vectoriales para acciones y herramientas. |
| [Inter / Fontsource](https://fontsource.org/fonts/inter) | Tipografía distribuida con el proyecto, sin CDN en la aplicación. |
| [Canvas API](https://developer.mozilla.org/docs/Web/API/Canvas_API) | Lectura, visualización y exportación de píxeles. |
| [Web Workers](https://developer.mozilla.org/docs/Web/API/Web_Workers_API) y [OffscreenCanvas](https://developer.mozilla.org/docs/Web/API/OffscreenCanvas) | Análisis fuera del hilo principal. |
| [Web Storage](https://developer.mozilla.org/docs/Web/API/Window/localStorage) | Persistencia de tema y favoritos. |
| [Node.js](https://nodejs.org/) / [npm](https://docs.npmjs.com/) | Entorno de desarrollo, dependencias y pruebas. |
| [Playwright](https://playwright.dev/) | Pruebas de navegador en escritorio y emulación móvil. |
| [GitHub Actions](https://docs.github.com/actions) / [Pages](https://docs.github.com/pages) | Validación, construcción y publicación. |

Los distintivos del manual incorporan los símbolos de las tecnologías mediante Shields.io; las referencias enlazan a sus sitios oficiales. Son recursos de la documentación, no dependencias de red de la aplicación.

## Arquitectura y archivos

```text
chromadrop/
├── .github/workflows/pages.yml   # CI y despliegue
├── public/
│   ├── favicon.svg              # Icono de pestaña
│   └── logo.svg                 # Identidad vectorial
├── src/
│   ├── App.tsx                  # Bienvenida, editor y estado
│   ├── analyze.worker.ts         # Histograma y paginación
│   ├── colors.ts                # Funciones de color
│   ├── export.ts                # Exportaciones
│   ├── protocol.ts              # Mensajes tipados del worker
│   ├── main.tsx                 # Entrada de React
│   └── styles.css               # Diseño y temas
├── tests/
│   ├── browser/workspace.spec.ts # Pruebas de interfaz
│   └── colors.test.mjs           # Pruebas unitarias
├── index.html
├── package.json
├── playwright.config.ts
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── README.md
```

El estado de imagen y el estado de favoritos están separados. Al cerrar una imagen, se termina el worker, se reinicia el canvas y se descartan sus datos; el almacenamiento de favoritos no cambia.

## Instalación y desarrollo

Requisitos: Node.js 22 o superior y npm. Git es necesario si se utiliza el comando de clonación.

```bash
git clone https://github.com/ericantoniovibecoding/chromadrop.git
cd chromadrop
npm install
npm run dev
```

Abre la URL que imprime Vite en la terminal.

| Comando | Resultado |
| --- | --- |
| npm run dev | Servidor de desarrollo con recarga. |
| npm test | Pruebas unitarias del motor de color. |
| npm run build | Comprobación TypeScript y compilación de producción en dist/. |
| npm run preview | Vista previa local de dist/. |
| npm run test:e2e | Pruebas de navegador sobre la compilación. |

## Pruebas

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

En Linux, si faltan bibliotecas del navegador, usa `npx playwright install --with-deps chromium`.

Las pruebas unitarias verifican empaquetado RGBA, conversiones, transparencia, histograma, grupos y porcentajes. Las pruebas de navegador comprueban bienvenida, carga de una imagen PNG de prueba, análisis real, selección por teclado, favoritos, exportación JSON y regreso al inicio en Chromium de escritorio y emulación móvil.

El workflow ejecuta las pruebas antes de publicar la aplicación. Una prueba fallida impide el despliegue.

## Despliegue en GitHub Pages

1. Abre **Settings → Pages** en el repositorio.
2. En **Build and deployment → Source**, selecciona **GitHub Actions**.
3. Abre **Actions → Build and deploy ChromaDrop**.
4. Ejecuta el workflow manualmente si lo necesitas. Los pushes a main también lo activan.
5. La publicación se realiza desde dist/ una vez superadas las pruebas.

Vite utiliza una base relativa para funcionar en una ruta de repositorio. No publiques los archivos TypeScript directamente con Jekyll o Deploy from a branch.

## Privacidad y límites

- No se envían imágenes, píxeles ni paletas a ningún servidor; no hay cuentas, backend ni telemetría.
- Los favoritos y el tema se conservan en localStorage. Limpiar los datos del sitio elimina estas preferencias.
- Los píxeles se interpretan mediante Canvas en sRGB de 8 bits por canal. La conversión de color y la premultiplicación alfa del navegador pueden normalizar los valores RGB de zonas transparentes.
- GIF y otros formatos animados se analizan como una imagen fija (fotograma inicial), no como la suma de fotogramas.
- El análisis no reduce resolución. El límite práctico depende de las dimensiones máximas del canvas y la memoria disponible en el dispositivo.

## Resolución de problemas

| Problema | Qué hacer |
| --- | --- |
| Pantalla en blanco en Pages | Verifica que Source sea GitHub Actions y que el despliegue de dist/ haya terminado; recarga sin caché. |
| Imagen no compatible | Comprueba formato y extensión; intenta abrir una imagen válida PNG o JPEG. |
| Análisis muy lento o error de memoria | Prueba una imagen de menor tamaño o un dispositivo con más memoria. |
| No aparece la lupa | Activa Gotero y coloca el objetivo sobre la imagen. |
| No se puede copiar | Usa HTTPS y permite acceso al portapapeles; también puedes copiar el código manualmente. |
| No aparecen favoritos | Revisa que uses el mismo navegador y origen, y que localStorage esté habilitado. |
| Cambios no visibles en producción | Comprueba el último workflow y fuerza una recarga. |
| Falla npm run build | Revisa la versión de Node, instala las dependencias y consulta los mensajes de TypeScript/Vite. |

Si persiste el problema, [abre una incidencia](https://github.com/ericantoniovibecoding/chromadrop/issues) indicando navegador, dispositivo, formato de archivo y pasos para reproducirlo. No adjuntes imágenes privadas.

## Referencias

- [Documentación de React](https://react.dev/learn)
- [Manual de TypeScript](https://www.typescriptlang.org/docs/)
- [Guía de Vite](https://vite.dev/guide/)
- [Canvas y Web Workers en MDN](https://developer.mozilla.org/docs/Web/API/Canvas_API)
- [Documentación de Playwright](https://playwright.dev/docs/intro)
- [Documentación de GitHub Pages](https://docs.github.com/pages)
- [Documentación del kernel Linux](https://docs.kernel.org/) — referencia de organización de guías y material técnico.

---

**ChromaDrop** · Color de precisión, directamente en tu navegador.
