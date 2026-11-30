import { z } from 'zod';
import './zodPtBr';

const TIPOS = ['REPUBLICA', 'APARTAMENTO', 'CASA', 'KITNET', 'QUARTO'] as const;
const PUBLICOS = ['MASCULINO', 'FEMININO', 'MISTO'] as const;
const TIPOS_QUARTO = ['INDIVIDUAL', 'COMPARTILHADO'] as const;
const MODALIDADES = ['VAGAS', 'IMOVEL_INTEIRO'] as const;

const textoOpcional = z
  .string()
  .trim()
  .nullish()
  .transform((v) => (v ? v : null));

const valor = (campo: string) =>
  z.coerce.number({ invalid_type_error: `Informe ${campo}.` }).nonnegative(`${campo} não pode ser negativo.`);

const vagaSchema = z.object({
  tipoQuarto: z.enum(TIPOS_QUARTO).nullish().transform((v) => v ?? null),
  valorAluguel: valor('o aluguel').positive('O aluguel deve ser maior que zero.'),
  valorContas: valor('a estimativa de contas'),
  valorCondominio: valor('o condomínio').nullish().transform((v) => v ?? null),
  disponivelEm: z.coerce.date({ invalid_type_error: 'Data de disponibilidade inválida.' }),
});

/** Uma foto pode vir como URL simples ou como { url, comodo }. */
const fotoSchema = z.union([
  z.string().url('Foto com endereço inválido.').transform((url) => ({ url, comodo: null as string | null })),
  z.object({ url: z.string().url('Foto com endereço inválido.'), comodo: textoOpcional }),
]);

export const novaMoradiaSchema = z.object({
  tipo: z.enum(TIPOS, { errorMap: () => ({ message: 'Tipo de moradia inválido.' }) }),
  modalidade: z.enum(MODALIDADES, { errorMap: () => ({ message: 'Informe se são vagas ou o imóvel inteiro.' }) }),
  titulo: z.string().trim().min(5, 'O título deve ter ao menos 5 caracteres.').max(100, 'Título longo demais.'),
  descricao: z.string().trim().min(20, 'A descrição deve ter ao menos 20 caracteres.'),
  endereco: z.object({
    logradouro: z.string().trim().min(3, 'Informe a rua.'),
    numero: z.string().trim().min(1, 'Informe o número.'),
    bairro: z.string().trim().min(2, 'Informe o bairro.'),
    cep: z
      .string()
      .trim()
      .regex(/^\d{5}-?\d{3}$/, 'CEP inválido. Use o formato 38400-000.'),
    complemento: textoOpcional,
  }),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  publico: z.enum(PUBLICOS, { errorMap: () => ({ message: 'Público inválido.' }) }),
  aceitaPet: z.boolean(),
  permiteFumar: z.boolean(),
  permiteVisitas: z.boolean(),
  numMoradores: z.coerce.number().int().min(0, 'Número de moradores inválido.').max(30),
  divisaoDespesas: textoOpcional,
  mobiliaInclusa: textoOpcional,
  comodidades: z.array(z.string().trim()).default([]),
  fotos: z.array(fotoSchema),
  vagas: z.array(vagaSchema),
});

export type NovaMoradiaDTO = z.infer<typeof novaMoradiaSchema>;

/** Aceita "a,b" ou ["a","b"] na query string. */
const listaNaQuery = <T extends z.ZodTypeAny>(item: T) =>
  z.preprocess(
    (v) => (v === undefined || v === '' ? undefined : (Array.isArray(v) ? v : String(v).split(',')).map((s) => String(s).trim())),
    z.array(item).optional(),
  );

const numeroOpcional = z.preprocess((v) => (v === undefined || v === '' ? undefined : v), z.coerce.number().optional());

export const filtrosBuscaSchema = z.object({
  tipos: listaNaQuery(z.enum(TIPOS)),
  modalidade: z.enum(MODALIDADES).optional(),
  publico: z.enum(PUBLICOS).optional(),
  tipoQuarto: z.enum(TIPOS_QUARTO).optional(),
  comodidades: listaNaQuery(z.string()),
  precoMin: numeroOpcional,
  precoMax: numeroOpcional,
  campusId: numeroOpcional,
  distanciaMax: numeroOpcional,
  ordenacao: z.enum(['menor_valor', 'menor_distancia', 'recentes']).default('recentes'),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(50).default(12),
});

export type FiltrosBuscaDTO = z.infer<typeof filtrosBuscaSchema>;
