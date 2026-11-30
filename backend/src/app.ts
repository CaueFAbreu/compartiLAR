import cors from 'cors';
import express from 'express';
import { tratarErros } from './http/middlewares/tratarErros';

/** Monta a aplicação Express (sem abrir porta, para poder ser testada). */
export function criarApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/saude', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
  });
  app.use(tratarErros);
  return app;
}
