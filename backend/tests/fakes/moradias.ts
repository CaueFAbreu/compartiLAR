import { novaMoradiaSchema, type NovaMoradiaDTO } from '../../src/dtos/moradia';

/** Coordenadas próximas de cada campus de teste. */
export const PERTO_SANTA_MONICA = { latitude: -18.9201, longitude: -48.2551 };
export const PERTO_UMUARAMA = { latitude: -18.886, longitude: -48.26 };

type Entrada = Record<string, unknown>;

/** Monta um anúncio válido, passando pelo mesmo schema da API. */
export function dadosMoradia(extra: Entrada = {}): NovaMoradiaDTO {
  return novaMoradiaSchema.parse({
    tipo: 'REPUBLICA',
    modalidade: 'VAGAS',
    titulo: 'Rep. Os Calouros',
    descricao: 'Casa grande com quintal, perto do campus e do comércio do bairro.',
    endereco: { logradouro: 'Rua Ituiutaba', numero: '150', bairro: 'Santa Mônica', cep: '38408180' },
    ...PERTO_SANTA_MONICA,
    publico: 'MISTO',
    aceitaPet: true,
    permiteFumar: false,
    permiteVisitas: true,
    numMoradores: 3,
    comodidades: ['Internet'],
    fotos: ['https://images.unsplash.com/photo-1'],
    vagas: [{ tipoQuarto: 'INDIVIDUAL', valorAluguel: 600, valorContas: 100, disponivelEm: '2027-01-15' }],
    ...extra,
  });
}

export const vaga = (aluguel: number, extra: Entrada = {}) => ({
  tipoQuarto: 'INDIVIDUAL',
  valorAluguel: aluguel,
  valorContas: 100,
  disponivelEm: '2027-01-15',
  ...extra,
});
