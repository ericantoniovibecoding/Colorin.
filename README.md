<div align="center">
  <img src="public/logo.svg" alt="ChromaDrop" width="82" height="82">

# ChromaDrop

**Extrae, inspecciona y exporta los colores de tus imágenes, directamente en tu navegador.**

[Aplicación web](https://ericantoniovibecoding.github.io/chromadrop/) · [Documentación oficial](https://ericantoniovibecoding.github.io/chromadrop/docs/) · [Reportar un problema](https://github.com/ericantoniovibecoding/chromadrop/issues)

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
- Favoritos persistentes, modo oscuro permanente, diseño responsive y animaciones CSS respetando el movimiento reducido.
- Procesamiento local mediante Canvas y Web Workers, sin cuentas ni backend.

## Manual oficial

El [portal de documentación](https://ericantoniovibecoding.github.io/chromadrop/docs/) incluye búsqueda local, navegación temática, capturas reales generadas por Playwright, ejemplos de código y diagramas. Es la referencia principal de uso y desarrollo.

| Sección | Enlace |
| --- | --- |
| Primeros pasos | [Abrir una imagen](https://ericantoniovibecoding.github.io/chromadrop/docs/#abrir-imagen) |
| Modos | [Básico](https://ericantoniovibecoding.github.io/chromadrop/docs/#modo-basico) · [Experto](https://ericantoniovibecoding.github.io/chromadrop/docs/#modo-experto) |
| Referencia técnica | [Arquitectura](https://ericantoniovibecoding.github.io/chromadrop/docs/#arquitectura) · [Algoritmo](https://ericantoniovibecoding.github.io/chromadrop/docs/#algoritmo) |
| Desarrollo | [Instalación](https://ericantoniovibecoding.github.io/chromadrop/docs/#instalacion) · [Pruebas](https://ericantoniovibecoding.github.io/chromadrop/docs/#pruebas) |
| Ayuda | [Resolución de problemas](https://ericantoniovibecoding.github.io/chromadrop/docs/#problemas) |

## Instalación local

Requisitos: Node.js 22 o superior, npm y Git.

```bash
git clone https://github.com/ericantoniovibecoding/chromadrop.git
cd chromadrop
npm install
npm run dev
```

La aplicación está en la raíz del servidor de Vite y el manual en /docs/.

## Validación y compilación

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

En Linux, si faltan bibliotecas, utiliza npx playwright install --with-deps chromium. Las pruebas generan las capturas del manual en dist/docs/screenshots/. No contienen archivos de usuarios: se crea una imagen de prueba local.

## Estructura

```text
src/App.tsx               Aplicación y estado
src/analyze.worker.ts     Histograma y paginación
src/colors.ts             Algoritmos y conversiones
src/export.ts             Descargas
src/styles.css            Tema oscuro, interfaz y animaciones
src/docs/                 Manual, búsqueda y estilos
docs/index.html           Segunda entrada de Vite
tests/                    Pruebas unitarias y de navegador
.github/workflows/        Integración y despliegue
```

GitHub Actions comprueba el código, construye ambas páginas, ejecuta las pruebas y publica dist/ en Pages. El workflow utiliza caché de descargas npm y Chromium. En Settings → Pages, Source debe ser GitHub Actions.

Las imágenes se analizan localmente en sRGB mediante Canvas; los valores de transparencia pueden variar respecto al archivo original por la decodificación del navegador. Los formatos animados se analizan como una imagen fija. Consulta [privacidad y límites](https://ericantoniovibecoding.github.io/chromadrop/docs/#privacidad) para más información.

## Contribuir

Abre una rama y un pull request con cambios comprobados, o [crea una incidencia](https://github.com/ericantoniovibecoding/chromadrop/issues/new) con pasos reproducibles. No adjuntes información privada.
