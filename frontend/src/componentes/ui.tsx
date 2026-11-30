import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { useId } from 'react';

type Variante = 'primario' | 'secundario' | 'discreto';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-acento text-white hover:bg-acento-forte disabled:bg-suave',
  secundario: 'border border-linha bg-superficie text-tinta hover:border-acento hover:text-acento',
  discreto: 'text-acento hover:underline',
};

export function Botao({
  variante = 'primario',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTES[variante]} ${className}`}
      {...props}
    />
  );
}

const classeCampo =
  'w-full rounded-lg border border-linha bg-superficie px-3 py-2 text-sm text-tinta placeholder:text-suave/70 focus:border-acento focus:outline-none aria-[invalid=true]:border-erro';

interface PropsCampo {
  rotulo: string;
  erro?: string;
  ajuda?: string;
}

function Rotulo({ id, rotulo, erro, ajuda, children }: PropsCampo & { id: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-tinta">
        {rotulo}
      </label>
      {children}
      {ajuda && !erro && <p className="text-xs text-suave">{ajuda}</p>}
      {erro && (
        <p id={`${id}-erro`} className="text-xs font-medium text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

export function Campo({ rotulo, erro, ajuda, id, ...props }: PropsCampo & InputHTMLAttributes<HTMLInputElement>) {
  const gerado = useId();
  const idFinal = id ?? gerado;
  return (
    <Rotulo id={idFinal} rotulo={rotulo} erro={erro} ajuda={ajuda}>
      <input id={idFinal} aria-invalid={!!erro} aria-describedby={erro ? `${idFinal}-erro` : undefined} className={classeCampo} {...props} />
    </Rotulo>
  );
}

export function AreaTexto({ rotulo, erro, ajuda, id, ...props }: PropsCampo & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const gerado = useId();
  const idFinal = id ?? gerado;
  return (
    <Rotulo id={idFinal} rotulo={rotulo} erro={erro} ajuda={ajuda}>
      <textarea id={idFinal} aria-invalid={!!erro} rows={4} className={classeCampo} {...props} />
    </Rotulo>
  );
}

export function Selecao({
  rotulo,
  erro,
  ajuda,
  id,
  children,
  ...props
}: PropsCampo & SelectHTMLAttributes<HTMLSelectElement>) {
  const gerado = useId();
  const idFinal = id ?? gerado;
  return (
    <Rotulo id={idFinal} rotulo={rotulo} erro={erro} ajuda={ajuda}>
      <select id={idFinal} aria-invalid={!!erro} className={classeCampo} {...props}>
        {children}
      </select>
    </Rotulo>
  );
}

type TipoAviso = 'erro' | 'sucesso' | 'info';

const AVISOS: Record<TipoAviso, string> = {
  erro: 'bg-erro-claro text-erro',
  sucesso: 'bg-ok-claro text-ok',
  info: 'bg-acento-claro text-acento-forte',
};

export function Aviso({ tipo = 'info', children }: { tipo?: TipoAviso; children: ReactNode }) {
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={`rounded-lg px-4 py-3 text-sm ${AVISOS[tipo]}`}>
      {children}
    </div>
  );
}

export function Etiqueta({ children, forte = false }: { children: ReactNode; forte?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        forte ? 'bg-tinta text-white' : 'border border-linha bg-superficie text-suave'
      }`}
    >
      {children}
    </span>
  );
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return <p className="py-10 text-center text-sm text-suave">{texto}</p>;
}

/** Cartão de formulário centralizado (cadastro, login etc.). */
export function CartaoFormulario({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md py-10">
      <div className="rounded-2xl border border-linha bg-superficie p-6 sm:p-8">
        <h1 className="text-2xl font-bold">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-suave">{subtitulo}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
