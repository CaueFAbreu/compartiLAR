import type { Curso, PrismaClient } from '@prisma/client';
import type { CampusComCursos, CampusRepository } from '../CampusRepository';

export class PrismaCampusRepository implements CampusRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listar(): Promise<CampusComCursos[]> {
    return this.prisma.campus.findMany({
      include: { cursos: { orderBy: { nome: 'asc' } } },
      orderBy: { id: 'asc' },
    });
  }

  buscarCurso(id: number): Promise<Curso | null> {
    return this.prisma.curso.findUnique({ where: { id } });
  }
}
