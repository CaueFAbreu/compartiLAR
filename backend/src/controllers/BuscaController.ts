import type { Request, Response } from 'express';
import { z } from 'zod';
import { filtrosBuscaSchema } from '../dtos/moradia';
import { usuarioOpcional } from '../http/middlewares/autenticar';
import type { BuscaService } from '../services/BuscaService';

const idSchema = z.coerce.number().int().positive();

export class BuscaController {
  constructor(private readonly busca: BuscaService) {}

  /** US07 */
  buscar = async (req: Request, res: Response) => {
    res.json(await this.busca.buscar(filtrosBuscaSchema.parse(req.query)));
  };

  /** US08 */
  mapa = async (req: Request, res: Response) => {
    res.json(await this.busca.listarParaMapa(filtrosBuscaSchema.parse(req.query)));
  };

  /** US09 */
  detalhar = async (req: Request, res: Response) => {
    res.json(await this.busca.detalhar(idSchema.parse(req.params.id), usuarioOpcional(res)?.id));
  };
}
