// Stories del estilo «loteria» (Lotería El Pescador): 1080×1920, rojo #C00102 y blanco, Montserrat.
// Siguen los posts de Camila en Canva («¿Qué jugamos?», franja blanca de WhatsApp, logo blanco sin fondo).
// Todas llevan abajo «Juega por WhatsApp…», «Arguineguín · Gran Canaria» y «+18 · Juega con responsabilidad».
//
// Plantillas (campo "plantilla" de cada story de la semana):
//   hoy        {dia: "Hoy jueves", juegos: ["La Primitiva", …]}                    ¿Qué jugamos hoy?
//   aviso      {juego, horaCierre: "19:30", nota?: "hora canaria", foto?}            último aviso: a qué hora cierra
// Además, cada story lleva "fecha", "n" (orden del día) y "hora" (cuándo se publica, HH:MM hora canaria).
//   cuenta     {etiqueta?, arriba: "Faltan", numero: 6, unidad: "días",              cuenta atrás a un extraordinario
//               linea1: "Lotería de Navidad", linea2: "Martes 22 de diciembre", foto?}
//              o, en vez de arriba/numero/unidad, {titulo: ["Mañana", "es el día"]}
//   semana     {titulo?, filas: [{dia: "Lun 21", juegos: "…", destacado?: true}], nota?}   la semana en juego (lunes)
//   como       {titulo: ["¿Ya comprobaste", "tu décimo?"], pasos: ["…", "…"]}       educacional, fondo blanco
//   mensaje    {titulo: ["Feliz", "Nochebuena"], texto, foto?, fotoPos?}            tradición y compartir
// Las fotos son rutas dentro de la carpeta del cliente (fotos/stories/x.jpg). El logo es el oficial de la
// marca (marca.logo, blanco); sobre fondo blanco se pinta en rojo con una máscara, sin retocar el archivo.

import { fuenteCss } from '../stories/plantillas.js';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lineas = t => (Array.isArray(t) ? t : [t]).filter(v => v != null && v !== '').map(esc).join('<br>');

function css(m) {
  const R = m.colores?.acento ?? '#C00102';
  return `*{margin:0;padding:0;box-sizing:border-box}
body{background:#000}
.story{width:1080px;height:1920px;position:relative;overflow:hidden;font-family:'Montserrat',sans-serif;color:#fff;text-transform:uppercase}
.rojo{background:radial-gradient(ellipse 90% 70% at 30% 35%,#d0080a 0%,${R} 35%,#7a0001 100%)}
.blanco{background:#fff;color:${R}}
.logo{position:absolute;left:50%;transform:translateX(-50%);background:url('${m.logo}') center/contain no-repeat}
.logo.r{background:${R};-webkit-mask:url('${m.logo}') center/contain no-repeat}
.foto{position:absolute;left:0;right:0;top:0;background-size:cover;background-position:center}
.wa{position:absolute;left:0;right:0;top:1390px;height:100px;background:#fff;color:${R};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:35px}
.wa.r{background:${R};color:#fff}
.pie{position:absolute;left:0;right:0;top:1515px;text-align:center;font-weight:700;font-size:23px;letter-spacing:.03em;line-height:1.6}
.pill{display:inline-block;background:#fff;color:${R};font-weight:900;border-radius:999px;white-space:nowrap}
.c{position:absolute;left:0;right:0;text-align:center}
.tag{position:absolute;left:0;top:260px;background:${R};padding:20px 44px;font-weight:900;font-size:54px}`;
}

const pie = (m, sobreBlanco = false) => `<div class="wa${sobreBlanco ? ' r' : ''}">${esc(m.ctaCorta ?? 'Juega por WhatsApp')} al ${esc(m.whatsapp)}</div>
<div class="pie" style="color:${sobreBlanco ? (m.colores?.acento ?? '#C00102') : '#fff'}">${esc(m.lugarStory ?? 'Arguineguín · Gran Canaria')}<br>+18 · Juega con responsabilidad</div>`;

const fotoUrl = ref => (ref ? `url('${ref}')` : 'none');

export const PLANTILLAS_LOTERIA = {
  hoy: (d, m) => `<div class="story rojo"><div class="logo" style="top:250px;width:190px;height:233px"></div>
 <div class="c" style="top:540px;font-weight:900;font-size:100px;line-height:1">¿Qué jugamos?</div>
 <div class="c" style="top:680px;font-weight:800;font-size:84px">${esc(d.dia)}</div>
 <div class="c" style="top:830px;display:flex;flex-direction:column;align-items:center;gap:26px">
  ${(d.juegos ?? []).map(j => `<span class="pill" style="font-size:${(d.juegos.length > 4 ? 44 : 52)}px;padding:${d.juegos.length > 4 ? 14 : 18}px 54px">${esc(j)}</span>`).join('')}</div>
 ${pie(m)}</div>`,

  aviso: (d, m) => `<div class="story rojo"><div class="foto" style="height:820px;background-image:${fotoUrl(d.foto)};background-position:${d.fotoPos ?? 'center 70%'}"></div>
 <div style="position:absolute;left:0;right:0;top:700px;height:1220px;background:${m.colores?.acento ?? '#C00102'};clip-path:polygon(0 120px,100% 0,100% 100%,0 100%)"></div>
 <div class="tag">${esc(d.etiqueta ?? 'Último aviso')}</div>
 <div class="logo" style="left:auto;right:60px;top:760px;transform:none;width:110px;height:135px"></div>
 <div class="c" style="top:850px;font-weight:800;font-size:56px">${esc(d.arriba ?? 'Hoy se sortea')}</div>
 <div class="c" style="top:935px"><span class="pill" style="font-size:${String(d.juego).length > 14 ? 62 : 76}px;padding:20px 64px">${esc(d.juego)}</span></div>
 <div class="c" style="top:1100px;font-weight:700;font-size:44px">${esc(d.antes ?? 'Apuestas hasta las')}</div>
 <div class="c" style="top:1150px;font-weight:900;font-size:190px;line-height:1">${esc(d.horaCierre)}</div>
 <div class="c" style="top:1335px;font-weight:600;font-size:30px;letter-spacing:.08em;text-transform:none">${esc(d.nota ?? 'hora canaria')}</div>
 <div class="wa" style="top:1400px">${esc(m.ctaCorta ?? 'Juega por WhatsApp')} al ${esc(m.whatsapp)}</div>
 <div class="pie">${esc(m.lugarStory ?? 'Arguineguín · Gran Canaria')}<br>+18 · Juega con responsabilidad</div></div>`,

  cuenta: (d, m) => `<div class="story rojo"><div class="foto" style="height:900px;background-image:${fotoUrl(d.foto)};background-position:${d.fotoPos ?? 'center'}"></div>
 <div style="position:absolute;left:0;right:0;top:760px;height:1160px;background:${m.colores?.acento ?? '#C00102'};clip-path:polygon(0 0,100% 120px,100% 100%,0 100%)"></div>
 <div class="tag">${esc(d.etiqueta ?? 'Cuenta atrás')}</div>
 ${d.titulo
    ? `<div style="position:absolute;left:80px;right:240px;top:900px;font-weight:900;font-size:${d.tamTitulo ?? 118}px;line-height:1">${lineas(d.titulo)}</div>`
    : `<div style="position:absolute;left:80px;top:880px;font-weight:800;font-size:60px">${esc(d.arriba ?? 'Faltan')}</div>
 <div style="position:absolute;left:72px;top:930px;display:flex;align-items:center;gap:28px"><span style="font-weight:900;font-size:300px;line-height:1;letter-spacing:-.04em">${esc(d.numero)}</span><span style="font-weight:900;font-size:120px;line-height:1;margin-top:20px">${esc(d.unidad ?? 'días')}</span></div>`}
 <div style="position:absolute;left:80px;right:240px;top:1240px;font-size:44px;line-height:1.25"><span style="font-weight:400;text-transform:none">${esc(d.linea1)}</span><br><b style="font-weight:900">${esc(d.linea2)}</b></div>
 <div class="logo" style="left:auto;right:60px;top:1150px;transform:none;width:150px;height:184px"></div>
 ${pie(m)}</div>`,

  semana: (d, m) => `<div class="story rojo"><div class="logo" style="top:250px;width:120px;height:147px"></div>
 <div class="c" style="top:420px;font-weight:900;font-size:78px;line-height:1.05">${lineas(d.titulo ?? ['La semana', 'en juego'])}</div>
 <div style="position:absolute;left:70px;right:70px;top:620px;display:flex;flex-direction:column;gap:12px">
 ${(d.filas ?? []).map(f => `<div style="display:flex;align-items:center;gap:24px;padding:${f.destacado ? '20px 26px' : '14px 26px'};border-radius:22px;${f.destacado ? `background:#fff;color:${m.colores?.acento ?? '#C00102'}` : 'background:rgba(255,255,255,.1)'}"><b style="font-weight:900;font-size:34px;width:170px;flex:none">${esc(f.dia)}</b><span style="font-weight:${f.destacado ? 900 : 600};font-size:${f.destacado ? 40 : 28}px;text-transform:${f.destacado ? 'uppercase' : 'none'}">${esc(f.juegos)}</span></div>`).join('')}
 </div>
 <div class="c" style="top:1325px;font-weight:600;font-size:24px;text-transform:none">${esc(d.nota ?? 'Calendario habitual. En festivos puede cambiar.')}</div>
 ${pie(m)}</div>`,

  como: (d, m) => `<div class="story blanco"><div class="logo r" style="top:250px;width:150px;height:184px"></div>
 <div class="c" style="top:480px;font-weight:900;font-size:${d.tamTitulo ?? 86}px;line-height:1.05">${lineas(d.titulo)}</div>
 <div style="position:absolute;left:80px;right:80px;top:740px;display:flex;flex-direction:column;gap:28px;text-transform:none">
 ${(d.pasos ?? []).map((t, i) => `<div style="display:flex;gap:28px;align-items:center"><span style="flex:none;width:96px;height:96px;border-radius:50%;background:${m.colores?.acento ?? '#C00102'};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:52px">${i + 1}</span><span style="font-weight:600;font-size:40px;line-height:1.3;color:#3a0000">${esc(t)}</span></div>`).join('')}
 </div>
 ${pie(m, true)}</div>`,

  mensaje: (d, m) => `<div class="story rojo">${d.foto ? `<div class="foto" style="bottom:0;background-image:${fotoUrl(d.foto)};background-size:${d.fotoTam ?? 'cover'};background-position:${d.fotoPos ?? 'center'}"></div>
 <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(60,0,0,.55) 0%,rgba(192,1,2,0) 28%,rgba(150,0,1,.92) 62%,#7a0001 100%)"></div>` : ''}
 <div class="logo" style="top:250px;width:150px;height:184px;filter:drop-shadow(0 4px 14px rgba(0,0,0,.5))"></div>
 <div class="c" style="top:${d.foto ? 990 : 640}px;font-weight:900;font-size:${d.tamTitulo ?? 104}px;line-height:1;padding:0 60px">${lineas(d.titulo)}</div>
 <div class="c" style="top:${d.foto ? 1230 : 960}px;font-weight:500;font-size:40px;line-height:1.35;text-transform:none;padding:0 110px">${esc(d.texto)}</div>
 ${pie(m)}</div>`,
};

export function htmlStoryLoteria(story, marca) {
  const f = PLANTILLAS_LOTERIA[story.plantilla];
  if (!f) throw new Error(`Plantilla de story desconocida en el estilo loteria: ${story.plantilla}. Hay: ${Object.keys(PLANTILLAS_LOTERIA).join(', ')}`);
  const fuentes = fuenteCss(marca.fuentes?.titulo ?? 'Montserrat', [400, 500, 600, 700, 800, 900]);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
${fuentes.map(u => `<link rel="stylesheet" href="${u}">`).join('\n')}
<style>${css(marca)}</style></head><body>${f(story, marca)}</body></html>`;
}
