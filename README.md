# Nexo · Comunicación Asertiva ADSO

Sitio web multipágina del equipo de **Análisis y Desarrollo de Software** (ficha 3494620) sobre el rol de la comunicación asertiva en el desempeño del tecnólogo.

## Cómo abrirlo

Haz doble clic en `index.html` (funciona incluso con `file://`: las fuentes van incrustadas en CSS y los iconos se inyectan desde el propio HTML), abre la carpeta en VS Code con _Live Server_ o sírvelo con Python:

```bash
cd Comunicacion-Asertiva-ADSO
python3 -m http.server 8000
```

Luego visita `http://localhost:8000`.

## Páginas

La portada es intencionalmente ligera: solo contiene **inicio**, **introducción** y **formas de comunicación**. Cada tema restante vive en su propia página para que nada se sienta invasivo.

| Página                   | Contenido                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `index.html`             | Inicio, introducción y los 4 estilos de comunicación (con pestañas y ejemplos).                              |
| `pages/tematica.html`    | Temática vista en formación: 6 beneficios concretos de comunicarse bien en software.                         |
| `pages/formacion.html`   | Reflexión del reto «Tipos de comunicación», el caso del sarcasmo y las 10 características de la asertividad. |
| `pages/equipo.html`      | Perfiles de los tres integrantes con espacios para subir sus fotos.                                          |
| `pages/evidencias.html`  | 4 evidencias sin nombres: taller de comunicación, cuento, presentación e investigación.                      |
| `pages/reflexiones.html` | Reflexión individual de cada integrante y conclusión del equipo.                                             |

## Qué incluye

- Diseño responsive con **Bootstrap 5.3.3** (CSS local y JS propio ligero) e **iconos Lucide** en SVG en línea.
- Modo claro y oscuro con preferencia guardada y sin parpadeo al cargar. La luna indica el cambio a modo noche y el sol el cambio a modo día.
- Buscador global con `⌘K` / `Ctrl+K`: encuentra contenido en **todas las páginas** y navega hasta la sección correcta.
- Marca propia de Nexo: símbolo de enlace en degradado, wordmark y variante oscura (`assets/iconos/marca-nexo.svg`, `marca-nexo-dark.svg`, `icono-nexo.svg` y `favicon.svg`).
- Fotografías reales de Unsplash guardadas en `assets/imagenes/` y en `assets/imagenes/evidencias/`, usadas como apoyo visual.
- Espacios para fotos personales y documentos de clase; los archivos se guardan en el navegador mediante IndexedDB.
- En evidencias solo aparecen los trabajos (sin nombres de integrantes): taller, cuento, presentación e investigación.
- Animaciones suaves, parallax ligero, progreso de lectura, tooltips, toasts y navegación accesible con salto al contenido.

## Integrantes

- Carlos Arturo Narvaez
- Alejandro Mesa Gutiérres
- Farid Daniel Cotera Higuita

**Instructora:** Kenia Nayiver López Ramírez.

## Personalizar el contenido

- **Textos:** edita el HTML de la página correspondiente; las secciones llevan comentarios.
- **Colores y estilos:** edita las variables al inicio de `assets/css/styles.css`. El bloque `[data-theme="dark"]` ajusta el modo oscuro.
- **Comportamiento:** `assets/js/app.js` controla tema, buscador global, fotos, documentos, reveal animations y componentes Bootstrap.
- **Fotos del equipo:** en `pages/equipo.html`, haz clic en el recuadro de cada integrante. La imagen se muestra también en su reflexión (`pages/reflexiones.html`) y se conserva en este navegador.
- **Fotos de evidencias:** están en `assets/imagenes/evidencias/`; cada tarjeta usa una imagen real de Unsplash relacionada con su trabajo.

## Subir documentos a las evidencias

Hay dos formas:

1. **Fijo en el proyecto (ya configurado):** los cuatro documentos de clase están en `assets/documentos/` y enlazados desde cada tarjeta con `data-file`. Al publicar con GitHub Pages, le aparecen a cualquier persona sin depender del navegador.
2. **Desde la página:** en `pages/evidencias.html`, haz clic en _Subir documento_ de cualquier tarjeta. Verás el nombre del archivo, un ícono de estado y un enlace **Abrir**. El archivo se guarda en IndexedDB, así que sigue disponible al recargar en el mismo navegador. El enlace fijo del proyecto tiene prioridad sobre esta carga local.

Para reemplazar un documento, guarda el archivo nuevo en `assets/documentos/` y ajusta el atributo `data-file` del `<article class="evidence-card">` en `pages/evidencias.html`. Consulta `assets/documentos/README.md` para ver un ejemplo.

## Estructura

```text
Comunicacion-Asertiva-ADSO/
├── index.html
├── README.md
├── .editorconfig
├── .gitignore
├── .prettierrc.json
├── pages/
│   ├── tematica.html
│   ├── formacion.html
│   ├── equipo.html
│   ├── evidencias.html
│   └── reflexiones.html
└── assets/
    ├── css/
    │   ├── styles.css      # fuente; se inyecta minificado en cada HTML
    │   └── fonts.css       # Inter y Plus Jakarta Sans en base64 (sin CORS en file://)
    ├── js/
    │   ├── app.js
    │   ├── bootstrap-lite.js
    │   └── app.min.js      # bundle generado que carga el sitio
    ├── iconos/
    │   ├── lucide-sprite.svg
    │   ├── icono-nexo.svg
    │   ├── marca-nexo.svg
    │   ├── marca-nexo-dark.svg
    │   └── favicon.svg
    ├── imagenes/
    │   ├── evidencias/
    │   │   └── ...-960.webp
    │   ├── equipo/
    │   │   ├── carlos.webp
    │   │   ├── alejandro.webp
    │   │   └── farid.webp
    │   └── ... (fotografías de apoyo en WebP)
    └── documentos/
        ├── README.md
        └── ... (documentos de clase)
```

## Formato y estilo de código

El proyecto usa `.editorconfig` y `.prettierrc.json` para mantener UTF-8, finales de línea LF, indentación de 2 espacios y formato consistente en HTML, CSS, JavaScript, Markdown y SVG. Para aplicarlo:

```bash
npx prettier@3.6.2 --write "index.html" "pages/**/*.html" "assets/**/*.{css,js,md,svg}" "*.md"
```

Tras editar `assets/css/styles.css` o `assets/js/app.js`, regenera los artefactos que carga el sitio: el CSS minificado incrustado en cada HTML y `assets/js/app.min.js` (concatenando `bootstrap-lite.js` + `app.js` con esbuild). Las páginas referencian el bundle con `?v=`; aumenta esa versión al actualizarlo.

## Archivos ignorados

`.gitignore` excluye los originales JPG (el sitio usa WebP), las variantes WebP que no aparecen en ningún `srcset`, los restos de Bootstrap Icons, `node_modules/`, cachés de Python y archivos de sistema/editor. No afecta a las fotos del equipo, a los documentos enlazados ni al código fuente.

## Créditos

- Fotografías: [Unsplash](https://unsplash.com).
- Iconografía: [Lucide](https://lucide.dev) en línea + marca SVG propia del equipo.
- Tipografías: Inter (cuerpo) y Plus Jakarta Sans (titulares y etiquetas), incrustadas en `assets/css/fonts.css`.
