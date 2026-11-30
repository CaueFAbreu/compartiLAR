import type { EmailService } from '../../src/shared/EmailService';
import { InteresseService } from '../../src/services/InteresseService';
import { MoradiaService } from '../../src/services/MoradiaService';
import { ErroConflito, ErroNaoEncontrado, ErroProibido } from '../../src/shared/erros';
import {
  CampusRepositoryMemoria,
  EmailServiceFake,
  InteresseRepositoryMemoria,
  MoradiaRepositoryMemoria,
  UsuarioRepositoryMemoria,
} from '../fakes/memoria';
import { dadosMoradia, vaga } from '../fakes/moradias';

const MENSAGEM = 'Oi! Sou caloura de Computação e procuro vaga para janeiro.';
const ANUNCIANTE = 1;
const ANA = 2;
const BRUNO = 3;

async function montar(email: EmailService = new EmailServiceFake()) {
  const usuarios = new UsuarioRepositoryMemoria();
  for (const [nome, e] of [
    ['Lucas', 'lucas@ufu.br'],
    ['Ana', 'ana@ufu.br'],
    ['Bruno', 'bruno@ufu.br'],
  ]) {
    await usuarios.criar({ nome, email: e, senhaHash: 'x', telefone: '34', papel: 'ESTUDANTE' });
  }
  const campi = new CampusRepositoryMemoria();
  const moradias = new MoradiaRepositoryMemoria(campi, usuarios);
  await new MoradiaService(moradias, campi).anunciar(
    { id: ANUNCIANTE, papel: 'ESTUDANTE' },
    dadosMoradia({ vagas: [vaga(600), vaga(500)] }), // vagas 1 e 2
  );
  const interesses = new InteresseRepositoryMemoria(moradias, usuarios);
  return { service: new InteresseService(interesses, usuarios, email), moradias, interesses, email };
}

describe('InteresseService.registrarInteresse (US10)', () => {
  it('registra o interesse como pendente e notifica o anunciante por e-mail', async () => {
    const { service, email } = await montar();
    const interesse = await service.registrarInteresse(ANA, 1, `  ${MENSAGEM}  `);

    expect(interesse).toMatchObject({ estudanteId: ANA, vagaId: 1, status: 'PENDENTE', mensagem: MENSAGEM });
    const fake = email as EmailServiceFake;
    expect(fake.notificacoes).toHaveLength(1);
    expect(fake.notificacoes[0]).toMatchObject({ email: 'lucas@ufu.br', assunto: 'Novo interessado na sua moradia' });
    expect(fake.notificacoes[0].texto).toContain('Ana');
  });

  it('não permite interesse na vaga da própria moradia (anunciante)', async () => {
    const { service } = await montar();
    await expect(service.registrarInteresse(ANUNCIANTE, 1, MENSAGEM)).rejects.toThrow(ErroProibido);
  });

  it('não permite interesse de quem já mora na moradia', async () => {
    const { service, interesses } = await montar();
    interesses.moradores.set(1, [BRUNO]);
    await expect(service.registrarInteresse(BRUNO, 1, MENSAGEM)).rejects.toThrow('sua própria moradia');
  });

  it('não permite dois interesses ativos na mesma vaga e informa o status', async () => {
    const { service } = await montar();
    await service.registrarInteresse(ANA, 1, MENSAGEM);
    await expect(service.registrarInteresse(ANA, 1, MENSAGEM)).rejects.toThrow('Status atual: pendente');
  });

  it('permite interesse em outra vaga da mesma moradia, e de outro estudante na mesma vaga', async () => {
    const { service } = await montar();
    await service.registrarInteresse(ANA, 1, MENSAGEM);
    await expect(service.registrarInteresse(ANA, 2, MENSAGEM)).resolves.toBeDefined();
    await expect(service.registrarInteresse(BRUNO, 1, MENSAGEM)).resolves.toBeDefined();
  });

  it('permite um novo interesse depois de cancelar o anterior', async () => {
    const { service } = await montar();
    const primeiro = await service.registrarInteresse(ANA, 1, MENSAGEM);
    await service.cancelarInteresse(ANA, primeiro.id);
    await expect(service.registrarInteresse(ANA, 1, MENSAGEM)).resolves.toMatchObject({ status: 'PENDENTE' });
  });

  it('recusa vaga ocupada', async () => {
    const { service, moradias } = await montar();
    moradias.itens[0].vagasGuardadas[0].status = 'OCUPADA';
    await expect(service.registrarInteresse(ANA, 1, MENSAGEM)).rejects.toThrow('não está mais disponível');
  });

  it('trata como inexistente a vaga de moradia pausada, oculta ou que não existe', async () => {
    const { service, moradias } = await montar();
    await expect(service.registrarInteresse(ANA, 99, MENSAGEM)).rejects.toThrow(ErroNaoEncontrado);
    moradias.itens[0].status = 'PAUSADA';
    await expect(service.registrarInteresse(ANA, 1, MENSAGEM)).rejects.toThrow(ErroNaoEncontrado);
  });

  it('mantém o interesse registrado quando o e-mail falha (UC10 5a)', async () => {
    const quebrado: EmailService = {
      enviarCodigo: async () => undefined,
      enviarNotificacao: async () => {
        throw new Error('SMTP fora do ar');
      },
    };
    const espiao = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const { service, interesses } = await montar(quebrado);

    await expect(service.registrarInteresse(ANA, 1, MENSAGEM)).resolves.toBeDefined();
    expect(interesses.itens).toHaveLength(1);
    expect(espiao).toHaveBeenCalled();
    espiao.mockRestore();
  });
});

describe('InteresseService.listarMeusInteresses (US10)', () => {
  it('lista só os interesses do estudante, mais recentes primeiro, com o valor total da vaga', async () => {
    const { service } = await montar();
    await service.registrarInteresse(ANA, 1, MENSAGEM);
    await service.registrarInteresse(BRUNO, 1, MENSAGEM);
    await service.registrarInteresse(ANA, 2, MENSAGEM);

    const lista = await service.listarMeusInteresses(ANA);
    expect(lista.map((i) => i.vaga.id)).toEqual([2, 1]);
    expect(lista[0]).toMatchObject({ status: 'PENDENTE', vaga: { valorTotal: 600 }, moradia: { id: 1 } });
  });
});

describe('InteresseService.cancelarInteresse (US10)', () => {
  it('cancela um interesse pendente', async () => {
    const { service } = await montar();
    const i = await service.registrarInteresse(ANA, 1, MENSAGEM);
    await expect(service.cancelarInteresse(ANA, i.id)).resolves.toMatchObject({ status: 'CANCELADO' });
  });

  it('não deixa cancelar duas vezes', async () => {
    const { service } = await montar();
    const i = await service.registrarInteresse(ANA, 1, MENSAGEM);
    await service.cancelarInteresse(ANA, i.id);
    await expect(service.cancelarInteresse(ANA, i.id)).rejects.toThrow(ErroConflito);
  });

  it('não deixa cancelar o interesse de outro estudante', async () => {
    const { service } = await montar();
    const i = await service.registrarInteresse(ANA, 1, MENSAGEM);
    await expect(service.cancelarInteresse(BRUNO, i.id)).rejects.toThrow(ErroNaoEncontrado);
  });
});
