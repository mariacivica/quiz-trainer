# Repasa · simulador de tests con repaso espaciado

![CI](https://github.com/TU-USUARIO/simulador-tests/actions/workflows/ci.yml/badge.svg)

Aplicación web para preparar exámenes tipo test. Funciona en el navegador, sin dependencias, sin servidor y sin cuenta.

Nació para preparar los exámenes parciales de mi máster: necesitaba algo más útil que un PDF de preguntas, con simulacros cronometrados y un sistema que me devolviera lo que más fallaba. Este repositorio incluye solo un **banco de ejemplo con contenido propio**. Cada persona importa su banco en JSON y este se queda en su navegador.

![Captura de la portada](docs/captura-portada.png)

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
- **Progreso guardado** en `localStorage` (el almacenamiento local del navegador), con exportación e importación en JSON. Al importar, el progreso se fusiona sin perder datos.
- **Accesibilidad y uso**: atajos de teclado, modo oscuro, diseño adaptado a móvil y foco visible.

## Uso

1. Clona el repositorio y abre `index.html` en el navegador. También se puede publicar tal cual en GitHub Pages.
2. Prueba el banco de ejemplo o pulsa **Importar banco** para cargar el tuyo.

## Tests

La lógica sin interfaz (validación de bancos, repaso espaciado, fusión de progreso y corrección) está en `core.js` y tiene tests unitarios con [Vitest](https://vitest.dev/): 47 tests y 100 % de líneas cubiertas. Se ejecutan en cada push con GitHub Actions.

```bash
npm install
npm test            # ejecuta los tests
npm run coverage    # tests con informe de cobertura
```

## Formato del banco de preguntas

Hay una plantilla en [`examples/banco-plantilla.json`](examples/banco-plantilla.json).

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

| Campo | Obligatorio | Notas |
|---|---|---|
| `name`, `questions` | Sí | Una entrada por asignatura |
| `stem`, `options`, `correct` | Sí | De 2 a 6 opciones. `correct` es la posición de la correcta, empezando en 0 |
| `id` | No | Si falta, se genera. Solo letras, números, `_`, `.` y `-`. Mantenerlo estable conserva el progreso |
| `unit`, `category` | No | Valor por defecto: `General`. Las unidades se detectan automáticamente |
| `explanation`, `reference` | No | Se muestran al corregir |

> El `.gitignore` excluye los `*.json` para que no se suba por error un banco personal o una copia de progreso.

## Tecnología y decisiones

- **HTML, CSS y JavaScript sin frameworks ni compilación.** Es una herramienta pequeña que debía funcionar abriendo un archivo, incluso sin conexión.
- **Estado en `localStorage`**, con claves versionadas (`repasa_progress_v1`, `repasa_bank_v1`).
- **Diseño documentado** en [`DESIGN.md`](DESIGN.md): tokens de color con su función, tipografía, espaciado y componentes, en tema claro y oscuro.
- **Seguridad básica**: los textos de bancos importados se escapan antes de insertarse en el HTML y los ids se validan.

```
├── index.html          estructura y vistas
├── styles.css          estilos (tokens en DESIGN.md)
├── core.js             lógica pura y testeable (banco, repaso espaciado, progreso, nota)
├── app.js              estado, almacenamiento y vistas
├── tests/              tests unitarios (Vitest)
├── data/demo-bank.js   banco de ejemplo
├── examples/           plantilla de banco
└── DESIGN.md           sistema de diseño
```

## Próximos pasos

- [x] Tests unitarios de la lógica y CI (integración continua) con GitHub Actions.
- [ ] Separar `app.js` en módulos ES (banco, progreso, vistas).
- [ ] Sustituir los `onclick` en línea por `addEventListener` y plantillas seguras.
- [ ] Convertirla en PWA (aplicación web progresiva) instalable que funcione sin conexión.
- [ ] Sincronización opcional entre dispositivos con un backend ligero.

## Licencia

MIT © María González Bejarano
