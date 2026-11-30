# 2. Produto Final (MVP)

O MVP do compartiLAR é uma aplicação web que cobre o caminho principal do estudante: criar a conta com o e-mail da UFU, anunciar uma vaga, encontrar moradias perto do campus (em lista ou no mapa), ver os detalhes de cada uma e demonstrar interesse ao anunciante.

A hipótese que o MVP permite testar com os estudantes é a de que uma busca com o valor total da vaga, a distância a pé até o campus e o contato organizado com o anunciante é mais útil do que os grupos de WhatsApp e Facebook usados hoje (seção 1.2 da Entrega 01).

## 2.1 Vídeo de apresentação

O vídeo apresenta o MVP em funcionamento, seguindo o caminho de um estudante: cadastro com o e-mail institucional, anúncio de uma vaga, busca com filtros, mapa, detalhes da moradia e demonstração de interesse.

**Link do vídeo:** {{LINK_VIDEO}}

## 2.2 Código-fonte

O código-fonte completo, com o histórico de commits, a documentação das duas entregas e as instruções para executar o sistema, está no GitHub:

**Repositório:** https://github.com/CaueFAbreu/compartiLAR

<!-- quadro: Organização do repositório -->
| Pasta | Conteúdo |
|---|---|
| `backend/` | API em Node.js e TypeScript: controllers, services, repositórios, schema do banco (Prisma), dados de demonstração e testes automatizados |
| `frontend/` | Aplicação web em React e TypeScript: páginas, componentes e mapa |
| `docs/` | Documentação das entregas, diagramas em PlantUML e protótipo |

As instruções de execução estão no arquivo `README.md`, na seção "Como rodar". Em resumo: com o Node.js 22 instalado, os comandos `npm install`, `npm run setup` e `npm run dev` na pasta `backend` iniciam a API com os dados de demonstração, e `npm install` e `npm run dev` na pasta `frontend` iniciam o site em `http://localhost:5173`.

## 2.3 Funcionalidades implementadas

O MVP implementa as histórias de usuário de prioridade mais alta do caminho principal. As demais estão projetadas no modelo de classes (seção 1) e ficam para as próximas versões.

<!-- quadro: Histórias de usuário implementadas no MVP -->
| História | O que o MVP faz | Telas |
|---|---|---|
| US01 Cadastrar conta de estudante | Aceita apenas e-mails `@ufu.br`, exige senha com letras e números e confirma o e-mail com um código de 6 dígitos, válido por 30 minutos e com até 5 tentativas. | Cadastro e confirmação |
| US03 Autenticar-se | Login com sessão de 8 horas, bloqueio por 15 minutos após 5 senhas erradas, redefinição de senha por código e saída do sistema. | Login e redefinição de senha |
| US05 Anunciar moradia com vagas | Formulário em 5 etapas com indicador de progresso; o local é marcado no mapa e o sistema calcula a distância até os 4 campi de Uberlândia. | Anunciar moradia |
| US07 Buscar e filtrar moradias | Filtros combinados (tipo, oferta, valor total, campus, distância, público, tipo de quarto e comodidades), ordenação por valor, distância ou data e paginação. | Busca (lista) |
| US08 Ver moradias no mapa | Mapa com os campi e a região aproximada de cada moradia (círculo de cerca de 300 m), com o valor e a distância até o campus. | Busca (mapa) |
| US09 Visualizar detalhes da moradia | Fotos, vagas com valor total, distâncias a pé, regras, despesas, moradores, anunciante e avaliações, sem o endereço exato. | Detalhes da moradia |
| US10 Demonstrar interesse em uma vaga | Mensagem ao anunciante, que recebe um aviso por e-mail, e acompanhamento do status em "Meus interesses", com cancelamento. | Detalhes e Meus interesses |

## 2.4 Telas do MVP

As telas seguem o protótipo de baixa fidelidade validado com os estudantes na Entrega 01 (seção 6). As figuras a seguir foram capturadas do sistema em execução, com os dados de demonstração.

<!-- fonte: Elaborado pelos autores (2026). -->
![Busca de moradias em lista, com o campus Santa Mônica como referência e ordenação pela menor distância](telas/01-busca.png)

<!-- fonte: Elaborado pelos autores (2026), com mapa do OpenStreetMap. -->
![Busca de moradias no mapa, com os campi e a região aproximada de cada moradia](telas/02-mapa.png)

<!-- fonte: Elaborado pelos autores (2026). -->
![Detalhes da moradia, com fotos, região aproximada no mapa e distância a pé até cada campus](telas/03-detalhes.png)

<!-- fonte: Elaborado pelos autores (2026). -->
![Cadastro recusando um e-mail que não é da UFU](telas/04-cadastro-erro.png)

<!-- fonte: Elaborado pelos autores (2026). -->
![Segunda etapa do anúncio, com o local da moradia marcado no mapa](telas/05-anunciar.png)

<!-- fonte: Elaborado pelos autores (2026). -->
![Demonstração de interesse em uma vaga, com a mensagem de apresentação ao anunciante](telas/06-interesse.png)

<!-- fonte: Elaborado pelos autores (2026). -->
![Tela "Meus interesses", com o interesse enviado aguardando a resposta do anunciante](telas/07-meus-interesses.png)

## 2.5 Tecnologias

<!-- quadro: Tecnologias utilizadas no MVP -->
| Camada | Tecnologias |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router e Leaflet (mapas do OpenStreetMap) |
| Backend | Node.js 22, TypeScript, Express 5, Zod (validação), JWT (sessão) e bcryptjs (hash de senhas) |
| Dados | Prisma ORM com SQLite |
| Qualidade | Jest e Supertest (testes automatizados), ESLint (análise estática) e GitHub Actions (integração contínua) |
| Gestão | Git e GitHub (código e documentação) e Jira (planejamento das sprints) |

O backend segue a arquitetura em camadas descrita na seção 1.1. O schema do banco de dados foi derivado do modelo conceitual da Entrega 01 e contém as 20 entidades, inclusive as das histórias que ainda não foram implementadas.

## 2.6 Qualidade

A qualidade do MVP foi verificada em quatro níveis:

- **Testes automatizados:** 106 testes unitários e de rotas cobrem as regras de negócio das histórias implementadas, inclusive os fluxos de extensão dos casos de uso (seção 1.4).
- **Análise estática:** o ESLint e o compilador TypeScript, em modo estrito, verificam o backend e o frontend sem erros.
- **Integração contínua:** a cada envio de código ao GitHub, o GitHub Actions instala as dependências do zero e executa a verificação de tipos, a análise estática, os testes, a compilação do backend e do frontend, as migrations e a carga dos dados de demonstração. O resultado aparece no selo do `README.md`.
- **Teste de ponta a ponta no navegador:** um roteiro automatizado (pasta `e2e/` do repositório) abre o sistema no navegador e percorre o caminho principal: cadastro, confirmação, anúncio, busca, login e interesse. Esse teste encontrou um defeito que os testes unitários não detectavam: o formulário de anúncio era enviado antes da última etapa. O defeito foi corrigido, e o roteiro passou a verificar esse caso.

## 2.7 Simplificações em relação ao planejamento

Para concluir o MVP no prazo, algumas soluções planejadas na Entrega 01 foram simplificadas. Todas foram isoladas no código para facilitar a troca nas próximas versões.

<!-- quadro: Simplificações do MVP em relação ao planejamento -->
| Planejado | No MVP | Como evoluir |
|---|---|---|
| Banco PostgreSQL com Docker | SQLite, em arquivo local | Trocar o provedor no `schema.prisma` |
| Envio real de e-mails | E-mail simulado: a mensagem aparece no terminal da API | Implementar a interface `EmailService` com um provedor de e-mail |
| Envio de fotos para a nuvem | Fotos informadas por link de imagem | Adicionar um serviço de armazenamento de arquivos |
| Localização do endereço por um serviço de mapas (UC05, passos 3 e 4) | O anunciante marca o local clicando no mapa | Integrar um serviço de geocodificação ao `MoradiaService` |
| Rota a pé calculada por um serviço de mapas (RN02) | Distância em linha reta (fórmula de haversine), a 80 m por minuto | Substituir o cálculo em `CalculadoraDistancia` |
| Nova tentativa automática quando o e-mail falha (UC10, extensão 5a) | O interesse é mantido e a falha é registrada no log | Guardar as notificações pendentes e reenviá-las periodicamente |
| Localização exata no mapa após o aceite do interesse (UC08, extensão 3a) | O mapa mostra sempre a região aproximada | Depende da US11 (responder interesses), prevista para a próxima versão |
| Lista de resultados quando o mapa não carrega (UC08, extensão 3b) | A lista e o mapa são telas separadas; a lista funciona sem o serviço de mapas | Exibir um aviso na tela do mapa quando os mapas do OpenStreetMap não carregarem |
| Oferecer o cadastro como proprietário a quem não tem e-mail da UFU (UC01, extensão 2a) | O sistema explica que contas de estudante exigem o e-mail `@ufu.br` | Depende da US02 (cadastro de proprietário), prevista para a próxima versão |
| Publicação em nuvem | Execução local | Publicar o frontend e a API em um serviço de hospedagem |
