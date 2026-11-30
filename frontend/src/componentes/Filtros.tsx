import { Link, useSearchParams } from 'react-router';
import { useCatalogo } from '../catalogo';
import { PUBLICOS, TIPOS, TIPOS_QUARTO } from '../formatos';
import type { TipoMoradia } from '../tipos';

const DISTANCIAS = [1000, 2000, 3000, 5000];

/** Lista "a,b" da URL. */
const lista = (valor: string | null) => (valor ? valor.split(',').filter(Boolean) : []);

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-suave">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function Pilula({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm ${ativo ? 'border-acento bg-acento text-white' : 'border-linha bg-superficie text-tinta hover:border-acento'}`}
    >
      {children}
    </button>
  );
}

/** Barra superior: campus de referência e ordenação (compartilhada por lista e mapa). */
export function BarraBusca({ mostrarOrdenacao = true }: { mostrarOrdenacao?: boolean }) {
  const [params, setParams] = useSearchParams();
  const { campi } = useCatalogo();

  const definir = (chave: string, valor: string) => {
    const novo = new URLSearchParams(params);
    if (valor) novo.set(chave, valor);
    else novo.delete(chave);
    if (chave === 'campusId' && !valor) {
      novo.delete('distanciaMax');
      if (novo.get('ordenacao') === 'menor_distancia') novo.delete('ordenacao');
    }
    novo.delete('pagina');
    setParams(novo);
  };

  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-medium">
        Campus de referência
        <select
          value={params.get('campusId') ?? ''}
          onChange={(e) => definir('campusId', e.target.value)}
          className="rounded-lg border border-linha bg-superficie px-3 py-2 font-normal"
        >
          <option value="">Mais próximo de cada moradia</option>
          {campi.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>
      {mostrarOrdenacao && (
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-medium">
          Ordenar por
          <select
            value={params.get('ordenacao') ?? 'recentes'}
            onChange={(e) => definir('ordenacao', e.target.value)}
            className="rounded-lg border border-linha bg-superficie px-3 py-2 font-normal"
          >
            <option value="recentes">Mais recentes</option>
            <option value="menor_valor">Menor valor total</option>
            <option value="menor_distancia">Menor distância até o campus</option>
          </select>
        </label>
      )}
    </div>
  );
}

/** Painel lateral de filtros (US07). Os valores ficam na URL. */
export function PainelFiltros() {
  const [params, setParams] = useSearchParams();
  const { comodidades } = useCatalogo();

  const atualizar = (mudar: (p: URLSearchParams) => void) => {
    const novo = new URLSearchParams(params);
    mudar(novo);
    novo.delete('pagina');
    setParams(novo);
  };
  const definir = (chave: string, valor: string) =>
    atualizar((p) => (valor ? p.set(chave, valor) : p.delete(chave)));
  const alternarNaLista = (chave: string, item: string) =>
    atualizar((p) => {
      const atual = lista(p.get(chave));
      const nova = atual.includes(item) ? atual.filter((i) => i !== item) : [...atual, item];
      if (nova.length) p.set(chave, nova.join(','));
      else p.delete(chave);
    });

  const tipos = lista(params.get('tipos'));
  const comodidadesAtivas = lista(params.get('comodidades'));
  const temCampus = !!params.get('campusId');

  return (
    <aside className="flex flex-col gap-5 rounded-2xl border border-linha bg-superficie p-5" aria-label="Filtros">
      <h2 className="text-lg font-bold">Filtros</h2>

      <Grupo titulo="Tipo de oferta">
        <div className="flex flex-wrap gap-2">
          <Pilula ativo={!params.get('modalidade')} onClick={() => definir('modalidade', '')}>
            Todas
          </Pilula>
          <Pilula ativo={params.get('modalidade') === 'VAGAS'} onClick={() => definir('modalidade', 'VAGAS')}>
            Vaga
          </Pilula>
          <Pilula ativo={params.get('modalidade') === 'IMOVEL_INTEIRO'} onClick={() => definir('modalidade', 'IMOVEL_INTEIRO')}>
            Imóvel inteiro
          </Pilula>
        </div>
      </Grupo>

      <Grupo titulo="Moradia">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(TIPOS) as TipoMoradia[]).map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={tipos.includes(t)} onChange={() => alternarNaLista('tipos', t)} className="h-4 w-4 accent-acento" />
              {TIPOS[t]}
            </label>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Valor total por mês">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={50}
            inputMode="numeric"
            key={`min-${params.get('precoMin') ?? ''}`}
            placeholder="Mín."
            aria-label="Valor mínimo"
            defaultValue={params.get('precoMin') ?? ''}
            onBlur={(e) => definir('precoMin', e.target.value)}
            className="w-full min-w-0 rounded-lg border border-linha px-3 py-2 text-sm"
          />
          <span className="text-suave">–</span>
          <input
            type="number"
            min={0}
            step={50}
            inputMode="numeric"
            key={`max-${params.get('precoMax') ?? ''}`}
            placeholder="Máx."
            aria-label="Valor máximo"
            defaultValue={params.get('precoMax') ?? ''}
            onBlur={(e) => definir('precoMax', e.target.value)}
            className="w-full min-w-0 rounded-lg border border-linha px-3 py-2 text-sm"
          />
        </div>
        <p className="text-xs text-suave">Aluguel + contas + condomínio.</p>
      </Grupo>

      <Grupo titulo="Distância até o campus">
        <select
          value={params.get('distanciaMax') ?? ''}
          onChange={(e) => definir('distanciaMax', e.target.value)}
          className="rounded-lg border border-linha bg-superficie px-3 py-2 text-sm"
        >
          <option value="">Qualquer distância</option>
          {DISTANCIAS.map((m) => (
            <option key={m} value={m}>
              até {m / 1000} km (≈ {Math.round(m / 80)} min a pé)
            </option>
          ))}
        </select>
        {!temCampus && <p className="text-xs text-suave">Sem campus escolhido, vale o campus mais próximo.</p>}
      </Grupo>

      <Grupo titulo="Público">
        <div className="flex flex-wrap gap-2">
          <Pilula ativo={!params.get('publico')} onClick={() => definir('publico', '')}>
            Todos
          </Pilula>
          {(Object.keys(PUBLICOS) as (keyof typeof PUBLICOS)[]).map((p) => (
            <Pilula key={p} ativo={params.get('publico') === p} onClick={() => definir('publico', p)}>
              {PUBLICOS[p]}
            </Pilula>
          ))}
        </div>
      </Grupo>

      <Grupo titulo="Tipo de quarto">
        <select
          value={params.get('tipoQuarto') ?? ''}
          onChange={(e) => definir('tipoQuarto', e.target.value)}
          className="rounded-lg border border-linha bg-superficie px-3 py-2 text-sm"
        >
          <option value="">Qualquer</option>
          {(Object.keys(TIPOS_QUARTO) as (keyof typeof TIPOS_QUARTO)[]).map((t) => (
            <option key={t} value={t}>
              {TIPOS_QUARTO[t]}
            </option>
          ))}
        </select>
      </Grupo>

      <Grupo titulo="Comodidades">
        <div className="flex flex-wrap gap-2">
          {comodidades.map((c) => (
            <Pilula key={c.id} ativo={comodidadesAtivas.includes(c.nome)} onClick={() => alternarNaLista('comodidades', c.nome)}>
              {c.nome}
            </Pilula>
          ))}
        </div>
      </Grupo>

      <button
        type="button"
        onClick={() => {
          const novo = new URLSearchParams();
          for (const chave of ['campusId', 'ordenacao']) {
            const v = params.get(chave);
            if (v) novo.set(chave, v);
          }
          setParams(novo);
        }}
        className="rounded-lg border border-linha px-3 py-2 text-sm font-medium hover:border-acento hover:text-acento"
      >
        Limpar filtros
      </button>
    </aside>
  );
}

/** Alterna entre lista e mapa mantendo os filtros. */
export function AlternarVisao({ atual }: { atual: 'lista' | 'mapa' }) {
  const [params] = useSearchParams();
  const busca = params.toString() ? `?${params.toString()}` : '';
  const classe = (ativo: boolean) =>
    `px-4 py-2 text-sm font-semibold ${ativo ? 'bg-tinta text-white' : 'bg-superficie text-tinta hover:text-acento'}`;
  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-tinta" role="group" aria-label="Visualização">
      <Link to={`/${busca}`} className={classe(atual === 'lista')} aria-current={atual === 'lista' ? 'page' : undefined}>
        Lista
      </Link>
      <Link to={`/mapa${busca}`} className={classe(atual === 'mapa')} aria-current={atual === 'mapa' ? 'page' : undefined}>
        Mapa
      </Link>
    </div>
  );
}
