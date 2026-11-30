import jwt from 'jsonwebtoken';
import type { Papel, Usuario } from '@prisma/client';
import { ErroNaoAutenticado } from './erros';

export interface PayloadToken {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
}

/** Emite e valida tokens JWT de sessão. */
export class TokenService {
  constructor(
    private readonly segredo: string,
    private readonly validade: jwt.SignOptions['expiresIn'] = '8h',
  ) {}

  gerar(usuario: Pick<Usuario, 'id' | 'nome' | 'email' | 'papel'>): string {
    const payload = { nome: usuario.nome, email: usuario.email, papel: usuario.papel };
    return jwt.sign(payload, this.segredo, { subject: String(usuario.id), expiresIn: this.validade });
  }

  verificar(token: string): PayloadToken {
    try {
      const dados = jwt.verify(token, this.segredo) as jwt.JwtPayload & Omit<PayloadToken, 'id'>;
      return { id: Number(dados.sub), nome: dados.nome, email: dados.email, papel: dados.papel };
    } catch {
      throw new ErroNaoAutenticado('Sessão inválida ou expirada. Entre novamente.');
    }
  }
}
