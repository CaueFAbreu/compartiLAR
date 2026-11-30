import type { Interesse, StatusInteresse, StatusMoradia, StatusVaga } from '@prisma/client';
import type { VagaInfo } from './MoradiaRepository';

/** O que o serviço precisa saber sobre a vaga e sua moradia para aceitar um interesse. */
export interface ContextoVaga {
  vagaId: number;
  vagaStatus: StatusVaga;
  moradia: {
    id: number;
    titulo: string;
    status: StatusMoradia;
    ocultaModeracao: boolean;
    anunciante: { id: number; nome: string; email: string };
    /** Estudantes que moram na moradia (status confirmado). */
    moradorIds: number[];
  };
}

/** Interesse com os dados da vaga e da moradia, para a tela "Meus interesses". */
export interface InteresseDoEstudante {
  id: number;
  status: StatusInteresse;
  mensagem: string;
  criadoEm: Date;
  respondidoEm: Date | null;
  vaga: VagaInfo;
  moradia: { id: number; titulo: string; bairro: string; fotoCapa: string | null };
}

export interface InteresseRepository {
  buscarContextoVaga(vagaId: number): Promise<ContextoVaga | null>;
  /** Interesse pendente ou aceito do estudante na vaga, se houver. */
  buscarAtivo(estudanteId: number, vagaId: number): Promise<Interesse | null>;
  criar(dados: { estudanteId: number; vagaId: number; mensagem: string }): Promise<Interesse>;
  listarDoEstudante(estudanteId: number): Promise<InteresseDoEstudante[]>;
  buscarPorId(id: number): Promise<Interesse | null>;
  atualizarStatus(id: number, status: StatusInteresse): Promise<Interesse>;
}
