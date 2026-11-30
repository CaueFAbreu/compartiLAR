// Implementações em memória das interfaces de repositório e do e-mail, para testes sem banco.
import type { CodigoVerificacao, Curso, TipoCodigo, Usuario } from '@prisma/client';
import type { Dependencias } from '../../src/container';
import type { CampusComCursos, CampusRepository } from '../../src/repositories/CampusRepository';
import type { CodigoRepository, NovoCodigo } from '../../src/repositories/CodigoRepository';
import type { AtualizacaoUsuario, NovoUsuario, UsuarioRepository } from '../../src/repositories/UsuarioRepository';
import type { EmailService } from '../../src/shared/EmailService';
import { SenhaHasher } from '../../src/shared/SenhaHasher';

export class UsuarioRepositoryMemoria implements UsuarioRepository {
  readonly itens: Usuario[] = [];
  readonly estudantes = new Map<number, { cursoId: number; periodo: number }>();

  async criar({ estudante, ...dados }: NovoUsuario): Promise<Usuario> {
    const usuario: Usuario = {
      id: this.itens.length + 1,
      fotoUrl: null,
      status: 'PENDENTE',
      suspensoAte: null,
      criadoEm: new Date(),
      ...dados,
    };
    this.itens.push(usuario);
    if (estudante) this.estudantes.set(usuario.id, estudante);
    return { ...usuario };
  }

  async buscarPorEmail(email: string) {
    const u = this.itens.find((i) => i.email === email);
    return u ? { ...u } : null;
  }

  async buscarPorId(id: number) {
    const u = this.itens.find((i) => i.id === id);
    return u ? { ...u } : null;
  }

  async atualizar(id: number, dados: AtualizacaoUsuario): Promise<Usuario> {
    const u = this.itens.find((i) => i.id === id);
    if (!u) throw new Error(`Usuário ${id} não existe`);
    Object.assign(u, dados);
    return { ...u };
  }
}

export class CodigoRepositoryMemoria implements CodigoRepository {
  readonly itens: CodigoVerificacao[] = [];
  private proximoId = 1;

  async criar(dados: NovoCodigo): Promise<CodigoVerificacao> {
    const codigo = { id: this.proximoId++, tentativas: 0, ...dados };
    this.itens.push(codigo);
    return { ...codigo };
  }

  async buscarAtual(usuarioId: number, tipo: TipoCodigo) {
    const c = this.itens.filter((i) => i.usuarioId === usuarioId && i.tipo === tipo).at(-1);
    return c ? { ...c } : null;
  }

  async registrarTentativa(id: number): Promise<number> {
    const c = this.itens.find((i) => i.id === id)!;
    c.tentativas += 1;
    return c.tentativas;
  }

  async removerDoUsuario(usuarioId: number, tipo: TipoCodigo): Promise<void> {
    for (let i = this.itens.length - 1; i >= 0; i--) {
      if (this.itens[i].usuarioId === usuarioId && this.itens[i].tipo === tipo) this.itens.splice(i, 1);
    }
  }
}

export class CampusRepositoryMemoria implements CampusRepository {
  readonly campi: CampusComCursos[] = [
    {
      id: 1,
      nome: 'Santa Mônica',
      latitude: -18.9186,
      longitude: -48.2583,
      cursos: [{ id: 1, nome: 'Ciência da Computação', campusId: 1 }],
    },
  ];

  async listar() {
    return this.campi;
  }

  async buscarCurso(id: number): Promise<Curso | null> {
    return this.campi.flatMap((c) => c.cursos).find((c) => c.id === id) ?? null;
  }
}

/** Guarda as mensagens "enviadas" para o teste ler o código. */
export class EmailServiceFake implements EmailService {
  readonly codigos: { email: string; codigo: string; tipo: TipoCodigo }[] = [];
  readonly notificacoes: { email: string; assunto: string; texto: string }[] = [];

  async enviarCodigo(email: string, codigo: string, tipo: TipoCodigo) {
    this.codigos.push({ email, codigo, tipo });
  }

  async enviarNotificacao(email: string, assunto: string, texto: string) {
    this.notificacoes.push({ email, assunto, texto });
  }

  ultimoCodigo(email: string, tipo: TipoCodigo = 'CONFIRMACAO'): string {
    const msg = this.codigos.filter((c) => c.email === email && c.tipo === tipo).at(-1);
    if (!msg) throw new Error(`Nenhum código enviado para ${email}`);
    return msg.codigo;
  }
}

/** Relógio controlável pelo teste. */
export class Relogio {
  constructor(private atual = new Date('2026-12-01T12:00:00Z')) {}
  agora = () => new Date(this.atual);
  avancarMinutos(min: number) {
    this.atual = new Date(this.atual.getTime() + min * 60_000);
  }
}

/** Dependências completas em memória (bcrypt com custo baixo para os testes ficarem rápidos). */
export function dependenciasEmMemoria() {
  const repos = {
    usuarios: new UsuarioRepositoryMemoria(),
    codigos: new CodigoRepositoryMemoria(),
    campi: new CampusRepositoryMemoria(),
  };
  const email = new EmailServiceFake();
  const relogio = new Relogio();
  const deps: Dependencias = {
    repos,
    email,
    segredoJwt: 'segredo-de-teste',
    hasher: new SenhaHasher(4),
    agora: relogio.agora,
  };
  return { deps, repos, email, relogio };
}
