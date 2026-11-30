import type { Sessao } from './tipos';

const BASE = import.meta.env.VITE_API_URL ?? '/api';
const CHAVE_SESSAO = 'compartilar.sessao';

/** Erro devolvido pela API: { erro, detalhes? }. */
export class ErroApi extends Error {
  constructor(
    public readonly status: number,
    mensagem: string,
    public readonly detalhes: { campo: string; mensagem: string }[] = [],
  ) {
    super(mensagem);
  }

  /** Mensagem do campo informado, se a API apontou erro nele. */
  doCampo(campo: string): string | undefined {
    return this.detalhes.find((d) => d.campo === campo)?.mensagem;
  }
}

export function lerSessao(): Sessao | null {
  try {
    const bruto = localStorage.getItem(CHAVE_SESSAO);
    return bruto ? (JSON.parse(bruto) as Sessao) : null;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao: Sessao | null): void {
  try {
    if (sessao) localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE_SESSAO);
  } catch {
    // Armazenamento indisponível (ex.: janela anônima restrita): a sessão vale só nesta aba.
  }
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

async function requisitar<T>(metodo: Metodo, caminho: string, corpo?: unknown): Promise<T> {
  const token = lerSessao()?.token;
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível falar com o servidor. Verifique se a API está rodando.');
  }
  if (resposta.status === 204) return undefined as T;
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    if (resposta.status === 401 && token) salvarSessao(null);
    throw new ErroApi(resposta.status, dados.erro ?? 'Erro inesperado.', dados.detalhes);
  }
  return dados as T;
}

export const api = {
  get: <T>(caminho: string) => requisitar<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>('POST', caminho, corpo ?? {}),
  patch: <T>(caminho: string, corpo?: unknown) => requisitar<T>('PATCH', caminho, corpo),
};
