import cors from 'cors';
import express from 'express';
import { montar, type Dependencias } from './container';
import { autenticar, autenticarOpcional } from './http/middlewares/autenticar';
import { tratarErros } from './http/middlewares/tratarErros';
import { authRoutes } from './routes/authRoutes';
import { interesseRoutes } from './routes/interesseRoutes';
import { moradiaRoutes } from './routes/moradiaRoutes';

/** Monta a aplicação Express (sem abrir porta, para poder ser testada). */
export function criarApp(deps: Dependencias) {
  const { tokens, controllers } = montar(deps);
  const autenticado = autenticar(tokens);
  const autenticadoOpcional = autenticarOpcional(tokens);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/saude', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.get('/campi', controllers.catalogo.campi);
  app.get('/comodidades', controllers.catalogo.comodidades);
  app.use('/auth', authRoutes(controllers.auth, autenticado));
  app.use('/moradias', moradiaRoutes(controllers.moradia, controllers.busca, autenticado, autenticadoOpcional));
  app.use(interesseRoutes(controllers.interesse, autenticado));

  app.use((_req, res) => {
    res.status(404).json({ erro: 'Rota não encontrada.' });
  });
  app.use(tratarErros);
  return app;
}
