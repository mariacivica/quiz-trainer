# DESIGN.md — Repasa

Dirección: **colorido y cercano**, como una app de aprendizaje, pero con identidad propia: crema cálido, verde azulado como color de acción, amarillo para destacar y botones "pulsables" con relieve. No se basa en ejemplos de webs reales (no había UXKIN conectado); está decidido a partir del propio proyecto y de las reglas de diseño.

## Color

| Token | Claro | Oscuro | Rol |
|---|---|---|---|
| `--bg` | `#FFF8EE` | `#17141F` | Fondo de página (crema cálido) |
| `--surface` | `#FFFFFF` | `#221E2C` | Tarjetas, preguntas |
| `--surface-2` | `#FFF2E0` | `#2B2638` | Opciones, chips, campos |
| `--border` | `#EEDFC9` | `#3A3449` | Bordes de 2px |
| `--text` | `#2B2733` | `#F5F1EA` | Texto principal |
| `--text-muted` | `#6F6878` | `#B3ABBE` | Texto secundario |
| `--primary` | `#0B8676` | `#2CC9B2` | Botones principales, enlaces, selección |
| `--primary-deep` | `#066557` | `#1A9A87` | "Suelo" del botón (relieve) |
| `--accent` (sol) | `#FFC23D` | `#FFC23D` | Racha, dudas marcadas, destacados |
| `--success` | `#2E9E2B` | `#58D455` | Acierto |
| `--danger` | `#D63B43` | `#FF6B72` | Fallo |
| `--warning` | `#B86E00` | `#FFB648` | Avisos, pendientes de repaso |

Asignaturas (se asignan en orden y se repiten): coral `#FF6B57`, cielo `#2E9CEB`, sol `#F0A21A`, frambuesa `#E2457A`.
Contraste: texto sobre fondo ≥ 4,5:1; texto blanco sobre `--primary` ≈ 4,7:1.

## Tipografía

- Familia: **Nunito** (redondeada y cercana), con `ui-rounded`/`system-ui` de respaldo si no hay internet.
- Escala: 12 · 14 · 16 (cuerpo) · 18 (enunciado) · 22 · 28 · 36 px.
- Pesos: 600 cuerpo y botones secundarios, 800 títulos y botones principales, 900 cifras grandes.

## Espaciado y forma

- Escala de 4px: 4 · 8 · 12 · 16 · 24 · 32 · 48. Ancho de contenido: 1120px.
- Radios: 12px (controles), 20px (tarjetas), 999px (pastillas).
- Profundidad: sin sombras difusas; relieve sólido `0 4px 0` en botones y tarjetas interactivas, que baja al pulsar.

## Componentes

- **Botón principal**: fondo `--primary`, texto blanco 800, relieve `--primary-deep`; hover sube 1px, pulsado baja el relieve; foco con anillo amarillo.
- **Botón secundario**: blanco, borde 2px, relieve `--border`.
- **Opción de respuesta**: tarjeta con borde 2px y letra en "tecla"; al acertar, verde con relieve verde; al fallar, rojo.
- **Tarjeta de asignatura**: franja superior del color de la asignatura e icono en un cuadro de ese color.
- **Pastillas** (badges): fondo suave del color de su rol, texto 700.

## Iconos

Un único set de iconos de línea en SVG (trazo 2px, estilo Lucide) para las asignaturas. Sin emojis en la interfaz.
