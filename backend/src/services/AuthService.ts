import { randomInt } from 'node:crypto';
import type { Papel, TipoCodigo, Usuario } from '@prisma/client';
import type { CampusRepository } from '../repositories/CampusRepository';
import type { CodigoRepository } from '../repositories/CodigoRepository';
import type { UsuarioRepository } from '../repositories/UsuarioRepository';
import type { EmailService } from '../shared/EmailService';
import { ErroConflito, ErroNaoAutenticado, ErroNaoEncontrado, ErroProibido, ErroValidacao } from '../shared/erros';
import type { LimitadorTentativas } from '../shared/LimitadorTentativas';
import type { SenhaHasher } from '../shared/SenhaHasher';
import type { TokenService } from '../shared/TokenService';

/** E-mails do domínio ufu.br, incluindo subdomínios (ex.: aluno@ufu.br, x@facom.ufu.br). */
const EMAIL_INSTITUCIONAL = /@([a-z0-9-]+\.)*ufu\.br$/i;
/** Política de senha (US01): mínimo de 8 caracteres, com letras e números. */
const POLITICA_SENHA = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;
const VALIDADE_CODIGO_MS = 30 * 60_000;
const MAX_TENTATIVAS_CODIGO = 5;

export interface CadastroEstudanteDTO {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
  cursoId: number;
  periodo: number;
}

export interface SessaoDTO {
  token: string;
  usuario: { id: number; nome: string; email: string; papel: Papel };
}

export interface DependenciasAuth {
  usuarios: UsuarioRepository;
  codigos: CodigoRepository;
  campi: CampusRepository;
  hasher: SenhaHasher;
  tokens: TokenService;
  email: EmailService;
  limitador: LimitadorTentativas;
  agora?: () => Date;
}

const normalizarEmail = (email: string) => email.trim().toLowerCase();

/** Regras de cadastro (US01) e autenticação (US03). */
export class AuthService {
  private readonly agora: () => Date;

  constructor(private readonly d: DependenciasAuth) {
    this.agora = d.agora ?? (() => new Date());
  }

  // ===== US01: cadastro de estudante =====

  async cadastrarEstudante(dados: CadastroEstudanteDTO): Promise<Usuario> {
    const email = normalizarEmail(dados.email);
    this.validarEmailInstitucional(email);
    this.validarSenha(dados.senha);
    if (await this.d.usuarios.buscarPorEmail(email)) {
      throw new ErroConflito('Este e-mail já está cadastrado. Se esqueceu a senha, use a redefinição de senha.');
    }
    if (!(await this.d.campi.buscarCurso(dados.cursoId))) {
      throw new ErroValidacao('Curso não encontrado.');
    }
    const usuario = await this.d.usuarios.criar({
      nome: dados.nome.trim(),
      email,
      senhaHash: await this.d.hasher.gerarHash(dados.senha),
      telefone: dados.telefone.trim(),
      papel: 'ESTUDANTE',
      estudante: { cursoId: dados.cursoId, periodo: dados.periodo },
    });
    await this.enviarNovoCodigo(usuario, 'CONFIRMACAO');
    return usuario;
  }

  /** Ativa a conta com o código recebido e já inicia a sessão (UC01, passos 5 a 7). */
  async confirmarEmail(email: string, codigo: string): Promise<SessaoDTO> {
    const usuario = await this.d.usuarios.buscarPorEmail(normalizarEmail(email));
    if (!usuario) throw new ErroNaoEncontrado('Conta não encontrada.');
    if (usuario.status !== 'PENDENTE') throw new ErroConflito('Esta conta já foi confirmada.');
    await this.verificarCodigo(usuario, 'CONFIRMACAO', codigo);
    const ativo = await this.d.usuarios.atualizar(usuario.id, { status: 'ATIVO' });
    await this.d.codigos.removerDoUsuario(usuario.id, 'CONFIRMACAO');
    return this.criarSessao(ativo);
  }

  /** UC01 5b / UC03 3a. Não revela se o e-mail existe. */
  async reenviarCodigoConfirmacao(email: string): Promise<void> {
    const usuario = await this.d.usuarios.buscarPorEmail(normalizarEmail(email));
    if (usuario?.status === 'PENDENTE') await this.enviarNovoCodigo(usuario, 'CONFIRMACAO');
  }

  // ===== US03: autenticação =====

  async login(emailInformado: string, senha: string): Promise<SessaoDTO> {
    const email = normalizarEmail(emailInformado);
    this.d.limitador.verificar(email);
    const usuario = await this.d.usuarios.buscarPorEmail(email);
    const credenciaisOk = usuario !== null && (await this.d.hasher.comparar(senha, usuario.senhaHash));
    if (!usuario || !credenciaisOk) {
      this.d.limitador.registrarFalha(email);
      throw new ErroNaoAutenticado('E-mail ou senha inválidos.');
    }
    this.d.limitador.limpar(email);

    if (usuario.status === 'PENDENTE') {
      throw new ErroProibido('Confirme seu e-mail antes de entrar. Você pode pedir o reenvio do código.');
    }
    if (usuario.status === 'SUSPENSO') {
      const ate = usuario.suspensoAte;
      if (!ate || ate > this.agora()) {
        const quando = ate ? ` até ${ate.toLocaleDateString('pt-BR')}` : '';
        throw new ErroProibido(`Sua conta está suspensa${quando}.`);
      }
      return this.criarSessao(await this.d.usuarios.atualizar(usuario.id, { status: 'ATIVO', suspensoAte: null }));
    }
    return this.criarSessao(usuario);
  }

  /** UC03 2b. Responde igual para e-mails cadastrados ou não, para não revelar contas. */
  async solicitarRedefinicaoSenha(email: string): Promise<void> {
    const usuario = await this.d.usuarios.buscarPorEmail(normalizarEmail(email));
    if (usuario) await this.enviarNovoCodigo(usuario, 'REDEFINICAO_SENHA');
  }

  async redefinirSenha(email: string, codigo: string, novaSenha: string): Promise<void> {
    this.validarSenha(novaSenha);
    const usuario = await this.d.usuarios.buscarPorEmail(normalizarEmail(email));
    if (!usuario) throw new ErroValidacao('Código inválido.');
    await this.verificarCodigo(usuario, 'REDEFINICAO_SENHA', codigo);
    await this.d.usuarios.atualizar(usuario.id, { senhaHash: await this.d.hasher.gerarHash(novaSenha) });
    await this.d.codigos.removerDoUsuario(usuario.id, 'REDEFINICAO_SENHA');
    this.d.limitador.limpar(usuario.email);
  }

  // ===== Auxiliares =====

  private validarEmailInstitucional(email: string): void {
    if (!EMAIL_INSTITUCIONAL.test(email)) {
      throw new ErroValidacao('Contas de estudante exigem o e-mail institucional da UFU (@ufu.br).');
    }
  }

  private validarSenha(senha: string): void {
    if (!POLITICA_SENHA.test(senha)) {
      throw new ErroValidacao('A senha deve ter no mínimo 8 caracteres, com letras e números.');
    }
  }

  /** Invalida códigos anteriores do mesmo tipo, cria um novo de 6 dígitos e devolve o código em claro. */
  private async gerarCodigo(usuarioId: number, tipo: TipoCodigo): Promise<string> {
    await this.d.codigos.removerDoUsuario(usuarioId, tipo);
    const codigo = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.d.codigos.criar({
      usuarioId,
      tipo,
      codigoHash: await this.d.hasher.gerarHash(codigo),
      expiraEm: new Date(this.agora().getTime() + VALIDADE_CODIGO_MS),
    });
    return codigo;
  }

  private async enviarNovoCodigo(usuario: Usuario, tipo: TipoCodigo): Promise<void> {
    const codigo = await this.gerarCodigo(usuario.id, tipo);
    await this.d.email.enviarCodigo(usuario.email, codigo, tipo);
  }

  /** UC01 extensões 5a e 5b: código incorreto (até 5 tentativas) ou expirado (30 min). */
  private async verificarCodigo(usuario: Usuario, tipo: TipoCodigo, codigo: string): Promise<void> {
    const atual = await this.d.codigos.buscarAtual(usuario.id, tipo);
    if (!atual) throw new ErroValidacao('Nenhum código ativo. Solicite um novo código.');
    if (atual.expiraEm <= this.agora()) {
      await this.enviarNovoCodigo(usuario, tipo);
      throw new ErroValidacao('O código expirou. Enviamos um novo código para o seu e-mail.');
    }
    if (await this.d.hasher.comparar(codigo, atual.codigoHash)) return;

    const tentativas = await this.d.codigos.registrarTentativa(atual.id);
    if (tentativas >= MAX_TENTATIVAS_CODIGO) {
      await this.enviarNovoCodigo(usuario, tipo);
      throw new ErroValidacao('Código incorreto 5 vezes. Enviamos um novo código para o seu e-mail.');
    }
    const restantes = MAX_TENTATIVAS_CODIGO - tentativas;
    throw new ErroValidacao(`Código incorreto. ${restantes === 1 ? 'Resta 1 tentativa' : `Restam ${restantes} tentativas`}.`);
  }

  private criarSessao(usuario: Usuario): SessaoDTO {
    return {
      token: this.d.tokens.gerar(usuario),
      usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, papel: usuario.papel },
    };
  }
}
