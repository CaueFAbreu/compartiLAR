import cors from 'cors';
import express from 'express';
import { montar, type Dependencias } from './container';
import { autenticar } from './http/middlewares/autenticar';
import { tratarErros } from './http/middlewares/tratarErros';
import { authRoutes } from './routes/authRoutes';

/** Monta a aplicação Express (sem abrir porta, para poder ser testada). */
export function criarApp(deps: Dependencias) {
  const { tokens, controllers } = montar(deps);
  const autenticado = autenticar(tokens);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/saude', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/campi', controllers.catalogo.campi);
  app.use('/auth', authRoutes(controllers.auth, autenticado));

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
  });
  app.use(tratarErros);
  return app;
}
