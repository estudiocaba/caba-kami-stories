// Estado del día en Instagram para la app del Aquelarre. Solo LEE, no publica nada.
//   node src/estado-ig.js caba.kami   → usa INSTAGRAM_ACCESS_TOKEN (solo la cuenta propia)
//   node src/estado-ig.js clientes    → usa SECRETOS (solo las claves de los clientes)
// Cada cuenta sale en una línea «ESTADO_IG {json}». El repositorio es público, así que aquí solo van
// datos que ya se ven en el perfil (seguidores, publicaciones, «me gusta», número de comentarios e
// historias activas). Nada de alcance ni otras estadísticas privadas, ni textos ni nombres de quien comenta.

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { graph, findIgUserId } from './instagram.js';
import { RAIZ } from './clientes/marca.js';

const TZ = 'Atlantic/Canary';
const dia = d => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });
const hora = d => new Date(d).toLocaleTimeString('es-ES', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const HOY = dia(Date.now());
const HACE7 = Date.now() - 7 * 86400e3;
const corto = (s, n = 70) => { const t = String(s ?? '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const TIPO = m => m.media_product_type === 'REELS' ? 'Reel' : m.media_type === 'CAROUSEL_ALBUM' ? 'Carrusel' : m.media_type === 'VIDEO' ? 'Video' : 'Foto';
const motivo = e => /código 190|OAuthException|token/i.test(e.message) ? 'El token de Instagram no es válido o caducó.'
  : /blocked|bloque/i.test(e.message) ? 'Meta tiene bloqueado el acceso a la API.' : 'Instagram no respondió bien.';

async function estado(cuenta, token, id) {
  const base = { cuenta, t: new Date().toISOString(), ok: true };
  const yo = await graph('GET', `/${id}`, { fields: 'username,followers_count,media_count' }, token);
  const [hist, media] = await Promise.all([
    graph('GET', `/${id}/stories`, { fields: 'id,media_type,timestamp' }, token).then(r => r.data ?? []).catch(() => null),
    graph('GET', `/${id}/media`, { fields: 'id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink', limit: '15' }, token).then(r => r.data ?? []),
  ]);
  const semana = media.filter(m => Date.parse(m.timestamp) >= HACE7);
  // Comentarios de hoy (solo se cuentan) en las publicaciones de la última semana.
  let comentariosHoy = 0, comentariosOk = true;
  for (const m of semana.slice(0, 8)) {
    try {
      const r = await graph('GET', `/${m.id}/comments`, { fields: 'timestamp', limit: '50' }, token);
      comentariosHoy += (r.data ?? []).filter(c => dia(c.timestamp) === HOY).length;
    } catch { comentariosOk = false; break; }
  }
  const pieza = m => ({ tipo: TIPO(m), dia: dia(m.timestamp), hora: hora(m.timestamp), texto: corto(m.caption), likes: m.like_count ?? null, comentarios: m.comments_count ?? 0, url: m.permalink });
  return {
    ...base,
    usuario: yo.username, seguidores: yo.followers_count ?? null, publicaciones: yo.media_count ?? null,
    historias: hist === null ? null : { activas: hist.length, hoy: hist.filter(h => dia(h.timestamp) === HOY).length, ultima: hist.length ? hora(hist.map(h => h.timestamp).sort().at(-1)) : null },
    hoy: media.filter(m => dia(m.timestamp) === HOY).map(pieza),
    ultimas: media.slice(0, 6).map(pieza),
    comentariosHoy: comentariosOk ? comentariosHoy : null,
    semana: { posts: semana.length, likes: semana.reduce((a, m) => a + (m.like_count ?? 0), 0), comentarios: semana.reduce((a, m) => a + (m.comments_count ?? 0), 0) },
  };
}

const salida = o => console.log('ESTADO_IG ' + JSON.stringify(o));

async function cabaKami() {
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) return salida({ cuenta: 'caba.kami', ok: false, motivo: 'Falta la clave de Instagram.' });
  const config = JSON.parse(readFileSync(path.join(RAIZ, 'config.json'), 'utf8'));
  try { salida(await estado('caba.kami', token, await findIgUserId(token, config.handle))); }
  catch (e) { salida({ cuenta: 'caba.kami', ok: false, motivo: motivo(e) }); }
}

async function clientes() {
  const secretos = JSON.parse(process.env.SECRETOS || '{}');
  const dirs = readdirSync(path.join(RAIZ, 'clientes'), { withFileTypes: true })
    .filter(d => d.isDirectory() && !['caba.kami', 'ejemplo-salon'].includes(d.name) && existsSync(path.join(RAIZ, 'clientes', d.name, 'marca.json')));
  for (const { name: cuenta } of dirs) {
    const marca = JSON.parse(readFileSync(path.join(RAIZ, 'clientes', cuenta, 'marca.json'), 'utf8'));
    const token = secretos[marca.instagram?.secretoToken ?? ''], id = secretos[marca.instagram?.secretoUsuario ?? ''];
    if (!token || !id) { salida({ cuenta, ok: false, motivo: 'Todavía no tiene conectado Instagram.' }); continue; }
    try { salida(await estado(cuenta, token, id)); }
    catch (e) { salida({ cuenta, ok: false, motivo: motivo(e) }); }
  }
}

const modo = process.argv[2];
if (modo === 'caba.kami') await cabaKami();
else if (modo === 'clientes') await clientes();
else { console.error('Uso: node src/estado-ig.js caba.kami | clientes'); process.exit(1); }
