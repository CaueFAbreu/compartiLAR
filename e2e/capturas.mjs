// Capturas de tela do MVP usadas no documento da Entrega 02 (docs/entrega-02/telas/).
// Uso (na pasta e2e): npm install, depois npm run capturas
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador, subirAmbiente, URL_SITE as BASE } from './ambiente.mjs';

const saida = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/entrega-02/telas');
const ambiente = await subirAmbiente();
// Se o navegador não abrir, encerra a API e o site antes de sair.
const browser = await abrirNavegador().catch((e) => {
  ambiente.parar();
  throw e;
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });

const esperarMapa = async () => {
  await page.locator('.leaflet-tile-loaded').first().waitFor();
  await page.waitForTimeout(1500);
};
const foto = async (nome) => {
  await page.screenshot({ path: path.join(saida, `${nome}.png`) });
  console.log(`✔ ${nome}.png`);
};
const entrar = async (email) => {
  await page.goto(`${BASE}/entrar`);
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill('demo1234');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByText('Olá,').waitFor();
};

try {
  await page.goto(`${BASE}/?campusId=1&ordenacao=menor_distancia`);
  await page.getByRole('heading', { name: /moradias perto do campus/ }).waitFor();
  await page.waitForTimeout(1200);
  await foto('01-busca');

  await page.goto(`${BASE}/mapa`);
  await esperarMapa();
  await foto('02-mapa');

  await page.goto(`${BASE}/moradias/1`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await esperarMapa();
  await foto('03-detalhes');

  await page.goto(`${BASE}/cadastro`);
  await page.getByLabel('Curso').locator('option').nth(2).waitFor({ state: 'attached' });
  await page.getByLabel('Nome completo').fill('Ana Souza');
  await page.getByLabel('E-mail institucional').fill('ana.souza@gmail.com');
  await page.getByLabel('Senha').fill('senha1234');
  await page.getByLabel('Telefone (WhatsApp)').fill('(34) 99999-0000');
  await page.getByLabel('Curso').selectOption({ label: 'Ciência da Computação' });
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.getByText('Contas de estudante exigem').waitFor();
  await foto('04-cadastro-erro');

  // Anunciante (Lucas) na segunda etapa do anúncio, com o local marcado no mapa.
  await entrar('lucas.demo@ufu.br');
  await page.goto(`${BASE}/anunciar`);
  await page.getByLabel('Título do anúncio').fill('Rep. Vila Universitária');
  await page.getByLabel('Descrição').fill('Casa com 4 quartos a 10 minutos do campus Santa Mônica.');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Rua').fill('Rua Goiás');
  await page.getByLabel('Número').fill('300');
  await page.getByLabel('Bairro').fill('Santa Mônica');
  await page.getByLabel('CEP').fill('38408-000');
  await esperarMapa();
  const caixa = await page.locator('.leaflet-container').boundingBox();
  await page.mouse.click(caixa.x + caixa.width * 0.62, caixa.y + caixa.height * 0.7);
  await page.getByText('Local marcado').waitFor();
  await foto('05-anunciar');

  // Estudante (Mariana) demonstrando interesse na república do Lucas.
  await page.getByRole('button', { name: 'Sair' }).click();
  await entrar('mariana.demo@ufu.br');
  await page.goto(`${BASE}/moradias/1`);
  await page.getByRole('button', { name: 'Tenho interesse' }).first().click();
  await page
    .getByLabel('Mensagem de apresentação')
    .fill('Oi! Sou a Mariana, de Medicina, e procuro vaga a partir de janeiro. Sou tranquila e estudo em casa.');
  await page.locator('form').filter({ hasText: 'Mensagem de apresentação' }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 250);
  await page.waitForTimeout(400);
  await foto('06-interesse');
  await page.getByRole('button', { name: 'Enviar interesse' }).click();
  await page.getByText('O interesse fica pendente').first().waitFor();

  await page.goto(`${BASE}/meus-interesses`);
  await page.getByText('Pendente').first().waitFor();
  await page.waitForTimeout(800);
  await foto('07-meus-interesses');
} catch (e) {
  console.error(`✘ FALHOU: ${e.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  ambiente.parar();
}
