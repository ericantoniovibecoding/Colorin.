# Colorín

[**Abrir el extractor de colores**](https://ericantoniovibecoding.github.io/chromadrop/) · [Informar de un problema](https://github.com/ericantoniovibecoding/chromadrop/issues)

Colorín extrae los colores de una imagen en el navegador. Los archivos se procesan en tu dispositivo y no necesitas una cuenta.

## Cómo usarlo

1. En **Extractor de colores**, pulsa **Examinar...**, elige una imagen y pulsa **Extraer colores**. También puedes arrastrar una imagen a la página o pegarla con **Ctrl + V** o **⌘ + V**.
2. Elige un modo. Puedes cambiarlo sin volver a abrir el archivo.
3. Pulsa **Copiar** para obtener el código HEX o **Guardar** para añadir un color a tus favoritos.

| Modo | Qué puedes hacer |
| --- | --- |
| Básico | Recorrer la cuadrícula de colores únicos, consultar sus porcentajes y pulsar una muestra para copiar el HEX. |
| Experto | Usar el gotero y la lupa de 9 × 9 píxeles, consultar la tabla HEX y RGB y desplegar «Ver códigos de color» para copiar también RGBA y HSL. |

En el móvil, la tabla aparece debajo de la imagen. En **Opciones** puedes activar la lupa, mostrar porcentajes en la tabla y elegir qué modo abrir por defecto. Selecciona **Preguntar siempre** para elegir al abrir cada imagen.

## Imágenes, favoritos y exportación

- Se admiten PNG, JPG, JPEG, WebP y GIF. En los archivos animados se analiza una imagen fija.
- Los favoritos se guardan en este navegador. Puedes consultarlos desde la portada sin abrir una imagen.
- Puedes exportar los colores dominantes, tus favoritos o la página actual de colores en **PNG**, **JSON** o **CSS**.
- El análisis usa Canvas y un Web Worker en sRGB. La interpretación de los píxeles transparentes puede variar según el navegador.

## Atajos del editor

| Tecla | Acción |
| --- | --- |
| I | Activar el gotero |
| H | Desplazar la imagen |
| F | Encajar la imagen en el visor |
| + o − | Ampliar o reducir |
| Flechas | Mover el gotero con el foco en el visor |
| Intro o espacio | Seleccionar el píxel |

Pulsa el porcentaje del zoom para volver al tamaño real.

## Instalación local

Necesitas Node.js 22 o superior, npm y Git.

```bash
git clone https://github.com/ericantoniovibecoding/chromadrop.git
cd chromadrop
npm install
npm run dev
```

Abre la dirección local que muestra Vite en la terminal.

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

GitHub Actions compila la aplicación y ejecuta las pruebas. Cuando pasan en `main`, publica el contenido de `dist/` en GitHub Pages.

## Contribuir

Abre una rama y un pull request con cambios comprobados, o [crea una incidencia](https://github.com/ericantoniovibecoding/chromadrop/issues/new) con pasos reproducibles. No adjuntes información privada.
