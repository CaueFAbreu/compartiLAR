import type { CodigoVerificacao, TipoCodigo } from '@prisma/client';

export interface NovoCodigo {
  usuarioId: number;
  tipo: TipoCodigo;
  codigoHash: string;
  expiraEm: Date;
}

export interface CodigoRepository {
  criar(dados: NovoCodigo): Promise<CodigoVerificacao>;
  /** Código mais recente do tipo informado (expirado ou não). */
  buscarAtual(usuarioId: number, tipo: TipoCodigo): Promise<CodigoVerificacao | null>;
  /** Incrementa e devolve o número de tentativas erradas. */
  registrarTentativa(id: number): Promise<number>;
  removerDoUsuario(usuarioId: number, tipo: TipoCodigo): Promise<void>;
}
