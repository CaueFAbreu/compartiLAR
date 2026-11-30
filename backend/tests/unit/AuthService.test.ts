import { AuthService, type CadastroEstudanteDTO } from '../../src/services/AuthService';
import {
  ErroConflito,
  ErroMuitasTentativas,
  ErroNaoAutenticado,
  ErroProibido,
  ErroValidacao,
} from '../../src/shared/erros';
import { LimitadorTentativas } from '../../src/shared/LimitadorTentativas';
import { SenhaHasher } from '../../src/shared/SenhaHasher';
import { TokenService } from '../../src/shared/TokenService';
import {
  CampusRepositoryMemoria,
  CodigoRepositoryMemoria,
  EmailServiceFake,
  Relogio,
  UsuarioRepositoryMemoria,
} from '../fakes/memoria';

function montar() {
  const usuarios = new UsuarioRepositoryMemoria();
  const codigos = new CodigoRepositoryMemoria();
  const email = new EmailServiceFake();
  const relogio = new Relogio();
  const tokens = new TokenService('segredo-de-teste');
  const service = new AuthService({
    usuarios,
    codigos,
    campi: new CampusRepositoryMemoria(),
    hasher: new SenhaHasher(4),
    tokens,
    email,
    limitador: new LimitadorTentativas(5, 15 * 60_000, 15 * 60_000, relogio.agora),
    agora: relogio.agora,
  });
  return { service, usuarios, codigos, email, relogio, tokens };
}

const dados = (extra: Partial<CadastroEstudanteDTO> = {}): CadastroEstudanteDTO => ({
  nome: 'Ana Souza',
  email: 'ana@ufu.br',
  senha: 'senha1234',
  telefone: '(34) 99999-0000',
  cursoId: 1,
  periodo: 2,
  ...extra,
});

/** Cadastra e confirma uma conta, deixando-a ativa. */
async function contaAtiva(ctx: ReturnType<typeof montar>, email = 'ana@ufu.br') {
  await ctx.service.cadastrarEstudante(dados({ email }));
  await ctx.service.confirmarEmail(email, ctx.email.ultimoCodigo(email));
}

describe('AuthService.cadastrarEstudante (US01)', () => {
  it('cria a conta pendente, guarda só o hash da senha e envia um código de 6 dígitos', async () => {
    const ctx = montar();
    const usuario = await ctx.service.cadastrarEstudante(dados());

    expect(usuario.status).toBe('PENDENTE');
    expect(usuario.papel).toBe('ESTUDANTE');
    expect(usuario.senhaHash).not.toBe('senha1234');
    expect(ctx.usuarios.estudantes.get(usuario.id)).toEqual({ cursoId: 1, periodo: 2 });
    expect(ctx.email.ultimoCodigo('ana@ufu.br')).toMatch(/^\d{6}$/);
  });

  it('normaliza o e-mail para minúsculas', async () => {
    const ctx = montar();
    const usuario = await ctx.service.cadastrarEstudante(dados({ email: '  Ana@UFU.br ' }));
    expect(usuario.email).toBe('ana@ufu.br');
  });

  it('aceita subdomínios da UFU', async () => {
    const ctx = montar();
    await expect(ctx.service.cadastrarEstudante(dados({ email: 'ana@facom.ufu.br' }))).resolves.toBeDefined();
  });

  it.each(['ana@gmail.com', 'ana@notufu.br', 'ana@ufu.br.fake.com'])('recusa e-mail fora do domínio: %s', async (email) => {
    const ctx = montar();
    await expect(ctx.service.cadastrarEstudante(dados({ email }))).rejects.toThrow(ErroValidacao);
  });

  it.each(['curta1', 'somenteletras', '12345678'])('recusa senha fora da política: %s', async (senha) => {
    const ctx = montar();
    await expect(ctx.service.cadastrarEstudante(dados({ senha }))).rejects.toThrow(
      'A senha deve ter no mínimo 8 caracteres, com letras e números.',
    );
  });

  it('recusa e-mail já cadastrado, mesmo com letras maiúsculas', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    await expect(ctx.service.cadastrarEstudante(dados({ email: 'ANA@ufu.br' }))).rejects.toThrow(ErroConflito);
  });

  it('recusa curso inexistente', async () => {
    const ctx = montar();
    await expect(ctx.service.cadastrarEstudante(dados({ cursoId: 99 }))).rejects.toThrow('Curso não encontrado.');
  });
});

describe('AuthService.confirmarEmail (US01)', () => {
  it('ativa a conta com o código correto e devolve uma sessão válida', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    const sessao = await ctx.service.confirmarEmail('ana@ufu.br', ctx.email.ultimoCodigo('ana@ufu.br'));

    expect(sessao.usuario).toMatchObject({ email: 'ana@ufu.br', papel: 'ESTUDANTE' });
    expect(ctx.tokens.verificar(sessao.token).email).toBe('ana@ufu.br');
    expect((await ctx.usuarios.buscarPorEmail('ana@ufu.br'))?.status).toBe('ATIVO');
    expect(ctx.codigos.itens).toHaveLength(0);
  });

  it('informa as tentativas restantes quando o código está errado', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    await expect(ctx.service.confirmarEmail('ana@ufu.br', '000000')).rejects.toThrow('Restam 4 tentativas');
  });

  it('na 5ª tentativa errada invalida o código e envia um novo', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    const primeiro = ctx.email.ultimoCodigo('ana@ufu.br');
    const errado = primeiro === '000000' ? '111111' : '000000';
    for (let i = 0; i < 4; i++) await expect(ctx.service.confirmarEmail('ana@ufu.br', errado)).rejects.toThrow();

    await expect(ctx.service.confirmarEmail('ana@ufu.br', errado)).rejects.toThrow('Enviamos um novo código');
    expect(ctx.email.codigos).toHaveLength(2);
    await expect(ctx.service.confirmarEmail('ana@ufu.br', primeiro)).rejects.toThrow(ErroValidacao);
  });

  it('com código expirado (30 min), envia um novo', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    const codigo = ctx.email.ultimoCodigo('ana@ufu.br');
    ctx.relogio.avancarMinutos(31);

    await expect(ctx.service.confirmarEmail('ana@ufu.br', codigo)).rejects.toThrow('O código expirou');
    expect(ctx.email.codigos).toHaveLength(2);
  });

  it('recusa confirmar uma conta já ativa', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await expect(ctx.service.confirmarEmail('ana@ufu.br', '123456')).rejects.toThrow(ErroConflito);
  });

  it('reenvia o código só para contas pendentes', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    await ctx.service.reenviarCodigoConfirmacao('ana@ufu.br');
    await ctx.service.reenviarCodigoConfirmacao('ninguem@ufu.br');
    expect(ctx.email.codigos).toHaveLength(2);
  });
});

describe('AuthService.login (US03)', () => {
  it('inicia a sessão com credenciais corretas', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    const sessao = await ctx.service.login('ANA@ufu.br', 'senha1234');
    expect(sessao.usuario.nome).toBe('Ana Souza');
  });

  it('usa a mesma mensagem para senha errada e e-mail inexistente', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await expect(ctx.service.login('ana@ufu.br', 'errada123')).rejects.toThrow('E-mail ou senha inválidos.');
    await expect(ctx.service.login('ninguem@ufu.br', 'senha1234')).rejects.toThrow('E-mail ou senha inválidos.');
  });

  it('recusa conta pendente de confirmação', async () => {
    const ctx = montar();
    await ctx.service.cadastrarEstudante(dados());
    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).rejects.toThrow(ErroProibido);
  });

  it('recusa conta suspensa e informa a data de término', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await ctx.usuarios.atualizar(1, { status: 'SUSPENSO', suspensoAte: new Date('2026-12-10T12:00:00Z') });
    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).rejects.toThrow('suspensa até 10/12/2026');
  });

  it('reativa a conta quando a suspensão já terminou', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await ctx.usuarios.atualizar(1, { status: 'SUSPENSO', suspensoAte: new Date('2026-11-01T00:00:00Z') });
    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).resolves.toBeDefined();
    expect((await ctx.usuarios.buscarPorId(1))?.status).toBe('ATIVO');
  });

  it('bloqueia por 15 min após 5 falhas em 15 min, mesmo com a senha certa', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    for (let i = 0; i < 5; i++) {
      await expect(ctx.service.login('ana@ufu.br', 'errada123')).rejects.toThrow(ErroNaoAutenticado);
    }
    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).rejects.toThrow(ErroMuitasTentativas);

    ctx.relogio.avancarMinutos(16);
    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).resolves.toBeDefined();
  });
});

describe('AuthService redefinição de senha (US03)', () => {
  it('troca a senha com o código enviado e permite entrar com a nova', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await ctx.service.solicitarRedefinicaoSenha('ana@ufu.br');
    const codigo = ctx.email.ultimoCodigo('ana@ufu.br', 'REDEFINICAO_SENHA');

    await ctx.service.redefinirSenha('ana@ufu.br', codigo, 'novaSenha99');

    await expect(ctx.service.login('ana@ufu.br', 'senha1234')).rejects.toThrow(ErroNaoAutenticado);
    await expect(ctx.service.login('ana@ufu.br', 'novaSenha99')).resolves.toBeDefined();
  });

  it('não envia nada nem revela quando o e-mail não existe', async () => {
    const ctx = montar();
    await expect(ctx.service.solicitarRedefinicaoSenha('ninguem@ufu.br')).resolves.toBeUndefined();
    expect(ctx.email.codigos).toHaveLength(0);
  });

  it('recusa nova senha fora da política', async () => {
    const ctx = montar();
    await contaAtiva(ctx);
    await ctx.service.solicitarRedefinicaoSenha('ana@ufu.br');
    const codigo = ctx.email.ultimoCodigo('ana@ufu.br', 'REDEFINICAO_SENHA');
    await expect(ctx.service.redefinirSenha('ana@ufu.br', codigo, 'fraca')).rejects.toThrow(ErroValidacao);
  });
});
