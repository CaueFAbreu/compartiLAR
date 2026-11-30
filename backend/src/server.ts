import { existsSync } from 'node:fs';
import { criarApp } from './app';
import { dependenciasPrisma } from './container';
import { prisma } from './database/prisma';

// Carrega o .env (Node 22). As variáveis só são lidas abaixo, depois desta linha.
if (existsSync('.env')) process.loadEnvFile('.env');

const porta = Number(process.env.PORT ?? 3333);

criarApp(dependenciasPrisma(prisma)).listen(porta, () => {
  console.log(`API do compartiLAR em http://localhost:${porta}`);
});
