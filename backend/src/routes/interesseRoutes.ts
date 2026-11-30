import { Router, type RequestHandler } from 'express';
import type { InteresseController } from '../controllers/InteresseController';
import { exigirPapel } from '../http/middlewares/autenticar';

/** Montadas na raiz: /vagas/:id/interesses e /interesses/... (US10). */
export function interesseRoutes(c: InteresseController, autenticado: RequestHandler): Router {
  const r = Router();
  const estudante = [autenticado, exigirPapel('ESTUDANTE')];
  r.post('/vagas/:id/interesses', ...estudante, c.registrar);
  r.get('/interesses/meus', ...estudante, c.listarMeus);
  r.patch('/interesses/:id/cancelar', ...estudante, c.cancelar);
  return r;
}
