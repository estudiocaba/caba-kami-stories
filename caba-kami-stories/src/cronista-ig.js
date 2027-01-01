// TEMPORAL (La Cronista): estadísticas de @caba.kami del mes anterior para el informe mensual.
// Solo LEE. El repositorio es público, así que el resultado sale cifrado con una clave pública de un
// solo uso (cronista-clave-publica.pem); en el log solo queda texto ilegible y si hubo error o no.
// Se borra (rama, workflow y ejecución) en cuanto La Cronista recoge el resultado.

import { readFileSync } from 'node:fs';
import crypto from 'node:crypto';
import { graph, findIgUserId } from './instagram.js';

const config = JSON.parse(readFileSync(new URL('../config.json', import.meta.url)));
const pub = readFileSync(new URL('./cronista-clave-publica.pem', import.meta.url), 'utf8');
const token = process.env.INSTAGRAM_ACCESS_TOKEN;
const V = '/v23.0';

const DESDE = '2026-12-01T00:00:00Z';
const HASTA = '2027-01-01T00:00:00Z';
const ts = s => Math.floor(Date.parse(s) / 1000);
const limpio = e => String(e?.message ?? e).replace(/access_token=[^&\s]+/g, 'access_token=***');

function cifrar(obj) {
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  const ek = crypto.publicEncrypt({ key: pub, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  return [ek, iv, c.getAuthTag(), data].map(b => b.toString('base64')).join('.');
}

async function intenta(fn) { try { return { ok: true, v: await fn() }; } catch (e) { return { ok: false, error: limpio(e) }; } }

async function cuenta(id) {
  const out = {};
  out.perfil = await intenta(() => graph('GET', `${V}/${id}`, { fields: 'username,followers_count,follows_count,media_count' }, token));
  // Ventanas de 15-16 días (Meta limita since/until a 30 días).
  const ventanas = [['2026-12-01T00:00:00Z', '2026-12-16T00:00:00Z'], ['2026-12-16T00:00:00Z', HASTA]];
  const metricas = ['reach', 'views', 'accounts_engaged', 'total_interactions', 'likes', 'comments', 'shares', 'saves', 'profile_views', 'follows_and_unfollows'];
  out.ventanas = [];
  for (const [a, b] of ventanas) {
    const v = { desde: a, hasta: b, metricas: {} };
    for (const m of metricas) {
      const params = { metric: m, period: 'day', metric_type: 'total_value', since: String(ts(a)), until: String(ts(b)) };
      if (m === 'follows_and_unfollows') params.breakdown = 'follow_type';
      v.metricas[m] = await intenta(async () => (await graph('GET', `${V}/${id}/insights`, params, token)).data?.[0]?.total_value ?? null);
    }
    out.ventanas.push(v);
  }
  // Seguidores nuevos por día (Meta solo da los últimos 30 días).
  out.seguidoresDia = await intenta(async () => {
    const r = await graph('GET', `${V}/${id}/insights`, { metric: 'follower_count', period: 'day', since: String(ts('2026-12-02T00:00:00Z')), until: String(ts(HASTA)) }, token);
    return (r.data?.[0]?.values ?? []).map(x => [x.end_time, x.value]);
  });
  return out;
}

async function publicaciones(id) {
  const lista = [];
  let after = null;
  for (let i = 0; i < 6; i++) {
    const p = { fields: 'id,caption,media_type,media_product_type,timestamp,like_count,comments_count,permalink', limit: '50', since: String(ts(DESDE)), until: String(ts(HASTA)) };
    if (after) p.after = after;
    const r = await graph('GET', `${V}/${id}/media`, p, token);
    lista.push(...(r.data ?? []));
    after = r.paging?.cursors?.after;
    if (!r.paging?.next) break;
  }
  const mes = lista.filter(m => m.timestamp >= DESDE && m.timestamp < HASTA);
  const res = [];
  for (const m of mes) {
    const base = { tipo: m.media_product_type === 'REELS' ? 'Reel' : m.media_type, fecha: m.timestamp, texto: String(m.caption ?? '').split('\n')[0].slice(0, 90), likes: m.like_count ?? null, comentarios: m.comments_count ?? null, url: m.permalink, insights: {} };
    const met = m.media_product_type === 'REELS'
      ? ['reach', 'views', 'saved', 'shares', 'total_interactions', 'ig_reels_avg_watch_time', 'follows']
      : ['reach', 'views', 'saved', 'shares', 'total_interactions', 'follows', 'profile_visits'];
    for (const k of met) {
      const r = await intenta(async () => (await graph('GET', `${V}/${m.id}/insights`, { metric: k }, token)).data?.[0]?.values?.[0]?.value ?? null);
      base.insights[k] = r.ok ? r.v : { error: r.error };
    }
    res.push(base);
  }
  return res;
}

async function main() {
  const out = { generado: new Date().toISOString() };
  if (!token) { console.log('CRONISTA_ESTADO sin-token'); return; }
  let id;
  try { id = await findIgUserId(token, config.handle); }
  catch (e) { console.log('CRONISTA_ESTADO error-cuenta ' + limpio(e).slice(0, 200)); return; }
  // Segunda pasada: ¿siguen existiendo las 3 piezas publicadas que no salen en el listado del mes?
  out.faltan = {};
  for (const m of ['18325503181304272', '17975212590193481', '18132289261803174']) {
    out.faltan[m] = await intenta(() => graph('GET', `${V}/${m}`, { fields: 'id,timestamp,permalink,like_count,comments_count,media_type' }, token));
  }
  out.listado = await intenta(async () => (await graph('GET', `${V}/${id}/media`, { fields: 'id,timestamp', limit: '60' }, token)).data?.map(x => [x.id, x.timestamp]));
  console.log('CRONISTA_ESTADO ok');
  console.log('CRONISTA_CIFRADO ' + cifrar(out));
}

main().catch(e => { console.log('CRONISTA_ESTADO error ' + limpio(e).slice(0, 200)); });
