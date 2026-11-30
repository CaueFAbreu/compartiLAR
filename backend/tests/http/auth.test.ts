import request from 'supertest';
import { criarApp } from '../../src/app';
import { dependenciasEmMemoria } from '../fakes/memoria';

function montar() {
  const ctx = dependenciasEmMemoria();
  return { ...ctx, app: criarApp(ctx.deps) };
}

const cadastro = {
  nome: 'Ana Souza',
  email: 'ana@ufu.br',
  senha: 'senha1234',
  telefone: '(34) 99999-0000',
  cursoId: 1,
  periodo: 2,
};

describe('Rotas /auth (US01 e US03)', () => {
  it('fluxo completo: cadastro → confirmação → sessão → login', async () => {
    const { app, email } = montar();

    const criado = await request(app).post('/auth/estudantes').send(cadastro);
    expect(criado.status).toBe(201);
    expect(criado.body).toMatchObject({ email: 'ana@ufu.br', status: 'PENDENTE' });
    expect(criado.body).not.toHaveProperty('senhaHash');

    const confirmado = await request(app)
      .post('/auth/confirmar-email')
      .send({ email: 'ana@ufu.br', codigo: email.ultimoCodigo('ana@ufu.br') });
    expect(confirmado.status).toBe(200);
    const { token } = confirmado.body;

    const sessao = await request(app).get('/auth/sessao').set('Authorization', `Bearer ${token}`);
    expect(sessao.status).toBe(200);
    expect(sessao.body.usuario).toMatchObject({ email: 'ana@ufu.br', papel: 'ESTUDANTE' });

    const login = await request(app).post('/auth/login').send({ email: 'ana@ufu.br', senha: 'senha1234' });
    expect(login.status).toBe(200);
    expect(login.body.token).toEqual(expect.any(String));
  });

  it('responde 400 com os campos inválidos', async () => {
    const { app } = montar();
    const res = await request(app).post('/auth/estudantes').send({ ...cadastro, email: 'x', periodo: 0 });
    expect(res.status).toBe(400);
    expect(res.body.detalhes.map((d: { campo: string }) => d.campo).sort()).toEqual(['email', 'periodo']);
  });

  it('responde 400 para e-mail fora da UFU e 409 para e-mail repetido', async () => {
    const { app } = montar();
    expect((await request(app).post('/auth/estudantes').send({ ...cadastro, email: 'a@gmail.com' })).status).toBe(400);
    await request(app).post('/auth/estudantes').send(cadastro);
    expect((await request(app).post('/auth/estudantes').send(cadastro)).status).toBe(409);
  });

  it('responde 403 ao entrar sem confirmar e 401 com senha errada', async () => {
    const { app } = montar();
    await request(app).post('/auth/estudantes').send(cadastro);
    expect((await request(app).post('/auth/login').send({ email: 'ana@ufu.br', senha: 'senha1234' })).status).toBe(403);
    expect((await request(app).post('/auth/login').send({ email: 'ana@ufu.br', senha: 'outra1234' })).status).toBe(401);
  });

  it('responde 401 sem token ou com token inválido', async () => {
    const { app } = montar();
    expect((await request(app).get('/auth/sessao')).status).toBe(401);
    expect((await request(app).get('/auth/sessao').set('Authorization', 'Bearer abc')).status).toBe(401);
  });

  it('redefinição de senha responde 204 e passa a aceitar a nova senha', async () => {
    const { app, email } = montar();
    await request(app).post('/auth/estudantes').send(cadastro);
    await request(app)
      .post('/auth/confirmar-email')
      .send({ email: 'ana@ufu.br', codigo: email.ultimoCodigo('ana@ufu.br') });

    expect((await request(app).post('/auth/redefinir-senha/solicitar').send({ email: 'ana@ufu.br' })).status).toBe(204);
    const codigo = email.ultimoCodigo('ana@ufu.br', 'REDEFINICAO_SENHA');
    const res = await request(app)
      .post('/auth/redefinir-senha')
      .send({ email: 'ana@ufu.br', codigo, novaSenha: 'novaSenha99' });
    expect(res.status).toBe(204);
    expect((await request(app).post('/auth/login').send({ email: 'ana@ufu.br', senha: 'novaSenha99' })).status).toBe(200);
  });
});

describe('GET /campi', () => {
  it('lista os campi com seus cursos', async () => {
    const { app } = montar();
    const res = await request(app).get('/campi');
    expect(res.status).toBe(200);
    expect(res.body[0]).toMatchObject({ nome: 'Santa Mônica', cursos: [{ nome: 'Ciência da Computação' }] });
  });
});
