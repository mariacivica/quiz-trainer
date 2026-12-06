# Iterum · Prepara exámenes y certificaciones

[![CI](https://github.com/mariacivica/quiz-trainer/actions/workflows/ci.yml/badge.svg)](https://github.com/mariacivica/quiz-trainer/actions/workflows/ci.yml)

**[Probar la demo →](https://mariacivica.github.io/quiz-trainer/)** · [Read in English](README.md)

Aplicación web para preparar exámenes y certificaciones con tests: asignaturas, oposiciones o certificaciones profesionales (cloud, datos, gestión de proyectos…). Se puede probar sin cuenta; al iniciar sesión con Google usas tus propias preguntas y guardas tu progreso en todos tus dispositivos. Sin servidor propio y sin dependencias en ejecución.

Nació para preparar los exámenes parciales de mi máster: necesitaba algo más útil que un PDF de preguntas, con simulacros cronometrados y un sistema que me devolviera lo que más fallaba. Este repositorio incluye solo un **banco de ejemplo con contenido propio**. Cada persona carga su banco en JSON, que se guarda en su propio Google Drive.

![Portada de Iterum](docs/screenshot-es.png)

Responde en el portátil y sigue en el móvil:

![Animación: una pregunta respondida en el portátil se guarda en Google Drive y aparece en el móvil](docs/demo.gif)

## Funcionalidades

- **Tres modos de práctica**:
  - **Estudio**: corrección inmediata con explicación.
  - **Examen**: penalización por fallo y tiempo configurables.
  - **Simulacro**: 40 preguntas en 90 minutos, mezcladas.
- **Repaso espaciado**: cada pregunta vuelve a los 0, 1, 3, 7 o 14 días según la racha de aciertos. Las falladas tienen prioridad.
- **Filtros**: por unidad, tipo de pregunta y estado (nuevas, falladas, no dominadas, marcadas como duda).
- **Estadísticas** por asignatura, unidad y tipo, con lista de las preguntas más débiles.
- **Banco consultable**: buscador, respuestas ocultables y avisos de errores en preguntas, que se pueden copiar para compartirlos.
- **Bancos importables**: se valida el formato y se muestran mensajes de error claros.
- **Español e inglés**: español por defecto, con un selector ES / EN en la cabecera. La elección se recuerda y el banco de ejemplo existe en los dos idiomas, con el progreso compartido.
- **Pruébala sin cuenta, guarda con Google**: cualquiera puede practicar con las preguntas de ejemplo al momento. Al iniciar sesión con Google, tu progreso y tus propias preguntas se guardan en tu Google Drive y se mantienen iguales en el ordenador y en el móvil. Ver [Cuentas y sincronización](#cuentas-y-sincronización-con-google-drive).
- **Errores de guardado visibles**: si el navegador no deja guardar (almacenamiento lleno o navegación privada), la app lo avisa en lugar de perder el progreso en silencio.
- **Pensada para gente sin conocimientos técnicos**: una guía de inicio en la pantalla principal, una ventana de **Ayuda** con las dudas frecuentes y un menú **Mis datos** donde cada opción explica para qué sirve.
- **Sin `alert`/`confirm`/`prompt`**: avisos propios (toasts) y diálogos con `<dialog>` nativo, accesibles y con el estilo de la app.
- **Accesible**: se puede usar entero con teclado y lector de pantalla (botones con `aria-pressed`, anuncios con `aria-live`, gestión del foco, enlace para saltar al contenido), contraste WCAG AA (Web Content Accessibility Guidelines) en claro y oscuro y respeto a `prefers-reduced-motion`. Auditado con axe-core: 0 problemas en todas las vistas.
- **Cómodo**: atajos de teclado, modo oscuro y diseño adaptado a móvil.

## Usar tus propias preguntas (sin programar)

1. **Abre la app**: [demo en vivo](https://mariacivica.github.io/quiz-trainer/). No hay que instalar nada. Pulsa **Iniciar sesión con Google**: tus propias preguntas necesitan una cuenta para guardarse en tu Drive.
2. **Descarga la plantilla**: en la app, abre **Mis datos** → **Descargar plantilla de preguntas** (o abre aquí [`examples/bank-template.json`](examples/bank-template.json) y pulsa **Download raw file**).
3. **Rellénala** con tus asignaturas y preguntas, de una de estas dos formas:
   - Edita el archivo con cualquier editor de texto (Bloc de notas, VS Code…) siguiendo el [formato de más abajo](#formato-del-banco-de-preguntas).
   - O pide a un asistente de IA (inteligencia artificial) que lo escriba a partir de tus apuntes o de una lista de preguntas: mira [las instrucciones de más abajo](#crear-el-banco-con-un-asistente-de-ia).
4. **Impórtala**: en la app, abre **Mis datos** → **Usar mis propias preguntas** y elige tu archivo `.json`. Si algo está mal, la app te dice exactamente dónde, por ejemplo: _"Biología, pregunta 12: "correct" debe ser la posición (empezando en 0) de la opción correcta."_ Corrígelo y vuelve a importarlo.
5. Para volver a las preguntas de ejemplo, abre **Mis datos** → **Volver a las preguntas de ejemplo**.

**¿Dónde están mis datos?** Tu banco y tu progreso se quedan **en tu navegador**: no se suben a ningún sitio.

- Tus preguntas y tu progreso se guardan en tu Google Drive, así que borrar los datos del navegador o cambiar de dispositivo no hace perder nada: inicias sesión y vuelven.
- Si más adelante actualizas tu banco, **mantén el mismo `id` en cada pregunta** para conservar su progreso.

### Crear el banco con un asistente de IA

Pega estas instrucciones en un asistente de IA, seguidas de tus preguntas o apuntes, y guarda la respuesta como archivo `.json`:

```text
Convierte las preguntas de abajo en un array JSON con exactamente este formato y responde solo con el JSON:
[
  {
    "id": "id_corto_asignatura",
    "name": "Nombre de la asignatura",
    "questions": [
      {
        "id": "id_corto_asignatura_1",
        "unit": "Unidad 1",
        "category": "Teoría",
        "stem": "Enunciado de la pregunta",
        "options": ["Opción A", "Opción B", "Opción C", "Opción D"],
        "correct": 1,
        "explanation": "Por qué la respuesta correcta es la correcta"
      }
    ]
  }
]
Reglas: "correct" es la posición de la respuesta correcta empezando en 0 (A = 0, B = 1…);
de 2 a 6 opciones por pregunta; los id deben ser únicos y usar solo letras, números, "_", "." o "-".
Si mi material no indica cuál es la respuesta correcta, pregúntamelo en lugar de inventarla.

PREGUNTAS:
(pega aquí tus preguntas o apuntes)
```

Revisa siempre el resultado antes de estudiar con él: una IA puede equivocarse, sobre todo con las respuestas correctas.

## Cuentas y sincronización con Google Drive

- **Sin cuenta** puedes practicar con las preguntas de ejemplo; las respuestas no se guardan.
- **Inicia sesión con Google** para usar tus propias preguntas y guardar tu progreso. Todo se guarda en una **carpeta oculta de la app dentro de tu propio Google Drive** (`appDataFolder`): solo esta app puede verla, no aparece entre tus archivos y no hay ningún otro servidor. En **Mis datos** se muestra el correo de la cuenta, para que sepas con quién has entrado.
- **En otro dispositivo**, inicia sesión con la misma cuenta y aparecen tus preguntas y tu progreso.
- Cada respuesta se sincroniza a los pocos segundos. Sin conexión la app sigue funcionando y sincroniza en el siguiente clic. La sesión de Google dura alrededor de una hora; después, un clic en el botón de sincronizar basta para seguir.
- La fusión se hace pregunta a pregunta: ganan los contadores más altos de aciertos y fallos y el resultado más reciente. Reiniciar el progreso o importar un banco nuevo en un dispositivo también llega a los demás.
- **Cerrar sesión** quita los datos de ese dispositivo; siguen en tu Drive. Ver la [política de privacidad](https://mariacivica.github.io/quiz-trainer/privacy.html).

El inicio de sesión de Google necesita una dirección web real, así que si abres el HTML compilado con doble clic la app guarda solo en ese navegador.

**En un fork**, pon tu propio `GOOGLE_CLIENT_ID` en `src/config.js` (sin él, la app guarda solo en el navegador): crea un proyecto en Google Cloud, activa la API de Google Drive, configura la pantalla de consentimiento de OAuth y crea un cliente OAuth de tipo _Aplicación web_ con tu sitio como origen de JavaScript autorizado. La app solo pide `drive.appdata` y `userinfo.email`, que Google clasifica como no sensibles, así que se puede publicar sin revisión de la app.

## Desarrollo

```bash
npm install
npm run dev      # servidor de desarrollo con recarga en caliente
npm run build    # genera dist/index.html
```

`npm run build` genera **un único `dist/index.html`** con todo dentro (gracias a `vite-plugin-singlefile`), que funciona abriéndolo con doble clic, sin servidor ni conexión. Es el mismo archivo que la CI publica en GitHub Pages.

Para usar tus propias preguntas, mira [Usar tus propias preguntas](#usar-tus-propias-preguntas-sin-programar).

## Tests

La lógica sin interfaz (validación de bancos, repaso espaciado, fusión de progreso y corrección) está en `src/core/` y tiene tests unitarios con [Vitest](https://vitest.dev/). También hay tests del helper de DOM, del almacenamiento (simulando que está lleno o bloqueado), de los diálogos y de las traducciones (los dos idiomas deben tener las mismas claves y variables). Se ejecutan en cada push con GitHub Actions.

```bash
npm test            # ejecuta los tests
npm run coverage    # tests con informe de cobertura
```

## Calidad de código

- **ESLint**: errores y malas prácticas en JavaScript. Además prohíbe `innerHTML` (salvo en `src/dom.js`), `alert`/`confirm`/`prompt` y el uso directo de `localStorage` fuera de `src/storage.js`.
- **Stylelint**: errores de CSS, selectores y propiedades duplicados, notación moderna.
- **Prettier**: formato uniforme de JS, CSS, HTML, Markdown y JSON.
- **Husky + lint-staged**: antes de cada commit se revisan y formatean los archivos modificados.
- **CI/CD** (integración y despliegue continuos): en cada push se ejecutan lint, tests con cobertura y build; si todo pasa en `main`, la demo se publica automáticamente en GitHub Pages.

```bash
npm run lint        # ESLint + Stylelint + comprobación de formato
npm run format      # formatea todo con Prettier
```

## Formato del banco de preguntas

Hay una plantilla en [`examples/bank-template.json`](examples/bank-template.json).

```json
[
  {
    "id": "mi_asignatura",
    "name": "Mi asignatura",
    "questions": [
      {
        "id": "mi_1",
        "unit": "Unidad 1",
        "category": "Teoría",
        "stem": "Enunciado de la pregunta",
        "options": ["Opción A", "Opción B", "Opción C", "Opción D"],
        "correct": 1,
        "explanation": "Por qué la B es la correcta."
      }
    ]
  }
]
```

| Campo                        | Obligatorio | Notas                                                                                              |
| ---------------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| `name`, `questions`          | Sí          | Una entrada por asignatura                                                                         |
| `stem`, `options`, `correct` | Sí          | De 2 a 6 opciones. `correct` es la posición de la correcta, empezando en 0                         |
| `id`                         | No          | Si falta, se genera. Solo letras, números, `_`, `.` y `-`. Mantenerlo estable conserva el progreso |
| `unit`, `category`           | No          | Valor por defecto: `General`. Las unidades se detectan automáticamente                             |
| `explanation`, `reference`   | No          | Se muestran al corregir                                                                            |

> El `.gitignore` excluye los `*.json` para que no se suba por error un banco personal o una copia de progreso.

## Tecnología y decisiones

- **HTML, CSS y JavaScript sin frameworks**, organizado en módulos ES y compilado con **Vite**. El resultado es un único HTML que funciona sin conexión.
- **Estado en `localStorage`**, con claves versionadas (`repasa_progress_v1`, `repasa_bank_v1`, `repasa_lang_v1`).
- **Sincronización _local-first_**: la app siempre trabaja sobre `localStorage` y Google Drive es la copia que viaja entre dispositivos. La fusión es lógica pura y testeada (`src/core/sync.js`); el cliente de Drive usa `fetch` sin SDK (`src/drive.js`) y el token de acceso solo vive en memoria.
- **Capa de traducción propia** (`src/i18n/`): el HTML estático usa atributos `data-i18n` y las vistas llaman a `t()`. Al cambiar de idioma se vuelve a pintar la vista actual sin perder el sitio, incluso a mitad de un test.
- **Diseño documentado** en [`DESIGN.md`](DESIGN.md): tokens de color con su función, tipografía, espaciado y componentes, en tema claro y oscuro.
- **CSS por capas** (`src/styles/`): cada selector se define una sola vez, sin estilos en línea salvo los anchos que dependen de los datos (barras de progreso). La visibilidad se controla con el atributo `hidden`.
- **Seguridad**: el contenido de los bancos importados nunca se inserta como HTML. Las vistas construyen el DOM con un pequeño helper (`h()` en `src/dom.js`) que añade el texto como nodos de texto, y los ids se validan al importar.
- **Eventos por delegación**: sin `onclick` en el HTML. Cada elemento declara su acción con `data-action` y un único listener la resuelve (`src/actions.js`).

```
├── index.html               estructura y vistas
├── src/
│   ├── main.js              punto de entrada: estado inicial, idioma y arranque
│   ├── core/                lógica pura y testeable, sin DOM
│   │   ├── bank.js          validación del banco y unidades
│   │   ├── progress.js      estado por pregunta y fusión de progresos
│   │   ├── scheduler.js     repaso espaciado
│   │   ├── scoring.js       nota con penalización
│   │   ├── sync.js          fusión de los datos de dos dispositivos
│   │   └── utils.js         barajar, formato de tiempo, escapado HTML
│   ├── i18n/                traducciones (es.js, en.js) y t()
│   ├── views/               una vista por archivo (home, setup, quiz, results, bank, stats, nav), el menú de datos y la ayuda
│   ├── state.js             estado compartido de la sesión
│   ├── progress-store.js    progreso en localStorage
│   ├── io.js                importar bancos, volver al banco de ejemplo y reiniciar el progreso
│   ├── auth-state.js        estado de la sesión: sin iniciar, iniciada o solo local
│   ├── sync.js              sincronización con Google Drive (botón, sincronización automática)
│   ├── drive.js             cliente mínimo de Drive para la carpeta oculta de la app
│   ├── google-auth.js       inicio de sesión con Google (Google Identity Services)
│   ├── actions.js           delegación de eventos (data-action)
│   ├── dom.js               helper h() para crear DOM de forma segura
│   ├── feedback.js          avisos (toasts) y diálogos de confirmación
│   ├── storage.js           acceso a localStorage que nunca lanza errores
│   ├── keyboard.js          atajos de teclado
│   ├── config.js            constantes
│   ├── data/demo-bank.js    banco de ejemplo (español e inglés)
│   └── styles/              CSS por capas: tokens, base, layout, components, views, utilities
├── tests/                   tests unitarios (Vitest)
├── examples/                plantilla de banco
├── public/privacy.html      política de privacidad enlazada desde la pantalla de permisos de Google
└── DESIGN.md                sistema de diseño
```

## Próximos pasos

- [x] Tests unitarios de la lógica y CI (integración continua) con GitHub Actions.
- [x] Separar la aplicación en módulos ES y compilar con Vite.
- [x] Sustituir los `onclick` en línea por delegación de eventos y el `innerHTML` por nodos del DOM.
- [x] Avisos y diálogos propios en lugar de `alert`/`confirm`, y errores de guardado visibles.
- [x] CSS sin duplicados, organizado por capas y sin estilos en línea.
- [x] ESLint, Stylelint, Prettier, hook de pre-commit y lint en la CI.
- [x] Despliegue automático de la demo en GitHub Pages.
- [x] Interfaz en español e inglés.
- [x] Guía de inicio, ayuda y descarga de la plantilla de preguntas desde la app.
- [ ] Importar preguntas desde una hoja de cálculo (CSV, valores separados por comas).
- [ ] Convertirla en PWA (aplicación web progresiva) instalable que funcione sin conexión.
- [x] Sincronización opcional entre dispositivos con Google Drive.
- [ ] Backend propio (Spring Boot) para sincronizar con cuentas de usuario.

## Licencia

MIT © María González Bejarano
