/**
 * dev.js – Iniciador de desarrollo
 *
 * Usa directamente los entry points .js de cada herramienta
 * (sin .cmd wrappers) para evitar problemas en Windows con
 * caracteres especiales (&) en la ruta del proyecto.
 */

import { spawn }         from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const NODE = process.execPath; // ruta absoluta al Node.js actual

const VITE_BIN   = join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const SERVER_BIN = join(ROOT, 'server.js');

const RESET  = '\x1b[0m';
const CYAN   = '\x1b[36m';
const PURPLE = '\x1b[35m';
const YELLOW = '\x1b[33m';

function run(tag, color, scriptPath) {
  const pre = `${color}[${tag}]${RESET} `;
  const p = spawn(NODE, [scriptPath], {
    cwd: ROOT,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env,
  });
  p.stdout.on('data', (d) =>
    d.toString().trimEnd().split('\n').forEach((l) => console.log(pre + l))
  );
  p.stderr.on('data', (d) =>
    d.toString().trimEnd().split('\n').forEach((l) => console.error(pre + l))
  );
  p.on('error', (e) => console.error(`${pre}spawn error: ${e.message}`));
  p.on('exit',  (c) => { if (c && c !== 0) console.error(`${pre}salió con código ${c}`); });
  return p;
}

console.log(`${YELLOW}[dev] Iniciando Express (:3000) y Vite (:5173)...${RESET}\n`);

const procs = [
  run('server', CYAN,   SERVER_BIN),
  run('vite',   PURPLE, VITE_BIN),
];

function stop() {
  procs.forEach((p) => { try { p.kill(); } catch {} });
  process.exit(0);
}

process.on('SIGINT',  stop);
process.on('SIGTERM', stop);
