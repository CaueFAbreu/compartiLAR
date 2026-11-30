import type { PrismaClient } from '@prisma/client';
import { AuthController } from './controllers/AuthController';
import { BuscaController } from './controllers/BuscaController';
import { CatalogoController } from './controllers/CatalogoController';
import { InteresseController } from './controllers/InteresseController';
import { MoradiaController } from './controllers/MoradiaController';
import type { CampusRepository } from './repositories/CampusRepository';
import type { CodigoRepository } from './repositories/CodigoRepository';
import type { InteresseRepository } from './repositories/InteresseRepository';
import type { MoradiaRepository } from './repositories/MoradiaRepository';
import { PrismaCampusRepository } from './repositories/prisma/PrismaCampusRepository';
import { PrismaCodigoRepository } from './repositories/prisma/PrismaCodigoRepository';
import { PrismaInteresseRepository } from './repositories/prisma/PrismaInteresseRepository';
import { PrismaMoradiaRepository } from './repositories/prisma/PrismaMoradiaRepository';
import { PrismaUsuarioRepository } from './repositories/prisma/PrismaUsuarioRepository';
import type { UsuarioRepository } from './repositories/UsuarioRepository';
import { AuthService } from './services/AuthService';
import { BuscaService } from './services/BuscaService';
import { CatalogoService } from './services/CatalogoService';
import { InteresseService } from './services/InteresseService';
import { MoradiaService } from './services/MoradiaService';
import { ConsoleEmailService, type EmailService } from './shared/EmailService';
import { LimitadorTentativas } from './shared/LimitadorTentativas';
import { SenhaHasher } from './shared/SenhaHasher';
import { TokenService } from './shared/TokenService';

export interface Repositorios {
  usuarios: UsuarioRepository;
  codigos: CodigoRepository;
  campi: CampusRepository;
  moradias: MoradiaRepository;
  interesses: InteresseRepository;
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
  const { usuarios, codigos, campi, moradias, interesses } = d.repos;
  const tokens = new TokenService(d.segredoJwt);
  const authService = new AuthService({
    usuarios,
    codigos,
    campi,
    hasher: d.hasher ?? new SenhaHasher(),
    tokens,
    email: d.email,
    limitador: new LimitadorTentativas(5, 15 * 60_000, 15 * 60_000, d.agora),
    agora: d.agora,
  });
  return {
    tokens,
    controllers: {
      auth: new AuthController(authService),
      catalogo: new CatalogoController(new CatalogoService(campi, moradias)),
      moradia: new MoradiaController(new MoradiaService(moradias, campi)),
      busca: new BuscaController(new BuscaService(moradias, campi)),
      interesse: new InteresseController(new InteresseService(interesses, usuarios, d.email)),
    },
  };
}

/** Repositórios reais (Prisma). Também usados pelo seed. */
export function repositoriosPrisma(prisma: PrismaClient): Repositorios {
  return {
    usuarios: new PrismaUsuarioRepository(prisma),
    codigos: new PrismaCodigoRepository(prisma),
    campi: new PrismaCampusRepository(prisma),
    moradias: new PrismaMoradiaRepository(prisma),
    interesses: new PrismaInteresseRepository(prisma),
  };
}

/** Dependências reais: Prisma, e-mail simulado no terminal e segredo do .env. */
export function dependenciasPrisma(prisma: PrismaClient): Dependencias {
  return {
    repos: repositoriosPrisma(prisma),
    email: new ConsoleEmailService(),
    segredoJwt: process.env.JWT_SECRET ?? 'segredo-de-desenvolvimento',
  };
}
