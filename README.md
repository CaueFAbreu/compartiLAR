# compartiLAR

[![CI](https://github.com/CaueFAbreu/compartiLAR/actions/workflows/ci.yml/badge.svg)](https://github.com/CaueFAbreu/compartiLAR/actions/workflows/ci.yml)

> Encontre sua república, seu quarto ou alguém para dividir o aluguel perto da UFU.

O **compartiLAR** é uma plataforma web para estudantes da Universidade Federal de Uberlândia (UFU) encontrarem moradia:

- **Busca de moradias:** repúblicas, apartamentos compartilhados, casas, kitnets e quartos com vagas disponíveis, com filtros por preço, tipo, comodidades e distância até o campus, e visualização em mapa.
- **Compatibilidade de convivência:** cada estudante preenche um perfil de hábitos (sono, limpeza, festas, visitas, pets etc.), e o sistema calcula a compatibilidade com os moradores atuais de cada vaga.
- **Procura de colegas:** estudantes sem imóvel publicam que procuram alguém para dividir um aluguel e encontram colegas compatíveis.
- **Confiança:** cadastro de estudantes pelo e-mail institucional, proprietários verificados pela moderação, avaliações de quem já morou e denúncia de anúncios falsos.

Projeto desenvolvido para a disciplina de Engenharia de Software (FACOM/UFU), com o Prof. Fabiano Azevedo Dorça.

## Equipe

| Integrante | Papel |
|---|---|
| Cauê Fernando Faria Abreu | Product Owner, Scrum Master e desenvolvedor (backend e arquitetura) |
| João Pedro de Moraes e Menezes | Desenvolvedor (frontend, protótipo e qualidade) |

## O MVP (Entrega 02)

O MVP cobre o caminho principal do estudante: criar a conta com o e-mail da UFU, anunciar uma vaga, encontrar moradias perto do campus (em lista ou no mapa), ver os detalhes e demonstrar interesse.

| História | O que faz no MVP |
|---|---|
| US01 Cadastrar conta de estudante | Só aceita e-mail `@ufu.br`, exige senha com letras e números e confirma o e-mail por um código de 6 dígitos (válido por 30 min, até 5 tentativas). |
| US03 Autenticar-se | Login com sessão JWT, bloqueio por 15 min após 5 senhas erradas, redefinição de senha por código e saída do sistema. |
| US05 Anunciar moradia com vagas | Formulário em 5 etapas; o local é marcado no mapa e o sistema calcula a distância até os 4 campi de Uberlândia. |
| US07 Buscar e filtrar moradias | Filtros combinados (tipo, oferta, valor total, campus, distância, público, tipo de quarto, comodidades), 3 ordenações e paginação. |
| US08 Ver moradias no mapa | Mapa (OpenStreetMap) com os campi e a região aproximada de cada moradia (círculo de ~300 m, nunca o endereço exato). |
| US09 Visualizar detalhes | Fotos, vagas com valor total, distâncias, regras, moradores, anunciante e avaliações; o endereço exato fica oculto. |
| US10 Demonstrar interesse | Mensagem ao anunciante (com aviso por e-mail) e a tela "Meus interesses", com status e cancelamento. |

As demais histórias (US02, US04, US06 e US11 a US17) estão modeladas no diagrama de classes e ficam para as próximas versões.

### Simplificações do MVP

| Previsto | No MVP | Por quê |
|---|---|---|
| PostgreSQL com Docker | SQLite (arquivo local) | Roda com `npm install`, sem instalar banco. Trocar para PostgreSQL é mudar o `provider` no `schema.prisma`. |
| Envio real de e-mail | E-mail simulado: a mensagem aparece no terminal da API | Sem conta em provedor de e-mail. Trocar é implementar a interface `EmailService`. |
| Upload de fotos para a nuvem | Fotos por link de imagem | Sem serviço de armazenamento. |
| Geocodificação do endereço (UC05) | O anunciante marca o local no mapa | Sem chave de API externa. |
| Rota a pé de um serviço de mapas (RN02) | Distância em linha reta (fórmula de haversine) a 80 m/min | Sem chave de API externa. |
| Nova tentativa quando o e-mail falha (UC10 5a) | O interesse é mantido e a falha vai para o log | O e-mail já é simulado. |
| Local exato no mapa após o aceite (UC08 3a) e oferta de cadastro como proprietário (UC01 2a) | Região aproximada sempre; mensagem explica a exigência do `@ufu.br` | Dependem da US11 e da US02, fora do MVP. |
| Deploy em nuvem | Execução local | Prazo da entrega. |

## Como rodar

### Pré-requisitos

- [Node.js 22 LTS](https://nodejs.org) (confira com `node -v`)
- [Git](https://git-scm.com)

Os comandos abaixo estão um por linha e funcionam no PowerShell, no Prompt de Comando e no terminal do Linux ou macOS.

### 1. Baixar o projeto

```
git clone https://github.com/CaueFAbreu/compartiLAR.git
cd compartiLAR
```

### 2. Backend (API), no primeiro terminal

```
cd backend
npm install
npm run setup
npm run dev
```

O `npm run setup` cria o arquivo `.env`, o banco de dados (`prisma/dev.db`) e carrega os campi, os cursos e as moradias de demonstração. A API fica em http://localhost:3333 (teste em http://localhost:3333/saude).

**Deixe este terminal aberto:** é nele que aparecem os códigos de confirmação de e-mail, numa linha como esta:

```
[e-mail simulado] Para: seunome@ufu.br | Confirme seu e-mail | Código: 482913
```

### 3. Frontend (site), num segundo terminal

```
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173 no navegador.

### Contas de demonstração

| E-mail | Senha | O que tem |
|---|---|---|
| `lucas.demo@ufu.br` | `demo1234` | Anunciante de uma república e de uma kitnet |
| `mariana.demo@ufu.br` | `demo1234` | Anunciante de um apartamento |

Para criar uma conta nova, use qualquer e-mail terminado em `@ufu.br` e pegue o código no terminal da API.

### Comandos úteis

| Onde | Comando | O que faz |
|---|---|---|
| `backend` | `npm test` | Roda os testes automatizados (unitários e de rotas) |
| `backend` | `npm run lint` | Verifica o estilo e erros comuns do código |
| `backend` | `npm run db:reset` | Apaga o banco e recria com os dados de demonstração |
| `backend` | `npm run demo:validar` | Confere o arquivo de moradias de demonstração sem mexer no banco |
| `frontend` | `npm run build` | Verifica os tipos e gera a versão de produção |
| `frontend` | `npm run lint` | Verifica o estilo e erros comuns do código |
| `e2e` | `npm run teste` | Teste de ponta a ponta no navegador (Edge; `NAVEGADOR=chrome` para o Chrome). Requer `npm run build` no backend e no frontend e usa uma cópia do banco. Rode no PowerShell ou no Prompt de Comando: no Git Bash o Edge pode não abrir |
| `e2e` | `npm run capturas` | Regera as capturas de tela do documento em `docs/entrega-02/telas/` |

Para trocar as moradias de demonstração, crie `backend/prisma/dados-demo.json` no mesmo formato de [dados-demo.exemplo.json](backend/prisma/dados-demo.exemplo.json) e rode `npm run db:reset`.

## Arquitetura

```
frontend/  React + TypeScript + Vite + Tailwind CSS + Leaflet
  src/paginas/       uma página por tela do protótipo (busca, mapa, detalhes, anunciar...)
  src/componentes/   layout, filtros, cards, mapa e componentes de formulário

backend/   Node.js + TypeScript + Express + Prisma
  src/controllers/   recebem a requisição HTTP e validam o formato (Zod)
  src/services/      regras de negócio de cada história de usuário
  src/repositories/  interfaces de acesso a dados e implementação com Prisma
  src/shared/        distância (haversine), token JWT, hash de senha, e-mail
  prisma/            schema do banco (derivado do modelo ER), migrations e seed
  tests/             testes unitários (repositórios em memória) e de rotas (Supertest)
```

Os services dependem de **interfaces** de repositório, não do Prisma. Por isso as regras de negócio são testadas sem banco de dados, com repositórios em memória e um relógio controlável (para testar, por exemplo, a expiração do código em 30 minutos).

## Documentação

### Entrega 01: requisitos e planejamento

| # | Artefato | Arquivo |
|---|---|---|
| 1 | Definição do escopo | [01-escopo.md](docs/entrega-01/01-escopo.md) |
| 2 | Backlog do produto (histórias de usuário) | [02-backlog.md](docs/entrega-01/02-backlog.md) |
| 3 | Planejamento das sprints | [03-sprints.md](docs/entrega-01/03-sprints.md) |
| 4 | Casos de uso e diagrama de casos de uso | [04-casos-de-uso.md](docs/entrega-01/04-casos-de-uso.md) |
| 5 | Modelo conceitual (diagrama ER) | [05-modelo-conceitual.md](docs/entrega-01/05-modelo-conceitual.md) |
| 6 | Protótipo de baixa fidelidade e validação com usuários | [06-prototipo.md](docs/entrega-01/06-prototipo.md) |

### Entrega 02: projeto e MVP

| # | Artefato | Arquivo |
|---|---|---|
| 1 | Modelo de classes de projeto e rastreabilidade (história → métodos → rotas) | [01-modelo-de-classes.md](docs/entrega-02/01-modelo-de-classes.md) |
| 2 | Produto final: vídeo, código-fonte, funcionalidades, telas, qualidade e simplificações | [02-produto-final.md](docs/entrega-02/02-produto-final.md) |

O documento entregue (DOCX/PDF no padrão ABNT) é gerado a partir desses arquivos pelo [gerador de documentos](docs/gerador/). O teste de ponta a ponta no navegador e as capturas de tela ficam em [e2e/](e2e/).

Os diagramas são versionados como código em [docs/diagramas/](docs/diagramas/) (PlantUML).

## Stack

| Camada | Tecnologias |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, Leaflet (mapas com OpenStreetMap) |
| Backend | Node.js 22, TypeScript, Express 5, Zod, JWT, bcryptjs, arquitetura em camadas |
| Dados | Prisma ORM com SQLite no MVP (PostgreSQL previsto) |
| Qualidade | Jest, Supertest, ESLint e GitHub Actions (CI: tipos, lint, testes e build a cada push) |

## Gestão do projeto

O planejamento das sprints e a divisão de tarefas ficam no Jira. O acesso está descrito no documento de entrega.
