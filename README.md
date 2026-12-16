<div align="center">

# Colorín

Extrae la paleta de una imagen o toma el color de un píxel. Todo se procesa en tu navegador.

[**Abrir Colorín**](https://ericantoniovibecoding.github.io/Colorin./) · [**Usarlo en local**](docs/local/README.md) · [Informar de un problema](https://github.com/ericantoniovibecoding/colorin/issues)

<p>
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/react/react-original.svg" width="30" height="30" alt="React" title="React">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/typescript/typescript-original.svg" width="30" height="30" alt="TypeScript" title="TypeScript">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/html5/html5-original.svg" width="30" height="30" alt="HTML5" title="HTML5">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/css3/css3-original.svg" width="30" height="30" alt="CSS3" title="CSS3">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/tailwindcss/tailwindcss-original.svg" width="30" height="30" alt="Tailwind CSS" title="Tailwind CSS">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/postcss/postcss-original.svg" width="30" height="30" alt="PostCSS" title="PostCSS">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/vitejs/vitejs-original.svg" width="30" height="30" alt="Vite" title="Vite">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/nodejs/nodejs-original.svg" width="30" height="30" alt="Node.js" title="Node.js">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/npm/npm-original-wordmark.svg" width="30" height="30" alt="npm" title="npm">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/playwright/playwright-original.svg" width="30" height="30" alt="Playwright" title="Playwright">
  <img src="https://raw.githubusercontent.com/devicons/devicon/v2.17.0/icons/githubactions/githubactions-original.svg" width="30" height="30" alt="GitHub Actions" title="GitHub Actions">
</p>

</div>

## Cómo usar Colorín

1. Pulsa **Examinar...** y elige una imagen PNG, JPG, JPEG, WebP o GIF. También puedes arrastrarla a la página o pegarla con **Ctrl + V** o **⌘ + V**.
2. Elige **Modo básico** o **Modo experto**. Puedes cambiar de modo sin volver a cargar la imagen.
3. Pulsa **Guardar** junto a un color para añadirlo a **Favoritos**. Puedes consultar y exportar tus favoritos desde la portada.

| Si quieres… | Elige | Cómo hacerlo |
| --- | --- | --- |
| Copiar un color rápidamente | Básico | Pulsa una muestra de la cuadrícula para copiar su código HEX. |
| Saber qué colores predominan | Experto | Abre **Dominantes** y despliega **Distribución de colores**. |
| Identificar un píxel concreto | Experto | Selecciona el gotero, elige el píxel y abre **Ver códigos de color** para copiar HEX, RGB, RGBA o HSL. |

En el móvil, la tabla aparece debajo de la imagen. En **Opciones** puedes activar la lupa de 9 × 9 píxeles y mostrar los porcentajes en la tabla.

## Modo oscuro

Abre **Opciones** y marca **Modo oscuro** para cambiar la apariencia de la interfaz. Desmarca la casilla para volver al modo claro clásico, que sigue siendo el predeterminado.

El modo oscuro conserva la estética retro, la distribución y los controles de Colorín. No modifica los colores de la imagen ni los de las muestras extraídas. La preferencia se guarda en el almacenamiento local del navegador y se recupera al volver a abrir la aplicación.

## Cómo se calcula la paleta

El navegador decodifica la imagen y la dibuja en un lienzo de Canvas. Un [Web Worker](src/analyze.worker.ts) recorre los píxeles por bloques, a la resolución original, y cuenta cuántas veces aparece cada combinación de rojo, verde, azul y transparencia (RGBA). El zoom solo cambia la vista. En un GIF animado se analiza el primer fotograma.

- **Todos** muestra cada color exacto, ordenado por frecuencia, en páginas de hasta 60 muestras.
- **Dominantes** agrupa tonos similares y muestra hasta 12 grupos. Cada grupo se representa con su color más frecuente. Su porcentaje se calcula sumando los píxeles de todo el grupo y dividiendo entre el total de la imagen.

Por ejemplo, si una imagen de 100 píxeles contiene 30 de rojo `#FF0000`, 20 de rojo `#FA0000` y 50 de azul `#0000FF`, **Todos** muestra tres colores. **Dominantes** reúne los dos rojos bajo `#FF0000` y muestra un 50 % de rojo y un 50 % de azul.

## Guardar y exportar

Colorín procesa la imagen en tu dispositivo. Los favoritos se guardan en el almacenamiento local del navegador. Si borras los datos del sitio, perderás esos favoritos.

Puedes exportar los colores dominantes, tus favoritos o la página actual de **Todos**. En el modo básico se exporta la página visible de la cuadrícula.

| Formato | Qué contiene |
| --- | --- |
| PNG | Una imagen con las muestras, los códigos HEX y los porcentajes disponibles. |
| JSON | Los códigos de color, el recuento de píxeles y los porcentajes cuando están disponibles. |
| CSS | Variables listas para usar en una hoja de estilos, como `var(--color-01)`. |

<details>
<summary><strong>Atajos del modo experto</strong></summary>

| Tecla | Acción |
| --- | --- |
| I | Activar el gotero |
| H | Desplazar la imagen |
| F | Encajar la imagen en el visor |
| + o − | Ampliar o reducir |
| Flechas | Mover el gotero con el foco en el visor |
| Intro o espacio | Seleccionar el píxel |

Pulsa el porcentaje del zoom para volver al tamaño real.

</details>

## Tecnologías

| Herramientas | Función |
| --- | --- |
| React, TypeScript y HTML | La [interfaz](src/App.tsx) conecta el visor, el selector de modos y la [tabla de colores](src/Palette.tsx). |
| CSS, PostCSS, Tailwind CSS y Autoprefixer | La [hoja de estilos](src/styles.css) adapta la vista a cada pantalla. PostCSS procesa los estilos con los complementos configurados en el proyecto. |
| Canvas, OffscreenCanvas y Web Workers | Leen los píxeles y ejecutan el [análisis de colores](src/colors.ts) en segundo plano. Canvas también genera la [exportación PNG](src/export.ts). |
| Node.js, npm y Vite | npm instala las dependencias. Vite se ejecuta con Node.js para iniciar el servidor local y compilar la aplicación. |
| Playwright y GitHub Actions | Playwright comprueba la interfaz en Chromium en vistas de escritorio y móvil. [GitHub Actions](.github/workflows/pages.yml) ejecuta las pruebas y publica `main` en GitHub Pages. |

Iconos de [Devicon](https://github.com/devicons/devicon/tree/v2.17.0).

## Desarrollo

Sigue la [guía de instalación local](docs/local/README.md) para arrancar el proyecto por primera vez.

<details>
<summary><strong>Pruebas y compilación</strong></summary>

Desde la carpeta del proyecto, con las dependencias instaladas, ejecuta las pruebas unitarias, compila la aplicación y comprueba la interfaz en Chromium.

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

En Linux, si faltan bibliotecas, usa `npx playwright install --with-deps chromium`. Para previsualizar la versión compilada de `dist/`, ejecuta `npm run preview`.

</details>

Para contribuir, abre una rama y envía un pull request. Si encuentras un error, [crea una incidencia](https://github.com/ericantoniovibecoding/colorin/issues/new) con los pasos para reproducirlo. Evita adjuntar imágenes con datos personales.
