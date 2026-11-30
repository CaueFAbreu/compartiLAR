import { useSearchParams } from 'react-router';
import { api } from '../api';
import { useCatalogo } from '../catalogo';
import { CardMoradia } from '../componentes/CardMoradia';
import { AlternarVisao, BarraBusca, PainelFiltros } from '../componentes/Filtros';
import { Aviso, Carregando } from '../componentes/ui';
import type { Pagina, ResumoMoradia } from '../tipos';
import { useCarregar } from '../useCarregar';

/** T05 · Busca de moradias (lista) — US07. */
export function Busca() {
  const [params, setParams] = useSearchParams();
  const consulta = params.toString();
  const { dados, erro, carregando } = useCarregar(() => api.get<Pagina<ResumoMoradia>>(`/moradias?${consulta}`), consulta);
  const { campi } = useCatalogo();
  const campus = campi.find((c) => String(c.id) === params.get('campusId'));

  const irPara = (pagina: number) => {
    const novo = new URLSearchParams(params);
    novo.set('pagina', String(pagina));
    setParams(novo);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <BarraBusca />
        </div>
        <AlternarVisao atual="lista" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <PainelFiltros />
        <section className="flex min-w-0 flex-col gap-4" aria-live="polite">
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          {carregando && !dados && <Carregando texto="Buscando moradias…" />}
          {dados && (
            <>
              <h1 className="text-xl font-bold">
                {dados.total === 0
                  ? 'Nenhuma moradia encontrada com esses filtros'
                  : `${dados.total} ${dados.total === 1 ? 'moradia' : 'moradias'}${campus ? ` perto do campus ${campus.nome}` : ' perto da UFU'}`}
              </h1>
              {dados.total === 0 && (
                <p className="text-sm text-suave">Tente ampliar a faixa de valor ou a distância, ou limpe os filtros.</p>
              )}
              <div className={`flex flex-col gap-4 ${carregando ? 'opacity-60' : ''}`}>
                {dados.itens.map((m) => (
                  <CardMoradia key={m.id} m={m} />
                ))}
              </div>
              {dados.totalPaginas > 1 && (
                <nav className="flex items-center justify-between text-sm" aria-label="Paginação">
                  <span className="text-suave">
                    Página {dados.pagina} de {dados.totalPaginas}
                  </span>
                  <div className="flex gap-3">
                    <button disabled={dados.pagina <= 1} onClick={() => irPara(dados.pagina - 1)} className="font-semibold text-acento disabled:text-suave">
                      Anterior
                    </button>
                    <button
                      disabled={dados.pagina >= dados.totalPaginas}
                      onClick={() => irPara(dados.pagina + 1)}
                      className="font-semibold text-acento disabled:text-suave"
                    >
                      Próxima
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
