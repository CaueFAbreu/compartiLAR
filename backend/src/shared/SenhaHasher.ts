import bcrypt from 'bcryptjs';

/** Gera e compara hashes com bcrypt (senhas e códigos de verificação). */
export class SenhaHasher {
  constructor(private readonly custo = 10) {}

  gerarHash(texto: string): Promise<string> {
    return bcrypt.hash(texto, this.custo);
  }

  comparar(texto: string, hash: string): Promise<boolean> {
    return bcrypt.compare(texto, hash);
  }
}
