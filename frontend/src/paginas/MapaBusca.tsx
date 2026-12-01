import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Popup } from 'react-leaflet';
import { api } from '../api';
import { useCatalogo } from '../catalogo';
import { AlternarVisao, BarraBusca, PainelFiltros } from '../componentes/Filtros';
import { EnquadrarPontos, GrupoMarcadores, MapaBase, MarcadorPreco, RegiaoAproximada } from '../componentes/Mapa';
import { Aviso } from '../componentes/ui';
import { formatarDistancia, formatarMoeda, rotuloOferta } from '../formatos';
import type { PontoMapa } from '../tipos';
import { useCarregar } from '../useCarregar';

/** T06 · Busca de moradias (mapa) — US08. */
export function MapaBusca() {
  const [params] = useSearchParams();
  const consulta = params.toString();
  const { dados, erro } = useCarregar(() => api.get<PontoMapa[]>(`/moradias/mapa?${consulta}`), consulta);
  const { campi } = useCatalogo();
  // Moradia com o popup aberto: só ela mostra o círculo de região aproximada.
  const [aberta, setAberta] = useState<number | null>(null);
  const pontoAberto = dados?.find((p) => p.id === aberta);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <BarraBusca mostrarOrdenacao={false} />
        </div>
        <AlternarVisao atual="mapa" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <PainelFiltros />
        <section className="flex min-w-0 flex-col gap-3">
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <p className="text-sm text-suave">
            {dados ? `${dados.length} ${dados.length === 1 ? 'moradia' : 'moradias'} no mapa. ` : ''}
            Clique num preço para ver a região aproximada; o endereço exato só é liberado depois que o anunciante aceita
            o interesse.
          </p>
          <MapaBase campi={campi} className="h-[36rem]">
            {dados && <EnquadrarPontos pontos={dados} />}
            {pontoAberto && (
              <RegiaoAproximada latitude={pontoAberto.latitude} longitude={pontoAberto.longitude} raio={pontoAberto.raioMetros} />
            )}
            <GrupoMarcadores>
              {dados?.map((p) => (
                <MarcadorPreco
                  key={p.id}
                  latitude={p.latitude}
                  longitude={p.longitude}
                  texto={formatarMoeda(p.valor)}
                  ativo={p.id === aberta}
                  eventos={{
                    popupopen: () => setAberta(p.id),
                    popupclose: () => setAberta((atual) => (atual === p.id ? null : atual)),
                  }}
                >
                  <Popup>
                    <div className="flex min-w-48 flex-col gap-1">
                      <span className="text-xs font-semibold uppercase text-suave">{rotuloOferta(p.tipo, p.modalidade)}</span>
                      <strong className="text-sm">{p.titulo}</strong>
                      <span className="text-sm">
                        {p.valorAPartirDe && 'a partir de '}
                        {formatarMoeda(p.valor)}/mês com contas
                      </span>
                      {p.distancia && (
                        <span className="text-xs text-suave">
                          {formatarDistancia(p.distancia.metros)} do {p.distancia.campusNome} · {p.distancia.minutosAPe} min a pé
                        </span>
                      )}
                      <Link to={`/moradias/${p.id}`} className="mt-1 text-sm font-semibold">
                        Ver detalhes →
                      </Link>
                    </div>
                  </Popup>
                </MarcadorPreco>
              ))}
            </GrupoMarcadores>
          </MapaBase>
        </section>
      </div>
    </div>
  );
}
