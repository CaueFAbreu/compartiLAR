import type {
  Comodidade,
  Modalidade,
  Moradia,
  Papel,
  Publico,
  StatusMoradia,
  StatusVaga,
  TipoMoradia,
  TipoQuarto,
} from '@prisma/client';

export interface VagaInfo {
  id: number;
  tipoQuarto: TipoQuarto | null;
  valorAluguel: number;
  valorContas: number;
  valorCondominio: number | null;
  disponivelEm: Date;
  status: StatusVaga;
}

export interface DistanciaInfo {
  campusId: number;
  campusNome: string;
  distanciaMetros: number;
}

/** Dados de uma moradia visível, suficientes para a busca e o mapa (US07, US08). */
export interface MoradiaParaBusca {
  id: number;
  titulo: string;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  bairro: string;
  publico: Publico;
  latitude: number;
  longitude: number;
  criadoEm: Date;
  fotoCapa: string | null;
  comodidades: string[];
  /** Somente as vagas disponíveis. */
  vagas: VagaInfo[];
  distancias: DistanciaInfo[];
}

/** Dados completos para a página de detalhes (US09). */
export interface MoradiaDetalhada extends Omit<MoradiaParaBusca, 'fotoCapa' | 'vagas'> {
  descricao: string;
  status: StatusMoradia;
  ocultaModeracao: boolean;
  aceitaPet: boolean;
  permiteFumar: boolean;
  permiteVisitas: boolean;
  numMoradores: number;
  divisaoDespesas: string | null;
  mobiliaInclusa: string | null;
  fotos: { url: string; comodo: string | null }[];
  /** Todas as vagas, disponíveis ou ocupadas. */
  vagas: VagaInfo[];
  anunciante: { id: number; nome: string; papel: Papel; verificado: boolean };
  moradores: { nome: string; curso: string; periodo: number }[];
  avaliacoes: { custoBeneficio: number; localizacao: number; conservacao: number; convivencia: number | null }[];
}

export interface NovaMoradiaCompleta {
  anuncianteId: number;
  status: StatusMoradia;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  titulo: string;
  descricao: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cep: string;
  complemento: string | null;
  latitude: number;
  longitude: number;
  publico: Publico;
  aceitaPet: boolean;
  permiteFumar: boolean;
  permiteVisitas: boolean;
  numMoradores: number;
  divisaoDespesas: string | null;
  mobiliaInclusa: string | null;
  vagas: Omit<VagaInfo, 'id' | 'status'>[];
  fotos: { url: string; comodo: string | null; ordem: number }[];
  comodidadeIds: number[];
  distancias: { campusId: number; distanciaMetros: number }[];
}

export interface MoradiaRepository {
  criar(dados: NovaMoradiaCompleta): Promise<Moradia>;
  /** Moradias ativas, não ocultas pela moderação e com ao menos uma vaga disponível. */
  listarVisiveis(): Promise<MoradiaParaBusca[]>;
  buscarDetalhe(id: number): Promise<MoradiaDetalhada | null>;
  listarComodidades(): Promise<Comodidade[]>;
}
