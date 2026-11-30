import type { PrismaClient } from '@prisma/client';
import { AuthController } from './controllers/AuthController';
import { CatalogoController } from './controllers/CatalogoController';
import type { CampusRepository } from './repositories/CampusRepository';
import type { CodigoRepository } from './repositories/CodigoRepository';
import { PrismaCampusRepository } from './repositories/prisma/PrismaCampusRepository';
import { PrismaCodigoRepository } from './repositories/prisma/PrismaCodigoRepository';
import { PrismaUsuarioRepository } from './repositories/prisma/PrismaUsuarioRepository';
import type { UsuarioRepository } from './repositories/UsuarioRepository';
import { AuthService } from './services/AuthService';
import { CatalogoService } from './services/CatalogoService';
import { ConsoleEmailService, type EmailService } from './shared/EmailService';
import { LimitadorTentativas } from './shared/LimitadorTentativas';
import { SenhaHasher } from './shared/SenhaHasher';
import { TokenService } from './shared/TokenService';

export interface Repositorios {
  usuarios: UsuarioRepository;
  codigos: CodigoRepository;
  campi: CampusRepository;
}

export interface Dependencias {
  repos: Repositorios;
  email: EmailService;
  segredoJwt: string;
  hasher?: SenhaHasher;
  agora?: () => Date;
}

/** Raiz de composição: liga repositórios, serviços e controllers. */
export function montar(d: Dependencias) {
  const tokens = new TokenService(d.segredoJwt);
  const hasher = d.hasher ?? new SenhaHasher();
  const authService = new AuthService({
    ...d.repos,
    hasher,
    tokens,
    email: d.email,
    limitador: new LimitadorTentativas(5, 15 * 60_000, 15 * 60_000, d.agora),
    agora: d.agora,
  });
  return {
    tokens,
    controllers: {
      auth: new AuthController(authService),
      catalogo: new CatalogoController(new CatalogoService(d.repos.campi)),
    },
  };
}

/** Dependências reais: Prisma, e-mail simulado no terminal e segredo do .env. */
export function dependenciasPrisma(prisma: PrismaClient): Dependencias {
  return {
    repos: {
      usuarios: new PrismaUsuarioRepository(prisma),
      codigos: new PrismaCodigoRepository(prisma),
      campi: new PrismaCampusRepository(prisma),
    },
    email: new ConsoleEmailService(),
    segredoJwt: process.env.JWT_SECRET ?? 'segredo-de-desenvolvimento',
  };
}
