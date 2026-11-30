import type { CodigoVerificacao, PrismaClient, TipoCodigo } from '@prisma/client';
import type { CodigoRepository, NovoCodigo } from '../CodigoRepository';

export class PrismaCodigoRepository implements CodigoRepository {
  constructor(private readonly prisma: PrismaClient) {}

  criar(dados: NovoCodigo): Promise<CodigoVerificacao> {
    return this.prisma.codigoVerificacao.create({ data: dados });
  }

  buscarAtual(usuarioId: number, tipo: TipoCodigo): Promise<CodigoVerificacao | null> {
    return this.prisma.codigoVerificacao.findFirst({ where: { usuarioId, tipo }, orderBy: { id: 'desc' } });
  }

  async registrarTentativa(id: number): Promise<number> {
    const codigo = await this.prisma.codigoVerificacao.update({
      where: { id },
      data: { tentativas: { increment: 1 } },
    });
    return codigo.tentativas;
  }

  async removerDoUsuario(usuarioId: number, tipo: TipoCodigo): Promise<void> {
    await this.prisma.codigoVerificacao.deleteMany({ where: { usuarioId, tipo } });
  }
}
