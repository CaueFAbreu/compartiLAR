// Dados de referência: campi da UFU em Uberlândia, cursos e comodidades.
// Idempotente: pode ser executado várias vezes (usa upsert).
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Coordenadas aproximadas da entrada principal de cada campus.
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

async function main() {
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
  const [nCampi, nCursos, nComodidades] = await Promise.all([
    prisma.campus.count(),
    prisma.curso.count(),
    prisma.comodidade.count(),
  ]);
  console.log(`Seed concluído: ${nCampi} campi, ${nCursos} cursos, ${nComodidades} comodidades.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
