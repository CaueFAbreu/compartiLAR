# compartiLAR — Projeto prático de Engenharia de Software (UFU)

Enunciado: `C:\Users\cauea\Downloads\Projeto Prático de Engenharia de Software.pdf`.
Documentação da Entrega 01 em `docs/entrega-01/` (escopo, backlog US01–US17, sprints,
casos de uso, modelo conceitual, protótipo).

## Modo de trabalho da Entrega 02 (exceção combinada em 30/11/2026)

Prazo curto, então vale o **modo entrega** só para esta etapa:
- cada passo é uma fatia maior (ex.: "autenticação completa: backend + testes");
- Claude escreve o código, roda lint/testes e mostra a saída;
- Cauê revisa em checkpoints por fatia; decisões de produto continuam sendo perguntadas.

## Situação (30/11/2026, fim do dia)

- **Prazo da Entrega 02: 01/12/2026, 23:59.**
- MVP completo e no GitHub: US01, US03, US05, US07, US08, US09, US10; 110 testes; CI verde.
- Documento gerado (17 p.), falta só o link do vídeo. Revisão de fechamento feita e corrigida
  (diagrama de domínio confere campo a campo com o schema; simplificações completas; E2E versionado).
- Entrega 01 concluída (parte do João também). Da Entrega 02, o João já mandou as coordenadas dos campi.

## Próximos passos (01/12)

- [x] Dados do João recebidos (commit `5f89337`, direto no `dados-demo.exemplo.json`, 12 moradias).
  Quebravam o CI (7 comodidades fora do catálogo); corrigido em `9c1876d`: sinônimos normalizados,
  "Elevador" e "Banheiro privativo" no catálogo (agora `COMODIDADES` em `prisma/demo.ts`), e o
  `demo:validar` confere comodidades (110 testes; CI verde). `db:reset` feito: 12 moradias no dev.db.
- [ ] (opcional) `npm run capturas` em `e2e/` para as telas do documento usarem os dados do João
- [ ] ~15h: revisar o roteiro do João
- [ ] até 22h: link do vídeo → em `docs/gerador`: `npm run entrega02 -- --video=URL` e `npm run pdf02`
  → conferir o PDF → enviar até 23:59

## Entrega 02 — o que o enunciado pede

1. Modelo de classes de projeto (classes, relacionamentos, atributos, métodos), coerente
   com o modelo conceitual, e **rastreabilidade**: quais métodos implementam cada história.
2. MVP funcionando, com link do vídeo de demonstração e link do código no Git.

## Decisões

- **Stack enxuta (opção C):** backend Node + Express + TypeScript em camadas
  (controllers, services, repositories), Prisma com **SQLite** (troca para PostgreSQL é
  mudar o provider), Jest; frontend React + Vite + TypeScript + Leaflet.
  Sem deploy, sem Docker e sem e-mail real (código de confirmação simulado). Justificar no
  documento.
- **Modelo de classes:** cobre as 17 histórias; a rastreabilidade marca o que está
  implementado no MVP.
- **Escopo do MVP, em ordem (corta-se do fim se faltar tempo):**
  1. US01 + US03 — cadastro (`@ufu.br`, senha com hash, confirmação simulada) e login JWT
  2. US05 — anunciar moradia com vagas (local marcado no mapa; distância aos campi por haversine)
  3. US07 + US09 — busca com filtros e detalhes
  4. US08 — mapa
  5. US10 — demonstrar interesse
  6. (se sobrar) US04 + US12 — perfil de convivência e compatibilidade

## Histórico da Entrega 02 (checklist de 30/11)

- [x] Prazo, escopo e modo de trabalho combinados; este arquivo criado
- [x] Modelo de classes (PlantUML em `docs/diagramas/`) + rastreabilidade inicial
  (render: `java -jar C:\Users\cauea\Downloads\plantuml-1.2026.10.jar -tpng <arquivo>.puml`;
  o diagrama 3/3 ficou largo demais — ajustar layout na fatia do documento)
- [x] Esqueleto do backend (Express 5, Prisma 6/SQLite com schema completo do ER, Jest,
  ESLint) e seed de campi, cursos e comodidades
- [x] Parte do João definida (opção C), página: https://claude.ai/artifact/8t9S8vXN6fvWQaHQcH9YCG
  - [x] seg 30/11: coordenadas dos campi (recebidas e aplicadas no seed; o seed recalcula as distâncias); ter 01/12 12h: `dados-demo.json` (12 moradias,
    formato na página); ter 15h: roteiro; ter 22h: teste manual + link do vídeo
- [x] Seed que carrega `backend/prisma/dados-demo.json` (ou `dados-demo.exemplo.json` se não
  existir); validar sem banco: `npm run demo:validar`; contas de demo com senha `demo1234`
- Decisões confirmadas: tempo a pé = linha reta ÷ 80 m/min, arredondado ao minuto (RN02);
  valores em Float (reais)
- Prisma bloqueia `migrate reset` vindo do Claude (proteção); usar `npx prisma db seed` (idempotente)
- [x] US01 + US03 (AuthService + rotas /auth, GET /campi; 42 testes)
- [x] US05 + US07 + US09 + US08 (MoradiaService, BuscaService, rotas /moradias, GET /comodidades;
  89 testes no total)
- [x] US10 (InteresseService + rotas /vagas/:id/interesses, /interesses/meus, cancelar; 106 testes)
- [x] Frontend (React 19 + Vite 6 + Tailwind 4 + react-leaflet 5 + React Router 7) em `frontend/`:
  busca (lista e mapa, filtros na URL), detalhes + "Tenho interesse", cadastro, confirmação, login,
  redefinição de senha, anunciar em 5 etapas (local por clique no mapa), meus interesses.
  Teste E2E no navegador (playwright-core + Edge, script no scratchpad, fora do repo): 8 passos ok.
- [x] README atualizado ("Como rodar" testado num clone novo: npm install, npm run setup, npm run dev)
- [x] Rastreabilidade final (coluna MVP + testes por história) e diagramas 2/3 e 3/3 em layout
  Smetana da esquerda para a direita (cabem em página deitada); SVGs gerados ao lado dos PNGs
- Seção 2 do documento: `docs/entrega-02/02-produto-final.md`; capturas reais em `docs/entrega-02/telas/`
  (tiradas com a API apontando para uma CÓPIA do dev.db, via DATABASE_URL)
- [x] Gerador do documento no repositório (`docs/gerador/`, docx + marked; PDF pelo Word):
  `cd docs/gerador`, `npm install`, `npm run entrega02 -- --video=URL`, `npm run pdf02`
  → `entrega/compartiLAR-Entrega02.docx` e `.pdf` (17 páginas). Sem o --video, sai "[LINK VIDEO PENDENTE]".
- [x] CI no GitHub Actions (`.github/workflows/ci.yml`): backend (tsc, lint, testes, build,
  migrate deploy, seed) e frontend (lint, build); passos simulados num clone limpo, todos ok
- [ ] Regerar o documento com o link do vídeo (quando o João mandar) e enviar
- [ ] Vídeo de demonstração (João?) e envio

## Ideias para depois

- US04 + US12 (perfil de convivência e compatibilidade): diferencial do produto, aparece no protótipo
- Testes extras: aluguel ≤ 0, selo "verificado", rotas de reenvio e de solicitar redefinição,
  confirmarEmail com e-mail inexistente, redefinição com código errado
- Aviso no log quando JWT_SECRET cai no valor padrão; otimizar os PNGs das telas (~1,5 MB cada)
- Rodar o E2E no CI (exige instalar navegador no runner)

- Deploy, PostgreSQL + Docker Compose, e-mail real, upload de fotos em nuvem,
  geocodificação de endereço; histórias US02, US06, US11, US13–US17.
