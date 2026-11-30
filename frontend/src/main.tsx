import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import { Layout } from './componentes/Layout';
import './index.css';
import { Anunciar } from './paginas/Anunciar';
import { Busca } from './paginas/Busca';
import { Cadastro, Confirmar, Entrar, RedefinirSenha } from './paginas/Conta';
import { Detalhe } from './paginas/Detalhe';
import { MapaBusca } from './paginas/MapaBusca';
import { MeusInteresses } from './paginas/MeusInteresses';
import { ProvedorSessao, RotaProtegida } from './sessao';

function NaoEncontrada() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-2xl font-bold">Página não encontrada</h1>
      <Link to="/" className="mt-3 inline-block font-semibold text-acento">
        Voltar para a busca
      </Link>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProvedorSessao>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Busca />} />
            <Route path="mapa" element={<MapaBusca />} />
            <Route path="moradias/:id" element={<Detalhe />} />
            <Route path="cadastro" element={<Cadastro />} />
            <Route path="confirmar" element={<Confirmar />} />
            <Route path="entrar" element={<Entrar />} />
            <Route path="redefinir-senha" element={<RedefinirSenha />} />
            <Route
              path="anunciar"
              element={
                <RotaProtegida>
                  <Anunciar />
                </RotaProtegida>
              }
            />
            <Route
              path="meus-interesses"
              element={
                <RotaProtegida>
                  <MeusInteresses />
                </RotaProtegida>
              }
            />
            <Route path="*" element={<NaoEncontrada />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProvedorSessao>
  </StrictMode>,
);
