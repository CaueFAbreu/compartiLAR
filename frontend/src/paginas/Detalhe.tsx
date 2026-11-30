import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { api, ErroApi } from '../api';
import { useCatalogo } from '../catalogo';
import { Foto } from '../componentes/CardMoradia';
import { MapaBase, RegiaoAproximada } from '../componentes/Mapa';
import { AreaTexto, Aviso, Botao, Carregando, Etiqueta } from '../componentes/ui';
import { formatarData, formatarDistancia, formatarMoeda, PUBLICOS, rotuloOferta, TIPOS_QUARTO } from '../formatos';
import { useSessao } from '../sessao';
import type { DetalheMoradia, Vaga } from '../tipos';
import { useCarregar } from '../useCarregar';

const simNao = (v: boolean) => (v ? 'sim' : 'não');

/** T08 · Formulário "Tenho interesse" — US10. */
function FormularioInteresse({ vaga, moradia, aoFechar }: { vaga: Vaga; moradia: DetalheMoradia; aoFechar: () => void }) {
  const { usuario } = useSessao();
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviado, setEnviado] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (!usuario) {
    return (
      <Aviso>
        Para demonstrar interesse,{' '}
        <Link to={`/entrar?voltar=/moradias/${moradia.id}`} className="font-semibold underline">
          entre na sua conta
        </Link>{' '}
        ou{' '}
        <Link to="/cadastro" className="font-semibold underline">
          crie uma conta com o e-mail da UFU
        </Link>
        .
      </Aviso>
    );
  }
  if (usuario.id === moradia.anunciante.id) {
    return <Aviso>Este anúncio é seu. Os interessados vão aparecer para você quando demonstrarem interesse.</Aviso>;
  }
  if (enviado) {
    return (
      <Aviso tipo="sucesso">
        {enviado}{' '}
        <Link to="/meus-interesses" className="font-semibold underline">
          Ver meus interesses
        </Link>
      </Aviso>
    );
  }

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const r = await api.post<{ aviso: string }>(`/vagas/${vaga.id}/interesses`, { mensagem });
      setEnviado(r.aviso);
    } catch (err) {
      setErro(err instanceof ErroApi ? (err.doCampo('mensagem') ?? err.message) : 'Erro inesperado.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3 rounded-xl border border-acento bg-acento-claro/40 p-4">
      <p className="text-sm font-semibold">
        Vaga {vaga.tipoQuarto ? TIPOS_QUARTO[vaga.tipoQuarto].toLowerCase() : 'no imóvel inteiro'} ·{' '}
        {formatarMoeda(vaga.valorTotal)}/mês · disponível em {formatarData(vaga.disponivelEm)}
      </p>
      <AreaTexto
        rotulo="Mensagem de apresentação"
        value={mensagem}
        onChange={(e) => setMensagem(e.target.value)}
        placeholder="Conte quem você é, seu curso, quando quer se mudar e como é sua rotina."
        maxLength={1000}
        erro={erro ?? undefined}
        required
      />
      <p className="text-xs text-suave">
        A mensagem vai para {moradia.anunciante.nome.split(' ')[0]}, que recebe um aviso por e-mail. O interesse fica
        pendente até a resposta.
      </p>
      <div className="flex gap-2">
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Enviando…' : 'Enviar interesse'}
        </Botao>
        <Botao type="button" variante="secundario" onClick={aoFechar}>
          Cancelar
        </Botao>
      </div>
    </form>
  );
}

/** T07 · Detalhes da moradia — US09. */
export function Detalhe() {
  const { id } = useParams();
  const { dados: m, erro, carregando } = useCarregar(() => api.get<DetalheMoradia>(`/moradias/${id}`), String(id));
  const { campi } = useCatalogo();
  const [fotoAtual, setFotoAtual] = useState(0);
  const [vagaEscolhida, setVagaEscolhida] = useState<number | null>(null);

  if (carregando && !m) return <Carregando />;
  if (erro || !m) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-2xl font-bold">Moradia não encontrada</h1>
        <p className="mt-2 text-sm text-suave">{erro ?? 'O anúncio pode ter sido removido.'}</p>
        <Link to="/" className="mt-4 inline-block font-semibold text-acento">
          Voltar para a busca
        </Link>
      </div>
    );
  }

  const foto = m.fotos[fotoAtual] ?? m.fotos[0];
  const vagaSelecionada = m.vagas.find((v) => v.id === vagaEscolhida);
  const temCondominio = m.vagas.some((v) => v.valorCondominio);

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-sm text-suave" aria-label="Trilha">
        <Link to="/" className="hover:text-acento">
          Buscar
        </Link>{' '}
        / {m.bairro} / <span className="text-tinta">{m.titulo}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        {/* Coluna principal */}
        <div className="flex min-w-0 flex-col gap-6">
          <figure className="flex flex-col gap-2">
            <Foto url={foto?.url ?? null} alt={foto?.comodo ?? m.titulo} className="aspect-[16/10] w-full rounded-2xl" />
            {foto?.comodo && <figcaption className="text-xs text-suave">{foto.comodo}</figcaption>}
            {m.fotos.length > 1 && (
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {m.fotos.map((f, i) => (
                  <button
                    key={f.url}
                    onClick={() => setFotoAtual(i)}
                    aria-label={`Ver foto ${i + 1}${f.comodo ? `: ${f.comodo}` : ''}`}
                    className={`overflow-hidden rounded-lg border-2 ${i === fotoAtual ? 'border-acento' : 'border-transparent'}`}
                  >
                    <Foto url={f.url} alt="" className="aspect-[4/3] w-full" />
                  </button>
                ))}
              </div>
            )}
          </figure>

          <header className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold">{m.titulo}</h1>
            <div className="flex flex-wrap gap-2">
              <Etiqueta forte>{rotuloOferta(m.tipo, m.modalidade)}</Etiqueta>
              <Etiqueta>{PUBLICOS[m.publico]}</Etiqueta>
              {m.comodidades.map((c) => (
                <Etiqueta key={c}>{c}</Etiqueta>
              ))}
            </div>
          </header>

          <section>
            <h2 className="mb-2 text-lg font-bold">Sobre a moradia</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed">{m.descricao}</p>
            {m.mobiliaInclusa && (
              <p className="mt-2 text-sm">
                <strong>Mobília incluída:</strong> {m.mobiliaInclusa}
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-lg font-bold">Moradores atuais ({m.numMoradores})</h2>
            {m.moradores.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm">
                {m.moradores.map((mo) => (
                  <li key={mo.nome} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-acento-claro text-xs font-bold text-acento-forte">
                      {mo.nome[0]}
                    </span>
                    {mo.nome} · {mo.curso} · {mo.periodo}º período
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-suave">
                {m.numMoradores === 0 ? 'Sem moradores no momento.' : 'Os moradores ainda não vincularam o perfil ao anúncio.'}
              </p>
            )}
          </section>

          <section>
            <h2 className="mb-2 text-lg font-bold">Vagas</h2>
            <div className="overflow-x-auto rounded-xl border border-linha bg-superficie">
              <table className="w-full text-sm tabular-nums">
                <thead className="bg-fundo text-left text-xs uppercase tracking-wide text-suave">
                  <tr>
                    <th className="px-3 py-2">Quarto</th>
                    <th className="px-3 py-2">Aluguel</th>
                    <th className="px-3 py-2">Contas (estim.)</th>
                    {temCondominio && <th className="px-3 py-2">Condomínio</th>}
                    <th className="px-3 py-2">Total</th>
                    <th className="px-3 py-2">Disponível em</th>
                    <th className="px-3 py-2">
                      <span className="sr-only">Ação</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {m.vagas.map((v) => (
                    <tr key={v.id} className="border-t border-linha">
                      <td className="px-3 py-2">{v.tipoQuarto ? TIPOS_QUARTO[v.tipoQuarto] : 'Imóvel inteiro'}</td>
                      <td className="px-3 py-2">{formatarMoeda(v.valorAluguel)}</td>
                      <td className="px-3 py-2">{formatarMoeda(v.valorContas)}</td>
                      {temCondominio && <td className="px-3 py-2">{v.valorCondominio ? formatarMoeda(v.valorCondominio) : '—'}</td>}
                      <td className="px-3 py-2 font-semibold">{formatarMoeda(v.valorTotal)}</td>
                      <td className="px-3 py-2">{formatarData(v.disponivelEm)}</td>
                      <td className="px-3 py-2 text-right">
                        {v.status === 'DISPONIVEL' ? (
                          <Botao className="whitespace-nowrap" onClick={() => setVagaEscolhida(v.id)}>
                            Tenho interesse
                          </Botao>
                        ) : (
                          <span className="text-xs text-suave">Ocupada</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {vagaSelecionada && (
              <div className="mt-4">
                <FormularioInteresse key={vagaSelecionada.id} vaga={vagaSelecionada} moradia={m} aoFechar={() => setVagaEscolhida(null)} />
              </div>
            )}
          </section>
        </div>

        {/* Coluna lateral */}
        <aside className="flex flex-col gap-6">
          <section>
            <MapaBase
              campi={campi}
              centro={[m.localizacaoAproximada.latitude, m.localizacaoAproximada.longitude]}
              zoom={14}
              className="h-64"
            >
              <RegiaoAproximada {...m.localizacaoAproximada} raio={m.localizacaoAproximada.raioMetros} />
            </MapaBase>
            <p className="mt-1 text-xs text-suave">Região aproximada · endereço exato liberado após o aceite do interesse</p>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-bold">Distância a pé</h2>
            <ul className="flex flex-col gap-1 text-sm tabular-nums">
              {[...m.distancias]
                .sort((a, b) => a.metros - b.metros)
                .map((d) => (
                  <li key={d.campusId} className="flex justify-between gap-4">
                    <span>{d.campusNome}</span>
                    <span className="text-suave">
                      {formatarDistancia(d.metros)} · {d.minutosAPe} min
                    </span>
                  </li>
                ))}
            </ul>
            <p className="mt-1 text-xs text-suave">Estimativa em linha reta, a 80 m por minuto.</p>
          </section>

          <section className="rounded-2xl border border-linha bg-superficie p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-acento-claro font-bold text-acento-forte">
                {m.anunciante.nome[0]}
              </span>
              <div>
                <p className="font-semibold">{m.anunciante.nome}</p>
                <p className="text-xs text-suave">
                  {m.anunciante.papel === 'PROPRIETARIO'
                    ? m.anunciante.verificado
                      ? '✓ Proprietário verificado'
                      : 'Proprietário'
                    : '✓ Estudante da UFU (e-mail institucional)'}
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-lg font-bold">Regras e despesas</h2>
            <ul className="flex flex-col gap-1 text-sm">
              <li>
                Pets: {simNao(m.regras.aceitaPet)} · Fumar: {simNao(m.regras.permiteFumar)} · Visitas:{' '}
                {simNao(m.regras.permiteVisitas)}
              </li>
              {m.divisaoDespesas && <li>{m.divisaoDespesas}</li>}
              <li>Condomínio: {temCondominio ? 'ver tabela de vagas' : 'não há'}</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-1 text-lg font-bold">Avaliações ({m.avaliacoes.total})</h2>
            <p className="text-sm text-suave">
              {m.avaliacoes.media !== null
                ? `Nota média ${m.avaliacoes.media.toLocaleString('pt-BR')} de 5`
                : 'Ainda sem avaliações de ex-moradores.'}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
