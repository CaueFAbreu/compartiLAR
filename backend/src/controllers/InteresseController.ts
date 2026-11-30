import type { Request, Response } from 'express';
import { z } from 'zod';
import '../dtos/zodPtBr';
import { usuarioAutenticado } from '../http/middlewares/autenticar';
import type { InteresseService } from '../services/InteresseService';

const idSchema = z.coerce.number().int().positive();
const mensagemSchema = z.object({
  mensagem: z
    .string()
    .trim()
    .min(10, 'Escreva uma mensagem de apresentação com ao menos 10 caracteres.')
    .max(1000, 'A mensagem pode ter no máximo 1.000 caracteres.'),
});

/** US10 */
export class InteresseController {
  constructor(private readonly interesses: InteresseService) {}

  registrar = async (req: Request, res: Response) => {
    const { mensagem } = mensagemSchema.parse(req.body);
    const interesse = await this.interesses.registrarInteresse(
      usuarioAutenticado(res).id,
      idSchema.parse(req.params.id),
      mensagem,
    );
    res.status(201).json({
      ...interesse,
      aviso: 'Sua mensagem foi enviada ao anunciante. O interesse fica pendente até a resposta.',
    });
  };

  listarMeus = async (_req: Request, res: Response) => {
    res.json(await this.interesses.listarMeusInteresses(usuarioAutenticado(res).id));
  };

  cancelar = async (req: Request, res: Response) => {
    res.json(await this.interesses.cancelarInteresse(usuarioAutenticado(res).id, idSchema.parse(req.params.id)));
  };
}
