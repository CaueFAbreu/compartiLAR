import type { Request, Response } from 'express';
import {
  cadastroEstudanteSchema,
  confirmarEmailSchema,
  emailSchema,
  loginSchema,
  redefinirSenhaSchema,
} from '../dtos/auth';
import { usuarioAutenticado } from '../http/middlewares/autenticar';
import type { AuthService } from '../services/AuthService';

/** Rotas /auth: valida o formato da requisição e delega ao AuthService. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  cadastrarEstudante = async (req: Request, res: Response) => {
    const usuario = await this.auth.cadastrarEstudante(cadastroEstudanteSchema.parse(req.body));
    res.status(201).json({
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      status: usuario.status,
      mensagem: 'Conta criada. Enviamos um código de confirmação para o seu e-mail.',
    });
  };

  confirmarEmail = async (req: Request, res: Response) => {
    const { email, codigo } = confirmarEmailSchema.parse(req.body);
    res.json(await this.auth.confirmarEmail(email, codigo));
  };

  reenviarCodigo = async (req: Request, res: Response) => {
    await this.auth.reenviarCodigoConfirmacao(emailSchema.parse(req.body).email);
    res.status(204).end();
  };

  login = async (req: Request, res: Response) => {
    const { email, senha } = loginSchema.parse(req.body);
    res.json(await this.auth.login(email, senha));
  };

  solicitarRedefinicaoSenha = async (req: Request, res: Response) => {
    await this.auth.solicitarRedefinicaoSenha(emailSchema.parse(req.body).email);
    res.status(204).end();
  };

  redefinirSenha = async (req: Request, res: Response) => {
    const { email, codigo, novaSenha } = redefinirSenhaSchema.parse(req.body);
    await this.auth.redefinirSenha(email, codigo, novaSenha);
    res.status(204).end();
  };

  /** Dados da sessão atual, lidos do token. */
  sessao = (_req: Request, res: Response) => {
    res.json({ usuario: usuarioAutenticado(res) });
  };
}
