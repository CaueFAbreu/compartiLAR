import { ErroMuitasTentativas } from './erros';

interface Registro {
  falhas: number[];
  bloqueadoAte?: number;
}

/**
 * Bloqueia uma chave (ex.: e-mail) após N falhas dentro de uma janela de tempo.
 * Mantido em memória: suficiente para uma única instância do servidor.
 */
export class LimitadorTentativas {
  private readonly registros = new Map<string, Registro>();

  constructor(
    private readonly maxFalhas = 5,
    private readonly janelaMs = 15 * 60_000,
    private readonly bloqueioMs = 15 * 60_000,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  verificar(chave: string): void {
    const bloqueadoAte = this.registros.get(chave)?.bloqueadoAte;
    const agora = this.agora().getTime();
    if (bloqueadoAte && bloqueadoAte > agora) {
      const minutos = Math.ceil((bloqueadoAte - agora) / 60_000);
      throw new ErroMuitasTentativas(`Muitas tentativas sem sucesso. Tente novamente em ${minutos} min.`);
    }
  }

  registrarFalha(chave: string): void {
    const agora = this.agora().getTime();
    const registro = this.registros.get(chave) ?? { falhas: [] };
    registro.falhas = [...registro.falhas.filter((t) => agora - t < this.janelaMs), agora];
    if (registro.falhas.length >= this.maxFalhas) {
      registro.bloqueadoAte = agora + this.bloqueioMs;
      registro.falhas = [];
    }
    this.registros.set(chave, registro);
  }

  limpar(chave: string): void {
    this.registros.delete(chave);
  }
}
