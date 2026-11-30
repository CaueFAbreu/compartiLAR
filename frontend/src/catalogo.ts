import { api } from './api';
import type { Campus, Comodidade } from './tipos';
import { useCarregar } from './useCarregar';

let cache: Promise<{ campi: Campus[]; comodidades: Comodidade[] }> | null = null;

/** Campi, cursos e comodidades: carregados uma vez por sessão do navegador. */
export function useCatalogo() {
  const r = useCarregar(() => {
    cache ??= Promise.all([api.get<Campus[]>('/campi'), api.get<Comodidade[]>('/comodidades')])
      .then(([campi, comodidades]) => ({ campi, comodidades }))
      .catch((e) => {
        cache = null;
        throw e;
      });
    return cache;
  }, 'catalogo');
  return { campi: r.dados?.campi ?? [], comodidades: r.dados?.comodidades ?? [], erro: r.erro };
}
