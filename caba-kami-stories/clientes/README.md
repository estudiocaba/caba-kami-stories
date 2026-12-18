# Clientes del Aquelarre: stories diarias

Cada cliente tiene su carpeta `clientes/<cuenta>/` (el nombre de la cuenta igual que en Notion, en minúsculas):

```
clientes/<cuenta>/
  marca.json              colores, fuentes, logo y conexión con Instagram
  logo.png                opcional
  fotos/                  fotos del cliente para las plantillas con foto
  stories/<lunes>.json    la semana de stories (la escribe La Escriba)
  carruseles/<fecha>-<slug>.json   carruseles del cliente
```

## Stories diseñadas en Canva

Si el cliente quiere retocar sus stories a mano (Estética Dental SM), su `marca.json` lleva `"stories": {"origen": "canva", "canva": "<id del diseño>"}` y `stories.yml` no genera nada para él.

1. Las stories se diseñan en un único diseño de Canva (una página por story).
2. `clientes/<cuenta>/canva/<nombre>.json` dice qué página sale cada día: `{"pagina", "fecha", "hora"?, "tema"}`. Una página puede repetirse en varias fechas. Si un día tiene dos stories, las dos llevan `hora` y sus ids son `AAAA-MM-DD-1` y `-2`; si tiene una, el id es la fecha (es lo que La Mensajera anota en `aprobadas.txt`).
3. Cuando Camila da el diseño por bueno, se exportan las páginas en JPG desde Canva a una carpeta (cada archivo con su número de página en el nombre) y se ejecuta `node src/stories/canva.js <cuenta> clientes/<cuenta>/canva/<nombre>.json <carpeta>`.
4. Lo que deja en `out/stories/<cuenta>/` se copia a la rama `publico` en `stories/<cuenta>/`, con `semana.json` renombrado a `semana-<semana>.json` (igual que el paso «Guardar en la rama publico» de `stories.yml`).
5. Desde ahí, todo sigue igual: Programado en Notion → La Mensajera → `publicar-stories.yml`.

Las stories con `hora` solo salen desde 30 minutos antes hasta 3 horas después: una a las 17:00 necesita una pasada de `publicar-stories.yml` por la tarde, hacia las 16:57, con `cuenta` = esa cuenta (o varias separadas por comas). Lotería El Pescador ya no usa esta pasada: sus stories del plan se publican desde estudiocaba/botes-el-pescador.

## marca.json

| Campo | Qué es |
| --- | --- |
| `nombre`, `handle` | Salen en el pie de cada story. |
| `colores` | `fondo`, `texto`, `acento` (etiquetas, cifras y palabras con `*asteriscos*`), `suave` y `linea`. |
| `fuentes` | `titulo` y `texto`: cualquier fuente de Google Fonts por su nombre. |
| `pesoTitulo`, `esquinas` | Grosor del titular (400–700) y redondeo de cajas y fotos en px (0 = rectas). |
| `logo` | Ruta dentro de la carpeta (`logo.png`) o `null` para escribir el nombre. |
| `plantillas` | Lista de plantillas que el cliente permite (si falta, todas). Si la semana usa otra, no se genera nada. |
| `prohibido` | Lo que nunca se publica de este cliente, en frases cortas (lo lee La Escriba). |
| `reglas` | `evitar` (palabras prohibidas y su alternativa, p. ej. `{"pelo": "cabello"}`), `sinPrecios`, `sinHorarios`, `peninsular: false`. Se revisan antes de generar: si algo no cumple, no se genera y se dice por qué. |
| `cta` | Llamada a la acción fija del cliente (sale en el cierre de los carruseles). |
| `musica` | Pistas propias para las stories en video (`brillo`, `seda`, `verano`, de `musica/luminosa.py`). |
| `stories` | `activo: true` para que se publiquen solas cada mañana (si están aprobadas); `video: true` y `duracion` (segundos) para stories en video con animación, transición y música. |
| `instagram` | Nombres de los secretos de GitHub con el token y el id de la cuenta: `{"secretoToken": "IG_TOKEN_<CUENTA>", "secretoUsuario": "IG_USER_<CUENTA>"}`. Nunca el token en sí. Además, añade esos dos secretos a la lista `SECRETOS` de `publicar-stories.yml`, `publicar-carrusel-cliente.yml`, `comprobar-instagram-cliente.yml` y `estado-ig.yml` (cada workflow recibe solo las claves de los clientes, nunca las de @caba.kami). |

## Plantillas

Cada story de la semana es `{"fecha": "AAAA-MM-DD", "plantilla": "...", ...campos}`. En los textos, `*palabra*` sale con el color de acento.

| Plantilla | Campos | Para |
| --- | --- | --- |
| `frase` | `etiqueta`, `texto`, `firma` | Consejo, frase, idea del día |
| `dato` | `etiqueta`, `cifra`, `unidad`, `texto`, `fuente` | Un número con su fuente |
| `pregunta` | `etiqueta`, `pregunta`, `opciones` (2–4), `pie` | Conversación (se responde por mensaje: la API no pone encuestas) |
| `promo` | `etiqueta`, `titulo`, `precio`, `detalle`, `cta`, `valido` | Ofertas y lanzamientos |
| `foto` | `foto`, `etiqueta`, `texto` | Trabajo real, equipo, local |
| `antesdespues` | `antes`, `despues`, `etiqueta`, `texto` | Peluquería, estética, reformas |
| `agenda` | `etiqueta`, `titulo`, `items` (`[{hora, texto}]`), `pie` | Huecos libres, horario, programa de un evento |
| `cuentaatras` | `etiqueta`, `hasta` (fecha) o `dias`, `texto` | Eventos, fiestas, lanzamientos |

Las fotos pueden ser una ruta dentro de la carpeta del cliente (`fotos/x.jpg`) o una URL.

## Carruseles de clientes

`clientes/<cuenta>/carruseles/<fecha>-<slug>.json`: `{"fecha", "pieza", "diapositivas": [...], "copy", "hashtags", "fuentes", "alt"}`. En `hashtags`, como máximo 5, ordenados por importancia (ver «Hashtags y SEO» en `VOZ.md`); el código publica solo los 5 primeros.

| Tipo | Campos | Para |
| --- | --- | --- |
| `portada` | `etiqueta`, `titulo`, `bajada`, `foto` | Primera diapositiva |
| `color` | `numero`, `nombre`, `tonos` (lista de colores #hex), `texto`, `fuente` | Tendencias de color (muestra de color) |
| `punto` | `numero`, `titulo`, `texto`, `foto`, `fuente` | Un corte, un peinado, un tip |
| `lista` | `titulo`, `items` | Pasos o resumen |
| `cierre` | `titulo`, `texto` | Última diapositiva, con la llamada a la acción de la marca |

Generar: `node src/clientes/carrusel.js <cuenta> <ficha>` o el workflow **Carrusel de cliente (generar)** (`carrusel-cliente.yml`, admite un prefijo como `2026-12` para todo el mes). Publicar: **Carrusel de cliente (publicar)**, solo desde La Mensajera.

## Varias stories al día (Lotería El Pescador)

Una story puede llevar `"n"` (orden del día: 1, 2…) y `"hora"` (HH:MM, hora canaria, cuándo se publica). Su id es `AAAA-MM-DD-n` y el archivo `<cuenta>-story-AAAA-MM-DD-n.jpg`. La Mensajera aprueba por id (la Pieza de Notion empieza por «Story AAAA-MM-DD-n»). `publicar-stories.yml` publica cada una desde 30 min antes hasta 3 h después de su hora; si se pasa, no la publica y avisa. Las del estilo `loteria` usan las plantillas de `src/clientes/loteria-stories.js` (`hoy`, `aviso`, `cuenta`, `semana`, `como`, `mensaje`). Las stories de bote de esta cuenta las publica aparte el repositorio botes-el-pescador.

## Cómo fluye

1. **Lunes, La Escriba** escribe `stories/<lunes>.json` con las 7 stories, lanza **Stories de clientes (generar)** (`stories.yml`) y crea en el calendario de Notion una fila por día con Formato = Story y Estado = «Para revisar». Las imágenes llegan a Telegram.
2. **Camila** marca como «Programado» las que aprueba.
3. **Cada tarde, La Mensajera** anota en la rama `publico` (`stories/<cuenta>/aprobadas.txt`) las stories aprobadas del día siguiente.
4. **Cada mañana a las 09:23, La Campanera lanza Stories de clientes (publicar)** (`publicar-stories.yml`), que publica la del día de cada cliente con `stories.activo`, solo si está aprobada, y la anota en `publicadas.txt`.

Probar en local: `node src/stories/index.js ejemplo-salon --sin-telegram` (deja las imágenes en `out/stories/ejemplo-salon/`).

`ejemplo-salon` es un cliente inventado para enseñar las plantillas: no se publica nunca.

## Estilo «loteria» (Lotería El Pescador)

`marca.estilo = "loteria"`: rojo #C00102 y blanco, Montserrat. Plantillas en `src/clientes/loteria.js`:

- `sorteo` — post de una imagen del sorteo extraordinario: `fondo` (foto del lugar), `decimo` (el décimo, sin el nombre de otra administración) y `"delante": "auto"` para recortar el sujeto del fondo y ponerlo por delante del décimo. Con `"sinFondo": ["decimo"]` se le quita el fondo al décimo.
- `portada` — portada de carrusel con la trabajadora (`persona`, con `"sinFondo": ["persona"]` si la foto tiene fondo).
- `info` — diapositiva interior roja con puntos (`**negrita**`, `_normal_`) y una píldora blanca `destacado`.
- `cierre` — WhatsApp y APP oficial.

Los logos oficiales (Loterías y Apuestas del Estado, Lotería Nacional, Euromillones…) no se dibujan: van como archivos en `clientes/loteria-el-pescador/logos/` y se nombran en la ficha con `logoJuego`. Un post de una sola diapositiva se publica como imagen suelta.
