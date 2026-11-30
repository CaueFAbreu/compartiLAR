// Leitura e validação do arquivo de moradias de demonstração (dados-demo.json).
// Cada moradia passa pelo mesmo schema da rota POST /moradias, mais os dados do anunciante.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { novaMoradiaSchema, type NovaMoradiaDTO } from '../src/dtos/moradia';

const anuncianteSchema = z.object({
  nome: z.string().trim().min(3, 'Nome do anunciante muito curto.'),
  email: z.string().trim().toLowerCase().email('E-mail do anunciante inválido.'),
  telefone: z.string().trim().min(10, 'Telefone do anunciante inválido.'),
});

const itemDemoSchema = novaMoradiaSchema.extend({ anunciante: anuncianteSchema });

export interface ItemDemo {
  anunciante: z.infer<typeof anuncianteSchema>;
  moradia: NovaMoradiaDTO;
}

/** Usa dados-demo.json (do João) quando existir; senão, o arquivo de exemplo versionado. */
export function arquivoDemo(): string {
  const principal = path.join(__dirname, 'dados-demo.json');
  return existsSync(principal) ? principal : path.join(__dirname, 'dados-demo.exemplo.json');
}

/** Lê e valida o arquivo inteiro, juntando todos os problemas numa única mensagem. */
export function lerDadosDemo(arquivo: string): ItemDemo[] {
  let bruto: unknown;
  try {
    bruto = JSON.parse(readFileSync(arquivo, 'utf8'));
  } catch (e) {
    throw new Error(`${path.basename(arquivo)} não é um JSON válido: ${(e as Error).message}`);
  }
  if (!Array.isArray(bruto)) throw new Error('O arquivo deve ser uma lista [ ... ] de moradias.');

  const itens: ItemDemo[] = [];
  const problemas: string[] = [];
  bruto.forEach((entrada, i) => {
    const r = itemDemoSchema.safeParse(entrada);
    const rotulo = `Moradia ${i + 1}${(entrada as { titulo?: string })?.titulo ? ` ("${(entrada as { titulo: string }).titulo}")` : ''}`;
    if (!r.success) {
      for (const issue of r.error.issues) problemas.push(`${rotulo}, campo ${issue.path.join('.') || '(raiz)'}: ${issue.message}`);
      return;
    }
    const { anunciante, ...moradia } = r.data;
    itens.push({ anunciante, moradia });
  });
  if (problemas.length) throw new Error(`Problemas em ${path.basename(arquivo)}:\n- ${problemas.join('\n- ')}`);
  return itens;
}
