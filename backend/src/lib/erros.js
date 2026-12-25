// Erro com mensagem que pode ser mostrada ao usuário.
class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

module.exports = { ErroHttp };
