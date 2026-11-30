import type { Interesse, PrismaClient, StatusInteresse } from '@prisma/client';
import type { ContextoVaga, InteresseDoEstudante, InteresseRepository } from '../InteresseRepository';

export class PrismaInteresseRepository implements InteresseRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async buscarContextoVaga(vagaId: number): Promise<ContextoVaga | null> {
    const v = await this.prisma.vaga.findUnique({
      where: { id: vagaId },
      include: {
        moradia: {
          include: {
            anunciante: { select: { id: true, nome: true, email: true } },
            moradores: { where: { status: 'CONFIRMADO' }, select: { estudanteId: true } },
          },
        },
      },
    });
    if (!v) return null;
    const m = v.moradia;
    return {
      vagaId: v.id,
      vagaStatus: v.status,
      moradia: {
        id: m.id,
        titulo: m.titulo,
        status: m.status,
        ocultaModeracao: m.ocultaModeracao,
        anunciante: m.anunciante,
        moradorIds: m.moradores.map((mo) => mo.estudanteId),
      },
    };
  }

  buscarAtivo(estudanteId: number, vagaId: number): Promise<Interesse | null> {
    return this.prisma.interesse.findFirst({
      where: { estudanteId, vagaId, status: { in: ['PENDENTE', 'ACEITO'] } },
    });
  }

  criar(dados: { estudanteId: number; vagaId: number; mensagem: string }): Promise<Interesse> {
    return this.prisma.interesse.create({ data: dados });
  }

  async listarDoEstudante(estudanteId: number): Promise<InteresseDoEstudante[]> {
    const linhas = await this.prisma.interesse.findMany({
      where: { estudanteId },
      orderBy: { criadoEm: 'desc' },
      include: {
        vaga: {
          include: { moradia: { include: { fotos: { orderBy: { ordem: 'asc' }, take: 1 } } } },
        },
      },
    });
    return linhas.map(({ vaga: { moradia, ...vaga }, ...i }) => ({
      id: i.id,
      status: i.status,
      mensagem: i.mensagem,
      criadoEm: i.criadoEm,
      respondidoEm: i.respondidoEm,
      vaga: {
        id: vaga.id,
        tipoQuarto: vaga.tipoQuarto,
        valorAluguel: vaga.valorAluguel,
        valorContas: vaga.valorContas,
        valorCondominio: vaga.valorCondominio,
        disponivelEm: vaga.disponivelEm,
        status: vaga.status,
      },
      moradia: { id: moradia.id, titulo: moradia.titulo, bairro: moradia.bairro, fotoCapa: moradia.fotos[0]?.url ?? null },
    }));
  }

  buscarPorId(id: number): Promise<Interesse | null> {
    return this.prisma.interesse.findUnique({ where: { id } });
  }

  atualizarStatus(id: number, status: StatusInteresse): Promise<Interesse> {
    return this.prisma.interesse.update({ where: { id }, data: { status } });
  }
}
