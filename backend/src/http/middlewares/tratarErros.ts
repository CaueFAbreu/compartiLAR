import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ErroAplicacao } from '../../shared/erros';

/** Converte erros em respostas JSON padronizadas: { erro, detalhes? }. */
export const tratarErros: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ErroAplicacao) {
    res.status(err.status).json({ erro: err.message });
    return;
  }
  if (err instanceof ZodError) {
    res.status(400).json({
      erro: 'Dados inválidos.',
      detalhes: err.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message })),
    });
    return;
  }
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor.' });
};
