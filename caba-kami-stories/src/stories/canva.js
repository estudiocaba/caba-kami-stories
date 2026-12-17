// Prepara para publicar las stories de un cliente que se diseñan en Canva (marca.json: "stories.origen": "canva").
//   node src/stories/canva.js <cuenta> <calendario> <carpeta con las páginas exportadas>
//
// <calendario> es clientes/<cuenta>/canva/<nombre>.json:
//   {"diseno": "DAH...", "stories": [{"pagina": 1, "fecha": "AAAA-MM-DD", "hora": "09:30", "tema": "..."}, ...]}
//   Una página puede salir varios días (repite la página con otra fecha). Si un día tiene varias stories,
//   cada una lleva "hora" y su id es AAAA-MM-DD-n (n por orden de hora); si tiene una, el id es la fecha.
//   Ese id es el que La Mensajera anota en aprobadas.txt cuando la fila de Notion está en «Programado».
// <carpeta>: las páginas exportadas de Canva en JPG (Instagram no acepta PNG en stories). Cada archivo
//   lleva el número de página en el nombre (1.jpg, pagina-01.jpg, story-1.jpg...): se usa el último número.
//
// Deja en out/stories/<cuenta>/ un JPG por story (<cuenta>-story-<id>.jpg) y semana.json con el mismo formato
// que src/stories/index.js, así que el paso «Guardar en la rama publico» y publicar.js no cambian.

import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [cuenta, calendario, carpeta] = process.argv.slice(2);
if (!cuenta || !calendario || !carpeta) {
  console.error('Uso: node src/stories/canva.js <cuenta> <calendario.json> <carpeta con las páginas en JPG>');
  process.exit(1);
}

const marca = JSON.parse(readFileSync(path.join(RAIZ, 'clientes', cuenta, 'marca.json'), 'utf8'));
if (marca.stories?.origen !== 'canva') {
  console.error(`${cuenta}: su marca.json no tiene "stories.origen": "canva".`);
  process.exit(1);
}
const cal = JSON.parse(readFileSync(path.resolve(calendario), 'utf8'));

const paginas = new Map();
for (const f of readdirSync(carpeta)) {
  if (!/\.jpe?g$/i.test(f)) continue;
  const n = f.match(/(\d+)(?!.*\d)/)?.[1];
  if (n) paginas.set(Number(n), path.join(carpeta, f));
}

const errores = [];
const porDia = new Map();
for (const s of cal.stories) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.fecha)) errores.push(`Fecha mal escrita: ${JSON.stringify(s)}`);
  if (!paginas.has(s.pagina)) errores.push(`Falta la página ${s.pagina} (${s.fecha}) en ${carpeta}`);
  if (!porDia.has(s.fecha)) porDia.set(s.fecha, []);
  porDia.get(s.fecha).push(s);
}
for (const [fecha, lista] of porDia) {
  if (lista.length > 1 && lista.some(s => !/^\d{2}:\d{2}$/.test(s.hora ?? ''))) {
    errores.push(`${fecha} tiene ${lista.length} stories: cada una necesita "hora" (HH:MM).`);
  }
}
if (errores.length) { console.error(errores.join('\n')); process.exit(1); }

const OUT = path.join(RAIZ, 'out', 'stories', cuenta);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const hechas = [];
for (const [fecha, lista] of [...porDia].sort(([a], [b]) => a.localeCompare(b))) {
  const orden = [...lista].sort((a, b) => (a.hora ?? '').localeCompare(b.hora ?? ''));
  orden.forEach((s, i) => {
    const id = orden.length > 1 ? `${fecha}-${i + 1}` : fecha;
    const archivo = `${cuenta}-story-${id}.jpg`;
    copyFileSync(paginas.get(s.pagina), path.join(OUT, archivo));
    // La hora solo se guarda en los días con varias: así la única del día sale en la primera ejecución.
    hechas.push({ fecha, id, hora: orden.length > 1 ? s.hora : null, plantilla: 'canva', pagina: s.pagina, tema: s.tema ?? null, archivo });
  });
}

const semana = `canva-${path.basename(calendario, '.json')}`;
writeFileSync(path.join(OUT, 'semana.json'), JSON.stringify({ cuenta, semana, diseno: cal.diseno ?? null, stories: hechas }, null, 2));
console.log(`${cuenta}: ${hechas.length} stories listas en out/stories/${cuenta}/ (semana-${semana}.json al guardarlas).`);
for (const h of hechas) console.log(`  ${h.id}${h.hora ? ` ${h.hora}` : ''}  página ${h.pagina}  ${h.tema ?? ''}`);
