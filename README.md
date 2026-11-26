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
| `pages/equipo.html`      | Perfiles de los tres integrantes con fotos reales y espacios para reemplazarlas.                             |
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

## Arquitectura

El sitio es estático (sin framework ni servidor de aplicación): el navegador descarga HTML, CSS y JS, y toda la interactividad ocurre en el cliente. La arquitectura se organiza en cuatro capas.

```text
┌────────────────────────── CAPA DE ENTRADA ──────────────────────────┐
│ index.html + pages/*.html                                          │
│   Estructura semántica, contenido, sprite Lucide incrustado,       │
│   estilos purgados en <style> y <script defer src="app.min.js?v=8">│
└───────────────────────────────┬────────────────────────────────────┘
                                │ carga
       ┌────────────────────────┼────────────────────────┐
       ▼                        ▼                        ▼
┌─────────────┐        ┌─────────────────┐      ┌─────────────────┐
│ PRESENTACIÓN│        │ COMPORTAMIENTO  │      │    RECURSOS     │
│ css/        │        │ js/             │      │ iconos/ + img/  │
│ styles.css  │──build▶│ bootstrap-lite  │      │ SVG, WebP, PPTX │
│ fonts.css   │        │ app.js ──bundle▶│      │ PDF, DOCX       │
│ (solo file) │        │ app.min.js      │      │ documentos/     │
└─────────────┘        └────────┬────────┘      └────────┬────────┘
                                │                         │
                                └──── IndexedDB ◀─────────┘
                                   fotos y documentos
                                   subidos por el usuario
```

### 1. Capa de entrada (HTML)

Cada página es un documento completo e independiente. Comparte la misma cabecera (metadatos, favicon, fuentes), la misma barra de navegación, el dropdown de Formación, el buscador, el pie y el sprite de iconos. El contenido cambia según la página, pero los atributos `data-*` son los que conectan el HTML con JavaScript:

| Atributo / elemento             | Consumido por  | Función                                                 |
| ------------------------------- | -------------- | ------------------------------------------------------- |
| `data-theme` en `<html>`        | `app.js`       | Tema claro/oscuro; se guarda en `localStorage`.         |
| `data-search`                   | `app.js`       | Índice del buscador global (`⌘K` / `Ctrl+K`).           |
| `data-document`, `data-file`    | `app.js`       | Documento fijo de cada evidencia.                       |
| `data-photo`, `data-photo-slot` | `app.js`       | Foto editable del integrante y reflejo en su reflexión. |
| `href="#…"` / `id="…"`          | nav, scrollspy | Anclas internas y navegación entre secciones.           |
| `<use href="#ico-…">`           | sprite Lucide  | Icono SVG en línea; no depende de fuentes ni de red.    |

El CSS de cada página ya viene minificado dentro de un bloque `<style>`; por eso el sitio funciona con `file://` sin peticiones extra de estilos. Los dos `@font-face` van en un bloque aparte: por HTTP apuntan a los WOFF2 reales y por `file://` un script añade `assets/css/fonts.css` (base64) para esquivar la restricción CORS de Chrome. Las secciones fuera de pantalla usan `content-visibility: auto`, de modo que no se maquetan hasta que se acercan al viewport.

### 2. Capa de presentación (CSS)

| Archivo                 | Rol                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `assets/css/styles.css` | **Fuente de verdad**: tokens (`--brand`, `--surface`, `--fs-*`), layout, componentes y reglas del tema.       |
| `assets/css/fonts.css`  | Copia de los `@font-face` con WOFF2 en base64; solo se carga en `file://`. Se regenera desde `assets/fonts/`. |
| Bootstrap local         | Se concatena con `styles.css`, se purga por página y se inyecta en cada HTML como CSS minificado.             |

Para cambiar colores o tipografía se edita **solo** `styles.css`; las páginas se regeneran con el pipeline descrito más abajo.

### 3. Capa de comportamiento (JS)

| Archivo                       | Rol                                                                                            |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `assets/js/bootstrap-lite.js` | Reemplazo ligero del JS de Bootstrap: dropdown, tooltips, pestañas, colapso y scrollspy.       |
| `assets/js/app.js`            | Tema, buscador global, filtros de evidencias, cargas, toasts, reveal y persistencia IndexedDB. |
| `assets/js/app.min.js`        | Bundle generado (bootstrap-lite + app) que realmente cargan las seis páginas con `?v=8`.       |

El orden importa: `bootstrap-lite.js` define los componentes base y `app.js` los usa. Ambos se minifican juntos en `app.min.js`. La query `?v=` se incrementa al regenerar el bundle para forzar la caché del navegador.

### 4. Capa de recursos

| Ruta                          | Contenido                                                                       |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `assets/iconos/`              | Sprite `lucide-sprite.svg`, marca Nexo (clara/oscura), símbolo y favicon.       |
| `assets/imagenes/`            | Fotografías de apoyo en WebP (`*-960.webp`) y retratos del equipo en `equipo/`. |
| `assets/imagenes/evidencias/` | Imágenes de las cuatro evidencias, también en WebP.                             |
| `assets/fonts/`               | WOFF2 subset de Inter y Plus Jakarta Sans; origen del base64 de `fonts.css`.    |
| `assets/documentos/`          | PDF, DOCX y PPTX enlazados desde evidencias mediante `data-file`.               |

Los JPG originales y las variantes WebP que no se usaban se eliminaron; `.gitignore` los excluye para que el repo solo conserve lo que el sitio carga.

### Flujo de una interacción

1. El usuario pulsa el dropdown de **Formación** → `bootstrap-lite.js` alterna `show` y aria-estados; `app.js` cierra otros menús abiertos.
2. El usuario escribe `⌘K` → `app.js` filtra el índice `data-search` de todas las páginas y navega al ancla correspondiente.
3. El usuario cambia el tema → `app.js` escribe `localStorage`, cambia `data-theme` y el sprite muestra luna en modo día / sol en modo noche.
4. El usuario sube una foto o un documento → `app.js` guarda el blob en IndexedDB y actualiza el `src`/`href` de la tarjeta; el archivo fijo de `assets/documentos/` tiene prioridad.

## Estructura de carpetas

```text
Comunicacion-Asertiva-ADSO/
├── index.html                      # Entrada: Inicio + formas de comunicación
├── README.md                       # Esta guía
├── .editorconfig                   # UTF-8, LF, 2 espacios
├── .gitignore                      # Ignora JPG, WebP sobrantes, cachés y sistema
├── .prettierrc.json                # Reglas de formato
├── server.py                       # Servidor local opcional para pruebas
├── pages/                          # Capa de entrada (una página por tema)
│   ├── tematica.html
│   ├── formacion.html
│   ├── equipo.html
│   ├── evidencias.html
│   └── reflexiones.html
└── assets/
    ├── css/
    │   ├── styles.css              # Fuente de estilos (editar aquí)
    │   └── fonts.css               # Fuentes base64 generadas (solo file://)
    ├── js/
    │   ├── app.js                  # Lógica de la aplicación
    │   ├── bootstrap-lite.js       # Componentes UI ligeros
    │   └── app.min.js              # Bundle servido (?v=8)
    ├── iconos/
    │   ├── lucide-sprite.svg       # Fuente de todos los iconos
    │   ├── icono-nexo.svg
    │   ├── marca-nexo.svg
    │   ├── marca-nexo-dark.svg
    │   └── favicon.svg
    ├── imagenes/
    │   ├── equipo/
    │   │   ├── carlos.webp
    │   │   ├── alejandro.webp
    │   │   └── farid.webp
    │   ├── evidencias/
    │   │   └── ...-960.webp
    │   └── ... (fotografías de apoyo en WebP)
    ├── fonts/
    │   ├── inter-latin.woff2
    │   └── jakarta-latin.woff2
    └── documentos/
        ├── README.md
        └── ... (PDF, DOCX y PPTX de clase)
```

## Pipeline de build

Los archivos que carga el navegador son artefactos generados. Tras editar las fuentes, regenera en este orden:

```bash
# 1. CSS: purga Bootstrap + styles.css por página y lo inyecta en cada HTML
python3 /tmp/opencode/build_css.py

# 2. JS: concatena bootstrap-lite.js + app.js y lo minifica
cat assets/js/bootstrap-lite.js assets/js/app.js > /tmp/opencode/app-bundle.js
/tmp/opencode/node_modules/.bin/esbuild /tmp/opencode/app-bundle.js \
  --minify --legal-comments=none --outfile=assets/js/app.min.js

# 3. Formatea fuentes y sube ?v= en los seis <script src="…app.min.js?v=N">
npx prettier@3.6.2 --write "index.html" "pages/**/*.html" \
  "assets/**/*.{css,js,md,svg}" "*.md"
```

El pipeline es local a esta máquina; si clonas el repo en otro equipo, el sitio ya funciona con los artefactos versionados sin necesidad de ejecutarlo.

## Verificación

Antes de publicar, comprueba que nada se rompió:

```bash
node /tmp/opencode/verify-all.cjs     # 165 comprobaciones funcionales y de rutas
python3 /tmp/opencode/check_links.py  # enlaces y anclas locales
```

También se verificó con Lighthouse que las seis páginas alcanzan **100/100/100/100** (rendimiento, accesibilidad, buenas prácticas y SEO) con `--throttling-method=provided`, que evita penalizar el resultado por la carga de CPU de otras apps del equipo. Con la limitación móvil por defecto, accesibilidad, buenas prácticas y SEO se mantienen en 100 y rendimiento oscila entre 90 y 100 según la carga del host. Para reproducir la medición estable:

```bash
npx -y lighthouse@12.8.2 http://127.0.0.1:8000/index.html \
  --chrome-flags="--headless=new --no-sandbox --disable-gpu" \
  --throttling-method=provided \
  --only-categories=performance,accessibility,best-practices,seo
```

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

## Archivos ignorados

`.gitignore` excluye los originales JPG (el sitio usa WebP), las variantes WebP que no aparecen en ningún `srcset`, los restos de Bootstrap Icons, `node_modules/`, cachés de Python y archivos de sistema/editor. No afecta a las fotos del equipo, a los documentos enlazados ni al código fuente.

## Créditos

- Fotografías: [Unsplash](https://unsplash.com).
- Iconografía: [Lucide](https://lucide.dev) en línea + marca SVG propia del equipo.
- Tipografías: Inter (cuerpo) y Plus Jakarta Sans (titulares y etiquetas), servidas como WOFF2 subset y con copia base64 para `file://`.
