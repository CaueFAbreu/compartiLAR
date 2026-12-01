# 1. Modelo de Classes de Projeto

## 1.1 Arquitetura

O backend segue uma **arquitetura em camadas**:

<!-- quadro: Camadas do backend -->
| Camada | Responsabilidade |
|---|---|
| Controllers | Recebem a requisição HTTP, validam o formato dos dados e chamam o serviço. Não contêm regras de negócio. |
| Services | Implementam as regras de negócio de cada história de usuário. São as classes rastreadas na seção 1.3. |
| Repositories | Interfaces de acesso a dados. A implementação usa o Prisma ORM. Os testes unitários usam implementações em memória. |
| Domínio | Entidades persistidas, derivadas do modelo conceitual (seção 5 da Entrega 01). |
| Componentes de apoio | Cálculos puros e serviços técnicos: distância (haversine), compatibilidade, tokens JWT, hash de senha e envio de e-mail. |

Os serviços dependem das **interfaces** dos repositórios e do `EmailService`, e não das implementações (princípio da inversão de dependência). Assim, as regras de negócio são testadas sem banco de dados e sem envio real de e-mail.

## 1.2 Diagramas

O modelo está dividido em três diagramas, versionados como código em [docs/diagramas/](../diagramas/):

1. **Domínio** ([classes-dominio.puml](../diagramas/classes-dominio.puml)): as entidades com atributos e relacionamentos. Elas correspondem uma a uma às entidades do modelo conceitual. A especialização de `Usuario` em `Estudante` e `Proprietario` é representada por associação 1 para 0..1, como no modelo ER, porque o ORM não mapeia herança de tabelas.
2. **Contas, anúncios e busca** ([classes-servicos-1.puml](../diagramas/classes-servicos-1.puml)): controllers, services, componentes de apoio e repositórios dos épicos 1 a 3.
3. **Contato, convivência e confiança** ([classes-servicos-2.puml](../diagramas/classes-servicos-2.puml)): controllers, services, componentes de apoio e repositórios dos épicos 4 a 6.

Nos diagramas, `+` indica método público e `-` (quadrado vermelho) indica método privado; métodos sublinhados são estáticos. Setas contínuas indicam dependência por associação (o serviço recebe o repositório no construtor) e setas tracejadas indicam uso.

Para facilitar a leitura, os diagramas simplificam dois pontos da implementação em TypeScript:

- **Retornos assíncronos:** os métodos dos services e dos repositórios que acessam o banco ou enviam e-mail retornam `Promise<T>` no código; o diagrama mostra apenas `T`. As buscas por um único registro podem retornar `null` quando ele não existe.
- **Enumerações:** o diagrama de domínio detalha as 5 enumerações principais. As outras 16 (como `TipoQuarto`, `StatusVaga` e `MotivoDenuncia`) aparecem como tipo dos atributos e têm os mesmos valores do modelo conceitual da Entrega 01.

A tabela de junção `MORADIA_COMODIDADE` do modelo conceitual aparece como a classe de associação `MoradiaComodidade`.

<!-- paisagem -->
<!-- fonte: Elaborado pelos autores (2026). -->
![Modelo de classes: domínio](../diagramas/classes-dominio.png)

<!-- paisagem -->
<!-- fonte: Elaborado pelos autores (2026). -->
![Modelo de classes: contas, anúncios e busca](../diagramas/classes-servicos-1.png)

<!-- paisagem -->
<!-- fonte: Elaborado pelos autores (2026). -->
![Modelo de classes: contato, convivência e confiança](../diagramas/classes-servicos-2.png)

## 1.3 Rastreabilidade de requisitos

O quadro a seguir indica, para cada história de usuário, os métodos que a implementam e as rotas da API que os expõem. Os nomes são os mesmos do código-fonte. A coluna **MVP** indica se a história foi implementada na versão entregue; as demais estão projetadas no modelo de classes e ficam para as próximas versões.

<!-- quadro: Rastreabilidade entre histórias de usuário e métodos -->
| História | Métodos (Service) | Rotas da API | MVP |
|---|---|---|---|
| US01 Cadastrar conta de estudante | `AuthService.cadastrarEstudante`, `AuthService.confirmarEmail`, `AuthService.reenviarCodigoConfirmacao`, `CatalogoService.listarCampi` | `POST /auth/estudantes`, `POST /auth/confirmar-email`, `POST /auth/reenviar-codigo`, `GET /campi` | Sim |
| US02 Cadastrar conta de proprietário | `AuthService.cadastrarProprietario` | `POST /auth/proprietarios` | Não |
| US03 Autenticar-se no sistema | `AuthService.login`, `AuthService.solicitarRedefinicaoSenha`, `AuthService.redefinirSenha`, `TokenService.verificar`, `LimitadorTentativas.verificar` | `POST /auth/login`, `POST /auth/redefinir-senha/solicitar`, `POST /auth/redefinir-senha`, `GET /auth/sessao` | Sim |
| US04 Gerenciar perfil e perfil de convivência | `PerfilService.obterPerfil`, `PerfilService.atualizarPerfil`, `PerfilService.salvarPerfilConvivencia` | `GET /perfil`, `PUT /perfil`, `PUT /perfil/convivencia` | Não |
| US05 Anunciar moradia com vagas | `MoradiaService.anunciar`, `CalculadoraDistancia.haversineMetros`, `CatalogoService.listarComodidades` | `POST /moradias`, `GET /comodidades` | Sim |
| US06 Gerenciar minhas moradias e vagas | `MoradiaService.listarDoAnunciante`, `MoradiaService.editar`, `MoradiaService.alterarStatus`, `MoradiaService.atualizarVaga`, `MoradiaService.vincularMorador` | `GET /moradias/minhas`, `PUT /moradias/:id`, `PATCH /moradias/:id/status`, `PUT /vagas/:id`, `POST /moradias/:id/moradores` | Não |
| US07 Buscar e filtrar moradias | `BuscaService.buscar` | `GET /moradias` | Sim |
| US08 Ver moradias no mapa | `BuscaService.listarParaMapa`, `CalculadoraDistancia.aproximar`, `CalculadoraDistancia.tempoAPeMinutos` | `GET /moradias/mapa` | Sim |
| US09 Visualizar detalhes da moradia | `BuscaService.detalhar` | `GET /moradias/:id` | Sim |
| US10 Demonstrar interesse em uma vaga | `InteresseService.registrarInteresse`, `InteresseService.listarMeusInteresses`, `InteresseService.cancelarInteresse` | `POST /vagas/:id/interesses`, `GET /interesses/meus`, `PATCH /interesses/:id/cancelar` | Sim |
| US11 Responder interesses e agendar visitas | `InteresseService.listarInteressados`, `InteresseService.responderInteresse`, `InteresseService.agendarVisita`, `InteresseService.atualizarVisita` | `GET /moradias/:id/interesses`, `PATCH /interesses/:id/resposta`, `POST /interesses/:id/visitas`, `PATCH /visitas/:id` | Não |
| US12 Ver compatibilidade de convivência | `CompatibilidadeService.calcularParaMoradia`, `CalculadoraCompatibilidade.calcularComMoradores` | `GET /moradias/:id/compatibilidade` | Não |
| US13 Procurar colegas | `ColegaService.publicarProcura`, `ColegaService.listarProcuras`, `ColegaService.enviarConvite`, `ColegaService.responderConvite` | `POST /procuras`, `GET /procuras`, `POST /procuras/:id/convites`, `PATCH /convites/:id` | Não |
| US14 Favoritar moradias | `FavoritoService.favoritar`, `FavoritoService.desfavoritar`, `FavoritoService.listar`, `FavoritoService.comparar` | `POST /favoritos/:moradiaId`, `DELETE /favoritos/:moradiaId`, `GET /favoritos`, `GET /favoritos/comparar` | Não |
| US15 Avaliar moradia | `AvaliacaoService.avaliar`, `AvaliacaoService.responder`, `AvaliacaoService.listarDaMoradia` | `POST /moradias/:id/avaliacoes`, `PATCH /avaliacoes/:id/resposta`, `GET /moradias/:id/avaliacoes` | Não |
| US16 Denunciar anúncio | `DenunciaService.denunciar` | `POST /moradias/:id/denuncias` | Não |
| US17 Moderar denúncias e verificar proprietários | `ModeracaoService.listarDenunciasPendentes`, `ModeracaoService.decidirDenuncia`, `ModeracaoService.listarProprietariosPendentes`, `ModeracaoService.verificarProprietario`, `ModeracaoService.suspenderUsuario` | `GET /moderacao/denuncias`, `PATCH /moderacao/denuncias/:id`, `GET /moderacao/proprietarios`, `PATCH /moderacao/proprietarios/:id` | Não |

> **Regras de negócio:** a RN01 (valor exibido) está em `BuscaService.filtrar` e na função `valorTotal`; a RN02 (distância e tempo a pé) em `CalculadoraDistancia`. No MVP, a distância é calculada em linha reta (fórmula de haversine) a partir do ponto marcado no mapa, em vez da rota a pé de um serviço de mapas externo; o tempo a pé segue a RN02 (80 m/min).

> **Encerrar a sessão (US03):** a sessão é um token JWT sem estado no servidor, válido por 8 horas. Sair do sistema descarta o token no cliente.

## 1.4 Testes automatizados por história

Cada história implementada tem testes unitários dos services (com repositórios em memória) e testes das rotas HTTP. Ao todo são 110 testes automatizados, todos passando na versão entregue.

<!-- quadro: Testes automatizados de cada história implementada -->
| História | Arquivos de teste | O que verificam |
|---|---|---|
| US01 e US03 | `AuthService.test.ts` (26), `auth.test.ts` (7) | Domínio `ufu.br`, política de senha, e-mail repetido, código expirado e tentativas, login de conta pendente ou suspensa, bloqueio após 5 falhas, redefinição de senha |
| US05 | `MoradiaService.test.ts` (12), `moradias.test.ts` (8) | Fotos de 1 a 10, vagas e imóvel inteiro, comodidades, distância até os campi, anúncio de proprietário aguardando verificação |
| US07, US08 e US09 | `BuscaService.test.ts` (19), `CalculadoraDistancia.test.ts` (15) | Filtros combinados, RN01 (valor total e "a partir de"), RN02 (distância e tempo a pé), ordenação, paginação, localização aproximada, detalhes sem endereço exato |
| US10 | `InteresseService.test.ts` (13), `interesses.test.ts` (4) | Interesse no próprio anúncio, interesse repetido, vaga ocupada, falha no envio do e-mail, cancelamento |
| Infraestrutura da API | `app.test.ts` (2) | Rota de saúde (`/saude`) e resposta padronizada para rota inexistente |
