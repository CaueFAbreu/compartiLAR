import type { Request, Response } from 'express';
import { novaMoradiaSchema } from '../dtos/moradia';
import { usuarioAutenticado } from '../http/middlewares/autenticar';
import type { MoradiaService } from '../services/MoradiaService';

export class MoradiaController {
  constructor(private readonly moradias: MoradiaService) {}

  /** US05 */
  anunciar = async (req: Request, res: Response) => {
    const moradia = await this.moradias.anunciar(usuarioAutenticado(res), novaMoradiaSchema.parse(req.body));
    res.status(201).json({ id: moradia.id, status: moradia.status });
  };
}
