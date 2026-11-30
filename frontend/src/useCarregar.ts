import { useEffect, useState } from 'react';
import { ErroApi } from './api';

interface Estado<T> {
  dados: T | null;
  erro: string | null;
  carregando: boolean;
}

/** Carrega dados da API quando a chave muda; ignora respostas de requisições antigas. */
export function useCarregar<T>(carregar: () => Promise<T>, chave: string) {
  const [estado, setEstado] = useState<Estado<T>>({ dados: null, erro: null, carregando: true });
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    carregar()
      .then((dados) => ativo && setEstado({ dados, erro: null, carregando: false }))
      .catch((e: unknown) => {
        if (!ativo) return;
        const mensagem = e instanceof ErroApi ? e.message : 'Erro inesperado.';
        setEstado({ dados: null, erro: mensagem, carregando: false });
      });
    return () => {
      ativo = false;
    };
    // A chave representa todas as entradas de "carregar".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, versao]);

  return { ...estado, recarregar: () => setVersao((v) => v + 1) };
}
