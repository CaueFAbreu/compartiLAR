import request from 'supertest';
import { criarApp } from '../src/app';
import { dependenciasEmMemoria } from './fakes/memoria';

describe('App', () => {
  const app = criarApp(dependenciasEmMemoria().deps);

  it('GET /saude responde ok', async () => {
    const res = await request(app).get('/saude');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('rota inexistente responde 404 em JSON', async () => {
    const res = await request(app).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ erro: 'Rota não encontrada.' });
  });
});
