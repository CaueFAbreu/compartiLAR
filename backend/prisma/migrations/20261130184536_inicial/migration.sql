-- CreateTable
CREATE TABLE "Usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "telefone" TEXT NOT NULL,
    "fotoUrl" TEXT,
    "papel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "suspensoAte" DATETIME,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Estudante" (
    "usuarioId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cursoId" INTEGER NOT NULL,
    "periodo" INTEGER NOT NULL,
    "apresentacao" TEXT,
    CONSTRAINT "Estudante_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Estudante_cursoId_fkey" FOREIGN KEY ("cursoId") REFERENCES "Curso" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Proprietario" (
    "usuarioId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cpf" TEXT NOT NULL,
    "verificacao" TEXT NOT NULL DEFAULT 'AGUARDANDO',
    "verificadoPorId" INTEGER,
    "motivoRecusa" TEXT,
    CONSTRAINT "Proprietario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Proprietario_verificadoPorId_fkey" FOREIGN KEY ("verificadoPorId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PerfilConvivencia" (
    "estudanteId" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "horarioSono" TEXT NOT NULL,
    "organizacao" INTEGER NOT NULL,
    "festasVisitas" TEXT NOT NULL,
    "fumante" BOOLEAN NOT NULL,
    "temPet" BOOLEAN NOT NULL,
    "aceitaPet" BOOLEAN NOT NULL,
    "silencioEstudo" INTEGER NOT NULL,
    "visitasPernoite" BOOLEAN NOT NULL,
    "localEstudo" TEXT NOT NULL,
    "divisaoTarefas" TEXT NOT NULL,
    "permanencia" TEXT NOT NULL,
    CONSTRAINT "PerfilConvivencia_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CodigoVerificacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "usuarioId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "expiraEm" DATETIME NOT NULL,
    CONSTRAINT "CodigoVerificacao_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Campus" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "Curso" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "campusId" INTEGER NOT NULL,
    CONSTRAINT "Curso_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES "Campus" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Moradia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "anuncianteId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "modalidade" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "logradouro" TEXT NOT NULL,
    "numero" TEXT NOT NULL,
    "bairro" TEXT NOT NULL,
    "cep" TEXT NOT NULL,
    "complemento" TEXT,
    "latitude" REAL NOT NULL,
    "longitude" REAL NOT NULL,
    "publico" TEXT NOT NULL,
    "aceitaPet" BOOLEAN NOT NULL,
    "permiteFumar" BOOLEAN NOT NULL,
    "permiteVisitas" BOOLEAN NOT NULL,
    "numMoradores" INTEGER NOT NULL,
    "divisaoDespesas" TEXT,
    "mobiliaInclusa" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ATIVA',
    "ocultaModeracao" BOOLEAN NOT NULL DEFAULT false,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Moradia_anuncianteId_fkey" FOREIGN KEY ("anuncianteId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DistanciaCampus" (
    "moradiaId" INTEGER NOT NULL,
    "campusId" INTEGER NOT NULL,
    "distanciaMetros" INTEGER NOT NULL,

    PRIMARY KEY ("moradiaId", "campusId"),
    CONSTRAINT "DistanciaCampus_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DistanciaCampus_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES "Campus" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Comodidade" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "MoradiaComodidade" (
    "moradiaId" INTEGER NOT NULL,
    "comodidadeId" INTEGER NOT NULL,

    PRIMARY KEY ("moradiaId", "comodidadeId"),
    CONSTRAINT "MoradiaComodidade_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MoradiaComodidade_comodidadeId_fkey" FOREIGN KEY ("comodidadeId") REFERENCES "Comodidade" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FotoMoradia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "moradiaId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "comodo" TEXT,
    CONSTRAINT "FotoMoradia_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vaga" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "moradiaId" INTEGER NOT NULL,
    "tipoQuarto" TEXT,
    "valorAluguel" REAL NOT NULL,
    "valorContas" REAL NOT NULL,
    "valorCondominio" REAL,
    "disponivelEm" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DISPONIVEL',
    CONSTRAINT "Vaga_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Morador" (
    "moradiaId" INTEGER NOT NULL,
    "estudanteId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'CONVIDADO',
    "desde" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("moradiaId", "estudanteId"),
    CONSTRAINT "Morador_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Morador_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Interesse" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estudanteId" INTEGER NOT NULL,
    "vagaId" INTEGER NOT NULL,
    "mensagem" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondidoEm" DATETIME,
    CONSTRAINT "Interesse_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Interesse_vagaId_fkey" FOREIGN KEY ("vagaId") REFERENCES "Vaga" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Visita" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "interesseId" INTEGER NOT NULL,
    "dataHora" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PROPOSTA',
    CONSTRAINT "Visita_interesseId_fkey" FOREIGN KEY ("interesseId") REFERENCES "Interesse" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProcuraColega" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estudanteId" INTEGER NOT NULL,
    "campusId" INTEGER NOT NULL,
    "orcamentoMax" REAL NOT NULL,
    "tipoDesejado" TEXT NOT NULL,
    "dataMudanca" DATETIME NOT NULL,
    "descricao" TEXT,
    "ativa" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "ProcuraColega_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ProcuraColega_campusId_fkey" FOREIGN KEY ("campusId") REFERENCES "Campus" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConviteColega" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "remetenteId" INTEGER NOT NULL,
    "procuraId" INTEGER NOT NULL,
    "mensagem" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConviteColega_remetenteId_fkey" FOREIGN KEY ("remetenteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ConviteColega_procuraId_fkey" FOREIGN KEY ("procuraId") REFERENCES "ProcuraColega" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Favorito" (
    "estudanteId" INTEGER NOT NULL,
    "moradiaId" INTEGER NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("estudanteId", "moradiaId"),
    CONSTRAINT "Favorito_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Favorito_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Avaliacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "estudanteId" INTEGER NOT NULL,
    "moradiaId" INTEGER NOT NULL,
    "notaCustoBeneficio" INTEGER NOT NULL,
    "notaLocalizacao" INTEGER NOT NULL,
    "notaConservacao" INTEGER NOT NULL,
    "notaConvivencia" INTEGER,
    "comentario" TEXT,
    "respostaAnunciante" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Avaliacao_estudanteId_fkey" FOREIGN KEY ("estudanteId") REFERENCES "Estudante" ("usuarioId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Avaliacao_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Denuncia" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "denuncianteId" INTEGER NOT NULL,
    "moradiaId" INTEGER NOT NULL,
    "moderadorId" INTEGER,
    "motivo" TEXT NOT NULL,
    "descricao" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "justificativa" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvidaEm" DATETIME,
    CONSTRAINT "Denuncia_denuncianteId_fkey" FOREIGN KEY ("denuncianteId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Denuncia_moderadorId_fkey" FOREIGN KEY ("moderadorId") REFERENCES "Usuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Denuncia_moradiaId_fkey" FOREIGN KEY ("moradiaId") REFERENCES "Moradia" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Proprietario_cpf_key" ON "Proprietario"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "Campus_nome_key" ON "Campus"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "Comodidade_nome_key" ON "Comodidade"("nome");
