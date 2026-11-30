// Dados de referência (campi da UFU em Uberlândia, cursos e comodidades) e moradias de demonstração.
// Idempotente: pode ser executado várias vezes sem duplicar nada.
import { PrismaClient } from '@prisma/client';
import { repositoriosPrisma } from '../src/container';
import { MoradiaService } from '../src/services/MoradiaService';
import { SenhaHasher } from '../src/shared/SenhaHasher';
import { arquivoDemo, lerDadosDemo } from './demo';

const prisma = new PrismaClient();

/** Senha das contas de demonstração (todas as contas criadas pelo seed). */
const SENHA_DEMO = 'demo1234';

// Coordenadas da entrada principal de cada campus (a conferir pelo João, tarefa 1).
const campi = [
  { nome: 'Santa Mônica', latitude: -18.9186, longitude: -48.2583 },
  { nome: 'Umuarama', latitude: -18.8843, longitude: -48.2589 },
  { nome: 'Educação Física', latitude: -18.9046, longitude: -48.2712 },
  { nome: 'Glória', latitude: -18.958, longitude: -48.206 },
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

async function main() {
  await dadosDeReferencia();
  await moradiasDeDemonstracao();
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
