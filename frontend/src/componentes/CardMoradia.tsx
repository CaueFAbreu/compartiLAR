import { Link } from 'react-router';
import { formatarDistancia, formatarMoeda, PUBLICOS, rotuloOferta } from '../formatos';
import type { ResumoMoradia } from '../tipos';
import { Etiqueta } from './ui';

export function Foto({ url, alt, className = '' }: { url: string | null; alt: string; className?: string }) {
  if (!url) {
    return (
      <div className={`flex items-center justify-center bg-linha/60 text-xs text-suave ${className}`} aria-label="Sem foto">
        sem foto
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

/** Card de resultado da busca (US07): oferta, distância (RN02) e valor (RN01). */
export function CardMoradia({ m }: { m: ResumoMoradia }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-linha bg-superficie sm:flex-row">
      <Foto url={m.fotoCapa} alt={`Foto de ${m.titulo}`} className="h-44 w-full sm:h-auto sm:w-56 sm:shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        <div>
          <Etiqueta forte>{rotuloOferta(m.tipo, m.modalidade)}</Etiqueta>
        </div>
        <h3 className="text-lg font-bold leading-snug">
          <Link to={`/moradias/${m.id}`} className="hover:text-acento">
            {m.titulo}
          </Link>
        </h3>
        <p className="text-sm text-suave">
          {m.bairro}
          {m.distancia && (
            <>
              {' · '}
              {formatarDistancia(m.distancia.metros)} do {m.distancia.campusNome} · {m.distancia.minutosAPe} min a pé
            </>
          )}
        </p>
        <p className="text-sm text-suave">
          {PUBLICOS[m.publico].toLowerCase()}
          {m.comodidades.length > 0 && ` · ${m.comodidades.slice(0, 3).join(' · ').toLowerCase()}`}
        </p>
      </div>
      <div className="flex flex-row items-end justify-between gap-3 border-t border-linha p-4 sm:w-48 sm:flex-col sm:items-end sm:border-l sm:border-t-0">
        <div className="sm:text-right">
          {m.valorAPartirDe && <p className="text-xs text-suave">a partir de</p>}
          <p className="font-display text-2xl font-bold tabular-nums">
            {formatarMoeda(m.valor)}
            <span className="text-sm font-medium text-suave">/mês</span>
          </p>
          <p className="text-xs text-suave">com contas</p>
        </div>
        <Link
          to={`/moradias/${m.id}`}
          className="rounded-lg border border-tinta px-4 py-2 text-sm font-semibold hover:bg-tinta hover:text-white"
        >
          Ver detalhes
        </Link>
      </div>
    </article>
  );
}
