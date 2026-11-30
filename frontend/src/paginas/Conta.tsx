import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api, ErroApi } from '../api';
import { useCatalogo } from '../catalogo';
import { Aviso, Botao, Campo, CartaoFormulario, Selecao } from '../componentes/ui';
import { useSessao } from '../sessao';
import type { Sessao } from '../tipos';

/** Estado comum dos formulários: erro geral, erros por campo e envio. */
function useEnvio() {
  const [erro, setErro] = useState<ErroApi | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (acao: () => Promise<void>) => {
    setEnviando(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro(e instanceof ErroApi ? e : new ErroApi(0, 'Erro inesperado.'));
    } finally {
      setEnviando(false);
    }
  };
  /** Mensagem geral, quando o erro não é de um campo específico. */
  const erroGeral = erro && erro.detalhes.length === 0 ? erro.message : null;
  return { erro, erroGeral, enviando, enviar };
}

/** Destino seguro após o login: só caminhos internos. */
const destino = (voltar: string | null) => (voltar && voltar.startsWith('/') && !voltar.startsWith('//') ? voltar : '/');

/** T02 · Cadastro de estudante — US01. */
export function Cadastro() {
  const navegar = useNavigate();
  const { campi } = useCatalogo();
  const { erro, erroGeral, enviando, enviar } = useEnvio();
  const [f, setF] = useState({ nome: '', email: '', senha: '', telefone: '', cursoId: '', periodo: '1' });
  const mudar = (campo: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [campo]: e.target.value });

  const submeter = (e: FormEvent) => {
    e.preventDefault();
    void enviar(async () => {
      await api.post('/auth/estudantes', { ...f, cursoId: Number(f.cursoId), periodo: Number(f.periodo) });
      navegar(`/confirmar?email=${encodeURIComponent(f.email.trim().toLowerCase())}`);
    });
  };

  return (
    <CartaoFormulario titulo="Criar conta de estudante" subtitulo="Use o seu e-mail da UFU. Assim todos na plataforma são da universidade.">
      <form onSubmit={submeter} className="flex flex-col gap-4" noValidate>
        {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
        <Campo rotulo="Nome completo" value={f.nome} onChange={mudar('nome')} autoComplete="name" erro={erro?.doCampo('nome')} required />
        <Campo
          rotulo="E-mail institucional"
          type="email"
          value={f.email}
          onChange={mudar('email')}
          placeholder="seunome@ufu.br"
          autoComplete="email"
          erro={erro?.doCampo('email')}
          required
        />
        <Campo
          rotulo="Senha"
          type="password"
          value={f.senha}
          onChange={mudar('senha')}
          autoComplete="new-password"
          ajuda="Mínimo de 8 caracteres, com letras e números."
          erro={erro?.doCampo('senha')}
          required
        />
        <Campo
          rotulo="Telefone (WhatsApp)"
          type="tel"
          value={f.telefone}
          onChange={mudar('telefone')}
          placeholder="(34) 99999-9999"
          autoComplete="tel"
          erro={erro?.doCampo('telefone')}
          required
        />
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Selecao rotulo="Curso" value={f.cursoId} onChange={mudar('cursoId')} erro={erro?.doCampo('cursoId')} required>
            <option value="">Selecione</option>
            {campi.map((c) => (
              <optgroup key={c.id} label={`Campus ${c.nome}`}>
                {c.cursos.map((curso) => (
                  <option key={curso.id} value={curso.id}>
                    {curso.nome}
                  </option>
                ))}
              </optgroup>
            ))}
          </Selecao>
          <Selecao rotulo="Período" value={f.periodo} onChange={mudar('periodo')} erro={erro?.doCampo('periodo')}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}º
              </option>
            ))}
          </Selecao>
        </div>
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Criando conta…' : 'Criar conta'}
        </Botao>
        <p className="text-center text-sm text-suave">
          Já tem conta?{' '}
          <Link to="/entrar" className="font-semibold text-acento">
            Entrar
          </Link>
        </p>
      </form>
    </CartaoFormulario>
  );
}

/** T03 · Confirmação de e-mail — US01. */
export function Confirmar() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const { entrar } = useSessao();
  const { erro, erroGeral, enviando, enviar } = useEnvio();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [codigo, setCodigo] = useState('');
  const [reenviado, setReenviado] = useState(false);

  const submeter = (e: FormEvent) => {
    e.preventDefault();
    void enviar(async () => {
      entrar(await api.post<Sessao>('/auth/confirmar-email', { email, codigo }));
      navegar('/?boasvindas=1');
    });
  };

  const reenviar = () =>
    void enviar(async () => {
      await api.post('/auth/reenviar-codigo', { email });
      setReenviado(true);
    });

  return (
    <CartaoFormulario titulo="Confirme seu e-mail" subtitulo="Enviamos um código de 6 dígitos para o seu e-mail da UFU. Ele vale por 30 minutos.">
      <form onSubmit={submeter} className="flex flex-col gap-4" noValidate>
        <Aviso>
          No MVP o e-mail é simulado: o código aparece no terminal do servidor da API, na linha
          <code className="mx-1">[e-mail simulado]</code>.
        </Aviso>
        {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
        {reenviado && <Aviso tipo="sucesso">Enviamos um novo código.</Aviso>}
        <Campo rotulo="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erro?.doCampo('email')} required />
        <Campo
          rotulo="Código"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          className="tracking-[0.4em]"
          erro={erro?.doCampo('codigo')}
          required
        />
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Confirmando…' : 'Confirmar e entrar'}
        </Botao>
        <Botao type="button" variante="discreto" onClick={reenviar} disabled={enviando || !email}>
          Reenviar código
        </Botao>
      </form>
    </CartaoFormulario>
  );
}

/** T04 · Login — US03. */
export function Entrar() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const { entrar } = useSessao();
  const { erro, erroGeral, enviando, enviar } = useEnvio();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  const submeter = (e: FormEvent) => {
    e.preventDefault();
    void enviar(async () => {
      entrar(await api.post<Sessao>('/auth/login', { email, senha }));
      navegar(destino(params.get('voltar')), { replace: true });
    });
  };

  const pendente = erro?.status === 403 && erro.message.includes('Confirme');

  return (
    <CartaoFormulario titulo="Entrar" subtitulo="Acesse com o e-mail e a senha da sua conta.">
      <form onSubmit={submeter} className="flex flex-col gap-4" noValidate>
        {erroGeral && (
          <Aviso tipo="erro">
            {erroGeral}{' '}
            {pendente && (
              <Link to={`/confirmar?email=${encodeURIComponent(email)}`} className="font-semibold underline">
                Confirmar agora
              </Link>
            )}
          </Aviso>
        )}
        <Campo rotulo="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" erro={erro?.doCampo('email')} required />
        <Campo
          rotulo="Senha"
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
          erro={erro?.doCampo('senha')}
          required
        />
        <Botao type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </Botao>
        <div className="flex justify-between text-sm">
          <Link to="/redefinir-senha" className="font-semibold text-acento">
            Esqueci minha senha
          </Link>
          <Link to="/cadastro" className="font-semibold text-acento">
            Criar conta
          </Link>
        </div>
      </form>
    </CartaoFormulario>
  );
}

/** T04 · Recuperação de senha — US03 (UC03, extensão 2b). */
export function RedefinirSenha() {
  const navegar = useNavigate();
  const { erro, erroGeral, enviando, enviar } = useEnvio();
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [concluido, setConcluido] = useState(false);

  const pedirCodigo = (e: FormEvent) => {
    e.preventDefault();
    void enviar(async () => {
      await api.post('/auth/redefinir-senha/solicitar', { email });
      setEtapa('codigo');
    });
  };

  const redefinir = (e: FormEvent) => {
    e.preventDefault();
    void enviar(async () => {
      await api.post('/auth/redefinir-senha', { email, codigo, novaSenha });
      setConcluido(true);
    });
  };

  if (concluido) {
    return (
      <CartaoFormulario titulo="Senha alterada">
        <div className="flex flex-col gap-4">
          <Aviso tipo="sucesso">Sua senha foi alterada. Entre com a nova senha.</Aviso>
          <Botao onClick={() => navegar('/entrar')}>Ir para o login</Botao>
        </div>
      </CartaoFormulario>
    );
  }

  return (
    <CartaoFormulario titulo="Redefinir senha" subtitulo={etapa === 'email' ? 'Informe o e-mail da conta para receber um código.' : `Se ${email} tiver conta, o código foi enviado.`}>
      {etapa === 'email' ? (
        <form onSubmit={pedirCodigo} className="flex flex-col gap-4" noValidate>
          {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
          <Campo rotulo="E-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erro?.doCampo('email')} required />
          <Botao type="submit" disabled={enviando}>
            Enviar código
          </Botao>
        </form>
      ) : (
        <form onSubmit={redefinir} className="flex flex-col gap-4" noValidate>
          {erroGeral && <Aviso tipo="erro">{erroGeral}</Aviso>}
          <Campo
            rotulo="Código"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            erro={erro?.doCampo('codigo')}
            required
          />
          <Campo
            rotulo="Nova senha"
            type="password"
            value={novaSenha}
            onChange={(e) => setNovaSenha(e.target.value)}
            autoComplete="new-password"
            ajuda="Mínimo de 8 caracteres, com letras e números."
            erro={erro?.doCampo('novaSenha')}
            required
          />
          <Botao type="submit" disabled={enviando}>
            Alterar senha
          </Botao>
        </form>
      )}
    </CartaoFormulario>
  );
}
