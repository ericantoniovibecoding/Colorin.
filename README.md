<div align="center">
  <img src="public/logo.svg" alt="ChromaDrop" width="82" height="82">

# ChromaDrop

**Extrae, inspecciona y exporta los colores de tus imágenes, directamente en tu navegador.**

[Aplicación web](https://ericantoniovibecoding.github.io/chromadrop/) · [Reportar un problema](https://github.com/ericantoniovibecoding/chromadrop/issues)

[![Build and deploy](https://github.com/ericantoniovibecoding/chromadrop/actions/workflows/pages.yml/badge.svg)](https://github.com/ericantoniovibecoding/chromadrop/actions/workflows/pages.yml)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![Playwright](https://img.shields.io/badge/Playwright-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)

</div>

## Características

- Importa PNG, JPG, JPEG, WebP y GIF desde archivos, arrastre o portapapeles.
- **Modo básico:** todos los colores RGBA únicos, cuadrícula paginada, copia HEX, porcentajes y favoritos.
- **Modo experto:** visor, gotero, lupa de 9 × 9, zoom, desplazamiento, dominantes y códigos HEX, RGB, RGBA y HSL.
- Exporta paletas en PNG, JSON y CSS (la página actual en la vista de todos los colores).
- Favoritos persistentes e interfaz clásica de fondo blanco, sin animaciones. En el móvil la paleta queda debajo del visor.
- Procesamiento local mediante Canvas y Web Workers, sin cuentas ni backend.

## Uso

Pulsa **Examinar...**, elige una imagen y pulsa **Extraer colores**. También puedes arrastrar o pegar una imagen. Por defecto, ChromaDrop te preguntará si prefieres el modo básico o el experto. En **Opciones** puedes fijar un modo de inicio, activar la lupa y mostrar los porcentajes en la tabla.

En el editor, selecciona una muestra para ver sus códigos o pulsa **Copiar** para copiar el HEX. **Guardar** añade ese color a los favoritos de este navegador. Cambia de modo sin volver a cargar la imagen.

- **I** activa el gotero y **H** permite desplazar la imagen.
- **F** encaja la imagen en el visor. **+** y **−** cambian el zoom. Pulsa el porcentaje para volver al tamaño real.
- Con el foco en el visor y el gotero activo, mueve la selección con las flechas y confirma con **Intro** o la barra espaciadora.

## Instalación local

Requisitos: Node.js 22 o superior, npm y Git.

```bash
git clone https://github.com/ericantoniovibecoding/chromadrop.git
cd chromadrop
npm install
npm run dev
```

La aplicación está en la raíz del servidor de Vite.

## Validación y compilación

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

En Linux, si faltan bibliotecas, utiliza npx playwright install --with-deps chromium.

## Estructura

```text
src/App.tsx               Aplicación y estado
src/analyze.worker.ts     Histograma y paginación
src/colors.ts             Algoritmos y conversiones
src/export.ts             Descargas
src/Palette.tsx           Tabla, códigos de color y paginación
src/ToolIcon.tsx          Iconos de 16 × 16 píxeles
src/styles.css            Estilos clásicos y adaptación a pantallas pequeñas
tests/                    Pruebas unitarias y de navegador
.github/workflows/        Integración y despliegue
```

GitHub Actions comprueba el código, construye la aplicación, ejecuta las pruebas y publica dist/ en Pages. El workflow utiliza caché de descargas npm y Chromium. En Settings → Pages, Source debe ser GitHub Actions.

Las imágenes se analizan localmente en sRGB mediante Canvas; los valores de transparencia pueden variar respecto al archivo original por la decodificación del navegador. Los formatos animados se analizan como una imagen fija.

## Contribuir

Abre una rama y un pull request con cambios comprobados, o [crea una incidencia](https://github.com/ericantoniovibecoding/chromadrop/issues/new) con pasos reproducibles. No adjuntes información privada.
