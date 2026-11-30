import type { Interesse } from '@prisma/client';
import type { InteresseDoEstudante, InteresseRepository } from '../repositories/InteresseRepository';
import type { UsuarioRepository } from '../repositories/UsuarioRepository';
import type { EmailService } from '../shared/EmailService';
import { ErroConflito, ErroNaoEncontrado, ErroProibido } from '../shared/erros';
import { valorTotal } from './BuscaService';

const STATUS_PT: Record<Interesse['status'], string> = {
  PENDENTE: 'pendente',
  ACEITO: 'aceito',
  RECUSADO: 'recusado',
  CANCELADO: 'cancelado',
};

export type MeuInteresseDTO = InteresseDoEstudante & { vaga: InteresseDoEstudante['vaga'] & { valorTotal: number } };

/** Contato entre estudante e anunciante (US10). */
export class InteresseService {
  constructor(
    private readonly interesses: InteresseRepository,
    private readonly usuarios: UsuarioRepository,
    private readonly email: EmailService,
  ) {}

  async registrarInteresse(estudanteId: number, vagaId: number, mensagem: string): Promise<Interesse> {
    const ctx = await this.interesses.buscarContextoVaga(vagaId);
    if (!ctx || ctx.moradia.status !== 'ATIVA' || ctx.moradia.ocultaModeracao) {
      throw new ErroNaoEncontrado('Vaga não encontrada.');
    }
    // UC10 2a: anunciante ou morador da própria moradia.
    if (ctx.moradia.anunciante.id === estudanteId || ctx.moradia.moradorIds.includes(estudanteId)) {
      throw new ErroProibido('Não é possível demonstrar interesse em uma vaga da sua própria moradia.');
    }
    // UC10 4a: vaga ocupada nesse meio-tempo.
    if (ctx.vagaStatus !== 'DISPONIVEL') throw new ErroConflito('Esta vaga não está mais disponível.');
    // UC10 2b: já existe interesse ativo.
    const existente = await this.interesses.buscarAtivo(estudanteId, vagaId);
    if (existente) {
      throw new ErroConflito(
        `Você já demonstrou interesse nesta vaga. Status atual: ${STATUS_PT[existente.status]}.`,
      );
    }

    const interesse = await this.interesses.criar({ estudanteId, vagaId, mensagem: mensagem.trim() });
    await this.notificarAnunciante(ctx.moradia, estudanteId, interesse.mensagem);
    return interesse;
  }

  async listarMeusInteresses(estudanteId: number): Promise<MeuInteresseDTO[]> {
    const lista = await this.interesses.listarDoEstudante(estudanteId);
    return lista.map((i) => ({ ...i, vaga: { ...i.vaga, valorTotal: valorTotal(i.vaga) } }));
  }

  async cancelarInteresse(estudanteId: number, interesseId: number): Promise<Interesse> {
    const interesse = await this.interesses.buscarPorId(interesseId);
    // Interesse de outro estudante responde como inexistente, para não revelar que existe.
    if (!interesse || interesse.estudanteId !== estudanteId) throw new ErroNaoEncontrado('Interesse não encontrado.');
    if (interesse.status !== 'PENDENTE' && interesse.status !== 'ACEITO') {
      throw new ErroConflito(`Este interesse já está ${STATUS_PT[interesse.status]}.`);
    }
    return this.interesses.atualizarStatus(interesseId, 'CANCELADO');
  }

  /**
   * UC10 5a: se o e-mail falhar, o interesse continua registrado.
   * No MVP a falha só é registrada no log; a nova tentativa automática fica para depois.
   */
  private async notificarAnunciante(
    moradia: { titulo: string; anunciante: { nome: string; email: string } },
    estudanteId: number,
    mensagem: string,
  ): Promise<void> {
    try {
      const estudante = await this.usuarios.buscarPorId(estudanteId);
      await this.email.enviarNotificacao(
        moradia.anunciante.email,
        'Novo interessado na sua moradia',
        `${estudante?.nome ?? 'Um estudante'} demonstrou interesse em uma vaga de "${moradia.titulo}": "${mensagem}"`,
      );
    } catch (erro) {
      console.error('Falha ao notificar o anunciante; o interesse foi mantido.', erro);
    }
  }
}
