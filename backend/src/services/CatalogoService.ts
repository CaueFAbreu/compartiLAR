import type { CampusComCursos, CampusRepository } from '../repositories/CampusRepository';

/** Dados de referência usados nos formulários (campi e cursos). */
export class CatalogoService {
  constructor(private readonly campi: CampusRepository) {}

  listarCampi(): Promise<CampusComCursos[]> {
    return this.campi.listar();
  }
}
