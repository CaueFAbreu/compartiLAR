import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { COMODIDADES, lerDadosDemo } from '../../prisma/demo';

const exemplo = path.join(__dirname, '../../prisma/dados-demo.exemplo.json');

describe('lerDadosDemo', () => {
  let pasta: string;
  beforeEach(() => {
    pasta = mkdtempSync(path.join(os.tmpdir(), 'demo-'));
  });
  afterEach(() => rmSync(pasta, { recursive: true, force: true }));

  /** Grava a primeira moradia do exemplo com as comodidades informadas e devolve o caminho. */
  function arquivoComComodidades(comodidades: string[]): string {
    const [primeira] = JSON.parse(readFileSync(exemplo, 'utf8'));
    const arquivo = path.join(pasta, 'dados.json');
    writeFileSync(arquivo, JSON.stringify([{ ...primeira, comodidades }]));
    return arquivo;
  }

  it('aceita o arquivo de exemplo versionado (usado pelo seed e pelo CI)', () => {
    expect(lerDadosDemo(exemplo)).toHaveLength(12);
  });

  it('rejeita comodidade fora do catálogo, apontando a moradia e listando as aceitas', () => {
    const arquivo = arquivoComComodidades(['Internet', 'Sala compartilhada']);
    expect(() => lerDadosDemo(arquivo)).toThrow(/Moradia 1 .*"Sala compartilhada" não existe no catálogo/);
    expect(() => lerDadosDemo(arquivo)).toThrow(`Comodidades aceitas: ${COMODIDADES.join(', ')}.`);
  });

  it('compara o nome da comodidade sem diferenciar maiúsculas, como o MoradiaService', () => {
    expect(lerDadosDemo(arquivoComComodidades(['internet', 'COZINHA EQUIPADA']))).toHaveLength(1);
  });

  it('rejeita arquivo que não é JSON', () => {
    const arquivo = path.join(pasta, 'quebrado.json');
    writeFileSync(arquivo, '[{');
    expect(() => lerDadosDemo(arquivo)).toThrow(/não é um JSON válido/);
  });
});
