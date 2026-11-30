import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, ErroApi } from '../api';
import { useCatalogo } from '../catalogo';
import { MapaBase, SeletorPonto } from '../componentes/Mapa';
import { AreaTexto, Aviso, Botao, Campo, Selecao } from '../componentes/ui';
import { formatarMoeda, PUBLICOS, TIPOS, TIPOS_QUARTO } from '../formatos';
import { useSessao } from '../sessao';
import type { Modalidade, Publico, TipoMoradia, TipoQuarto } from '../tipos';

const ETAPAS = ['Sobre a moradia', 'Endereço e localização', 'Comodidades e regras', 'Fotos', 'Vagas'] as const;
const COMODOS = ['Fachada', 'Sala', 'Quarto', 'Banheiro', 'Cozinha', 'Área de serviço', 'Área comum'];

interface VagaForm {
  tipoQuarto: TipoQuarto;
  valorAluguel: string;
  valorContas: string;
  valorCondominio: string;
  disponivelEm: string;
}

const novaVaga = (): VagaForm => ({ tipoQuarto: 'INDIVIDUAL', valorAluguel: '', valorContas: '', valorCondominio: '', disponivelEm: '' });

/** Em qual etapa fica cada campo devolvido pela API (para levar o usuário até o erro). */
function etapaDoCampo(campo: string): number {
  if (campo.startsWith('endereco') || campo === 'latitude' || campo === 'longitude') return 1;
  if (campo.startsWith('comodidades') || ['aceitaPet', 'permiteFumar', 'permiteVisitas'].includes(campo)) return 2;
  if (campo.startsWith('fotos')) return 3;
  if (campo.startsWith('vagas')) return 4;
  return 0;
}

/** T09 · Anunciar moradia (em etapas) — US05. */
export function Anunciar() {
  const navegar = useNavigate();
  const { usuario } = useSessao();
  const { campi, comodidades } = useCatalogo();
  const [etapa, setEtapa] = useState(0);
  const [erro, setErro] = useState<ErroApi | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [sobre, setSobre] = useState({
    tipo: 'REPUBLICA' as TipoMoradia,
    modalidade: 'VAGAS' as Modalidade,
    titulo: '',
    descricao: '',
    publico: 'MISTO' as Publico,
    numMoradores: '0',
    divisaoDespesas: '',
    mobiliaInclusa: '',
  });
  const [endereco, setEndereco] = useState({ logradouro: '', numero: '', bairro: '', cep: '', complemento: '' });
  const [ponto, setPonto] = useState<{ latitude: number; longitude: number } | null>(null);
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [regras, setRegras] = useState({ aceitaPet: false, permiteFumar: false, permiteVisitas: true });
  const [fotos, setFotos] = useState([{ url: '', comodo: 'Fachada' }]);
  const [vagas, setVagas] = useState<VagaForm[]>([novaVaga()]);
  const [aviso, setAviso] = useState<string | null>(null);

  const imovelInteiro = sobre.modalidade === 'IMOVEL_INTEIRO';
  const e = (campo: string) => erro?.doCampo(campo);

  if (usuario?.papel === 'MODERADOR') return <Aviso tipo="erro">Moderadores não publicam anúncios.</Aviso>;

  /** Validação mínima no navegador antes de avançar; a validação completa é a da API. */
  const podeAvancar = (): string | null => {
    if (etapa === 0 && (sobre.titulo.trim().length < 5 || sobre.descricao.trim().length < 20))
      return 'Preencha o título (mín. 5 caracteres) e a descrição (mín. 20).';
    if (etapa === 1 && !ponto) return 'Clique no mapa para marcar onde fica a moradia.';
    if (etapa === 3 && !fotos.some((f) => f.url.trim())) return 'Adicione ao menos uma foto.';
    return null;
  };

  const avancar = () => {
    const problema = podeAvancar();
    setAviso(problema);
    if (!problema) setEtapa((n) => n + 1);
  };

  const publicar = async (ev: FormEvent) => {
    ev.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const corpo = {
        ...sobre,
        numMoradores: Number(sobre.numMoradores),
        endereco,
        latitude: ponto?.latitude,
        longitude: ponto?.longitude,
        ...regras,
        comodidades: escolhidas,
        fotos: fotos.filter((f) => f.url.trim()).map((f) => ({ url: f.url.trim(), comodo: f.comodo })),
        vagas: (imovelInteiro ? vagas.slice(0, 1) : vagas).map((v) => ({
          tipoQuarto: imovelInteiro ? null : v.tipoQuarto,
          valorAluguel: v.valorAluguel,
          valorContas: v.valorContas || 0,
          valorCondominio: v.valorCondominio || null,
          disponivelEm: v.disponivelEm,
        })),
      };
      const criado = await api.post<{ id: number; status: string }>('/moradias', corpo);
      navegar(`/moradias/${criado.id}${criado.status === 'AGUARDANDO' ? '?aguardando=1' : ''}`);
    } catch (err) {
      const ea = err instanceof ErroApi ? err : new ErroApi(0, 'Erro inesperado.');
      setErro(ea);
      if (ea.detalhes.length) setEtapa(Math.min(...ea.detalhes.map((d) => etapaDoCampo(d.campo))));
    } finally {
      setEnviando(false);
    }
  };

  const totalVaga = (v: VagaForm) => Number(v.valorAluguel || 0) + Number(v.valorContas || 0) + Number(v.valorCondominio || 0);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold">Anunciar moradia</h1>
      <p className="mt-1 text-sm text-suave">Anuncie uma vaga na sua república ou um imóvel inteiro para estudantes da UFU.</p>

      {/* Progresso: "Etapa 2 de 5" (US05, validação com usuários). */}
      <div className="mt-6">
        <p className="text-sm font-semibold">
          Etapa {etapa + 1} de {ETAPAS.length} · {ETAPAS[etapa]}
        </p>
        <ol className="mt-2 grid grid-cols-5 gap-1" aria-label="Progresso">
          {ETAPAS.map((nome, i) => (
            <li key={nome} title={nome} className={`h-1.5 rounded-full ${i <= etapa ? 'bg-acento' : 'bg-linha'}`}>
              <span className="sr-only">
                {nome}
                {i < etapa ? ' (concluída)' : i === etapa ? ' (atual)' : ''}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={publicar} className="mt-6 flex flex-col gap-5 rounded-2xl border border-linha bg-superficie p-6" noValidate>
        {erro && erro.detalhes.length === 0 && <Aviso tipo="erro">{erro.message}</Aviso>}
        {erro && erro.detalhes.length > 0 && <Aviso tipo="erro">Revise os campos destacados.</Aviso>}
        {aviso && <Aviso tipo="erro">{aviso}</Aviso>}

        {etapa === 0 && (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">O que você está anunciando?</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ['VAGAS', 'Vagas em moradia compartilhada', 'Você mora ou tem uma casa e procura quem divida.'],
                    ['IMOVEL_INTEIRO', 'Imóvel inteiro', 'Kitnet, apartamento ou casa para alugar inteiro.'],
                  ] as const
                ).map(([valor, titulo, ajuda]) => (
                  <label
                    key={valor}
                    className={`cursor-pointer rounded-xl border p-3 ${sobre.modalidade === valor ? 'border-acento bg-acento-claro' : 'border-linha'}`}
                  >
                    <input
                      type="radio"
                      name="modalidade"
                      value={valor}
                      checked={sobre.modalidade === valor}
                      onChange={() => setSobre({ ...sobre, modalidade: valor })}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold">{titulo}</span>
                    <span className="block text-xs text-suave">{ajuda}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Selecao rotulo="Tipo" value={sobre.tipo} onChange={(ev) => setSobre({ ...sobre, tipo: ev.target.value as TipoMoradia })} erro={e('tipo')}>
                {Object.entries(TIPOS).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </Selecao>
              <Selecao rotulo="Público" value={sobre.publico} onChange={(ev) => setSobre({ ...sobre, publico: ev.target.value as Publico })} erro={e('publico')}>
                {Object.entries(PUBLICOS).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </Selecao>
            </div>
            <Campo
              rotulo="Título do anúncio"
              value={sobre.titulo}
              onChange={(ev) => setSobre({ ...sobre, titulo: ev.target.value })}
              placeholder="Ex.: Rep. Os Calouros, 5 min a pé do Santa Mônica"
              maxLength={100}
              erro={e('titulo')}
            />
            <AreaTexto
              rotulo="Descrição"
              value={sobre.descricao}
              onChange={(ev) => setSobre({ ...sobre, descricao: ev.target.value })}
              placeholder="Como é a casa, a rotina, a faxina, o que tem por perto…"
              erro={e('descricao')}
            />
            <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
              <Campo
                rotulo="Moradores atuais"
                type="number"
                min={0}
                value={sobre.numMoradores}
                onChange={(ev) => setSobre({ ...sobre, numMoradores: ev.target.value })}
                erro={e('numMoradores')}
              />
              <Campo
                rotulo="Divisão das despesas"
                value={sobre.divisaoDespesas}
                onChange={(ev) => setSobre({ ...sobre, divisaoDespesas: ev.target.value })}
                placeholder="Ex.: contas divididas igualmente"
              />
            </div>
            <Campo
              rotulo="Mobília incluída"
              value={sobre.mobiliaInclusa}
              onChange={(ev) => setSobre({ ...sobre, mobiliaInclusa: ev.target.value })}
              placeholder="Ex.: cama, guarda-roupa e escrivaninha"
            />
          </>
        )}

        {etapa === 1 && (
          <>
            <div className="grid gap-4 sm:grid-cols-[1fr_7rem]">
              <Campo rotulo="Rua" value={endereco.logradouro} onChange={(ev) => setEndereco({ ...endereco, logradouro: ev.target.value })} erro={e('endereco.logradouro')} />
              <Campo rotulo="Número" value={endereco.numero} onChange={(ev) => setEndereco({ ...endereco, numero: ev.target.value })} erro={e('endereco.numero')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo rotulo="Bairro" value={endereco.bairro} onChange={(ev) => setEndereco({ ...endereco, bairro: ev.target.value })} erro={e('endereco.bairro')} />
              <Campo rotulo="CEP" value={endereco.cep} onChange={(ev) => setEndereco({ ...endereco, cep: ev.target.value })} placeholder="38400-000" inputMode="numeric" erro={e('endereco.cep')} />
              <Campo rotulo="Complemento" value={endereco.complemento} onChange={(ev) => setEndereco({ ...endereco, complemento: ev.target.value })} placeholder="Opcional" />
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Clique no mapa onde fica a moradia</p>
              <MapaBase campi={campi} className="h-80">
                <SeletorPonto ponto={ponto} aoEscolher={setPonto} />
              </MapaBase>
              <p className="mt-1 text-xs text-suave">
                {ponto
                  ? `Local marcado (${ponto.latitude.toFixed(5)}, ${ponto.longitude.toFixed(5)}). A distância até cada campus é calculada ao publicar. Na busca, os estudantes veem só a região aproximada.`
                  : 'O ponto exato não é mostrado aos estudantes antes de você aceitar o interesse.'}
              </p>
            </div>
          </>
        )}

        {etapa === 2 && (
          <>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Comodidades</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {comodidades.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-acento"
                      checked={escolhidas.includes(c.nome)}
                      onChange={() =>
                        setEscolhidas((atual) => (atual.includes(c.nome) ? atual.filter((n) => n !== c.nome) : [...atual, c.nome]))
                      }
                    />
                    {c.nome}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">Regras da casa</legend>
              <div className="flex flex-col gap-2">
                {(
                  [
                    ['aceitaPet', 'Aceita pets'],
                    ['permiteFumar', 'Permite fumar'],
                    ['permiteVisitas', 'Permite visitas'],
                  ] as const
                ).map(([chave, rotulo]) => (
                  <label key={chave} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-acento"
                      checked={regras[chave]}
                      onChange={() => setRegras({ ...regras, [chave]: !regras[chave] })}
                    />
                    {rotulo}
                  </label>
                ))}
              </div>
            </fieldset>
          </>
        )}

        {etapa === 3 && (
          <>
            <p className="text-sm text-suave">
              De 1 a 10 fotos, cada uma com o cômodo. No MVP, informe o link de uma imagem já publicada (o envio de arquivos
              fica para a próxima versão).
            </p>
            {fotos.map((f, i) => (
              <div key={i} className="grid items-end gap-3 sm:grid-cols-[1fr_11rem_auto]">
                <Campo
                  rotulo={`Foto ${i + 1} (link da imagem)`}
                  type="url"
                  value={f.url}
                  onChange={(ev) => setFotos(fotos.map((x, j) => (j === i ? { ...x, url: ev.target.value } : x)))}
                  placeholder="https://images.unsplash.com/…"
                  erro={e(`fotos.${i}.url`)}
                />
                <Selecao rotulo="Cômodo" value={f.comodo} onChange={(ev) => setFotos(fotos.map((x, j) => (j === i ? { ...x, comodo: ev.target.value } : x)))}>
                  {COMODOS.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Selecao>
                <Botao type="button" variante="secundario" disabled={fotos.length === 1} onClick={() => setFotos(fotos.filter((_, j) => j !== i))}>
                  Remover
                </Botao>
              </div>
            ))}
            {fotos.length < 10 && (
              <Botao type="button" variante="secundario" onClick={() => setFotos([...fotos, { url: '', comodo: 'Quarto' }])} className="self-start">
                Adicionar foto
              </Botao>
            )}
          </>
        )}

        {etapa === 4 && (
          <>
            {imovelInteiro && <Aviso>No imóvel inteiro há uma única vaga, que corresponde ao imóvel todo.</Aviso>}
            {(imovelInteiro ? vagas.slice(0, 1) : vagas).map((v, i) => {
              const mudar = (campo: keyof VagaForm, valor: string) => setVagas(vagas.map((x, j) => (j === i ? { ...x, [campo]: valor } : x)));
              return (
                <fieldset key={i} className="flex flex-col gap-3 rounded-xl border border-linha p-4">
                  <legend className="px-1 text-sm font-semibold">{imovelInteiro ? 'Imóvel' : `Vaga ${i + 1}`}</legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {!imovelInteiro && (
                      <Selecao rotulo="Tipo de quarto" value={v.tipoQuarto} onChange={(ev) => mudar('tipoQuarto', ev.target.value)} erro={e(`vagas.${i}.tipoQuarto`)}>
                        {Object.entries(TIPOS_QUARTO).map(([val, n]) => (
                          <option key={val} value={val}>
                            {n}
                          </option>
                        ))}
                      </Selecao>
                    )}
                    <Campo rotulo="Disponível em" type="date" value={v.disponivelEm} onChange={(ev) => mudar('disponivelEm', ev.target.value)} erro={e(`vagas.${i}.disponivelEm`)} />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Campo rotulo="Aluguel (R$)" type="number" min={0} value={v.valorAluguel} onChange={(ev) => mudar('valorAluguel', ev.target.value)} erro={e(`vagas.${i}.valorAluguel`)} />
                    <Campo rotulo="Contas, estimativa (R$)" type="number" min={0} value={v.valorContas} onChange={(ev) => mudar('valorContas', ev.target.value)} ajuda="Água, luz, internet." erro={e(`vagas.${i}.valorContas`)} />
                    <Campo rotulo="Condomínio (R$)" type="number" min={0} value={v.valorCondominio} onChange={(ev) => mudar('valorCondominio', ev.target.value)} ajuda="Se houver." />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm">
                      Total por mês: <strong className="tabular-nums">{formatarMoeda(totalVaga(v))}</strong>
                    </p>
                    {!imovelInteiro && vagas.length > 1 && (
                      <Botao type="button" variante="discreto" onClick={() => setVagas(vagas.filter((_, j) => j !== i))}>
                        Remover vaga
                      </Botao>
                    )}
                  </div>
                </fieldset>
              );
            })}
            {!imovelInteiro && (
              <Botao type="button" variante="secundario" onClick={() => setVagas([...vagas, novaVaga()])} className="self-start">
                Adicionar outra vaga
              </Botao>
            )}
          </>
        )}

        <div className="flex justify-between gap-3 border-t border-linha pt-4">
          <Botao type="button" variante="secundario" disabled={etapa === 0} onClick={() => setEtapa((n) => n - 1)}>
            Voltar
          </Botao>
          {/* Chaves diferentes: sem elas o React reaproveita o mesmo <button>, que vira "submit" durante o
              clique em "Continuar" e o navegador envia o formulário antes da hora. */}
          {etapa < ETAPAS.length - 1 ? (
            <Botao key="continuar" type="button" onClick={avancar}>
              Continuar
            </Botao>
          ) : (
            <Botao key="publicar" type="submit" disabled={enviando}>
              {enviando ? 'Publicando…' : 'Publicar anúncio'}
            </Botao>
          )}
        </div>
      </form>
    </div>
  );
}
