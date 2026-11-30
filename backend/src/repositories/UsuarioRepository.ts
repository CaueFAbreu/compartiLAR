import type { Papel, Usuario } from '@prisma/client';

export interface NovoUsuario {
  nome: string;
  email: string;
  senhaHash: string;
  telefone: string;
  papel: Papel;
  estudante?: { cursoId: number; periodo: number };
}

export type AtualizacaoUsuario = Partial<
  Pick<Usuario, 'nome' | 'telefone' | 'fotoUrl' | 'senhaHash' | 'status' | 'suspensoAte'>
>;

export interface UsuarioRepository {
  criar(dados: NovoUsuario): Promise<Usuario>;
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorId(id: number): Promise<Usuario | null>;
  atualizar(id: number, dados: AtualizacaoUsuario): Promise<Usuario>;
}
