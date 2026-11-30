import request from 'supertest';
import { criarApp } from '../../src/app';
import { MoradiaService } from '../../src/services/MoradiaService';
import { TokenService } from '../../src/shared/TokenService';
import { dependenciasEmMemoria } from '../fakes/memoria';
import { dadosMoradia } from '../fakes/moradias';

async function montar() {
  const ctx = dependenciasEmMemoria();
  const { usuarios, moradias, campi } = ctx.repos;
  const tokens = new TokenService(ctx.deps.segredoJwt);
  const lucas = await usuarios.criar({ nome: 'Lucas', email: 'lucas@ufu.br', senhaHash: 'x', telefone: '34', papel: 'ESTUDANTE' });
  const ana = await usuarios.criar({ nome: 'Ana', email: 'ana@ufu.br', senhaHash: 'x', telefone: '34', papel: 'ESTUDANTE' });
  const mod = await usuarios.criar({ nome: 'Mod', email: 'mod@ufu.br', senhaHash: 'x', telefone: '34', papel: 'MODERADOR' });
  await new MoradiaService(moradias, campi).anunciar({ id: lucas.id, papel: 'ESTUDANTE' }, dadosMoradia());
  return {
    ...ctx,
    app: criarApp(ctx.deps),
    auth: (u: typeof ana) => ({ Authorization: `Bearer ${tokens.gerar(u)}` }),
    ana,
    mod,
  };
}

const corpo = { mensagem: 'Oi! Procuro vaga a partir de janeiro.' };

describe('Rotas de interesse (US10)', () => {
  it('registra, lista em "meus interesses" e cancela', async () => {
    const { app, auth, ana, email } = await montar();

    const criado = await request(app).post('/vagas/1/interesses').set(auth(ana)).send(corpo);
    expect(criado.status).toBe(201);
    expect(criado.body).toMatchObject({ status: 'PENDENTE', aviso: expect.stringContaining('pendente') });
    expect(email.notificacoes).toHaveLength(1);

    const meus = await request(app).get('/interesses/meus').set(auth(ana));
    expect(meus.status).toBe(200);
    expect(meus.body).toHaveLength(1);
    expect(meus.body[0]).toMatchObject({ moradia: { titulo: 'Rep. Os Calouros' }, vaga: { valorTotal: 700 } });

    const cancelado = await request(app).patch(`/interesses/${criado.body.id}/cancelar`).set(auth(ana));
    expect(cancelado.body.status).toBe('CANCELADO');
  });

  it('responde 409 para interesse repetido', async () => {
    const { app, auth, ana } = await montar();
    await request(app).post('/vagas/1/interesses').set(auth(ana)).send(corpo);
    const res = await request(app).post('/vagas/1/interesses').set(auth(ana)).send(corpo);
    expect(res.status).toBe(409);
  });

  it('exige login de estudante (401 sem token, 403 para moderador)', async () => {
    const { app, auth, mod } = await montar();
    expect((await request(app).post('/vagas/1/interesses').send(corpo)).status).toBe(401);
    expect((await request(app).post('/vagas/1/interesses').set(auth(mod)).send(corpo)).status).toBe(403);
  });

  it('responde 400 para mensagem curta e 404 para vaga inexistente', async () => {
    const { app, auth, ana } = await montar();
    const curta = await request(app).post('/vagas/1/interesses').set(auth(ana)).send({ mensagem: 'oi' });
    expect(curta.status).toBe(400);
    expect(curta.body.detalhes[0].campo).toBe('mensagem');
    expect((await request(app).post('/vagas/99/interesses').set(auth(ana)).send(corpo)).status).toBe(404);
  });
});
