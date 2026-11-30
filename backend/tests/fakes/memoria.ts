// Implementações em memória das interfaces de repositório e do e-mail, para testes sem banco.
import type { CodigoVerificacao, Comodidade, Curso, Moradia, TipoCodigo, Usuario } from '@prisma/client';
import type { Dependencias } from '../../src/container';
import type { CampusComCursos, CampusRepository } from '../../src/repositories/CampusRepository';
import type { CodigoRepository, NovoCodigo } from '../../src/repositories/CodigoRepository';
import type {
  MoradiaDetalhada,
  MoradiaParaBusca,
  MoradiaRepository,
  NovaMoradiaCompleta,
  VagaInfo,
} from '../../src/repositories/MoradiaRepository';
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
    {
      id: 2,
      nome: 'Umuarama',
      latitude: -18.8843,
      longitude: -48.2589,
      cursos: [{ id: 2, nome: 'Medicina', campusId: 2 }],
    },
  ];

  async listar() {
    return this.campi;
  }

  async buscarCurso(id: number): Promise<Curso | null> {
    return this.campi.flatMap((c) => c.cursos).find((c) => c.id === id) ?? null;
  }
}

type MoradiaGuardada = NovaMoradiaCompleta & {
  id: number;
  criadoEm: Date;
  ocultaModeracao: boolean;
  vagasGuardadas: VagaInfo[];
  avaliacoes: MoradiaDetalhada['avaliacoes'];
};

export class MoradiaRepositoryMemoria implements MoradiaRepository {
  readonly itens: MoradiaGuardada[] = [];
  readonly comodidades: Comodidade[] = [
    { id: 1, nome: 'Internet' },
    { id: 2, nome: 'Garagem' },
    { id: 3, nome: 'Lavanderia' },
  ];
  private proximaVaga = 1;

  constructor(
    private readonly campi: CampusRepositoryMemoria,
    private readonly usuarios: UsuarioRepositoryMemoria,
  ) {}

  async criar(dados: NovaMoradiaCompleta): Promise<Moradia> {
    const id = this.itens.length + 1;
    const guardada: MoradiaGuardada = {
      ...dados,
      id,
      // Datas crescentes para a ordenação "mais recentes" ser determinística.
      criadoEm: new Date(Date.UTC(2026, 10, 1, 0, id)),
      ocultaModeracao: false,
      vagasGuardadas: dados.vagas.map((v) => ({ ...v, id: this.proximaVaga++, status: 'DISPONIVEL' })),
      avaliacoes: [],
    };
    this.itens.push(guardada);
    const { vagas: _v, fotos: _f, comodidadeIds: _c, distancias: _d, vagasGuardadas: _vg, avaliacoes: _a, ...moradia } =
      guardada;
    return moradia;
  }

  async listarVisiveis(): Promise<MoradiaParaBusca[]> {
    return this.itens
      .filter((m) => m.status === 'ATIVA' && !m.ocultaModeracao && m.vagasGuardadas.some((v) => v.status === 'DISPONIVEL'))
      .map((m) => ({
        ...this.base(m),
        fotoCapa: m.fotos[0]?.url ?? null,
        vagas: m.vagasGuardadas.filter((v) => v.status === 'DISPONIVEL'),
      }));
  }

  async buscarDetalhe(id: number): Promise<MoradiaDetalhada | null> {
    const m = this.itens.find((i) => i.id === id);
    if (!m) return null;
    const anunciante = this.usuarios.itens.find((u) => u.id === m.anuncianteId)!;
    return {
      ...this.base(m),
      descricao: m.descricao,
      status: m.status,
      ocultaModeracao: m.ocultaModeracao,
      aceitaPet: m.aceitaPet,
      permiteFumar: m.permiteFumar,
      permiteVisitas: m.permiteVisitas,
      numMoradores: m.numMoradores,
      divisaoDespesas: m.divisaoDespesas,
      mobiliaInclusa: m.mobiliaInclusa,
      fotos: m.fotos.map(({ url, comodo }) => ({ url, comodo })),
      vagas: m.vagasGuardadas,
      anunciante: { id: anunciante.id, nome: anunciante.nome, papel: anunciante.papel, verificado: false },
      moradores: [],
      avaliacoes: m.avaliacoes,
    };
  }

  async listarComodidades() {
    return this.comodidades;
  }

  private base(m: MoradiaGuardada) {
    return {
      id: m.id,
      titulo: m.titulo,
      tipo: m.tipo,
      modalidade: m.modalidade,
      bairro: m.bairro,
      publico: m.publico,
      latitude: m.latitude,
      longitude: m.longitude,
      criadoEm: m.criadoEm,
      comodidades: m.comodidadeIds.map((cid) => this.comodidades.find((c) => c.id === cid)!.nome),
      distancias: m.distancias.map((d) => ({
        ...d,
        campusNome: this.campi.campi.find((c) => c.id === d.campusId)!.nome,
      })),
    };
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
  const usuarios = new UsuarioRepositoryMemoria();
  const campi = new CampusRepositoryMemoria();
  const repos = {
    usuarios,
    codigos: new CodigoRepositoryMemoria(),
    campi,
    moradias: new MoradiaRepositoryMemoria(campi, usuarios),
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
