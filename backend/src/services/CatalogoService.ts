import type { Comodidade } from '@prisma/client';
import type { CampusComCursos, CampusRepository } from '../repositories/CampusRepository';
import type { MoradiaRepository } from '../repositories/MoradiaRepository';

/** Dados de referência usados nos formulários e filtros (campi, cursos e comodidades). */
export class CatalogoService {
  constructor(
    private readonly campi: CampusRepository,
    private readonly moradias: MoradiaRepository,
  ) {}

  listarCampi(): Promise<CampusComCursos[]> {
    return this.campi.listar();
  }

  listarComodidades(): Promise<Comodidade[]> {
    return this.moradias.listarComodidades();
  }
}
