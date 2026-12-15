// Comprueba la conexión con Instagram de un cliente sin publicar nada:
//   node src/clientes/ig-check-cliente.js <cuenta>
// Lee los nombres de sus secretos en clientes/<cuenta>/marca.json ("instagram") y los valores en SECRETOS
// (como publicar-stories.yml). Dice si el token es válido, a qué cuenta apunta el id y si coincide con
// el "handle" de la marca, y el uso de publicaciones de las últimas 24 h.

import { graph, publishingLimit } from '../instagram.js';
import { cargarMarca } from './marca.js';

const cuenta = process.argv[2];
if (!cuenta) { console.error('Uso: node src/clientes/ig-check-cliente.js <cuenta>'); process.exit(1); }
const { marca } = cargarMarca(cuenta);
const secretos = JSON.parse(process.env.SECRETOS || '{}');
const nombreToken = marca.instagram?.secretoToken, nombreUsuario = marca.instagram?.secretoUsuario;
const token = secretos[nombreToken ?? ''], igUserId = secretos[nombreUsuario ?? ''];

const faltan = [[nombreToken, token], [nombreUsuario, igUserId]].filter(([, v]) => !v).map(([n]) => n ?? '(sin nombre en marca.json)');
if (faltan.length) { console.error(`✗ Faltan los secretos: ${faltan.join(', ')}`); process.exit(1); }

try {
  const yo = await graph('GET', `/${igUserId}`, { fields: 'username,name' }, token);
  const quiero = String(marca.handle).replace(/^@/, '').toLowerCase();
  console.log(`El id de ${nombreUsuario} es la cuenta @${yo.username} (${yo.name ?? 'sin nombre'}).`);
  if (yo.username?.toLowerCase() !== quiero) { console.error(`✗ No es ${marca.handle}.`); process.exit(1); }
  const limite = await publishingLimit(token, igUserId).catch(e => ({ error: e.message }));
  console.log(`✓ ${marca.handle} conectada y el token es válido. Uso de publicaciones en las últimas 24 h: ${JSON.stringify(limite)}`);
} catch (e) {
  console.error(`✗ ${e.message}`);
  process.exit(1);
}
