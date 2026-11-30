import type { Papel } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { ErroNaoAutenticado, ErroProibido } from '../../shared/erros';
import type { PayloadToken, TokenService } from '../../shared/TokenService';

/** Exige o cabeçalho "Authorization: Bearer <token>" e guarda o usuário em res.locals. */
export function autenticar(tokens: TokenService) {
  return (req: Request, res: Response, next: NextFunction) => {
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new ErroNaoAutenticado();
    res.locals.usuario = tokens.verificar(token);
    next();
  };
}

/** Como autenticar, mas deixa passar visitantes sem token (rotas públicas que mudam para o dono). */
export function autenticarOpcional(tokens: TokenService) {
  return (req: Request, res: Response, next: NextFunction) => {
    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo === 'Bearer' && token) res.locals.usuario = tokens.verificar(token);
    next();
  };
}

/** Usuário da sessão, se houver (rotas com autenticarOpcional). */
export function usuarioOpcional(res: Response): PayloadToken | undefined {
  return res.locals.usuario as PayloadToken | undefined;
}

/** Restringe a rota aos papéis informados (usar depois de autenticar). */
export function exigirPapel(...papeis: Papel[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    if (!papeis.includes(usuarioAutenticado(res).papel)) throw new ErroProibido();
    next();
  };
}

export function usuarioAutenticado(res: Response): PayloadToken {
  const usuario = res.locals.usuario as PayloadToken | undefined;
  if (!usuario) throw new ErroNaoAutenticado();
  return usuario;
}
