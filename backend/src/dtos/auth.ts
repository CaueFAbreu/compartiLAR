import { z } from 'zod';
import './zodPtBr';

const email = z.string({ required_error: 'Informe o e-mail.' }).trim().email('E-mail inválido.');
const senha = z.string({ required_error: 'Informe a senha.' });
const codigo = z
  .string({ required_error: 'Informe o código.' })
  .trim()
  .regex(/^\d{6}$/, 'O código tem 6 dígitos.');

export const cadastroEstudanteSchema = z.object({
  nome: z.string({ required_error: 'Informe o nome.' }).trim().min(3, 'O nome deve ter ao menos 3 caracteres.'),
  email,
  senha,
  telefone: z
    .string({ required_error: 'Informe o telefone.' })
    .trim()
    .regex(/^[\d\s()+-]{10,20}$/, 'Telefone inválido. Use o formato (34) 99999-9999.'),
  cursoId: z.coerce.number({ invalid_type_error: 'Selecione o curso.' }).int().positive('Selecione o curso.'),
  periodo: z.coerce
    .number({ invalid_type_error: 'Informe o período.' })
    .int()
    .min(1, 'O período vai de 1 a 20.')
    .max(20, 'O período vai de 1 a 20.'),
});

export const confirmarEmailSchema = z.object({ email, codigo });
export const emailSchema = z.object({ email });
export const loginSchema = z.object({ email, senha });
export const redefinirSenhaSchema = z.object({ email, codigo, novaSenha: senha });
