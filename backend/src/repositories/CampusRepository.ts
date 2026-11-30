import type { Campus, Curso } from '@prisma/client';

export type CampusComCursos = Campus & { cursos: Curso[] };

export interface CampusRepository {
  listar(): Promise<CampusComCursos[]>;
  buscarCurso(id: number): Promise<Curso | null>;
}
