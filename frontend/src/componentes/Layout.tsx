import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useSessao } from '../sessao';

const LINKS = [
  { para: '/', rotulo: 'Buscar', fim: true },
  { para: '/mapa', rotulo: 'Mapa' },
  { para: '/anunciar', rotulo: 'Anunciar' },
  { para: '/meus-interesses', rotulo: 'Meus interesses' },
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2 text-tinta">
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" className="text-acento" stroke="currentColor" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M10 21v-6h4v6" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight">
        comparti<span className="text-acento">LAR</span>
      </span>
    </Link>
  );
}

export function Layout() {
  const { usuario, sair } = useSessao();
  const navegar = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);

  const classeLink = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-acento-claro text-acento-forte' : 'text-suave hover:text-tinta'}`;

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-[1000] border-b border-linha bg-superficie/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Logo />
          <nav aria-label="Principal" className="ml-6 hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink key={l.para} to={l.para} end={l.fim} className={classeLink}>
                {l.rotulo}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {usuario ? (
              <>
                <span className="hidden text-sm text-suave sm:inline">
                  Olá, <strong className="text-tinta">{usuario.nome.split(' ')[0]}</strong>
                </span>
                <button
                  onClick={() => {
                    sair();
                    navegar('/');
                  }}
                  className="rounded-md px-3 py-2 text-sm font-medium text-suave hover:text-tinta"
                >
                  Sair
                </button>
              </>
            ) : (
              <>
                <Link to="/entrar" className="rounded-md px-3 py-2 text-sm font-medium text-suave hover:text-tinta">
                  Entrar
                </Link>
                <Link to="/cadastro" className="rounded-lg bg-acento px-3 py-2 text-sm font-semibold text-white hover:bg-acento-forte">
                  Criar conta
                </Link>
              </>
            )}
            <button
              className="rounded-md p-2 text-suave md:hidden"
              aria-label="Abrir menu"
              aria-expanded={menuAberto}
              onClick={() => setMenuAberto((v) => !v)}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </button>
          </div>
        </div>
        {menuAberto && (
          <nav aria-label="Principal (celular)" className="flex flex-col gap-1 border-t border-linha px-4 py-2 md:hidden">
            {LINKS.map((l) => (
              <NavLink key={l.para} to={l.para} end={l.fim} className={classeLink} onClick={() => setMenuAberto(false)}>
                {l.rotulo}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-linha py-6 text-center text-xs text-suave">
        compartiLAR · Projeto de Engenharia de Software · FACOM/UFU · 2026
      </footer>
    </div>
  );
}
