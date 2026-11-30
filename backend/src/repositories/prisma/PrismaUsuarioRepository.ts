import type { PrismaClient, Usuario } from '@prisma/client';
import type { AtualizacaoUsuario, NovoUsuario, UsuarioRepository } from '../UsuarioRepository';

export class PrismaUsuarioRepository implements UsuarioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  criar({ estudante, ...usuario }: NovoUsuario): Promise<Usuario> {
    return this.prisma.usuario.create({
      data: { ...usuario, estudante: estudante ? { create: estudante } : undefined },
    });
  }

  buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.prisma.usuario.findUnique({ where: { email } });
  }

  buscarPorId(id: number): Promise<Usuario | null> {
    return this.prisma.usuario.findUnique({ where: { id } });
  }

  atualizar(id: number, dados: AtualizacaoUsuario): Promise<Usuario> {
    return this.prisma.usuario.update({ where: { id }, data: dados });
  }
}
