# Usar Colorín en tu ordenador

[Volver al README principal](../../README.md) · [Abrir la versión web](https://ericantoniovibecoding.github.io/colorin/)

Necesitas [Node.js](https://nodejs.org/es/download) 22 o superior con npm y [Git](https://git-scm.com/downloads). No hace falta configurar una cuenta, claves de API ni una base de datos.

## 1. Descarga el proyecto

Abre una terminal en la carpeta donde quieras guardar el proyecto y ejecuta estos comandos, uno por uno.

```bash
git clone https://github.com/ericantoniovibecoding/colorin.git
cd colorin
```

Si prefieres descargarlo sin Git, elige **Code → Download ZIP** en [el repositorio](https://github.com/ericantoniovibecoding/colorin), descomprime el archivo y abre la terminal dentro de la carpeta que contiene `package.json`.

## 2. Instala las dependencias y arranca la aplicación

```bash
npm install
npm run dev
```

Deja abierta la terminal. Busca la línea **Local** y abre la dirección que aparece ahí. Normalmente es [http://localhost:5173/](http://localhost:5173/). Si Vite muestra otro puerto, usa la dirección que indique.

## 3. Abre tu primera imagen

Pulsa **Examinar...**, elige una imagen y selecciona **Modo básico**. Pulsa una muestra para copiar su código HEX. Para tomar el color de un píxel concreto, cambia a **Modo experto** y usa el gotero.

En **Opciones → Modo oscuro** puedes activar el tema oscuro sin cambiar la estética retro ni los colores extraídos. Desmarca la casilla para recuperar el modo claro clásico.

Los favoritos y la preferencia del tema se guardan en el almacenamiento local del navegador, por separado de los de la web pública.

## Cerrar y volver a abrir

Para detener el servidor, pulsa **Ctrl + C** en la terminal. La próxima vez, abre la terminal en la carpeta del proyecto y ejecuta solo `npm run dev`.

Si la terminal no reconoce `npm`, vuelve a abrirla después de instalar Node.js. Si aparece un error sobre `package.json`, comprueba que estás dentro de la carpeta del proyecto.
