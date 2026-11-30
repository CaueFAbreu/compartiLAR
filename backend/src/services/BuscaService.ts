import type { Modalidade, Publico, TipoMoradia } from '@prisma/client';
import type { FiltrosBuscaDTO } from '../dtos/moradia';
import type { CampusRepository } from '../repositories/CampusRepository';
import type {
  DistanciaInfo,
  MoradiaDetalhada,
  MoradiaParaBusca,
  MoradiaRepository,
  VagaInfo,
} from '../repositories/MoradiaRepository';
import { CalculadoraDistancia } from '../shared/CalculadoraDistancia';
import { ErroNaoEncontrado, ErroValidacao } from '../shared/erros';

/** Raio do círculo exibido no mapa em volta do ponto aproximado (US08). */
export const RAIO_APROXIMADO_METROS = 300;

export interface DistanciaDTO {
  campusId: number;
  campusNome: string;
  metros: number;
  minutosAPe: number;
}

export interface ResumoMoradiaDTO {
  id: number;
  titulo: string;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  bairro: string;
  publico: Publico;
  fotoCapa: string | null;
  comodidades: string[];
  /** RN01: menor valor total entre as vagas consideradas. */
  valor: number;
  /** RN01: "a partir de" quando há mais de uma vaga considerada com valores diferentes. */
  valorAPartirDe: boolean;
  vagasDisponiveis: number;
  /** Distância até o campus escolhido ou, sem campus escolhido, até o campus mais próximo. */
  distancia: DistanciaDTO | null;
  criadoEm: Date;
}

export interface PontoMapaDTO extends Pick<ResumoMoradiaDTO, 'id' | 'titulo' | 'tipo' | 'modalidade' | 'valor' | 'valorAPartirDe' | 'distancia'> {
  latitude: number;
  longitude: number;
  raioMetros: number;
}

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface DetalheMoradiaDTO {
  id: number;
  titulo: string;
  descricao: string;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  bairro: string;
  publico: Publico;
  regras: { aceitaPet: boolean; permiteFumar: boolean; permiteVisitas: boolean };
  numMoradores: number;
  divisaoDespesas: string | null;
  mobiliaInclusa: string | null;
  fotos: { url: string; comodo: string | null }[];
  comodidades: string[];
  localizacaoAproximada: { latitude: number; longitude: number; raioMetros: number };
  distancias: DistanciaDTO[];
  vagas: (VagaInfo & { valorTotal: number })[];
  anunciante: MoradiaDetalhada['anunciante'];
  moradores: MoradiaDetalhada['moradores'];
  avaliacoes: { media: number | null; total: number };
  criadoEm: Date;
}

/** RN01: aluguel + contas + condomínio. */
export const valorTotal = (v: Pick<VagaInfo, 'valorAluguel' | 'valorContas' | 'valorCondominio'>) =>
  v.valorAluguel + v.valorContas + (v.valorCondominio ?? 0);

const paraDistanciaDTO = (d: DistanciaInfo): DistanciaDTO => ({
  campusId: d.campusId,
  campusNome: d.campusNome,
  metros: d.distanciaMetros,
  minutosAPe: CalculadoraDistancia.tempoAPeMinutos(d.distanciaMetros),
});

interface Candidata {
  moradia: MoradiaParaBusca;
  vagas: VagaInfo[];
  valor: number;
  distancia: DistanciaInfo | undefined;
}

/** Busca com filtros (US07), mapa (US08) e detalhes (US09). */
export class BuscaService {
  constructor(
    private readonly moradias: MoradiaRepository,
    private readonly campi: CampusRepository,
  ) {}

  async buscar(filtros: FiltrosBuscaDTO): Promise<Pagina<ResumoMoradiaDTO>> {
    const candidatas = await this.filtrar(filtros);
    this.ordenar(candidatas, filtros.ordenacao);
    const total = candidatas.length;
    const inicio = (filtros.pagina - 1) * filtros.porPagina;
    return {
      itens: candidatas.slice(inicio, inicio + filtros.porPagina).map((c) => this.paraResumo(c)),
      pagina: filtros.pagina,
      porPagina: filtros.porPagina,
      total,
      totalPaginas: Math.ceil(total / filtros.porPagina),
    };
  }

  async listarParaMapa(filtros: FiltrosBuscaDTO): Promise<PontoMapaDTO[]> {
    const candidatas = await this.filtrar(filtros);
    return candidatas.map((c) => {
      const { id, titulo, tipo, modalidade, valor, valorAPartirDe, distancia } = this.paraResumo(c);
      const ponto = CalculadoraDistancia.aproximar(c.moradia, c.moradia.id);
      return { id, titulo, tipo, modalidade, valor, valorAPartirDe, distancia, ...ponto, raioMetros: RAIO_APROXIMADO_METROS };
    });
  }

  /** O anunciante vê o próprio anúncio em qualquer status, exceto removido. */
  async detalhar(moradiaId: number, usuarioId?: number): Promise<DetalheMoradiaDTO> {
    const m = await this.moradias.buscarDetalhe(moradiaId);
    const ehDono = m !== null && usuarioId === m.anunciante.id;
    const acessivel = m !== null && m.status !== 'REMOVIDA' && !m.ocultaModeracao && (m.status === 'ATIVA' || ehDono);
    if (!m || !acessivel) throw new ErroNaoEncontrado('Moradia não encontrada.');

    const medias = m.avaliacoes.map((a) => {
      const notas = [a.custoBeneficio, a.localizacao, a.conservacao, a.convivencia].filter((n): n is number => n !== null);
      return notas.reduce((s, n) => s + n, 0) / notas.length;
    });
    const media = medias.length ? Math.round((medias.reduce((s, n) => s + n, 0) / medias.length) * 10) / 10 : null;

    return {
      id: m.id,
      titulo: m.titulo,
      descricao: m.descricao,
      tipo: m.tipo,
      modalidade: m.modalidade,
      bairro: m.bairro,
      publico: m.publico,
      regras: { aceitaPet: m.aceitaPet, permiteFumar: m.permiteFumar, permiteVisitas: m.permiteVisitas },
      numMoradores: m.numMoradores,
      divisaoDespesas: m.divisaoDespesas,
      mobiliaInclusa: m.mobiliaInclusa,
      fotos: m.fotos,
      comodidades: m.comodidades,
      localizacaoAproximada: { ...CalculadoraDistancia.aproximar(m, m.id), raioMetros: RAIO_APROXIMADO_METROS },
      distancias: m.distancias.map(paraDistanciaDTO),
      vagas: m.vagas.map((v) => ({ ...v, valorTotal: valorTotal(v) })),
      anunciante: m.anunciante,
      moradores: m.moradores,
      avaliacoes: { media, total: m.avaliacoes.length },
      criadoEm: m.criadoEm,
    };
  }

  /** Aplica os filtros combinados (US07) e a RN01 às vagas de cada moradia. */
  private async filtrar(f: FiltrosBuscaDTO): Promise<Candidata[]> {
    if (f.campusId !== undefined && !(await this.campi.listar()).some((c) => c.id === f.campusId)) {
      throw new ErroValidacao('Campus não encontrado.');
    }
    if (f.precoMin !== undefined && f.precoMax !== undefined && f.precoMin > f.precoMax) {
      throw new ErroValidacao('O valor mínimo não pode ser maior que o máximo.');
    }
    const comodidadesExigidas = (f.comodidades ?? []).map((c) => c.toLowerCase());

    const resultado: Candidata[] = [];
    for (const moradia of await this.moradias.listarVisiveis()) {
      if (f.tipos?.length && !f.tipos.includes(moradia.tipo)) continue;
      if (f.modalidade && moradia.modalidade !== f.modalidade) continue;
      if (f.publico && moradia.publico !== f.publico) continue;
      const temComodidades = moradia.comodidades.map((c) => c.toLowerCase());
      if (!comodidadesExigidas.every((c) => temComodidades.includes(c))) continue;

      // RN01: só contam as vagas disponíveis que atendem à faixa de valor e ao tipo de quarto.
      const vagas = moradia.vagas.filter(
        (v) =>
          v.status === 'DISPONIVEL' &&
          (!f.tipoQuarto || v.tipoQuarto === f.tipoQuarto) &&
          (f.precoMin === undefined || valorTotal(v) >= f.precoMin) &&
          (f.precoMax === undefined || valorTotal(v) <= f.precoMax),
      );
      if (vagas.length === 0) continue;

      const distancia =
        f.campusId !== undefined
          ? moradia.distancias.find((d) => d.campusId === f.campusId)
          : [...moradia.distancias].sort((a, b) => a.distanciaMetros - b.distanciaMetros)[0];
      if (f.distanciaMax !== undefined && (!distancia || distancia.distanciaMetros > f.distanciaMax)) continue;

      resultado.push({ moradia, vagas, valor: Math.min(...vagas.map(valorTotal)), distancia });
    }
    return resultado;
  }

  private ordenar(candidatas: Candidata[], ordenacao: FiltrosBuscaDTO['ordenacao']): void {
    const porData = (a: Candidata, b: Candidata) => b.moradia.criadoEm.getTime() - a.moradia.criadoEm.getTime();
    const comparadores = {
      menor_valor: (a: Candidata, b: Candidata) => a.valor - b.valor || porData(a, b),
      menor_distancia: (a: Candidata, b: Candidata) =>
        (a.distancia?.distanciaMetros ?? Infinity) - (b.distancia?.distanciaMetros ?? Infinity) || porData(a, b),
      recentes: porData,
    };
    candidatas.sort(comparadores[ordenacao]);
  }

  private paraResumo({ moradia: m, vagas, valor, distancia }: Candidata): ResumoMoradiaDTO {
    return {
      id: m.id,
      titulo: m.titulo,
      tipo: m.tipo,
      modalidade: m.modalidade,
      bairro: m.bairro,
      publico: m.publico,
      fotoCapa: m.fotoCapa,
      comodidades: m.comodidades,
      valor,
      valorAPartirDe: new Set(vagas.map(valorTotal)).size > 1,
      vagasDisponiveis: m.vagas.length,
      distancia: distancia ? paraDistanciaDTO(distancia) : null,
      criadoEm: m.criadoEm,
    };
  }
}
