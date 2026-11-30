import { filtrosBuscaSchema } from '../../src/dtos/moradia';
import { BuscaService } from '../../src/services/BuscaService';
import { MoradiaService } from '../../src/services/MoradiaService';
import { CalculadoraDistancia } from '../../src/shared/CalculadoraDistancia';
import { ErroNaoEncontrado, ErroValidacao } from '../../src/shared/erros';
import { CampusRepositoryMemoria, MoradiaRepositoryMemoria, UsuarioRepositoryMemoria } from '../fakes/memoria';
import { PERTO_UMUARAMA, dadosMoradia, vaga } from '../fakes/moradias';

async function montar() {
  const campi = new CampusRepositoryMemoria();
  const usuarios = new UsuarioRepositoryMemoria();
  await usuarios.criar({ nome: 'Lucas', email: 'lucas@ufu.br', senhaHash: 'x', telefone: '34', papel: 'ESTUDANTE' });
  const moradias = new MoradiaRepositoryMemoria(campi, usuarios);
  const anunciar = (extra: Record<string, unknown> = {}) =>
    new MoradiaService(moradias, campi).anunciar({ id: 1, papel: 'ESTUDANTE' }, dadosMoradia(extra));
  return { busca: new BuscaService(moradias, campi), moradias, anunciar };
}

/** Filtros como chegam da query string, com os valores padrão do schema. */
const filtros = (q: Record<string, string> = {}) => filtrosBuscaSchema.parse(q);
const ids = (r: { itens: { id: number }[] }) => r.itens.map((i) => i.id);

describe('BuscaService.buscar (US07)', () => {
  it('mostra só moradias ativas, não ocultas e com vaga disponível', async () => {
    const { busca, moradias, anunciar } = await montar();
    await anunciar(); // 1: visível
    await anunciar(); // 2: pausada
    await anunciar(); // 3: oculta pela moderação
    await anunciar(); // 4: vaga ocupada
    moradias.itens[1].status = 'PAUSADA';
    moradias.itens[2].ocultaModeracao = true;
    moradias.itens[3].vagasGuardadas[0].status = 'OCUPADA';

    expect(ids(await busca.buscar(filtros()))).toEqual([1]);
  });

  describe('RN01: valor exibido', () => {
    it('soma aluguel, contas e condomínio e mostra o menor valor com "a partir de"', async () => {
      const { busca, anunciar } = await montar();
      await anunciar({ vagas: [vaga(700, { valorCondominio: 50 }), vaga(500)] });
      const [item] = (await busca.buscar(filtros())).itens;
      expect(item.valor).toBe(600);
      expect(item.valorAPartirDe).toBe(true);
    });

    it('não usa "a partir de" quando todas as vagas têm o mesmo valor', async () => {
      const { busca, anunciar } = await montar();
      await anunciar({ vagas: [vaga(500), vaga(500)] });
      expect((await busca.buscar(filtros())).itens[0].valorAPartirDe).toBe(false);
    });

    it('inclui a moradia se ao menos uma vaga cabe na faixa e mostra o valor dessa vaga', async () => {
      const { busca, anunciar } = await montar();
      await anunciar({ vagas: [vaga(500), vaga(800)] }); // totais 600 e 900
      const r = await busca.buscar(filtros({ precoMin: '700', precoMax: '1000' }));
      expect(r.itens[0]).toMatchObject({ valor: 900, valorAPartirDe: false });
      expect((await busca.buscar(filtros({ precoMax: '550' }))).total).toBe(0);
    });

    it('considera só as vagas do tipo de quarto filtrado', async () => {
      const { busca, anunciar } = await montar();
      await anunciar({ vagas: [vaga(400, { tipoQuarto: 'COMPARTILHADO' }), vaga(700)] });
      const [item] = (await busca.buscar(filtros({ tipoQuarto: 'INDIVIDUAL' }))).itens;
      expect(item.valor).toBe(800);
    });
  });

  it('combina filtros de tipo, público e comodidades', async () => {
    const { busca, anunciar } = await montar();
    await anunciar({ tipo: 'REPUBLICA', publico: 'FEMININO', comodidades: ['Internet', 'Garagem'] }); // 1
    await anunciar({ tipo: 'REPUBLICA', publico: 'MASCULINO', comodidades: ['Internet', 'Garagem'] }); // 2
    await anunciar({ tipo: 'CASA', publico: 'FEMININO', comodidades: ['Internet', 'Garagem'] }); // 3
    await anunciar({ tipo: 'REPUBLICA', publico: 'FEMININO', comodidades: ['Internet'] }); // 4

    const r = await busca.buscar(filtros({ tipos: 'REPUBLICA,KITNET', publico: 'FEMININO', comodidades: 'internet,garagem' }));
    expect(ids(r)).toEqual([1]);
  });

  describe('RN02: distância ao campus', () => {
    it('mostra a distância e o tempo a pé até o campus escolhido', async () => {
      const { busca, anunciar } = await montar();
      await anunciar();
      const { distancia } = (await busca.buscar(filtros({ campusId: '2' }))).itens[0];
      expect(distancia).toMatchObject({ campusId: 2, campusNome: 'Umuarama' });
      expect(distancia!.minutosAPe).toBe(Math.round(distancia!.metros / 80));
    });

    it('sem campus escolhido, usa o campus mais próximo', async () => {
      const { busca, anunciar } = await montar();
      await anunciar(PERTO_UMUARAMA);
      expect((await busca.buscar(filtros())).itens[0].distancia?.campusNome).toBe('Umuarama');
    });

    it('filtra pela distância máxima até o campus escolhido', async () => {
      const { busca, anunciar } = await montar();
      await anunciar(); // perto do Santa Mônica
      await anunciar(PERTO_UMUARAMA);
      expect(ids(await busca.buscar(filtros({ campusId: '1', distanciaMax: '1000' })))).toEqual([1]);
    });

    it('recusa campus inexistente', async () => {
      const { busca } = await montar();
      await expect(busca.buscar(filtros({ campusId: '99' }))).rejects.toThrow(ErroValidacao);
    });
  });

  it('ordena por menor valor, menor distância ou mais recentes', async () => {
    const { busca, anunciar } = await montar();
    await anunciar({ vagas: [vaga(900)] }); // 1: caro, perto do Santa Mônica
    await anunciar({ vagas: [vaga(400)], ...PERTO_UMUARAMA }); // 2: barato, longe do Santa Mônica
    await anunciar({ vagas: [vaga(600)] }); // 3: médio, perto do Santa Mônica

    expect(ids(await busca.buscar(filtros({ ordenacao: 'menor_valor' })))).toEqual([2, 3, 1]);
    expect(ids(await busca.buscar(filtros({ ordenacao: 'menor_distancia', campusId: '1' })))).toEqual([3, 1, 2]);
    expect(ids(await busca.buscar(filtros()))).toEqual([3, 2, 1]);
  });

  it('pagina os resultados', async () => {
    const { busca, anunciar } = await montar();
    for (let i = 0; i < 5; i++) await anunciar();
    const r = await busca.buscar(filtros({ pagina: '2', porPagina: '2' }));
    expect(r).toMatchObject({ pagina: 2, porPagina: 2, total: 5, totalPaginas: 3 });
    expect(ids(r)).toEqual([3, 2]);
  });

  it('recusa valor mínimo maior que o máximo', async () => {
    const { busca } = await montar();
    await expect(busca.buscar(filtros({ precoMin: '900', precoMax: '500' }))).rejects.toThrow(ErroValidacao);
  });
});

describe('BuscaService.listarParaMapa (US08)', () => {
  it('devolve um ponto aproximado, a até 300 m do real, e nunca o ponto exato', async () => {
    const { busca, anunciar } = await montar();
    await anunciar();
    const [ponto] = await busca.listarParaMapa(filtros());
    const real = { latitude: -18.9201, longitude: -48.2551 };
    expect(ponto).not.toMatchObject(real);
    expect(CalculadoraDistancia.haversineMetros(real, ponto)).toBeLessThanOrEqual(300);
    expect(ponto).toMatchObject({ raioMetros: 300, valor: 700 });
  });

  it('aplica os mesmos filtros da busca', async () => {
    const { busca, anunciar } = await montar();
    await anunciar({ vagas: [vaga(900)] });
    await anunciar({ vagas: [vaga(400)] });
    expect((await busca.listarParaMapa(filtros({ precoMax: '600' }))).map((p) => p.id)).toEqual([2]);
  });
});

describe('BuscaService.detalhar (US09)', () => {
  it('mostra os detalhes sem o endereço exato', async () => {
    const { busca, anunciar } = await montar();
    await anunciar({ vagas: [vaga(600, { valorCondominio: 80 })] });
    const d = await busca.detalhar(1);

    expect(d).toMatchObject({ titulo: 'Rep. Os Calouros', bairro: 'Santa Mônica', anunciante: { nome: 'Lucas' } });
    expect(d.vagas[0].valorTotal).toBe(780);
    expect(d.distancias).toHaveLength(2);
    expect(d.localizacaoAproximada.raioMetros).toBe(300);
    expect(JSON.stringify(d)).not.toContain('Ituiutaba');
    expect(d.avaliacoes).toEqual({ media: null, total: 0 });
  });

  it('calcula a nota média das avaliações', async () => {
    const { busca, moradias, anunciar } = await montar();
    await anunciar();
    moradias.itens[0].avaliacoes.push(
      { custoBeneficio: 5, localizacao: 4, conservacao: 3, convivencia: null }, // 4,0
      { custoBeneficio: 5, localizacao: 5, conservacao: 5, convivencia: 4 }, // 4,75
    );
    expect((await busca.detalhar(1)).avaliacoes).toEqual({ media: 4.4, total: 2 });
  });

  it('não mostra moradias removidas ou ocultas', async () => {
    const { busca, moradias, anunciar } = await montar();
    await anunciar();
    await anunciar();
    moradias.itens[0].status = 'REMOVIDA';
    moradias.itens[1].ocultaModeracao = true;
    await expect(busca.detalhar(1)).rejects.toThrow(ErroNaoEncontrado);
    await expect(busca.detalhar(2)).rejects.toThrow(ErroNaoEncontrado);
    await expect(busca.detalhar(99)).rejects.toThrow(ErroNaoEncontrado);
  });

  it('anúncio pausado ou aguardando só aparece para o próprio anunciante', async () => {
    const { busca, moradias, anunciar } = await montar();
    await anunciar();
    moradias.itens[0].status = 'AGUARDANDO';
    await expect(busca.detalhar(1)).rejects.toThrow(ErroNaoEncontrado);
    await expect(busca.detalhar(1, 2)).rejects.toThrow(ErroNaoEncontrado);
    await expect(busca.detalhar(1, 1)).resolves.toMatchObject({ id: 1 });
  });
});
