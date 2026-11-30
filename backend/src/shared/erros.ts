/** Erro de regra de negócio com o status HTTP correspondente. */
export class ErroAplicacao extends Error {
  constructor(
    public readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}

export class ErroValidacao extends ErroAplicacao {
  constructor(mensagem: string) {
    super(400, mensagem);
  }
}

export class ErroNaoAutenticado extends ErroAplicacao {
  constructor(mensagem = 'Autenticação necessária.') {
    super(401, mensagem);
  }
}

export class ErroProibido extends ErroAplicacao {
  constructor(mensagem = 'Acesso não permitido.') {
    super(403, mensagem);
  }
}

export class ErroNaoEncontrado extends ErroAplicacao {
  constructor(mensagem: string) {
    super(404, mensagem);
  }
}

export class ErroConflito extends ErroAplicacao {
  constructor(mensagem: string) {
    super(409, mensagem);
  }
}

export class ErroMuitasTentativas extends ErroAplicacao {
  constructor(mensagem: string) {
    super(429, mensagem);
  }
}
