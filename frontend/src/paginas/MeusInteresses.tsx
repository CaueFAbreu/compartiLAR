import { useState } from 'react';
import { Link } from 'react-router';
import { api, ErroApi } from '../api';
import { Foto } from '../componentes/CardMoradia';
import { Aviso, Botao, Carregando } from '../componentes/ui';
import { formatarData, formatarMoeda, STATUS_INTERESSE, TIPOS_QUARTO } from '../formatos';
import type { MeuInteresse, StatusInteresse } from '../tipos';
import { useCarregar } from '../useCarregar';

const CORES: Record<StatusInteresse, string> = {
  PENDENTE: 'bg-alerta-claro text-alerta',
  ACEITO: 'bg-ok-claro text-ok',
  RECUSADO: 'bg-erro-claro text-erro',
  CANCELADO: 'bg-linha text-suave',
};

/** T12 · Meus interesses — US10. */
export function MeusInteresses() {
  const { dados, erro, carregando, recarregar } = useCarregar(() => api.get<MeuInteresse[]>('/interesses/meus'), 'meus');
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const cancelar = async (id: number) => {
    setErroAcao(null);
    try {
      await api.patch(`/interesses/${id}/cancelar`);
      recarregar();
    } catch (e) {
      setErroAcao(e instanceof ErroApi ? e.message : 'Erro inesperado.');
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-3xl font-bold">Meus interesses</h1>
      <p className="text-sm text-suave">Acompanhe as vagas em que você demonstrou interesse e a resposta de cada anunciante.</p>
      {erro && <Aviso tipo="erro">{erro}</Aviso>}
      {erroAcao && <Aviso tipo="erro">{erroAcao}</Aviso>}
      {carregando && !dados && <Carregando />}
      {dados?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-linha p-8 text-center">
          <p className="font-semibold">Você ainda não demonstrou interesse em nenhuma vaga.</p>
          <Link to="/" className="mt-2 inline-block text-sm font-semibold text-acento">
            Buscar moradias
          </Link>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {dados?.map((i) => (
          <li key={i.id} className="flex flex-col gap-3 rounded-2xl border border-linha bg-superficie p-4 sm:flex-row">
            <Foto url={i.moradia.fotoCapa} alt="" className="h-28 w-full rounded-xl sm:w-40 sm:shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${CORES[i.status]}`}>{STATUS_INTERESSE[i.status]}</span>
                <span className="text-xs text-suave">enviado em {formatarData(i.criadoEm)}</span>
              </div>
              <Link to={`/moradias/${i.moradia.id}`} className="font-semibold hover:text-acento">
                {i.moradia.titulo}
              </Link>
              <p className="text-sm text-suave">
                {i.moradia.bairro} · vaga {i.vaga.tipoQuarto ? TIPOS_QUARTO[i.vaga.tipoQuarto].toLowerCase() : 'no imóvel inteiro'} ·{' '}
                {formatarMoeda(i.vaga.valorTotal)}/mês
              </p>
              <p className="line-clamp-2 text-sm italic text-suave">“{i.mensagem}”</p>
            </div>
            {(i.status === 'PENDENTE' || i.status === 'ACEITO') && (
              <div className="sm:self-center">
                <Botao variante="secundario" onClick={() => void cancelar(i.id)}>
                  Cancelar interesse
                </Botao>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
