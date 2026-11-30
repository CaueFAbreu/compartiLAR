import { existsSync } from 'node:fs';
import { criarApp } from './app';

// Carrega o .env (Node 22) quando existir; em produção as variáveis vêm do ambiente.
if (existsSync('.env')) process.loadEnvFile('.env');

const porta = Number(process.env.PORT ?? 3333);

criarApp().listen(porta, () => {
  console.log(`API do compartiLAR em http://localhost:${porta}`);
});
