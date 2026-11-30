import { MoradiaService } from '../../src/services/MoradiaService';
import { ErroProibido, ErroValidacao } from '../../src/shared/erros';
import { CampusRepositoryMemoria, MoradiaRepositoryMemoria, UsuarioRepositoryMemoria } from '../fakes/memoria';
import { dadosMoradia, vaga } from '../fakes/moradias';

function montar() {
  const campi = new CampusRepositoryMemoria();
  const moradias = new MoradiaRepositoryMemoria(campi, new UsuarioRepositoryMemoria());
  return { service: new MoradiaService(moradias, campi), moradias };
}

const estudante = { id: 1, papel: 'ESTUDANTE' as const };

describe('MoradiaService.anunciar (US05)', () => {
  it('cria o anúncio ativo, com a distância até cada campus e o CEP normalizado', async () => {
    const { service, moradias } = montar();
    const moradia = await service.anunciar(estudante, dadosMoradia());

    expect(moradia.status).toBe('ATIVA');
    const salvo = moradias.itens[0];
    expect(salvo.cep).toBe('38408-180');
    expect(salvo.distancias.map((d) => d.campusId)).toEqual([1, 2]);
    const santaMonica = salvo.distancias.find((d) => d.campusId === 1)!;
    expect(santaMonica.distanciaMetros).toBeGreaterThan(300);
    expect(santaMonica.distanciaMetros).toBeLessThan(500);
  });

  it('deixa o anúncio de proprietário aguardando verificação (US02)', async () => {
    const { service } = montar();
    const moradia = await service.anunciar({ id: 1, papel: 'PROPRIETARIO' }, dadosMoradia());
    expect(moradia.status).toBe('AGUARDANDO');
  });

  it('não permite que moderadores anunciem', async () => {
    const { service } = montar();
    await expect(service.anunciar({ id: 1, papel: 'MODERADOR' }, dadosMoradia())).rejects.toThrow(ErroProibido);
  });

  it('guarda as fotos na ordem informada, com a legenda do cômodo', async () => {
    const { service, moradias } = montar();
    await service.anunciar(
      estudante,
      dadosMoradia({ fotos: ['https://x.com/a.jpg', { url: 'https://x.com/b.jpg', comodo: 'Quarto' }] }),
    );
    expect(moradias.itens[0].fotos).toEqual([
      { url: 'https://x.com/a.jpg', comodo: null, ordem: 1 },
      { url: 'https://x.com/b.jpg', comodo: 'Quarto', ordem: 2 },
    ]);
  });

  it.each([0, 11])('recusa %i fotos (o limite é de 1 a 10)', async (n) => {
    const { service } = montar();
    const fotos = Array.from({ length: n }, (_, i) => `https://x.com/${i}.jpg`);
    await expect(service.anunciar(estudante, dadosMoradia({ fotos }))).rejects.toThrow('de 1 a 10 fotos');
  });

  it('exige ao menos uma vaga', async () => {
    const { service } = montar();
    await expect(service.anunciar(estudante, dadosMoradia({ vagas: [] }))).rejects.toThrow('ao menos uma vaga');
  });

  it('no imóvel inteiro exige exatamente uma vaga', async () => {
    const { service } = montar();
    const dados = dadosMoradia({ tipo: 'KITNET', modalidade: 'IMOVEL_INTEIRO', vagas: [vaga(900), vaga(900)] });
    await expect(service.anunciar(estudante, dados)).rejects.toThrow('única vaga');
  });

  it('no imóvel inteiro ignora o tipo de quarto', async () => {
    const { service, moradias } = montar();
    await service.anunciar(estudante, dadosMoradia({ tipo: 'KITNET', modalidade: 'IMOVEL_INTEIRO', vagas: [vaga(900)] }));
    expect(moradias.itens[0].vagas[0].tipoQuarto).toBeNull();
  });

  it('em vagas compartilhadas exige o tipo de quarto', async () => {
    const { service } = montar();
    const dados = dadosMoradia({ vagas: [vaga(600, { tipoQuarto: null })] });
    await expect(service.anunciar(estudante, dados)).rejects.toThrow('tipo de quarto');
  });

  it('aceita comodidades sem diferenciar maiúsculas e remove repetidas', async () => {
    const { service, moradias } = montar();
    await service.anunciar(estudante, dadosMoradia({ comodidades: ['internet', 'Garagem', 'INTERNET'] }));
    expect(moradias.itens[0].comodidadeIds).toEqual([1, 2]);
  });

  it('recusa comodidade fora do catálogo', async () => {
    const { service } = montar();
    await expect(service.anunciar(estudante, dadosMoradia({ comodidades: ['Piscina'] }))).rejects.toThrow(ErroValidacao);
  });
});
