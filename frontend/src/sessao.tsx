import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { lerSessao, salvarSessao } from './api';
import type { Sessao, UsuarioSessao } from './tipos';

interface ContextoSessao {
  usuario: UsuarioSessao | null;
  entrar: (sessao: Sessao) => void;
  sair: () => void;
}

const Contexto = createContext<ContextoSessao | null>(null);

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao | null>(() => lerSessao());

  const entrar = useCallback((nova: Sessao) => {
    salvarSessao(nova);
    setSessao(nova);
  }, []);

  /** US03: encerrar a sessão descarta o token (JWT sem estado no servidor). */
  const sair = useCallback(() => {
    salvarSessao(null);
    setSessao(null);
  }, []);

  const valor = useMemo(() => ({ usuario: sessao?.usuario ?? null, entrar, sair }), [sessao, entrar, sair]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao(): ContextoSessao {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useSessao fora do ProvedorSessao');
  return ctx;
}

/** Redireciona para o login e volta para a página pedida depois de entrar. */
export function RotaProtegida({ children }: { children: ReactNode }) {
  const { usuario } = useSessao();
  const local = useLocation();
  if (!usuario) return <Navigate to={`/entrar?voltar=${encodeURIComponent(local.pathname + local.search)}`} replace />;
  return children;
}
