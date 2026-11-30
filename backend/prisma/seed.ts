// Dados de referência (campi da UFU em Uberlândia, cursos e comodidades) e moradias de demonstração.
// Idempotente: pode ser executado várias vezes sem duplicar nada.
import { PrismaClient } from '@prisma/client';
import { repositoriosPrisma } from '../src/container';
import { MoradiaService } from '../src/services/MoradiaService';
import { CalculadoraDistancia } from '../src/shared/CalculadoraDistancia';
import { SenhaHasher } from '../src/shared/SenhaHasher';
import { arquivoDemo, lerDadosDemo } from './demo';

const prisma = new PrismaClient();

/** Senha das contas de demonstração (todas as contas criadas pelo seed). */
const SENHA_DEMO = 'demo1234';

// Coordenadas da entrada principal de cada campus, conferidas no Google Maps por João Pedro (30/11/2026).
const campi = [
  { nome: 'Santa Mônica', latitude: -18.918, longitude: -48.2602 },
  { nome: 'Umuarama', latitude: -18.8844, longitude: -48.2581 },
  { nome: 'Educação Física', latitude: -18.9081, longitude: -48.2643 },
  { nome: 'Glória', latitude: -18.9438, longitude: -48.2139 },
];

const cursosPorCampus: Record<string, string[]> = {
  'Santa Mônica': [
    'Ciência da Computação',
    'Sistemas de Informação',
    'Engenharia Elétrica',
    'Engenharia Mecânica',
    'Direito',
    'Administração',
    'Arquitetura e Urbanismo',
  ],
  Umuarama: ['Medicina', 'Enfermagem', 'Odontologia', 'Agronomia', 'Ciências Biológicas'],
  'Educação Física': ['Educação Física', 'Fisioterapia'],
  Glória: ['Engenharia de Produção', 'Medicina Veterinária'],
};

const comodidades = [
  'Internet',
  'Garagem',
  'Lavanderia',
  'Mobiliada',
  'Ar-condicionado',
  'Cozinha equipada',
  'Área de estudo',
  'Quintal',
];

async function dadosDeReferencia() {
  for (const c of campi) {
    const campus = await prisma.campus.upsert({
      where: { nome: c.nome },
      update: { latitude: c.latitude, longitude: c.longitude },
      create: c,
    });
    for (const nome of cursosPorCampus[c.nome]) {
      const existente = await prisma.curso.findFirst({ where: { nome, campusId: campus.id } });
      if (!existente) await prisma.curso.create({ data: { nome, campusId: campus.id } });
    }
  }
  for (const nome of comodidades) {
    await prisma.comodidade.upsert({ where: { nome }, update: {}, create: { nome } });
  }
}

async function moradiasDeDemonstracao() {
  const arquivo = arquivoDemo();
  const itens = lerDadosDemo(arquivo);
  const service = new MoradiaService(repositoriosPrisma(prisma).moradias, repositoriosPrisma(prisma).campi);
  const senhaHash = await new SenhaHasher().gerarHash(SENHA_DEMO);
  const cursoPadrao = await prisma.curso.findFirstOrThrow({ orderBy: { id: 'asc' } });

  let criadas = 0;
  for (const { anunciante, moradia } of itens) {
    const usuario = await prisma.usuario.upsert({
      where: { email: anunciante.email },
      update: {},
      create: {
        ...anunciante,
        senhaHash,
        papel: 'ESTUDANTE',
        status: 'ATIVO',
        estudante: { create: { cursoId: cursoPadrao.id, periodo: 5 } },
      },
    });
    const jaExiste = await prisma.moradia.findFirst({ where: { anuncianteId: usuario.id, titulo: moradia.titulo } });
    if (jaExiste) continue;
    await service.anunciar({ id: usuario.id, papel: usuario.papel }, moradia);
    criadas++;
  }
  console.log(`Demonstração: ${criadas} moradias novas de ${itens.length} em ${arquivo.split(/[\\/]/).pop()}.`);
}

/**
 * Recalcula a distância de todas as moradias até todos os campi. Necessário quando as coordenadas
 * de um campus mudam, porque a distância fica gravada no momento do anúncio (RN02).
 */
async function recalcularDistancias() {
  const [todosCampi, moradias] = await Promise.all([
    prisma.campus.findMany(),
    prisma.moradia.findMany({ select: { id: true, latitude: true, longitude: true } }),
  ]);
  for (const m of moradias) {
    for (const c of todosCampi) {
      const distanciaMetros = CalculadoraDistancia.haversineMetros(m, c);
      await prisma.distanciaCampus.upsert({
        where: { moradiaId_campusId: { moradiaId: m.id, campusId: c.id } },
        update: { distanciaMetros },
        create: { moradiaId: m.id, campusId: c.id, distanciaMetros },
      });
    }
  }
}

async function main() {
  await dadosDeReferencia();
  await moradiasDeDemonstracao();
  await recalcularDistancias();
  const [nCampi, nCursos, nComodidades, nMoradias] = await Promise.all([
    prisma.campus.count(),
    prisma.curso.count(),
    prisma.comodidade.count(),
    prisma.moradia.count(),
  ]);
  console.log(
    `Seed concluído: ${nCampi} campi, ${nCursos} cursos, ${nComodidades} comodidades, ${nMoradias} moradias. Senha das contas de demonstração: ${SENHA_DEMO}`,
  );
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
