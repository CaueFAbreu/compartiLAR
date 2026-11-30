import type { Modalidade, Publico, StatusInteresse, TipoMoradia, TipoQuarto } from './tipos';

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const formatarMoeda = (valor: number) => moeda.format(valor);

/** 950 → "950 m"; 1446 → "1,4 km". */
export const formatarDistancia = (metros: number) =>
  metros < 1000 ? `${metros} m` : `${(metros / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;

export const formatarData = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' });

export const TIPOS: Record<TipoMoradia, string> = {
  REPUBLICA: 'República',
  APARTAMENTO: 'Apartamento',
  CASA: 'Casa',
  KITNET: 'Kitnet',
  QUARTO: 'Quarto',
};

export const PUBLICOS: Record<Publico, string> = {
  MISTO: 'Mista',
  FEMININO: 'Feminina',
  MASCULINO: 'Masculina',
};

export const TIPOS_QUARTO: Record<TipoQuarto, string> = {
  INDIVIDUAL: 'Individual',
  COMPARTILHADO: 'Compartilhado',
};

export const STATUS_INTERESSE: Record<StatusInteresse, string> = {
  PENDENTE: 'Pendente',
  ACEITO: 'Aceito',
  RECUSADO: 'Recusado',
  CANCELADO: 'Cancelado',
};

/** US07: o card destaca se é imóvel inteiro ou vaga em moradia compartilhada. */
export function rotuloOferta(tipo: TipoMoradia, modalidade: Modalidade): string {
  const nome = TIPOS[tipo].toLowerCase();
  return modalidade === 'IMOVEL_INTEIRO' ? `Imóvel inteiro · ${nome}` : `Vaga em ${nome}`;
}
