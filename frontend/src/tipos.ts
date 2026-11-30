// Tipos das respostas da API (espelham os DTOs do backend).

export type Papel = 'ESTUDANTE' | 'PROPRIETARIO' | 'MODERADOR';
export type TipoMoradia = 'REPUBLICA' | 'APARTAMENTO' | 'CASA' | 'KITNET' | 'QUARTO';
export type Modalidade = 'VAGAS' | 'IMOVEL_INTEIRO';
export type Publico = 'MASCULINO' | 'FEMININO' | 'MISTO';
export type TipoQuarto = 'INDIVIDUAL' | 'COMPARTILHADO';
export type StatusInteresse = 'PENDENTE' | 'ACEITO' | 'RECUSADO' | 'CANCELADO';

export interface UsuarioSessao {
  id: number;
  nome: string;
  email: string;
  papel: Papel;
}

export interface Sessao {
  token: string;
  usuario: UsuarioSessao;
}

export interface Curso {
  id: number;
  nome: string;
  campusId: number;
}

export interface Campus {
  id: number;
  nome: string;
  latitude: number;
  longitude: number;
  cursos: Curso[];
}

export interface Comodidade {
  id: number;
  nome: string;
}

export interface Distancia {
  campusId: number;
  campusNome: string;
  metros: number;
  minutosAPe: number;
}

export interface ResumoMoradia {
  id: number;
  titulo: string;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  bairro: string;
  publico: Publico;
  fotoCapa: string | null;
  comodidades: string[];
  valor: number;
  valorAPartirDe: boolean;
  vagasDisponiveis: number;
  distancia: Distancia | null;
  criadoEm: string;
}

export interface Pagina<T> {
  itens: T[];
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface PontoMapa {
  id: number;
  titulo: string;
  tipo: TipoMoradia;
  modalidade: Modalidade;
  valor: number;
  valorAPartirDe: boolean;
  distancia: Distancia | null;
  latitude: number;
  longitude: number;
  raioMetros: number;
}

export interface Vaga {
  id: number;
  tipoQuarto: TipoQuarto | null;
  valorAluguel: number;
  valorContas: number;
  valorCondominio: number | null;
  valorTotal: number;
  disponivelEm: string;
  status: 'DISPONIVEL' | 'OCUPADA';
}

export interface DetalheMoradia {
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
  distancias: Distancia[];
  vagas: Vaga[];
  anunciante: { id: number; nome: string; papel: Papel; verificado: boolean };
  moradores: { nome: string; curso: string; periodo: number }[];
  avaliacoes: { media: number | null; total: number };
  criadoEm: string;
}

export interface MeuInteresse {
  id: number;
  status: StatusInteresse;
  mensagem: string;
  criadoEm: string;
  respondidoEm: string | null;
  vaga: Vaga;
  moradia: { id: number; titulo: string; bairro: string; fotoCapa: string | null };
}
