import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.gas-smoke.env');

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const rawLine of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    out[k] = v;
  }
  return out;
}

const fileEnv = loadEnvFile(envPath);
const webAppUrl = process.env.TINYA_WEB_APP_URL || fileEnv.TINYA_WEB_APP_URL;
const rootKey = process.env.TINYA_ROOT_KEY || fileEnv.TINYA_ROOT_KEY;

if (!webAppUrl || !rootKey) {
  console.error('Faltan TINYA_WEB_APP_URL o TINYA_ROOT_KEY (revisá api/.gas-smoke.env).');
  process.exit(1);
}

async function callRpc(payload) {
  const res = await fetch(webAppUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ v: 1, key: rootKey, ...payload }),
    redirect: 'follow',
  });
  const text = await res.text();
  if (text.trim().startsWith('<')) {
    throw new Error(
      'Apps Script devolvió HTML (login/autorización OAuth pendiente). Abrí la URL /exec en el navegador una vez para autorizar los permisos y verificá que las Script Properties estén cargadas.'
    );
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Respuesta no JSON (HTTP ${res.status}): ${text.slice(0, 300)}`);
  }
  if (!parsed.ok) {
    throw new Error(`Error ${parsed.error?.code || 'RPC'}: ${parsed.error?.message || text}`);
  }
  return parsed.data;
}

async function main() {
  console.log(`→ Ejecutando system.setup en ${webAppUrl}`);
  const setupData = await callRpc({ r: 'system', a: 'setup', params: {} });
  console.log('✓ system.setup OK:', JSON.stringify(setupData));

  console.log('→ Ejecutando seed-demo');
  const seedData = await callRpc({ r: 'seed-demo', a: 'run', params: {} });
  console.log('✓ seed-demo OK:', JSON.stringify(seedData));
}

main().catch((err) => {
  console.error(`✗ ${err.message}`);
  process.exit(1);
});
