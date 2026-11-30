// Valida o arquivo de demonstração sem tocar no banco: npm run demo:validar [caminho]
import { arquivoDemo, lerDadosDemo } from './demo';

const arquivo = process.argv[2] ?? arquivoDemo();
try {
  const itens = lerDadosDemo(arquivo);
  const anunciantes = new Set(itens.map((i) => i.anunciante.email));
  console.log(`OK: ${itens.length} moradias válidas, ${anunciantes.size} anunciantes (${arquivo}).`);
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
