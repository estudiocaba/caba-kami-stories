// Publica las stories del día de todos los clientes, solo las aprobadas.
//   node src/stories/publicar.js <carpeta de la rama publico> [--fecha AAAA-MM-DD] [--ahora HH:MM] [--cuenta <cuenta>]
//   --cuenta: solo ese cliente, o varios separados por comas (La Relojera lo usa para Lotería El Pescador,
//   así no adelanta las de otros).
//
// La aprobación la deja La Mensajera: cada tarde, por cada story en «Programado» en Notion para el día
// siguiente, añade su id a stories/<cuenta>/aprobadas.txt en la rama publico. El id es la fecha
// (AAAA-MM-DD) si el cliente tiene una story al día, o AAAA-MM-DD-n si tiene varias (Lotería El Pescador).
// Este script publica las de hoy que estén aprobadas y aún no publicadas, y las anota en
// stories/<cuenta>/publicadas.txt. Sin aprobación no se publica nada.
//
// Hora: si la story lleva "hora" (HH:MM, hora canaria, guardada en stories/<cuenta>/semana-*.json), solo se
// publica desde 30 minutos antes de esa hora y hasta 3 horas después. Fuera de esa franja se espera a la
// siguiente ejecución o, si ya pasó, no se publica y se avisa (para que un aviso de cierre no salga tarde).
// Las stories sin hora se publican en la primera ejecución del día, como siempre.
//
// Credenciales de cada cliente: secretos de GitHub con el nombre que diga su marca.json
// ("instagram": {"secretoToken": "...", "secretoUsuario": "..."}); el workflow los pasa en SECRETOS.

import { readFileSync, appendFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishStory } from '../instagram.js';
import { sendText } from '../telegram.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const opt = k => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const [publico] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const env = process.env;
const secretos = JSON.parse(env.SECRETOS || '{}');
const ZONA = 'Atlantic/Canary';
const hoy = opt('--fecha') ?? new Date().toLocaleDateString('sv', { timeZone: ZONA });
const ahora = opt('--ahora') ?? new Date().toLocaleTimeString('es', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false });
const minutos = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
const ANTES = 30, DESPUES = 180;
const base = env.PUBLIC_BASE_URL;
const lineas = f => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').map(l => l.trim()).filter(Boolean) : []);
const avisar = t => (env.TELEGRAM_BOT_TOKEN ? sendText({ token: env.TELEGRAM_BOT_TOKEN, chatId: env.TELEGRAM_CHAT_ID, text: t }).catch(() => {}) : null);

// Stories de hoy de un cliente: de los resúmenes semana-*.json guardados por stories.yml; si no hay
// ninguno con la fecha de hoy, la story única de siempre (<cuenta>-story-<fecha>.jpg/.mp4).
function storiesDeHoy(dir, cuenta) {
  const resumenes = existsSync(dir) ? readdirSync(dir).filter(f => /^semana-.*\.json$/.test(f)).sort() : [];
  const porId = new Map();
  for (const f of resumenes) {
    for (const h of JSON.parse(readFileSync(path.join(dir, f), 'utf8')).stories ?? []) {
      if (h.fecha === hoy) porId.set(h.id ?? h.fecha, { id: h.id ?? h.fecha, hora: h.hora ?? null, archivo: h.archivo });
    }
  }
  if (!porId.size) {
    const jpg = `${cuenta}-story-${hoy}.jpg`, mp4 = `${cuenta}-story-${hoy}.mp4`;
    porId.set(hoy, { id: hoy, hora: null, archivo: existsSync(path.join(dir, mp4)) ? mp4 : jpg });
  }
  return [...porId.values()].sort((a, b) => (a.hora ?? '00:00').localeCompare(b.hora ?? '00:00') || a.id.localeCompare(b.id, 'es', { numeric: true }));
}

const soloCuenta = opt('--cuenta');
const clientes = readdirSync(path.join(RAIZ, 'clientes'), { withFileTypes: true }).filter(d => d.isDirectory()
  && existsSync(path.join(RAIZ, 'clientes', d.name, 'marca.json'))).map(d => d.name)
  .filter(c => !soloCuenta || soloCuenta.split(',').map(x => x.trim()).includes(c));

console.log(`Hoy ${hoy}, ${ahora} (hora canaria)`);
for (const cuenta of clientes) {
  const marca = JSON.parse(readFileSync(path.join(RAIZ, 'clientes', cuenta, 'marca.json'), 'utf8'));
  if (!marca.stories?.activo) continue;
  const dir = path.join(publico, 'stories', cuenta);
  const aprobadas = lineas(path.join(dir, 'aprobadas.txt'));
  const publicadas = lineas(path.join(dir, 'publicadas.txt'));
  const token = secretos[marca.instagram?.secretoToken ?? ''];
  const igUserId = secretos[marca.instagram?.secretoUsuario ?? ''];
  for (const s of storiesDeHoy(dir, cuenta)) {
    const nombre = `${marca.nombre} (${s.id}${s.hora ? `, ${s.hora}` : ''})`;
    if (!aprobadas.includes(s.id)) { console.log(`${cuenta}: ${s.id} no está aprobada.`); continue; }
    if (publicadas.includes(s.id)) { console.log(`${cuenta}: ${s.id} ya publicada.`); continue; }
    if (s.hora) {
      const dif = minutos(ahora) - minutos(s.hora);
      if (dif < -ANTES) { console.log(`${cuenta}: ${s.id} es para las ${s.hora}, todavía no.`); continue; }
      if (dif > DESPUES) {
        console.log(`${cuenta}: ${s.id} era para las ${s.hora}; ya es tarde, no se publica.`);
        if (!lineas(path.join(dir, 'tarde.txt')).includes(s.id)) {
          appendFileSync(path.join(dir, 'tarde.txt'), `${s.id}\n`);
          await avisar(`⚠️ Story de ${nombre}: no se publicó a su hora y ya es tarde (${ahora}). Si aún sirve, súbela a mano.`);
        }
        continue;
      }
    }
    if (!existsSync(path.join(dir, s.archivo))) { await avisar(`⚠️ Story de ${nombre}: está aprobada pero no encuentro el archivo.`); continue; }
    if (!token || !igUserId) { console.log(`${cuenta}: faltan los secretos de Instagram.`); await avisar(`⚠️ Story de ${nombre}: faltan los secretos de Instagram, no se publicó.`); break; }
    try {
      const url = `${base}/stories/${cuenta}/${s.archivo}`;
      const id = await publishStory({ token, igUserId, ...(s.archivo.endsWith('.mp4') ? { videoUrl: url } : { imageUrl: url }) });
      appendFileSync(path.join(dir, 'publicadas.txt'), `${s.id}\n`);
      console.log(`${cuenta}: story publicada ${s.id} (${id}).`);
      await avisar(`✅ Story de ${nombre} publicada.`);
    } catch (e) {
      console.log(`${cuenta}: ${s.id}: ${e.message}`);
      await avisar(`❌ Story de ${nombre}: ${e.message}`);
    }
  }
}
