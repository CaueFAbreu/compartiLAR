import type { Moradia, Papel } from '@prisma/client';
import type { NovaMoradiaDTO } from '../dtos/moradia';
import type { CampusRepository } from '../repositories/CampusRepository';
import type { MoradiaRepository } from '../repositories/MoradiaRepository';
import { CalculadoraDistancia } from '../shared/CalculadoraDistancia';
import { ErroProibido, ErroValidacao } from '../shared/erros';

const MAX_FOTOS = 10;

export interface Anunciante {
  id: number;
  papel: Papel;
}

const normalizarCep = (cep: string) => {
  const digitos = cep.replace(/\D/g, '');
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
};

/** Regras de cadastro de anúncios (US05). */
export class MoradiaService {
  constructor(
    private readonly moradias: MoradiaRepository,
    private readonly campi: CampusRepository,
  ) {}

  async anunciar(anunciante: Anunciante, dados: NovaMoradiaDTO): Promise<Moradia> {
    if (anunciante.papel === 'MODERADOR') throw new ErroProibido('Moderadores não publicam anúncios.');
    this.validarVagas(dados);
    if (dados.fotos.length < 1 || dados.fotos.length > MAX_FOTOS) {
      throw new ErroValidacao(`A moradia deve ter de 1 a ${MAX_FOTOS} fotos.`);
    }
    const comodidadeIds = await this.resolverComodidades(dados.comodidades);
    const coordenada = { latitude: dados.latitude, longitude: dados.longitude };
    const distancias = (await this.campi.listar()).map((campus) => ({
      campusId: campus.id,
      distanciaMetros: CalculadoraDistancia.haversineMetros(coordenada, campus),
    }));

    const imovelInteiro = dados.modalidade === 'IMOVEL_INTEIRO';
    return this.moradias.criar({
      anuncianteId: anunciante.id,
      // US02: anúncios de proprietário só aparecem na busca depois da verificação pela moderação.
      status: anunciante.papel === 'PROPRIETARIO' ? 'AGUARDANDO' : 'ATIVA',
      tipo: dados.tipo,
      modalidade: dados.modalidade,
      titulo: dados.titulo,
      descricao: dados.descricao,
      ...dados.endereco,
      cep: normalizarCep(dados.endereco.cep),
      latitude: dados.latitude,
      longitude: dados.longitude,
      publico: dados.publico,
      aceitaPet: dados.aceitaPet,
      permiteFumar: dados.permiteFumar,
      permiteVisitas: dados.permiteVisitas,
      numMoradores: dados.numMoradores,
      divisaoDespesas: dados.divisaoDespesas,
      mobiliaInclusa: dados.mobiliaInclusa,
      vagas: dados.vagas.map((v) => ({ ...v, tipoQuarto: imovelInteiro ? null : v.tipoQuarto })),
      fotos: dados.fotos.map((f, i) => ({ url: f.url, comodo: f.comodo, ordem: i + 1 })),
      comodidadeIds,
      distancias,
    });
  }

  /** US05: ao menos uma vaga; imóvel inteiro tem exatamente uma; vaga compartilhada informa o tipo de quarto. */
  private validarVagas(dados: NovaMoradiaDTO): void {
    if (dados.vagas.length === 0) throw new ErroValidacao('Informe ao menos uma vaga.');
    if (dados.modalidade === 'IMOVEL_INTEIRO') {
      if (dados.vagas.length !== 1) {
        throw new ErroValidacao('No imóvel inteiro há uma única vaga, que corresponde ao imóvel todo.');
      }
      return;
    }
    if (dados.vagas.some((v) => !v.tipoQuarto)) {
      throw new ErroValidacao('Informe o tipo de quarto (individual ou compartilhado) de cada vaga.');
    }
  }

  private async resolverComodidades(nomes: string[]): Promise<number[]> {
    const catalogo = await this.moradias.listarComodidades();
    const porNome = new Map(catalogo.map((c) => [c.nome.toLowerCase(), c.id]));
    const ids = nomes.map((nome) => {
      const id = porNome.get(nome.toLowerCase());
      if (id === undefined) throw new ErroValidacao(`Comodidade desconhecida: ${nome}.`);
      return id;
    });
    return [...new Set(ids)];
  }
}
