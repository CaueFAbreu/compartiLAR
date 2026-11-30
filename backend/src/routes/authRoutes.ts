import { Router, type RequestHandler } from 'express';
import type { AuthController } from '../controllers/AuthController';

export function authRoutes(c: AuthController, autenticado: RequestHandler): Router {
  const r = Router();
  r.post('/estudantes', c.cadastrarEstudante); // US01
  r.post('/confirmar-email', c.confirmarEmail); // US01
  r.post('/reenviar-codigo', c.reenviarCodigo); // US01
  r.post('/login', c.login); // US03
  r.post('/redefinir-senha/solicitar', c.solicitarRedefinicaoSenha); // US03
  r.post('/redefinir-senha', c.redefinirSenha); // US03
  r.get('/sessao', autenticado, c.sessao); // US03
  return r;
}
