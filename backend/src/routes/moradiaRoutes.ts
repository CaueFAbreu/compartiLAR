import { Router, type RequestHandler } from 'express';
import type { BuscaController } from '../controllers/BuscaController';
import type { MoradiaController } from '../controllers/MoradiaController';
import { exigirPapel } from '../http/middlewares/autenticar';

export function moradiaRoutes(
  moradias: MoradiaController,
  busca: BuscaController,
  autenticado: RequestHandler,
  autenticadoOpcional: RequestHandler,
): Router {
  const r = Router();
  r.post('/', autenticado, exigirPapel('ESTUDANTE', 'PROPRIETARIO'), moradias.anunciar); // US05
  r.get('/', busca.buscar); // US07
  r.get('/mapa', busca.mapa); // US08 (antes de /:id)
  r.get('/:id', autenticadoOpcional, busca.detalhar); // US09
  return r;
}
