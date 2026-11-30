// Teste de ponta a ponta do caminho principal do MVP, no navegador.
// Uso (na pasta e2e): npm install, depois npm run teste
import { abrirNavegador, subirAmbiente, URL_SITE as BASE } from './ambiente.mjs';

const sufixo = Date.now().toString().slice(-5);
const email = `e2e${sufixo}@ufu.br`;
const passo = (t) => console.log(`✔ ${t}`);

const ambiente = await subirAmbiente();
// Se o navegador não abrir, encerra a API e o site antes de sair.
const browser = await abrirNavegador().catch((e) => {
  ambiente.parar();
  throw e;
});
const page = await browser.newPage({ viewport: { width: 1366, height: 1000 } });
const erros = [];
page.on('pageerror', (e) => erros.push(e.message));

try {
  // US01: e-mail fora da UFU é recusado
  await page.goto(`${BASE}/cadastro`);
  await page.getByLabel('Nome completo').fill('Teste E2E');
  await page.getByLabel('E-mail institucional').fill(`e2e${sufixo}@gmail.com`);
  await page.getByLabel('Senha').fill('senha1234');
  await page.getByLabel('Telefone (WhatsApp)').fill('(34) 99999-0000');
  await page.getByLabel('Curso').selectOption({ label: 'Ciência da Computação' });
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByText('Contas de estudante exigem o e-mail institucional').waitFor();
  passo('cadastro com Gmail recusado com a mensagem da regra');

  // US01: cadastro com @ufu.br e confirmação pelo código do "e-mail simulado"
  await page.getByLabel('E-mail institucional').fill(email);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.waitForURL(/\/confirmar/);
  await page.waitForTimeout(500);
  const linha = ambiente.logs().split('\n').reverse().find((l) => l.includes(`Para: ${email}`));
  const codigo = linha.match(/(\d{6})\s*$/)[1];
  await page.getByLabel('Código').fill(codigo);
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  await page.getByText('Olá,').waitFor();
  passo(`conta confirmada com o código ${codigo} e sessão iniciada`);

  // US05: anunciar em 5 etapas
  await page.getByRole('link', { name: 'Anunciar' }).first().click();
  await page.getByText('Etapa 1 de 5').waitFor();
  await page.getByLabel('Título do anúncio').fill(`Rep E2E ${sufixo}`);
  await page.getByLabel('Descrição').fill('Casa tranquila perto do campus, criada pelo teste ponta a ponta.');
  await page.getByLabel('Moradores atuais').fill('2');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Etapa 2 de 5').waitFor();
  await page.getByLabel('Rua').fill('Rua Teste');
  await page.getByLabel('Número').fill('10');
  await page.getByLabel('Bairro').fill('Santa Mônica');
  await page.getByLabel('CEP').fill('38408-100');
  const caixa = await page.locator('.leaflet-container').boundingBox();
  await page.mouse.click(caixa.x + caixa.width * 0.6, caixa.y + caixa.height * 0.75);
  await page.getByText('Local marcado').waitFor();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Etapa 3 de 5').waitFor();
  await page.getByLabel('Internet').check();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Etapa 4 de 5').waitFor();
  await page.getByLabel('Foto 1 (link da imagem)').fill('https://images.unsplash.com/photo-1505691938895-1758d7feb511?w=1200&q=80');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByText('Etapa 5 de 5').waitFor();
  await page.waitForTimeout(300);
  // Regressão: o clique em "Continuar" chegou a enviar o formulário antes da última etapa.
  if (await page.getByRole('alert').count()) throw new Error('A etapa 5 abriu já com erro (formulário enviado antes da hora)');
  passo('etapa 5 abre sem erros (formulário não é enviado ao clicar em Continuar)');
  await page.getByLabel('Disponível em').fill('2027-02-01');
  await page.getByLabel('Aluguel (R$)').fill('550');
  await page.getByLabel('Contas, estimativa (R$)').fill('100');
  await page.getByRole('button', { name: 'Publicar anúncio' }).click();
  await page.waitForURL(/\/moradias\/\d+/);
  await page.getByRole('heading', { name: `Rep E2E ${sufixo}` }).waitFor();
  const urlAnuncio = page.url();
  passo(`anúncio publicado e página de detalhes aberta (${urlAnuncio.replace(BASE, '')})`);

  // US07: o anúncio aparece na busca filtrada
  await page.goto(`${BASE}/?precoMax=700&campusId=1`);
  await page.getByRole('link', { name: `Rep E2E ${sufixo}` }).waitFor();
  passo('anúncio aparece na busca com valor até R$ 700 perto do Santa Mônica');

  // US03: sair e entrar com a conta de demonstração
  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('link', { name: 'Entrar' }).click();
  await page.getByLabel('E-mail').fill('mariana.demo@ufu.br');
  await page.getByLabel('Senha').fill('demo1234');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByText('Olá, Mariana').waitFor();
  passo('logout e login com a conta de demonstração');

  // US10: demonstrar interesse e ver em "Meus interesses"
  await page.goto(urlAnuncio);
  await page.getByRole('button', { name: 'Tenho interesse' }).first().click();
  await page.getByLabel('Mensagem de apresentação').fill('Oi! Sou a Mariana, de Medicina, e procuro vaga para fevereiro.');
  await page.getByRole('button', { name: 'Enviar interesse' }).click();
  await page.getByText('O interesse fica pendente até a resposta').first().waitFor();
  await page.getByRole('link', { name: 'Ver meus interesses' }).click();
  await page.waitForURL(/\/meus-interesses/);
  await page.getByRole('link', { name: `Rep E2E ${sufixo}` }).waitFor();
  await page.getByText('Pendente').first().waitFor();
  passo('interesse enviado e listado como pendente em "Meus interesses"');

  if (!ambiente.logs().includes(`interesse em uma vaga de "Rep E2E ${sufixo}"`)) {
    throw new Error('E-mail simulado ao anunciante não encontrado na saída da API');
  }
  passo('anunciante recebeu o e-mail simulado');

  if (erros.length) throw new Error(`Erros de JavaScript na página: ${erros.join(' | ')}`);
  console.log('\nTODOS OS PASSOS PASSARAM');
} catch (e) {
  console.error(`✘ FALHOU: ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  ambiente.parar();
}
