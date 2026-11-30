import type { Comodidade, Moradia, PrismaClient } from '@prisma/client';
import type {
  DistanciaInfo,
  MoradiaDetalhada,
  MoradiaParaBusca,
  MoradiaRepository,
  NovaMoradiaCompleta,
} from '../MoradiaRepository';

const incluirDistancias = { include: { campus: { select: { nome: true } } }, orderBy: { campusId: 'asc' } } as const;

const paraDistancias = (ds: { campusId: number; distanciaMetros: number; campus: { nome: string } }[]): DistanciaInfo[] =>
  ds.map((d) => ({ campusId: d.campusId, campusNome: d.campus.nome, distanciaMetros: d.distanciaMetros }));

export class PrismaMoradiaRepository implements MoradiaRepository {
  constructor(private readonly prisma: PrismaClient) {}

  criar({ vagas, fotos, comodidadeIds, distancias, ...moradia }: NovaMoradiaCompleta): Promise<Moradia> {
    return this.prisma.moradia.create({
      data: {
        ...moradia,
        vagas: { create: vagas },
        fotos: { create: fotos },
        comodidades: { create: comodidadeIds.map((comodidadeId) => ({ comodidadeId })) },
        distancias: { create: distancias },
      },
    });
  }

  async listarVisiveis(): Promise<MoradiaParaBusca[]> {
    const linhas = await this.prisma.moradia.findMany({
      where: { status: 'ATIVA', ocultaModeracao: false, vagas: { some: { status: 'DISPONIVEL' } } },
      include: {
        vagas: { where: { status: 'DISPONIVEL' } },
        fotos: { orderBy: { ordem: 'asc' }, take: 1 },
        comodidades: { include: { comodidade: true } },
        distancias: incluirDistancias,
      },
    });
    return linhas.map((m) => ({
      id: m.id,
      titulo: m.titulo,
      tipo: m.tipo,
      modalidade: m.modalidade,
      bairro: m.bairro,
      publico: m.publico,
      latitude: m.latitude,
      longitude: m.longitude,
      criadoEm: m.criadoEm,
      fotoCapa: m.fotos[0]?.url ?? null,
      comodidades: m.comodidades.map((c) => c.comodidade.nome),
      vagas: m.vagas,
      distancias: paraDistancias(m.distancias),
    }));
  }

  async buscarDetalhe(id: number): Promise<MoradiaDetalhada | null> {
    const m = await this.prisma.moradia.findUnique({
      where: { id },
      include: {
        vagas: { orderBy: { id: 'asc' } },
        fotos: { orderBy: { ordem: 'asc' } },
        comodidades: { include: { comodidade: true } },
        distancias: incluirDistancias,
        anunciante: { include: { proprietario: { select: { verificacao: true } } } },
        moradores: {
          where: { status: 'CONFIRMADO' },
          include: { estudante: { include: { usuario: { select: { nome: true } }, curso: true } } },
        },
        avaliacoes: true,
      },
    });
    if (!m) return null;
    return {
      id: m.id,
      titulo: m.titulo,
      tipo: m.tipo,
      modalidade: m.modalidade,
      bairro: m.bairro,
      publico: m.publico,
      latitude: m.latitude,
      longitude: m.longitude,
      criadoEm: m.criadoEm,
      descricao: m.descricao,
      status: m.status,
      ocultaModeracao: m.ocultaModeracao,
      aceitaPet: m.aceitaPet,
      permiteFumar: m.permiteFumar,
      permiteVisitas: m.permiteVisitas,
      numMoradores: m.numMoradores,
      divisaoDespesas: m.divisaoDespesas,
      mobiliaInclusa: m.mobiliaInclusa,
      fotos: m.fotos.map((f) => ({ url: f.url, comodo: f.comodo })),
      comodidades: m.comodidades.map((c) => c.comodidade.nome),
      vagas: m.vagas,
      distancias: paraDistancias(m.distancias),
      anunciante: {
        id: m.anunciante.id,
        nome: m.anunciante.nome,
        papel: m.anunciante.papel,
        verificado: m.anunciante.proprietario?.verificacao === 'APROVADO',
      },
      moradores: m.moradores.map((mo) => ({
        nome: mo.estudante.usuario.nome,
        curso: mo.estudante.curso.nome,
        periodo: mo.estudante.periodo,
      })),
      avaliacoes: m.avaliacoes.map((a) => ({
        custoBeneficio: a.notaCustoBeneficio,
        localizacao: a.notaLocalizacao,
        conservacao: a.notaConservacao,
        convivencia: a.notaConvivencia,
      })),
    };
  }

  listarComodidades(): Promise<Comodidade[]> {
    return this.prisma.comodidade.findMany({ orderBy: { nome: 'asc' } });
  }
}
