import type { TipoCodigo } from '@prisma/client';

export interface EmailService {
  enviarCodigo(email: string, codigo: string, tipo: TipoCodigo): Promise<void>;
  enviarNotificacao(email: string, assunto: string, texto: string): Promise<void>;
}

/**
 * Envio simulado: escreve a mensagem no terminal do servidor.
 * No MVP não há provedor de e-mail; trocar por SMTP é implementar esta interface.
 */
export class ConsoleEmailService implements EmailService {
  async enviarCodigo(email: string, codigo: string, tipo: TipoCodigo): Promise<void> {
    const assunto = tipo === 'CONFIRMACAO' ? 'Confirme seu e-mail' : 'Redefinição de senha';
    console.log(`[e-mail simulado] Para: ${email} | ${assunto} | Código: ${codigo}`);
  }

  async enviarNotificacao(email: string, assunto: string, texto: string): Promise<void> {
    console.log(`[e-mail simulado] Para: ${email} | ${assunto} | ${texto}`);
  }
}
