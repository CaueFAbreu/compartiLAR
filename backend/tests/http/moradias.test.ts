import request from 'supertest';
import { criarApp } from '../../src/app';
import { TokenService } from '../../src/shared/TokenService';
import { dependenciasEmMemoria } from '../fakes/memoria';

async function montar() {
  const ctx = dependenciasEmMemoria();
  const u = await ctx.repos.usuarios.criar({
    nome: 'Lucas',
    email: 'lucas@ufu.br',
    senhaHash: 'x',
    telefone: '34',
    papel: 'ESTUDANTE',
  });
  const token = new TokenService(ctx.deps.segredoJwt).gerar(u);
  return { ...ctx, app: criarApp(ctx.deps), token };
}

const anuncio = {
  tipo: 'REPUBLICA',
  modalidade: 'VAGAS',
  titulo: 'Rep. Os Calouros',
  descricao: 'Casa grande com quintal, perto do campus e do comércio do bairro.',
  endereco: { logradouro: 'Rua Ituiutaba', numero: '150', bairro: 'Santa Mônica', cep: '38408-180' },
  latitude: -18.9201,
  longitude: -48.2551,
  publico: 'MISTO',
  aceitaPet: true,
  permiteFumar: false,
  permiteVisitas: true,
  numMoradores: 3,
  comodidades: ['Internet'],
  fotos: [{ url: 'https://images.unsplash.com/photo-1', comodo: 'Fachada' }],
  vagas: [{ tipoQuarto: 'INDIVIDUAL', valorAluguel: 600, valorContas: 100, disponivelEm: '2027-01-15' }],
};

describe('Rotas /moradias', () => {
  it('POST exige login', async () => {
    const { app } = await montar();
    expect((await request(app).post('/moradias').send(anuncio)).status).toBe(401);
  });

  it('POST cria o anúncio (US05) e GET /:id mostra os detalhes (US09)', async () => {
    const { app, token } = await montar();
    const criado = await request(app).post('/moradias').set('Authorization', `Bearer ${token}`).send(anuncio);
    expect(criado.status).toBe(201);
    expect(criado.body).toEqual({ id: 1, status: 'ATIVA' });

    const detalhe = await request(app).get('/moradias/1');
    expect(detalhe.status).toBe(200);
    expect(detalhe.body).toMatchObject({ titulo: 'Rep. Os Calouros', fotos: [{ comodo: 'Fachada' }] });
  });

  it('POST responde 400 com os campos inválidos', async () => {
    const { app, token } = await montar();
    const res = await request(app)
      .post('/moradias')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...anuncio, tipo: 'CASTELO', endereco: { ...anuncio.endereco, cep: '123' } });
    expect(res.status).toBe(400);
    expect(res.body.detalhes.map((d: { campo: string }) => d.campo).sort()).toEqual(['endereco.cep', 'tipo']);
  });

  it('GET / aplica os filtros da query string (US07)', async () => {
    const { app, token } = await montar();
    await request(app).post('/moradias').set('Authorization', `Bearer ${token}`).send(anuncio);
    await request(app)
      .post('/moradias')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...anuncio, tipo: 'KITNET', modalidade: 'IMOVEL_INTEIRO', vagas: [{ ...anuncio.vagas[0], valorAluguel: 1200 }] });

    const res = await request(app).get('/moradias?tipos=REPUBLICA,CASA&precoMax=800&campusId=1&ordenacao=menor_valor');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 1, itens: [{ id: 1, valor: 700, distancia: { campusId: 1 } }] });
  });

  it('GET / responde 400 para ordenação desconhecida', async () => {
    const { app } = await montar();
    expect((await request(app).get('/moradias?ordenacao=aleatoria')).status).toBe(400);
  });

  it('GET /mapa devolve os pontos aproximados (US08)', async () => {
    const { app, token } = await montar();
    await request(app).post('/moradias').set('Authorization', `Bearer ${token}`).send(anuncio);
    const res = await request(app).get('/moradias/mapa');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ id: 1, raioMetros: 300 });
  });

  it('GET /:id responde 404 para moradia inexistente e 400 para id inválido', async () => {
    const { app } = await montar();
    expect((await request(app).get('/moradias/99')).status).toBe(404);
    expect((await request(app).get('/moradias/abc')).status).toBe(400);
  });

  it('GET /comodidades lista o catálogo', async () => {
    const { app } = await montar();
    const res = await request(app).get('/comodidades');
    expect(res.body.map((c: { nome: string }) => c.nome)).toContain('Internet');
  });
});
