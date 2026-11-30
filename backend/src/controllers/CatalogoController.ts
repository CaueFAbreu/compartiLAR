import type { Request, Response } from 'express';
import type { CatalogoService } from '../services/CatalogoService';

export class CatalogoController {
  constructor(private readonly catalogo: CatalogoService) {}

  campi = async (_req: Request, res: Response) => {
    res.json(await this.catalogo.listarCampi());
  };

  comodidades = async (_req: Request, res: Response) => {
    res.json(await this.catalogo.listarComodidades());
  };
}
