// Gera o documento de uma entrega (DOCX no padrão ABNT) a partir dos arquivos Markdown de docs/.
//
// Uso:  node gerar-documento.mjs entrega-02.json [--video=https://...]
// Depois: powershell -File gerar-pdf.ps1 <arquivo.docx>   (atualiza sumário e numeração e exporta o PDF)
//
// Convenções do Markdown (as mesmas da Entrega 01):
//   # 1. Título            → seção primária (nova página, maiúsculas, negrito)
//   ## 1.1 Título          → seção secundária (maiúsculas)
//   ### Título             → seção terciária (negrito)
//   <!-- quadro: Título --> antes de uma tabela   → "Quadro N – Título" + "Fonte: Elaborado pelos autores (2026)."
//   <!-- fonte: Texto -->   antes de uma imagem   → fonte abaixo da figura (padrão: Elaborado pelos autores)
//   <!-- paisagem -->       antes de uma imagem   → figura sozinha numa página deitada
//   ![Título](arquivo.png)  → "Figura N – Título"; se existir arquivo.svg ao lado, usa o SVG (vetorial)
//   {{CHAVE}}               → substituído pelo valor de "substituicoes" no JSON ou por --chave=valor
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  SequentialIdentifier,
  ShadingType,
  Table,
  TableCell,
  TableOfContents,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { marked } from 'marked';

// ---------- Configuração ----------

const [arquivoConfig, ...opcoes] = process.argv.slice(2);
if (!arquivoConfig) {
  console.error('Uso: node gerar-documento.mjs <config.json> [--chave=valor]');
  process.exit(1);
}
const pastaConfig = path.dirname(path.resolve(arquivoConfig));
const config = JSON.parse(readFileSync(arquivoConfig, 'utf8'));
const substituicoes = { ...(config.substituicoes ?? {}) };
for (const op of opcoes) {
  const m = op.match(/^--([\w-]+)=(.*)$/);
  if (m) substituicoes[m[1].toUpperCase().replace(/-/g, '_')] = m[2];
}
// Atalho: --video=URL preenche {{LINK_VIDEO}}.
if (substituicoes.VIDEO) substituicoes.LINK_VIDEO = substituicoes.VIDEO;

// ---------- Medidas (ABNT) ----------

const CM = 567; // twips por centímetro
const PX_POR_CM = 96 / 2.54; // ImageRun usa pixels a 96 dpi
const MARGENS = { top: 3 * CM, left: 3 * CM, bottom: 2 * CM, right: 2 * CM, header: 2 * CM, footer: 1.25 * CM };
const LARGURA_TEXTO = { retrato: 16, paisagem: 24.7 }; // cm
const ALTURA_MAX_FIGURA = { retrato: 20, paisagem: 14 }; // cm, deixando espaço para legenda e fonte
const LARGURA_TABELA_TWIPS = Math.round(16 * CM);
const FONTE_PADRAO = 'Fonte: Elaborado pelos autores (2026).';

// ---------- Utilidades ----------

const decodificar = (t) =>
  t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const textoPlano = (tokens = []) =>
  tokens
    .map((t) => (t.tokens ? textoPlano(t.tokens) : decodificar(t.text ?? t.raw ?? '')))
    .join('');

/** Dimensões de um PNG (cabeçalho IHDR). */
function dimensoesPng(buffer) {
  return { largura: buffer.readUInt32BE(16), altura: buffer.readUInt32BE(20) };
}

const avisos = [];

/** Converte tokens inline do Markdown em runs do Word. */
function runs(tokens = [], estilo = {}) {
  const saida = [];
  for (const t of tokens) {
    switch (t.type) {
      case 'strong':
        saida.push(...runs(t.tokens, { ...estilo, bold: true }));
        break;
      case 'em':
        saida.push(...runs(t.tokens, { ...estilo, italics: true }));
        break;
      case 'codespan':
        saida.push(new TextRun({ ...estilo, text: decodificar(t.text), font: 'Courier New', size: estilo.size ? estilo.size - 2 : 22 }));
        break;
      case 'link':
        saida.push(
          new ExternalHyperlink({
            link: t.href,
            children: [new TextRun({ ...estilo, text: textoPlano(t.tokens) || t.href, style: 'Hyperlink' })],
          }),
        );
        break;
      case 'br':
        saida.push(new TextRun({ ...estilo, break: 1 }));
        break;
      case 'text':
      case 'escape':
        if (t.tokens?.length) saida.push(...runs(t.tokens, estilo));
        else saida.push(new TextRun({ ...estilo, text: decodificar(t.text) }));
        break;
      default:
        saida.push(new TextRun({ ...estilo, text: decodificar(t.raw ?? '') }));
    }
  }
  return saida;
}

const paragrafoCorpo = (filhos, extra = {}) =>
  new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: Math.round(1.25 * CM) },
    spacing: { after: 120 },
    children: filhos,
    ...extra,
  });

function legenda(tipo, titulo) {
  return new Paragraph({
    style: 'Caption',
    alignment: AlignmentType.CENTER,
    keepNext: true,
    keepLines: true,
    spacing: { before: 240, after: 60, line: 240 },
    children: [new TextRun(`${tipo} `), new SequentialIdentifier(tipo), new TextRun(` – ${titulo}`)],
  });
}

const paragrafoFonte = (texto) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 60, after: 240, line: 240 },
    children: [new TextRun({ text: /^fonte:/i.test(texto) ? texto : `Fonte: ${texto}`, size: 20 })],
  });

/** Em células de tabela, uma lista "`a`, `b`, `c`" vira um item por linha. */
const umItemPorLinha = (tokens = []) =>
  tokens.flatMap((t, i) => {
    const entreCodigos = t.type === 'text' && t.text.trim() === ',' && tokens[i - 1]?.type === 'codespan' && tokens[i + 1]?.type === 'codespan';
    return entreCodigos ? [{ type: 'br' }] : [t];
  });

/** Larguras das colunas proporcionais ao tamanho do conteúdo. */
function largurasColunas(token) {
  const n = token.header.length;
  const pesos = Array.from({ length: n }, (_, i) => {
    const textos = [token.header[i], ...token.rows.map((r) => r[i])].map((c) => textoPlano(c.tokens).length);
    const max = Math.max(...textos);
    const media = textos.reduce((s, x) => s + x, 0) / textos.length;
    return Math.min(70, Math.max(9, media * 0.6 + max * 0.4));
  });
  const soma = pesos.reduce((s, p) => s + p, 0);
  return pesos.map((p) => Math.round((p / soma) * LARGURA_TABELA_TWIPS));
}

function tabela(token) {
  const larguras = largurasColunas(token);
  const tamanho = token.header.length > 3 ? 18 : 20; // 9 pt em tabelas largas, 10 pt nas demais
  const borda = { style: BorderStyle.SINGLE, size: 4, color: '808080' };
  const celula = (c, i, cabecalho) =>
    new TableCell({
      width: { size: larguras[i], type: WidthType.DXA },
      margins: { top: 40, bottom: 40, left: 80, right: 80 },
      shading: cabecalho ? { fill: 'D9D9D9', type: ShadingType.CLEAR, color: 'auto' } : undefined,
      children: [
        new Paragraph({
          spacing: { line: 240, before: 0, after: 0 },
          children: runs(umItemPorLinha(c.tokens), { size: tamanho, bold: cabecalho || undefined }),
        }),
      ],
    });
  return new Table({
    width: { size: LARGURA_TABELA_TWIPS, type: WidthType.DXA },
    columnWidths: larguras,
    borders: { top: borda, bottom: borda, left: borda, right: borda, insideHorizontal: borda, insideVertical: borda },
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: token.header.map((c, i) => celula(c, i, true)) }),
      ...token.rows.map((r) => new TableRow({ cantSplit: true, children: r.map((c, i) => celula(c, i, false)) })),
    ],
  });
}

function figura(imagem, pastaMd, orientacao) {
  const caminhoPng = path.resolve(pastaMd, imagem.href);
  if (!existsSync(caminhoPng)) throw new Error(`Imagem não encontrada: ${caminhoPng}`);
  const png = readFileSync(caminhoPng);
  const { largura, altura } = dimensoesPng(png);
  // Escala para caber na largura do texto e na altura máxima, sem aumentar além do necessário.
  const escala = Math.min(
    (LARGURA_TEXTO[orientacao] * PX_POR_CM) / largura,
    (ALTURA_MAX_FIGURA[orientacao] * PX_POR_CM) / altura,
  );
  const transformation = { width: Math.round(largura * escala), height: Math.round(altura * escala) };
  const caminhoSvg = caminhoPng.replace(/\.png$/i, '.svg');
  const altText = { title: imagem.text, description: imagem.text, name: path.basename(caminhoPng) };
  const run = existsSync(caminhoSvg)
    ? new ImageRun({ type: 'svg', data: readFileSync(caminhoSvg), fallback: { type: 'png', data: png }, transformation, altText })
    : new ImageRun({ type: 'png', data: png, transformation, altText });
  return new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { line: 240 }, children: [run] });
}

// ---------- Conversão do Markdown ----------

let instanciaLista = 0;

/** Converte um arquivo Markdown em blocos; cada bloco sabe a orientação da página. */
function converter(arquivoMd) {
  const pastaMd = path.dirname(arquivoMd);
  let md = readFileSync(arquivoMd, 'utf8');
  md = md.replace(/\{\{(\w+)\}\}/g, (_, chave) => {
    const valor = substituicoes[chave];
    if (valor) return valor;
    avisos.push(`{{${chave}}} sem valor em ${path.basename(arquivoMd)} (use --${chave.toLowerCase().replace(/_/g, '-')}=...)`);
    return `[${chave.replace(/_/g, ' ')} PENDENTE]`;
  });

  const blocos = []; // { orientacao, filhos[] }
  let atual = { orientacao: 'retrato', filhos: [] };
  blocos.push(atual);
  const novoBloco = (orientacao) => {
    atual = { orientacao, filhos: [] };
    blocos.push(atual);
  };

  let tituloQuadro = null;
  let fonteFigura = null;
  let paisagem = false;

  for (const t of marked.lexer(md)) {
    switch (t.type) {
      case 'html': {
        for (const m of t.raw.matchAll(/<!--\s*(quadro|fonte|paisagem)\s*:?\s*(.*?)\s*-->/g)) {
          if (m[1] === 'quadro') tituloQuadro = m[2];
          if (m[1] === 'fonte') fonteFigura = m[2];
          if (m[1] === 'paisagem') paisagem = true;
        }
        break;
      }
      case 'heading': {
        const texto = textoPlano(t.tokens).replace(/^(\d+(?:\.\d+)*)\.?\s+/, '$1 ');
        if (t.depth === 1) {
          atual.filhos.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun(texto.toUpperCase())] }));
        } else if (t.depth === 2) {
          atual.filhos.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(texto.toUpperCase())] }));
        } else {
          atual.filhos.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(texto)] }));
        }
        break;
      }
      case 'paragraph': {
        const imagens = t.tokens.filter((x) => x.type === 'image');
        if (imagens.length === 1 && textoPlano(t.tokens.filter((x) => x.type !== 'image')).trim() === '') {
          const img = imagens[0];
          const orientacao = paisagem ? 'paisagem' : 'retrato';
          if (paisagem) novoBloco('paisagem');
          atual.filhos.push(legenda('Figura', decodificar(img.text)), figura(img, pastaMd, orientacao), paragrafoFonte(fonteFigura ?? FONTE_PADRAO));
          if (paisagem) novoBloco('retrato');
          fonteFigura = null;
          paisagem = false;
        } else {
          atual.filhos.push(paragrafoCorpo(runs(t.tokens)));
        }
        break;
      }
      case 'table': {
        if (tituloQuadro) atual.filhos.push(legenda('Quadro', tituloQuadro));
        atual.filhos.push(tabela(t), paragrafoFonte(FONTE_PADRAO));
        tituloQuadro = null;
        break;
      }
      case 'list': {
        instanciaLista++;
        for (const item of t.items) {
          const filhos = item.tokens.flatMap((x) => (x.type === 'text' || x.type === 'paragraph' ? runs(x.tokens ?? [x]) : []));
          atual.filhos.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              spacing: { after: 80 },
              numbering: { reference: t.ordered ? 'numeros' : 'marcadores', level: 0, instance: instanciaLista },
              children: filhos,
            }),
          );
        }
        break;
      }
      case 'blockquote': {
        for (const p of t.tokens.filter((x) => x.type === 'paragraph')) {
          atual.filhos.push(
            new Paragraph({
              alignment: AlignmentType.JUSTIFIED,
              indent: { left: Math.round(1.25 * CM) },
              spacing: { before: 120, after: 120, line: 276 },
              children: runs(p.tokens, { size: 22 }),
            }),
          );
        }
        break;
      }
      case 'code': {
        atual.filhos.push(
          ...t.text.split('\n').map(
            (linha) =>
              new Paragraph({
                spacing: { line: 240, before: 0, after: 0 },
                shading: { fill: 'F2F2F2', type: ShadingType.CLEAR, color: 'auto' },
                children: [new TextRun({ text: linha || ' ', font: 'Courier New', size: 18 })],
              }),
          ),
          new Paragraph({ spacing: { after: 120 }, children: [] }),
        );
        break;
      }
      case 'hr':
      case 'space':
        break;
      default:
        avisos.push(`Elemento Markdown não tratado: ${t.type}`);
    }
  }
  return blocos.filter((b) => b.filhos.length > 0);
}

// ---------- Capa e sumário ----------

function capa() {
  const linha = (texto, extra = {}) =>
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { line: 360 }, children: [new TextRun({ text: texto, ...extra })] });
  const espaco = (n) => new Paragraph({ spacing: { before: n * 240 }, children: [] });
  return [
    linha('UNIVERSIDADE FEDERAL DE UBERLÂNDIA', { bold: true }),
    linha('FACULDADE DE COMPUTAÇÃO', { bold: true }),
    linha('BACHARELADO EM CIÊNCIA DA COMPUTAÇÃO', { bold: true }),
    linha(config.disciplina),
    espaco(5),
    ...config.autores.map((a) => linha(a, { bold: true })),
    espaco(7),
    linha(config.titulo, { bold: true, size: 28 }),
    linha(config.subtitulo),
    espaco(10),
    linha(config.cidade.toUpperCase(), { bold: true }),
    linha(String(config.ano), { bold: true }),
  ];
}

function sumario() {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360 }, children: [new TextRun({ text: 'SUMÁRIO', bold: true })] }),
    new TableOfContents('Sumário', { hyperlink: true, headingStyleRange: '1-2' }),
  ];
}

// ---------- Montagem ----------

const cabecalho = new Header({
  children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], size: 20 })] })],
});
const pagina = (orientacao) => ({
  margin: MARGENS,
  size: orientacao === 'paisagem' ? { orientation: PageOrientation.LANDSCAPE } : {},
});

const blocos = config.arquivos.flatMap((a) => converter(path.resolve(pastaConfig, a)));

const documento = new Document({
  creator: config.autores.join('; '),
  title: `${config.titulo} – ${config.subtitulo}`,
  styles: {
    default: {
      document: { run: { font: 'Arial', size: 24 }, paragraph: { spacing: { line: 360 } } },
    },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'heading 1',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { font: 'Arial', size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 },
      },
      {
        id: 'Heading2',
        name: 'heading 2',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { font: 'Arial', size: 24, color: '000000' },
        paragraph: { spacing: { before: 360, after: 240 }, keepNext: true, outlineLevel: 1 },
      },
      {
        id: 'Heading3',
        name: 'heading 3',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { font: 'Arial', size: 24, bold: true, color: '000000' },
        paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 2 },
      },
      {
        id: 'Caption',
        name: 'caption',
        basedOn: 'Normal',
        next: 'Normal',
        run: { font: 'Arial', size: 20, color: '000000' },
      },
    ],
  },
  numbering: {
    config: [
      {
        reference: 'marcadores',
        levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 709, hanging: 357 } } } }],
      },
      {
        reference: 'numeros',
        levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 709, hanging: 357 } } } }],
      },
    ],
  },
  sections: [
    { properties: { page: pagina('retrato') }, children: [...capa(), new Paragraph({ children: [new PageBreak()] }), ...sumario()] },
    ...blocos.map((b) => ({ properties: { page: pagina(b.orientacao) }, headers: { default: cabecalho }, children: b.filhos })),
  ],
});

const saida = path.resolve(pastaConfig, config.saida);
mkdirSync(path.dirname(saida), { recursive: true });
writeFileSync(saida, await Packer.toBuffer(documento));
console.log(`DOCX gerado: ${saida}`);
console.log(`Seções: ${blocos.length} blocos (${blocos.filter((b) => b.orientacao === 'paisagem').length} em paisagem)`);
for (const a of avisos) console.warn(`AVISO: ${a}`);
