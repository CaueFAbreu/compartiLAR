// Sobe a API e o site já compilados, usando uma CÓPIA temporária do banco de desenvolvimento,
// para que os testes e as capturas nunca alterem o backend/prisma/dev.db.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const URL_SITE = 'http://localhost:4173';
const URL_API = 'http://localhost:3333';

function exigir(caminho, comoResolver) {
  if (!existsSync(path.join(raiz, caminho))) throw new Error(`Falta ${caminho}. ${comoResolver}`);
}

async function esperar(url, segundos = 20) {
  for (let i = 0; i < segundos * 4; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch {
      // ainda subindo
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`${url} não respondeu em ${segundos} s.`);
}

async function portaLivre(url) {
  try {
    await fetch(url);
    return false;
  } catch {
    return true;
  }
}

/** Sobe API + site e devolve { logs(), parar() }. */
export async function subirAmbiente() {
  exigir('backend/dist/server.js', 'Rode "npm run build" na pasta backend.');
  exigir('frontend/dist/index.html', 'Rode "npm run build" na pasta frontend.');
  exigir('backend/prisma/dev.db', 'Rode "npm run setup" na pasta backend.');
  for (const url of [URL_API, URL_SITE]) {
    if (!(await portaLivre(url))) throw new Error(`Já existe algo rodando em ${url}. Feche o "npm run dev"/"preview" antes.`);
  }

  const banco = path.join(os.tmpdir(), `compartilar-e2e-${Date.now()}.db`);
  copyFileSync(path.join(raiz, 'backend/prisma/dev.db'), banco);

  let saidaApi = '';
  const api = spawn(process.execPath, ['dist/server.js'], {
    cwd: path.join(raiz, 'backend'),
    env: { ...process.env, DATABASE_URL: `file:${banco.replace(/\\/g, '/')}`, PORT: '3333' },
  });
  api.stdout.on('data', (d) => (saidaApi += d));
  api.stderr.on('data', (d) => (saidaApi += d));
  const site = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', '4173', '--strictPort'], {
    cwd: path.join(raiz, 'frontend'),
  });

  const parar = () => {
    api.kill();
    site.kill();
    setTimeout(() => rmSync(banco, { force: true }), 500);
  };
  try {
    await esperar(`${URL_API}/saude`);
    await esperar(URL_SITE);
  } catch (e) {
    parar();
    throw e;
  }
  return { logs: () => saidaApi, parar };
}

/** Navegador instalado na máquina: Edge por padrão; NAVEGADOR=chrome para usar o Chrome. */
export const abrirNavegador = () => chromium.launch({ channel: process.env.NAVEGADOR ?? 'msedge', headless: true });
