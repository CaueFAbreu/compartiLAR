import { z, ZodIssueCode } from 'zod';

/** Mensagens padrão do Zod em português, para os campos sem mensagem própria. */
z.setErrorMap((issue, ctx) => {
  if (issue.code === ZodIssueCode.invalid_type) {
    if (issue.received === 'undefined' || issue.received === 'null') return { message: 'Campo obrigatório.' };
    if (issue.received === 'nan') return { message: 'Informe um número.' };
    return { message: `Valor inválido (esperado: ${issue.expected}).` };
  }
  if (issue.code === ZodIssueCode.invalid_enum_value) {
    return { message: `Valor inválido. Use um destes: ${issue.options.join(', ')}.` };
  }
  if (issue.code === ZodIssueCode.invalid_date) return { message: 'Data inválida. Use o formato 2027-01-15.' };
  return { message: ctx.defaultError };
});
